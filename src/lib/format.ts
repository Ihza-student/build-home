const rupiah = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
})

const angka = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 })

export const uang = (n: number) => rupiah.format(Math.round(n || 0))

/** Bentuk pendek untuk kartu sempit: 12,5 jt, 1,2 M. */
export function uangPendek(n: number): string {
  const v = Math.round(n || 0)
  const abs = Math.abs(v)
  if (abs >= 1_000_000_000) return `Rp ${angka.format(v / 1_000_000_000)} M`
  if (abs >= 1_000_000) return `Rp ${angka.format(Math.round(v / 100_000) / 10)} jt`
  if (abs >= 1_000) return `Rp ${angka.format(Math.round(v / 1_000))} rb`
  return `Rp ${angka.format(v)}`
}

export const jumlah = (n: number) => angka.format(n || 0)

export const persen = (n: number) => `${Math.round((n || 0) * 100)}%`

export function hariIni(): string {
  const d = new Date()
  const p = (x: number) => String(x).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

export function tanggalPanjang(iso: string): string {
  const d = new Date(`${iso}T00:00:00`)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
}

export function tanggalPendek(iso: string): string {
  const d = new Date(`${iso}T00:00:00`)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })
}

/** Label relatif yang ramah: Hari ini, Kemarin, lalu tanggal biasa. */
export function tanggalRamah(iso: string): string {
  const ini = hariIni()
  if (iso === ini) return 'Hari ini'
  const kemarin = new Date()
  kemarin.setDate(kemarin.getDate() - 1)
  const p = (x: number) => String(x).padStart(2, '0')
  const isoKemarin = `${kemarin.getFullYear()}-${p(kemarin.getMonth() + 1)}-${p(kemarin.getDate())}`
  if (iso === isoKemarin) return 'Kemarin'
  return tanggalPanjang(iso)
}

export function awalMinggu(): string {
  const d = new Date()
  const selisih = (d.getDay() + 6) % 7 // Senin sebagai hari pertama
  d.setDate(d.getDate() - selisih)
  const p = (x: number) => String(x).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

/** Mengubah ketikan bebas ("1.250.000", "1,25jt", "Rp 85rb") jadi angka. */
export function bacaAngka(teks: string): number {
  if (!teks) return 0
  let t = teks.toLowerCase().replace(/rp|\s/g, '')
  let pengali = 1
  if (/(jt|juta)$/.test(t)) {
    pengali = 1_000_000
    t = t.replace(/(jt|juta)$/, '')
  } else if (/(rb|ribu|k)$/.test(t)) {
    pengali = 1_000
    t = t.replace(/(rb|ribu|k)$/, '')
  }
  // Titik dianggap pemisah ribuan, koma dianggap desimal (kebiasaan Indonesia).
  if (pengali > 1) t = t.replace(/\./g, ',')
  else t = t.replace(/\./g, '')
  t = t.replace(/,/g, '.')
  const n = Number.parseFloat(t)
  return Number.isFinite(n) ? n * pengali : 0
}
