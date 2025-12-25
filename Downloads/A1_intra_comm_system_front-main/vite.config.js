import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    host: true, // Allow access from network
    proxy: {
      '/api': {
        // Change this to your friend's IP address
        // Example: 'http://192.168.1.100:8000'
        target: process.env.VITE_BACKEND_URL || 'http://192.168.50.255:8000',
        changeOrigin: true,
        secure: false,
      }
    }
  }
})

