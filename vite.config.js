const { defineConfig } = require('vite')

// Dev-server settings used by `npm run dev` (plain `vite`).
// Builds use the numbered N.vite.config.js files via --config, so this file only affects dev.
module.exports = defineConfig({
  server: {
    // Vite >= 5.4.12 only allows localhost origins by default.
    // Allow Webflow pages (*.webflow.io) to load scripts from this dev server.
    cors: { origin: /^https:\/\/[a-z0-9-]+\.webflow\.io$/ },
    host: true,
    port: 5173,
    strictPort: true,
    hmr: {
      clientPort: 5173,
    },
  },
})
