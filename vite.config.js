// vite.config.js
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: { // <-- Add or verify this section
    proxy: {
      // Forward requests starting with /api to your backend server
      '/api': {
         target: 'http://localhost:3000', // Make sure this is your backend server address and port
         changeOrigin: true, // Recommended setting
         // If your backend endpoint is just '/execute-code' (without '/api'), uncomment the next line:
         // rewrite: (path) => path.replace(/^\/api/, ''),
      }
    }
  }
})