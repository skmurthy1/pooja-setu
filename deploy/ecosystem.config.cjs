module.exports = {
  apps: [
    {
      name: process.env.APP_NAME || 'pooja',
      cwd: process.env.APP_ROOT || '/root/pooja',
      script: 'server.cjs',
      instances: 1,
      exec_mode: 'fork',
      env: {
        NODE_ENV: 'production',
        HOST: process.env.APP_BIND_HOST || '172.17.0.1',
        PORT: String(process.env.APP_PORT || 3200),
        SITE_ROOT: (process.env.APP_ROOT || '/root/pooja') + '/current/site'
      },
      max_memory_restart: '200M',
      autorestart: true,
      watch: false
    }
  ]
};
