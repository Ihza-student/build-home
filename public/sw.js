// Service worker sederhana: aplikasi tetap terbuka tanpa internet.
// Data tidak disimpan di sini, data ada di IndexedDB.

const VERSI = 'build-home-v1'
const INTI = ['./', './index.html', './manifest.webmanifest', './icon.svg']

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches
      .open(VERSI)
      .then((c) => c.addAll(INTI))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((kunci) => Promise.all(kunci.filter((k) => k !== VERSI).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (e) => {
  const req = e.request
  if (req.method !== 'GET') return

  const url = new URL(req.url)

  // Panggilan ke GitHub dan ke penyedia AI tidak pernah disimpan:
  // datanya harus selalu segar, dan jawabannya tidak boleh tertinggal di cache.
  const LUAR = [
    'api.github.com',
    'api.openai.com',
    'generativelanguage.googleapis.com',
    'api.anthropic.com',
  ]
  if (LUAR.includes(url.hostname)) return

  // Halaman: coba jaringan dulu, kalau gagal pakai simpanan.
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((res) => {
          const salinan = res.clone()
          caches.open(VERSI).then((c) => c.put(req, salinan))
          return res
        })
        .catch(() => caches.match(req).then((r) => r ?? caches.match('./index.html')).then((r) => r ?? Response.error())),
    )
    return
  }

  // Berkas lain (kode, font, data bahasa pembaca nota): simpanan dulu, baru jaringan.
  e.respondWith(
    caches.match(req).then(
      (simpan) =>
        simpan ??
        fetch(req).then((res) => {
          if (res.ok && (url.origin === self.location.origin || url.hostname.includes('jsdelivr') || url.hostname.includes('unpkg'))) {
            const salinan = res.clone()
            caches.open(VERSI).then((c) => c.put(req, salinan))
          }
          return res
        }),
    ),
  )
})
