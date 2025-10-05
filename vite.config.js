import { defineConfig } from 'vite'

export default defineConfig({
  base: '/research_block/',
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false
  }
})
