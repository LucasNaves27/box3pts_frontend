import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    proxy: {
      // Redireciona /api para o backend Python
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
      // Redireciona WebSocket /ws para o backend Python
      '/ws': {
        target: 'ws://localhost:8000',
        ws: true,
        changeOrigin: true,
      },
    },
  },
  // Para build de produção: ajuste VITE_API_URL no .env.production
  define: {
    __APP_VERSION__: JSON.stringify('2.0.0'),
  },
})
