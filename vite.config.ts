import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base dipakai supaya jalan di GitHub Pages pada alamat /nama-repo/.
// Ganti lewat variabel lingkungan BASE_PATH saat build di GitHub Actions.
const base = process.env.BASE_PATH ?? '/'

export default defineConfig({
  base,
  plugins: [react()],
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 1200,
  },
})
