import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

export default defineConfig({
  root: 'web',
  server: { fs: { allow: [fileURLToPath(new URL('./web', import.meta.url))] } }
})
