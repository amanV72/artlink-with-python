import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    open: true,
    proxy: {
      // Message service — WebSocket (STOMP)
      '/ws': {
        target: 'http://localhost:8086',
        changeOrigin: true,
        ws: true,
      },
      // Message service — REST APIs
      '/api/conversation': {
        target: 'http://localhost:8086',
        changeOrigin: true,
      },
      '/api/message': {
        target: 'http://localhost:8086',
        changeOrigin: true,
      },
      // All other /api calls → Spring Boot gateway
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
        secure: false,
      },
    },
  },
})
