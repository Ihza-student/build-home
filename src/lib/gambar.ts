// Kompres foto nota sebelum disimpan. Tujuannya dua: hemat ruang di perangkat,
// dan sinkron ke GitHub tetap ringan. Tulisan nota harus tetap terbaca.

export interface FotoSiap {
  data: string // data URL JPEG
  lebar: number
  tinggi: number
}

const SISI_MAKS = 1600 // cukup untuk membaca angka nota, tidak boros

export async function kompresGambar(berkas: Blob, sisiMaks = SISI_MAKS): Promise<FotoSiap> {
  const bitmap = await createImageBitmap(berkas)
  const skala = Math.min(1, sisiMaks / Math.max(bitmap.width, bitmap.height))
  const lebar = Math.max(1, Math.round(bitmap.width * skala))
  const tinggi = Math.max(1, Math.round(bitmap.height * skala))

  const kanvas = document.createElement('canvas')
  kanvas.width = lebar
  kanvas.height = tinggi
  const ctx = kanvas.getContext('2d')
  if (!ctx) throw new Error('Perangkat ini tidak bisa memproses gambar')
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(bitmap, 0, 0, lebar, tinggi)
  bitmap.close?.()

  return { data: kanvas.toDataURL('image/jpeg', 0.78), lebar, tinggi }
}

/** Versi kontras tinggi dan abu-abu, khusus untuk disodorkan ke pembaca teks. */
export async function siapkanUntukScan(dataUrl: string): Promise<string> {
  const img = new Image()
  img.src = dataUrl
  await img.decode()

  const kanvas = document.createElement('canvas')
  kanvas.width = img.naturalWidth
  kanvas.height = img.naturalHeight
  const ctx = kanvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return dataUrl
  ctx.drawImage(img, 0, 0)

  const piksel = ctx.getImageData(0, 0, kanvas.width, kanvas.height)
  const d = piksel.data
  // Abu-abu dulu, lalu hitung rata-rata sebagai ambang batas sederhana.
  let jumlah = 0
  for (let i = 0; i < d.length; i += 4) {
    const abu = 0.299 * d[i]! + 0.587 * d[i + 1]! + 0.114 * d[i + 2]!
    d[i] = d[i + 1] = d[i + 2] = abu
    jumlah += abu
  }
  const rata = jumlah / (d.length / 4)
  const ambang = rata * 0.92
  for (let i = 0; i < d.length; i += 4) {
    const v = d[i]! < ambang ? 0 : 255
    d[i] = d[i + 1] = d[i + 2] = v
  }
  ctx.putImageData(piksel, 0, 0)
  return kanvas.toDataURL('image/jpeg', 0.9)
}
