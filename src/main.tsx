import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { PenyediaToko } from './state/toko'
import './styles/global.css'

const akar = document.getElementById('root')
if (!akar) throw new Error('Elemen #root tidak ditemukan')

createRoot(akar).render(
  <StrictMode>
    <PenyediaToko>
      <App />
    </PenyediaToko>
  </StrictMode>,
)

// Daftarkan service worker supaya aplikasi bisa dibuka tanpa internet
// dan bisa dipasang ke layar utama HP.
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    const jalur = `${import.meta.env.BASE_URL}sw.js`
    navigator.serviceWorker.register(jalur, { scope: import.meta.env.BASE_URL }).catch(() => {
      // Gagal mendaftar bukan masalah besar: aplikasi tetap jalan saat online.
    })
  })
}
