import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000, // 개발 서버 포트를 3000으로 설정
    proxy: {
      '/api': 'http://localhost:3001'
    }
  }
})
