import { defineConfig } from 'vite'

export default defineConfig({
  server: {
    port: 7001,
    strictPort: true,
    // for consistency
    watch: {
      usePolling: true,
      interval: 100
    }
  }
})
