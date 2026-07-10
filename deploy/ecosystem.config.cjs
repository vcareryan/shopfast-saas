// PM2 process config for the ShopFast backend API.
// Usage (from the repo root on your VPS):
//   pm2 start deploy/ecosystem.config.cjs
//   pm2 save && pm2 startup     # keep it running across reboots
//
// The backend reads its configuration from backend/.env (see backend/.env.example).
module.exports = {
  apps: [
    {
      name: "shopfast-api",
      cwd: "./backend",
      script: "src/server.js",
      interpreter: "node",
      instances: 1,
      autorestart: true,
      max_memory_restart: "400M",
      env: {
        NODE_ENV: "production",
      },
    },
  ],
};
