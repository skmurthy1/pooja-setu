/* Build the single-file offline prototype: app/index.html
   Reads app/data/*.json, normalises the 7-day history so day 0 equals the
   current sample price, inlines everything into the template, and validates
   the generated script parses. */
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const read = p => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));

const itemsDoc = read('app/data/items.json');
const kitsDoc = read('app/data/kits.json');
const histDoc = read('app/data/price-history.json');

const items = itemsDoc.items;
const kits = kitsDoc.kits;

const groups = {
  home: { label: 'Home & property', short: 'Home', kn: 'ಗೃಹ' },
  life: { label: 'Life-stage sanskaras', short: 'Sanskaras', kn: 'ಸಂಸ್ಕಾರ' },
  deity: { label: 'Deity worship & homams', short: 'Homams', kn: 'ದೇವತಾ ಪೂಜೆ' },
  temple: { label: 'Temple & community', short: 'Temple', kn: 'ದೇವಸ್ಥಾನ' }
};

// Rebase each series so the latest sample day equals the current sheet price.
const history = {};
for (const it of items) {
  const raw = Array.isArray(histDoc[it.id]) ? histDoc[it.id] : [];
  const sorted = raw.slice().sort((a, b) => a.d - b.d);
  if (!sorted.length) {
    history[it.id] = Array.from({ length: 7 }, (_, i) => ({ d: i - 6, mandi: it.mandi, our: it.our }));
    continue;
  }
  const last = sorted[sorted.length - 1];
  const fm = last.mandi ? it.mandi / last.mandi : 1;
  const fo = last.our ? it.our / last.our : 1;
  history[it.id] = sorted.map(p => ({
    d: p.d,
    mandi: Math.round(p.mandi * fm * 100) / 100,
    our: Math.round(p.our * fo * 100) / 100
  }));
  const tail = history[it.id][history[it.id].length - 1];
  tail.mandi = it.mandi;
  tail.our = it.our;
}

const data = {
  meta: Object.assign({}, itemsDoc.meta, { kitCount: kits.length, itemCount: items.length }),
  categories: itemsDoc.categories,
  groups,
  surge: {
    title: 'Festival watch',
    note: 'Shravana, Varalakshmi Vratham and Karthika Deepam crowd the calendar. Reserve fresh flowers 48 hours ahead; brass and dry samagri are unaffected.'
  },
  items,
  kits,
  history
};

const template = fs.readFileSync(path.join(root, 'app/src/template.html'), 'utf8');
const payload = JSON.stringify(data);
const token = '/*__DATA__*/ null';
if (!template.includes(token)) throw new Error('Data token missing from template');
const html = template.split(token).join(payload);

const out = path.join(root, 'app/index.html');
fs.writeFileSync(out, html, 'utf8');

// --- validate the inline script parses ---
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
if (scripts.length !== 1) throw new Error('Expected exactly one inline script, found ' + scripts.length);
try {
  new Function(scripts[0]);
} catch (e) {
  throw new Error('Generated script does not parse: ' + e.message);
}

// --- quick sanity ---
const noExternal = !/(src|href)\s*=\s*["']https?:/i.test(html.replace(/https:\/\/wa\.me[^"']*/g, ''));
const kitPrice = id => kits.find(k => k.id === id).price;

console.log('Wrote ' + out);
console.log('Size ' + (fs.statSync(out).size / 1024).toFixed(0) + ' KB · items ' + items.length + ' · kits ' + kits.length + ' · history keys ' + Object.keys(history).length);
console.log('No external asset references: ' + (noExternal ? 'OK' : 'FAIL'));
console.log('Sample kit prices: gruhapravesha ' + kitPrice('gruhapravesha') + ', satyanarayana ' + kitPrice('satyanarayana') + ', shraddha ' + kitPrice('shraddha'));
