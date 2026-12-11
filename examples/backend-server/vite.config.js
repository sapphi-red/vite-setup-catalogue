import { defineConfig } from 'vite'

export default defineConfig({
  server: {
    port: 5183,
    origin: 'http://localhost:5183',
    strictPort: true
  },
  build: {
    manifest: true,
    rollupOptions: {
      input: './frontend-src/main.js'
    }
  }
})
