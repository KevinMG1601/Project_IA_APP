import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  server: {
    allowedHosts: [
      'carbones-taks-app-v3.web.app',
      'localhost',
      '127.0.0.1',
      '192.168.1.5',
      '832874af3e1a.ngrok-free.app'
    ],
    port: 5173,
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
})
