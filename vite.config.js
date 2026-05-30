import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import basicSsl from '@vitejs/plugin-basic-ssl'
import os from 'os'

// Dynamically find the active LAN IP (non-internal IPv4)
function getLocalIP() {
  const nets = os.networkInterfaces()
  for (const name of Object.keys(nets)) {
    for (const net of nets[name]) {
      if (net.family === 'IPv4' && !net.internal) {
        return net.address
      }
    }
  }
  return 'localhost' // fallback
}

const backendIP = getLocalIP()
const backendTarget = `http://${backendIP}:5000`
console.log(`[vite] Proxying /api and /images → ${backendTarget}`)

export default defineConfig({
  plugins: [
    react(),
    basicSsl()
  ],
  server: {
    https: true,
    host: true,
    port: 3000,
    proxy: {
      '/api': {
        target: backendTarget,
        changeOrigin: true
      },
      '/images': {
        target: backendTarget,
        changeOrigin: true
      }
    }
  }
})

