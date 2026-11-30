const APP_ROOT = process.env.APP_ROOT || '/root/pooja';

module.exports = {
  apps: [
    {
      name: process.env.APP_NAME || 'pooja',
      cwd: APP_ROOT,
      script: 'server.cjs',
      instances: 1,
      exec_mode: 'fork',
      env: {
        NODE_ENV: 'production',
        HOST: process.env.APP_BIND_HOST || '172.17.0.1',
        PORT: String(process.env.APP_PORT || 3200),
        SITE_ROOT: process.env.SITE_ROOT || APP_ROOT + '/current/site',
        DATA_DIR: process.env.DATA_DIR || APP_ROOT + '/data',
        DB_PATH: process.env.DB_PATH || APP_ROOT + '/data/pooja.db',
        DOMAIN: process.env.DOMAIN || 'nexorasoftwares.store'
      },
      max_memory_restart: '200M',
      autorestart: true,
      watch: false
    }
  ]
};
