import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:5016',
        changeOrigin: true,
      },
    },
  },
  build: {
    rollupOptions: {
      output: {
        // Split the heavy vendors out of the main bundle. Each is large, used by
        // only a handful of routes, and changes far less often than app code — so
        // separating them both shrinks the initial download and lets these chunks
        // stay cached across deploys instead of being invalidated by every change.
        manualChunks: {
          'vendor-react': ['react', 'react-dom', 'react-router-dom'],
          'vendor-charts': ['recharts'],
          'vendor-calendar': ['react-big-calendar', 'date-fns'],
          'vendor-vision': ['@mediapipe/tasks-vision'],
          'vendor-motion': ['framer-motion'],
          'vendor-misc': ['socket.io-client', 'qrcode.react', 'papaparse'],
        },
      },
    },
  },
})