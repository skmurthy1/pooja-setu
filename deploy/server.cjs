// PoojaSetu server: static site + SQLite catalogue, orders and admin API.
// No dependencies — uses Node's built-in node:sqlite (Node 22.5+).
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { DatabaseSync } = require('node:sqlite');

// Keep database, WAL and secrets readable only by the service user.
process.umask(0o077);

const SITE_ROOT = path.resolve(process.env.SITE_ROOT || path.join(__dirname, 'current', 'site'));
const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(__dirname, 'data'));
const DB_PATH = path.resolve(process.env.DB_PATH || path.join(DATA_DIR, 'pooja.db'));
const HOST = process.env.HOST || '172.17.0.1';
const PORT = Number(process.env.PORT || 3200);
const DOMAIN = process.env.DOMAIN || 'nexorasoftwares.store';

fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });

/* ----------------------------- secrets ----------------------------- */
function readEnvFile(file) {
  const out = {};
  if (!fs.existsSync(file)) return out;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = /^([A-Z0-9_]+)=(.*)$/.exec(line.trim());
    if (m) out[m[1]] = m[2];
  }
  return out;
}

const SECRETS_FILE = path.join(DATA_DIR, 'secrets.env');
let secrets = readEnvFile(SECRETS_FILE);
if (!secrets.SESSION_SECRET) {
  secrets = {
    SESSION_SECRET: crypto.randomBytes(32).toString('hex'),
    ADMIN_EMAIL: secrets.ADMIN_EMAIL || process.env.ADMIN_EMAIL || `admin@${DOMAIN}`,
    ADMIN_PASSWORD: crypto.randomBytes(12).toString('base64').replace(/[^a-zA-Z0-9]/g, '').slice(0, 14) + '@' + crypto.randomBytes(2).toString('hex'),
    WHATSAPP: process.env.WHATSAPP || '919876543210'
  };
  fs.writeFileSync(SECRETS_FILE, Object.entries(secrets).map(([k, v]) => `${k}=${v}`).join('\n') + '\n', { mode: 0o600 });
  console.log(`[pooja] generated ${SECRETS_FILE} (0600) — read it on the server for the admin password`);
}

