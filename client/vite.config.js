import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: true, // lets a phone on the same Wi-Fi open the app (for testing camera capture)
    port: 5173,
    // Forward /api calls to the Express server, so the browser never needs CORS
    // and a phone on the same network can reach the API through Vite.
    proxy: {
      '/api': 'http://localhost:5000',
    },
  },
})
