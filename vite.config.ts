import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

export default defineConfig({
  // Rutas relativas: sirve en cualquier subcarpeta de GitHub Pages.
  base: './',
  // Todo el código va dentro de index.html, así que también se abre con doble clic.
  plugins: [react(), viteSingleFile()],
})