/* ----------------------------- database ---------------------------- */
const db = new DatabaseSync(DB_PATH);
db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS items (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, kn TEXT DEFAULT '', category TEXT NOT NULL,
    unit TEXT DEFAULT '', mandi REAL NOT NULL DEFAULT 0, our REAL NOT NULL DEFAULT 0,
    market REAL NOT NULL DEFAULT 0, wastage REAL DEFAULT 0, stock INTEGER,
    active INTEGER NOT NULL DEFAULT 1, sort INTEGER NOT NULL DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS kits (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, kn TEXT DEFAULT '', grp TEXT NOT NULL,
    benchmark REAL NOT NULL DEFAULT 0, benchmark_source TEXT DEFAULT '', desc TEXT DEFAULT '',
    price REAL NOT NULL DEFAULT 0, cost REAL NOT NULL DEFAULT 0, savings REAL NOT NULL DEFAULT 0,
    packaging REAL NOT NULL DEFAULT 0, assembly REAL NOT NULL DEFAULT 0,
    active INTEGER NOT NULL DEFAULT 1, sort INTEGER NOT NULL DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS kit_lines (
    kit_id TEXT NOT NULL REFERENCES kits(id) ON DELETE CASCADE,
    item_id TEXT NOT NULL REFERENCES items(id), qty REAL NOT NULL,
    PRIMARY KEY (kit_id, item_id)
  );
  CREATE TABLE IF NOT EXISTS price_history (
    item_id TEXT NOT NULL REFERENCES items(id) ON DELETE CASCADE,
    d INTEGER NOT NULL, mandi REAL NOT NULL, our REAL NOT NULL,
    PRIMARY KEY (item_id, d)
  );
  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT, created_at TEXT NOT NULL,
    name TEXT NOT NULL, phone TEXT NOT NULL, pincode TEXT NOT NULL,
    zone_code TEXT, zone_name TEXT, delivery_date TEXT, note TEXT DEFAULT '',
    subtotal REAL NOT NULL, retail REAL NOT NULL, savings REAL NOT NULL,
    fee REAL NOT NULL, total REAL NOT NULL, status TEXT NOT NULL DEFAULT 'new'
  );
  CREATE TABLE IF NOT EXISTS order_lines (
    order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    kind TEXT NOT NULL, ref_id TEXT NOT NULL, name TEXT NOT NULL,
    qty REAL NOT NULL, unit_price REAL NOT NULL, line_total REAL NOT NULL
  );
  CREATE TABLE IF NOT EXISTS admins (
    id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT UNIQUE NOT NULL,
    name TEXT DEFAULT '', password_hash TEXT NOT NULL, created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT);
`);

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 32).toString('hex');
  return `scrypt$${salt}$${hash}`;
}
function checkPassword(password, stored) {
  const [scheme, salt, hash] = String(stored).split('$');
  if (scheme !== 'scrypt' || !salt || !hash) return false;
  const got = crypto.scryptSync(password, salt, 32);
  const want = Buffer.from(hash, 'hex');
  return got.length === want.length && crypto.timingSafeEqual(got, want);
}

/* ------------------------------ seed ------------------------------- */
function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

const itemsFile = path.join(SITE_ROOT, 'data', 'items.json');
const kitsFile = path.join(SITE_ROOT, 'data', 'kits.json');
const histFile = path.join(SITE_ROOT, 'data', 'price-history.json');

let CATS = {};
let GROUPS = {};
let META = {};
let SURGE = null;
try {
  const doc = readJson(itemsFile);
  CATS = doc.categories || {};
  META = doc.meta || {};
  const kdoc = readJson(kitsFile);
  GROUPS = {
    home: { label: 'Home & property', short: 'Home' },
    life: { label: 'Life-stage sanskaras', short: 'Sanskaras' },
    deity: { label: 'Deity worship & homams', short: 'Homams' },
    temple: { label: 'Temple & community', short: 'Temple' }
  };
  SURGE = {
    title: 'Festival watch',
    note: 'Shravana, Varalakshmi Vratham and Karthika Deepam crowd the calendar. Reserve fresh flowers 48 hours ahead; brass and dry samagri are unaffected.'
  };
  void kdoc;
} catch (e) {
  console.error('[pooja] catalogue files unreadable:', e.message);
}

const itemCount = db.prepare('SELECT COUNT(*) AS n FROM items').get().n;
if (itemCount === 0) {
  try {
    const itemsDoc = readJson(itemsFile);
    const kitsDoc = readJson(kitsFile);
    const histDoc = readJson(histFile);
    db.exec('BEGIN');
    const insItem = db.prepare(`INSERT INTO items (id,name,kn,category,unit,mandi,our,market,wastage,stock,active,sort) VALUES (?,?,?,?,?,?,?,?,?,NULL,1,?)`);
    itemsDoc.items.forEach((it, i) => insItem.run(it.id, it.name, it.kn || '', it.category, it.unit || '', it.mandi, it.our, it.market, it.wastage || 0, i));
    const insKit = db.prepare(`INSERT INTO kits (id,name,kn,grp,benchmark,benchmark_source,desc,price,cost,savings,packaging,assembly,active,sort) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,1,?)`);
    const insLine = db.prepare('INSERT INTO kit_lines (kit_id,item_id,qty) VALUES (?,?,?)');
    kitsDoc.kits.forEach((k, i) => {
      insKit.run(k.id, k.name, k.kn || '', k.group, k.benchmark, k.benchmarkSource || '', k.desc || '', k.price, k.totalCost || 0, k.savings || 0, k.packaging || 0, k.assembly || 0, i);
      for (const l of k.lines || []) insLine.run(k.id, l.id, l.qty);
    });
    const insHist = db.prepare('INSERT OR REPLACE INTO price_history (item_id,d,mandi,our) VALUES (?,?,?,?)');
    const priceOf = new Map(itemsDoc.items.map((it) => [it.id, it]));
    for (const [id, series] of Object.entries(histDoc)) {
      const cur = priceOf.get(id);
      const sorted = (Array.isArray(series) ? series : []).slice().sort((a, b) => a.d - b.d);
      if (!cur || !sorted.length) continue;
      // Rebase so the latest sample day equals the current sheet price.
      const last = sorted[sorted.length - 1];
      const fm = last.mandi ? cur.mandi / last.mandi : 1;
      const fo = last.our ? cur.our / last.our : 1;
      sorted.forEach((p, i) => {
        const isLast = i === sorted.length - 1;
        insHist.run(id, p.d, isLast ? cur.mandi : Math.round(p.mandi * fm * 100) / 100, isLast ? cur.our : Math.round(p.our * fo * 100) / 100);
      });
    }
    db.exec('COMMIT');
    console.log(`[pooja] seeded ${itemsDoc.items.length} items, ${kitsDoc.kits.length} kits`);
  } catch (e) {
    try { db.exec('ROLLBACK'); } catch {}
    console.error('[pooja] seed failed:', e.message);
  }
}

if (db.prepare('SELECT COUNT(*) AS n FROM admins').get().n === 0) {
  db.prepare('INSERT INTO admins (email,name,password_hash,created_at) VALUES (?,?,?,?)')
    .run(secrets.ADMIN_EMAIL, 'Store admin', hashPassword(secrets.ADMIN_PASSWORD), new Date().toISOString());
  console.log(`[pooja] created admin ${secrets.ADMIN_EMAIL} (password in ${SECRETS_FILE})`);
}

/* ----------------------------- helpers ----------------------------- */
const ZONES = [
  { code: 'A', name: 'Core city', fee: 49 },
  { code: 'B', name: 'Inner ring', fee: 69 },
  { code: 'C', name: 'Outer ring', fee: 89 },
  { code: 'D', name: 'Greater Bengaluru', fee: 119 }
];
function zoneFor(pin) {
  if (!/^560\d{3}$/.test(pin)) return { code: '—', name: 'To be confirmed', fee: 0 };
  const n = parseInt(pin.slice(3), 10);
  const z = (n <= 20 || n === 34 || n === 95) ? ZONES[0] : n <= 50 ? ZONES[1] : n <= 80 ? ZONES[2] : ZONES[3];
  return z;
}

const sessionFor = (email) => {
  const body = Buffer.from(JSON.stringify({ sub: email, exp: Date.now() + 12 * 3600 * 1000 })).toString('base64url');
  const sig = crypto.createHmac('sha256', secrets.SESSION_SECRET).update(body).digest('base64url');
  return `${body}.${sig}`;
};
function verifySession(cookie) {
  if (!cookie) return null;
  const [body, sig] = String(cookie).split('.');
  if (!body || !sig) return null;
  const want = crypto.createHmac('sha256', secrets.SESSION_SECRET).update(body).digest('base64url');
  if (sig.length !== want.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(want))) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!payload.exp || payload.exp < Date.now()) return null;
    return payload;
  } catch { return null; }
}
function cookieValue(req, name) {
  const raw = req.headers.cookie || '';
  for (const part of raw.split(';')) {
    const i = part.indexOf('=');
    if (i < 0) continue;
    if (part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim());
  }
  return null;
}
function currentAdmin(req) {
  const s = verifySession(cookieValue(req, 'pooja_session'));
  if (!s) return null;
  return db.prepare('SELECT id,email,name FROM admins WHERE email=?').get(s.sub) || null;
}

function json(res, code, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': Buffer.byteLength(body), 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  res.end(body);
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > 128 * 1024) { reject(new Error('body too large')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => {
      if (!chunks.length) return resolve(null);
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); } catch { reject(new Error('invalid json')); }
    });
    req.on('error', reject);
  });
}

const loginAttempts = new Map();
function tooManyLogins(ip) {
  const now = Date.now();
  const rec = loginAttempts.get(ip);
  if (!rec || now > rec.reset) { loginAttempts.set(ip, { count: 1, reset: now + 10 * 60 * 1000 }); return false; }
  rec.count += 1;
  return rec.count > 10;
}

/* ---------------------------- catalogue ---------------------------- */
function catalogue() {
  const items = db.prepare(`SELECT id,name,kn,category,unit,mandi,our,market,wastage,stock FROM items WHERE active=1 ORDER BY sort`).all();
  const kits = db.prepare(`SELECT id,name,kn,grp AS "group",benchmark,benchmark_source AS benchmarkSource,desc,price,packaging,assembly FROM kits WHERE active=1 ORDER BY sort`).all();
  const lines = db.prepare('SELECT kit_id AS kit, item_id AS id, qty FROM kit_lines').all();
  const byKit = new Map();
  for (const l of lines) {
    if (!byKit.has(l.kit)) byKit.set(l.kit, []);
    byKit.get(l.kit).push({ id: l.id, qty: l.qty });
  }
  const itemMap = new Map(db.prepare('SELECT id,mandi,market,wastage FROM items').all().map((r) => [r.id, r]));
  for (const k of kits) {
    k.lines = byKit.get(k.id) || [];
    let contents = 0, marketSum = 0;
    for (const l of k.lines) {
      const it = itemMap.get(l.id);
      if (!it) continue;
      contents += it.mandi * (1 + (it.wastage || 0) / 100) * l.qty;
      marketSum += it.market * l.qty;
    }
    k.contents = Math.round(contents);
    k.marketSum = Math.round(marketSum);
    k.totalCost = Math.round(contents + (k.packaging || 0) + (k.assembly || 0));
    k.gm = k.price > 0 ? Math.max(0, (k.price - k.totalCost) / k.price) : 0;
    k.stock = kitStock(k.id);
  }
  const hist = {};
  for (const row of db.prepare('SELECT item_id AS id, d, mandi, our FROM price_history ORDER BY item_id, d').all()) {
    (hist[row.id] = hist[row.id] || []).push({ d: row.d, mandi: row.mandi, our: row.our });
  }
  const updated = db.prepare("SELECT value FROM settings WHERE key='catalogue_updated'").get();
  return {
    meta: Object.assign({}, META, { kitCount: kits.length, itemCount: items.length, updatedAt: updated ? updated.value : null }),
    rev: revisions().catalogue,
    categories: CATS, groups: GROUPS, surge: SURGE, items, kits, history: hist,
    whatsapp: secrets.WHATSAPP || '919876543210'
  };
}

function itemStockRow(id) {
  return db.prepare('SELECT id, name, stock FROM items WHERE id=?').get(id);
}
function kitStock(kitId) {
  const rows = db.prepare(`SELECT i.stock AS stock, l.qty AS qty FROM kit_lines l JOIN items i ON i.id=l.item_id WHERE l.kit_id=?`).all(kitId);
  const tracked = rows.filter((r) => r.stock !== null && r.stock !== undefined);
  if (!tracked.length) return null;
  return Math.min(...tracked.map((r) => Math.floor(r.stock / Math.max(1, r.qty))));
}

/* ------------------------------ orders ----------------------------- */
function createOrder(input, ip) {
  const name = String(input.name || '').trim();
  const phone = String(input.phone || '').replace(/\D/g, '');
  const pincode = String(input.pincode || '').trim();
  const note = String(input.note || input.notes || '').slice(0, 1000);
  const deliveryDate = String(input.deliveryDate || input.date || '').slice(0, 10);
  const cart = Array.isArray(input.items) ? input.items : [];

  if (name.length < 2) return { error: 'Please add your name.' };
  if (phone.length !== 10) return { error: 'Please add a 10-digit WhatsApp number.' };
  if (!/^560\d{3}$/.test(pincode)) return { error: 'Please add a valid 560xxx pincode.' };
  if (!cart.length) return { error: 'Your cart is empty.' };

  const zone = zoneFor(pincode);
  const lines = [];
  const need = new Map();
  let subtotal = 0, retail = 0;

  for (const entry of cart) {
    const qty = Math.max(1, Math.min(99, Math.floor(Number(entry.qty) || 0)));
    if (entry.kind === 'item') {
      const it = db.prepare('SELECT id,name,our,market,stock,active FROM items WHERE id=?').get(String(entry.id));
      if (!it || !it.active) return { error: 'An item in your cart is no longer available.' };
      const lineTotal = it.our * qty;
      subtotal += lineTotal;
      retail += it.market * qty;
      lines.push({ kind: 'item', id: it.id, name: it.name, qty, unit_price: it.our, line_total: lineTotal });
      need.set(it.id, (need.get(it.id) || 0) + qty);
    } else if (entry.kind === 'kit') {
      const k = db.prepare('SELECT id,name,price,benchmark,active FROM kits WHERE id=?').get(String(entry.id));
      if (!k || !k.active) return { error: 'A kit in your cart is no longer available.' };
      const lineTotal = k.price * qty;
      subtotal += lineTotal;
      retail += k.benchmark * qty;
      lines.push({ kind: 'kit', id: k.id, name: k.name + ' kit', qty, unit_price: k.price, line_total: lineTotal });
      for (const l of db.prepare('SELECT item_id, qty FROM kit_lines WHERE kit_id=?').all(k.id)) {
        need.set(l.item_id, (need.get(l.item_id) || 0) + l.qty * qty);
      }
    } else {
      return { error: 'Unknown cart entry.' };
    }
  }

  const fee = zone.fee;
  const total = subtotal + fee;
  const now = new Date();
  const created = now.toISOString();
  // Stock is re-checked and decremented inside the write transaction: two phones
  // ordering the last unit at the same time cannot both succeed.
  db.exec('BEGIN IMMEDIATE');
  try {
    const short = [];
    for (const [id, qty] of need) {
      const row = itemStockRow(id);
      if (row && row.stock !== null && row.stock !== undefined && row.stock < qty) {
        short.push({ id, name: row.name, available: row.stock, wanted: qty });
      }
    }
    if (short.length) {
      db.exec('ROLLBACK');
      return { error: 'Not enough stock for ' + short.map((s) => s.name).join(', ') + '.', stock: short };
    }

    const info = db.prepare(`INSERT INTO orders (created_at,name,phone,pincode,zone_code,zone_name,delivery_date,note,subtotal,retail,savings,fee,total,status) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,'new')`)
      .run(created, name, phone, pincode, zone.code, zone.name, deliveryDate, note, subtotal, retail, Math.max(0, retail - subtotal), fee, total);
    const orderId = Number(info.lastInsertRowid);
    const insLine = db.prepare('INSERT INTO order_lines (order_id,kind,ref_id,name,qty,unit_price,line_total) VALUES (?,?,?,?,?,?,?)');
    for (const l of lines) insLine.run(orderId, l.kind, l.id, l.name, l.qty, l.unit_price, l.line_total);
    const dec = db.prepare('UPDATE items SET stock = stock - ? WHERE id=? AND stock IS NOT NULL AND stock >= ?');
    let stockMoved = 0;
    for (const [id, qty] of need) stockMoved += Number(dec.run(qty, id, qty).changes) || 0;
    if (stockMoved) touchCatalogue();
    touchOrders();
    db.exec('COMMIT');
    const stamp = created.slice(0, 10).replace(/-/g, '');
    return { ok: true, order: { id: orderId, number: `PS-${stamp}-${String(orderId).padStart(4, '0')}`, total, zone } };
  } catch (e) {
    try { db.exec('ROLLBACK'); } catch {}
    console.error('[pooja] order failed:', e.message);
    return { error: 'Could not save the order. Please try again.' };
  }
}

/* ------------------------------ admin ------------------------------ */
function adminOrders() {
  const orders = db.prepare('SELECT * FROM orders ORDER BY id DESC LIMIT 200').all();
  const lines = db.prepare('SELECT * FROM order_lines ORDER BY order_id, rowid').all();
  const byOrder = new Map();
  for (const l of lines) {
    if (!byOrder.has(l.order_id)) byOrder.set(l.order_id, []);
    byOrder.get(l.order_id).push(l);
  }
  for (const o of orders) o.lines = byOrder.get(o.id) || [];
  return orders;
}
function adminItems() {
  return db.prepare('SELECT id,name,kn,category,unit,mandi,our,market,stock,active FROM items ORDER BY sort').all();
}
function adminKits() {
  return db.prepare('SELECT id,name,grp AS "group",price,cost,benchmark,active FROM kits ORDER BY sort').all();
}
function touch(key) {
  // Millisecond timestamp plus random suffix: two saves in the same
  // millisecond must still produce different revisions for polling clients.
  const value = new Date().toISOString() + '-' + crypto.randomBytes(3).toString('hex');
  db.prepare('INSERT INTO settings (key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').run(key, value);
  return value;
}
function touchCatalogue() { return touch('catalogue_updated'); }
function touchOrders() { return touch('orders_updated'); }
function revisions() {
  const out = { catalogue: 'seed', orders: 'seed' };
  for (const row of db.prepare("SELECT key,value FROM settings WHERE key IN ('catalogue_updated','orders_updated')").all()) {
    if (row.key === 'catalogue_updated') out.catalogue = row.value;
    else out.orders = row.value;
  }
  return out;
}

/* ------------------------------ static ----------------------------- */
const MIME = {
  '.html': 'text/html; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon', '.webp': 'image/webp', '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', '.pdf': 'application/pdf',
  '.txt': 'text/plain; charset=utf-8', '.md': 'text/plain; charset=utf-8'
};
function serveFile(req, res, rel, cache) {
  const target = path.resolve(SITE_ROOT, rel);
  if (!target.startsWith(SITE_ROOT + path.sep)) return json(res, 403, { error: 'forbidden' });
  fs.stat(target, (err, st) => {
    if (err || !st.isFile()) return json(res, 404, { error: 'not found' });
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(target).toLowerCase()] || 'application/octet-stream',
      'Content-Length': st.size, 'Cache-Control': cache,
      'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin'
    });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(target).on('error', () => res.destroy()).pipe(res);
  });
}

/* ------------------------------ router ----------------------------- */
async function handle(req, res) {
  const url = new URL(req.url, 'http://x');
  const p = url.pathname;
  const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').toString().split(',')[0].trim();

  if (p === '/healthz') {
    const n = db.prepare('SELECT COUNT(*) AS n FROM items').get().n;
    const o = db.prepare('SELECT COUNT(*) AS n FROM orders').get().n;
    return json(res, 200, { ok: true, db: true, items: n, orders: o });
  }

  if (p === '/api/catalogue' && req.method === 'GET') return json(res, 200, catalogue());
  if (p === '/api/rev' && req.method === 'GET') return json(res, 200, revisions());

  if (p === '/api/orders' && req.method === 'POST') {
    let body;
    try { body = await readBody(req); } catch (e) { return json(res, 400, { error: e.message }); }
    const out = createOrder(body || {}, ip);
    if (out.ok) {
      console.log(`[pooja] order ${out.order.number} total ${out.total}`);
      return json(res, 201, out);
    }
    return json(res, out.stock ? 409 : 400, out);
  }

  if (p === '/api/admin/login' && req.method === 'POST') {
    if (tooManyLogins(ip)) return json(res, 429, { error: 'Too many attempts. Try again later.' });
    let body;
    try { body = await readBody(req); } catch { return json(res, 400, { error: 'invalid json' }); }
    const email = String(body?.email || '').trim().toLowerCase();
    const admin = db.prepare('SELECT * FROM admins WHERE lower(email)=?').get(email);
    if (!admin || !checkPassword(String(body?.password || ''), admin.password_hash)) {
      return json(res, 401, { error: 'Email or password is incorrect.' });
    }
    loginAttempts.delete(ip);
    res.setHeader('Set-Cookie', `pooja_session=${sessionFor(admin.email)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=43200`);
    return json(res, 200, { ok: true, email: admin.email });
  }

  if (p === '/api/admin/session' && req.method === 'GET') {
    const admin = currentAdmin(req);
    return admin ? json(res, 200, { ok: true, email: admin.email }) : json(res, 401, { error: 'not signed in' });
  }

  if (p.startsWith('/api/admin/')) {
    const admin = currentAdmin(req);
    if (!admin) return json(res, 401, { error: 'not signed in' });

    if (p === '/api/admin/logout' && req.method === 'POST') {
      res.setHeader('Set-Cookie', 'pooja_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0');
      return json(res, 200, { ok: true });
    }
    if (p === '/api/admin/orders' && req.method === 'GET') return json(res, 200, { orders: adminOrders() });
    const om = /^\/api\/admin\/orders\/(\d+)$/.exec(p);
    if (om && req.method === 'PATCH') {
      let body; try { body = await readBody(req); } catch { return json(res, 400, { error: 'invalid json' }); }
      const status = String(body?.status || '');
      if (!['new', 'confirmed', 'packed', 'delivered', 'cancelled'].includes(status)) return json(res, 400, { error: 'bad status' });
      db.prepare('UPDATE orders SET status=? WHERE id=?').run(status, Number(om[1]));
      touchOrders();
      return json(res, 200, { ok: true });
    }
    if (p === '/api/admin/items' && req.method === 'GET') return json(res, 200, { items: adminItems() });
    const im = /^\/api\/admin\/items\/(.+)$/.exec(p);
    if (im && req.method === 'PATCH') {
      let body; try { body = await readBody(req); } catch { return json(res, 400, { error: 'invalid json' }); }
      const row = db.prepare('SELECT * FROM items WHERE id=?').get(decodeURIComponent(im[1]));
      if (!row) return json(res, 404, { error: 'no such item' });
      const num = (v, d) => (v === undefined || v === null || v === '' ? d : Math.max(0, Number(v)));
      const stock = body.stock === null || body.stock === '' ? null : (body.stock === undefined ? row.stock : Math.max(0, Math.floor(Number(body.stock))));
      db.prepare('UPDATE items SET mandi=?, our=?, market=?, stock=?, active=? WHERE id=?').run(
        num(body.mandi, row.mandi), num(body.our, row.our), num(body.market, row.market),
        stock, body.active === undefined ? row.active : (body.active ? 1 : 0), row.id);
      touchCatalogue();
      return json(res, 200, { ok: true });
    }
    if (p === '/api/admin/kits' && req.method === 'GET') return json(res, 200, { kits: adminKits() });
    const km = /^\/api\/admin\/kits\/(.+)$/.exec(p);
    if (km && req.method === 'PATCH') {
      let body; try { body = await readBody(req); } catch { return json(res, 400, { error: 'invalid json' }); }
      const row = db.prepare('SELECT * FROM kits WHERE id=?').get(decodeURIComponent(km[1]));
      if (!row) return json(res, 404, { error: 'no such kit' });
      const price = body.price === undefined ? row.price : Math.max(0, Number(body.price));
      db.prepare('UPDATE kits SET price=?, active=? WHERE id=?').run(
        price, body.active === undefined ? row.active : (body.active ? 1 : 0), row.id);
      touchCatalogue();
      return json(res, 200, { ok: true });
    }
    return json(res, 404, { error: 'not found' });
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') return json(res, 405, { error: 'method not allowed' });

  if (p === '/' || p === '/index.html') return serveFile(req, res, 'index.html', 'no-cache');
  if (p === '/admin' || p === '/admin/' || p === '/admin.html') return serveFile(req, res, 'admin.html', 'no-cache');
  if (p.startsWith('/data/')) return serveFile(req, res, p.slice(1), 'public, max-age=300');
  if (p.startsWith('/downloads/')) return serveFile(req, res, p.slice(1), 'public, max-age=3600');
  return serveFile(req, res, p.replace(/^\/+/, ''), 'no-cache');
}

const server = http.createServer((req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'same-origin');
  handle(req, res).catch((e) => {
    console.error('[pooja] request failed:', e.message);
    if (!res.headersSent) json(res, 500, { error: 'server error' });
    else res.destroy();
  });
});
server.listen(PORT, HOST, () => {
  console.log(`[pooja] listening on http://${HOST}:${PORT} · site ${SITE_ROOT} · db ${DB_PATH}`);
});
