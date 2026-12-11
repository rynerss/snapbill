import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  // Relative base so the built app works at a domain root and under
  // a GitHub Pages project path (e.g. /snapbill/) alike.
  base: './',
  plugins: [react()],
})
