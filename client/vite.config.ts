import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  // Netlify publishes this folder (see netlify.toml).
  build: { outDir: 'build' },
})
