// Ekspor data ke berkas CSV supaya bisa dibuka di Excel atau Google Sheets.
// Pemisahnya titik koma, karena Excel versi Indonesia memakai koma untuk desimal.

import type { BasisData } from './types'
import { hidup, notaTerkunci } from './hitung'

const PEMISAH = ';'

function sel(nilai: string | number | undefined): string {
  const t = String(nilai ?? '')
  return /[";\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t
}

function keCsv(judul: string[], baris: Array<Array<string | number>>): string {
  // Tanda BOM di depan supaya huruf beraksen tidak berantakan saat dibuka Excel.
  return (
    '\uFEFF' +
    [judul, ...baris].map((b) => b.map(sel).join(PEMISAH)).join('\r\n')
  )
}

export function unduhTeks(namaBerkas: string, isi: string, tipe = 'text/csv;charset=utf-8') {
  const berkas = new Blob([isi], { type: tipe })
  const url = URL.createObjectURL(berkas)
  const a = document.createElement('a')
  a.href = url
  a.download = namaBerkas
  a.click()
  URL.revokeObjectURL(url)
}

export function csvNota(db: BasisData): string {
  const kategori = new Map(hidup(db.kategori).map((k) => [k.id, k.nama]))
  const tahap = new Map(hidup(db.tahap).map((t) => [t.id, t.nama]))
  const pembeli = new Map(hidup(db.pembeli).map((p) => [p.id, p.nama]))

  const baris = hidup(db.nota)
    .slice()
    .sort((a, b) => a.tanggal.localeCompare(b.tanggal))
    .map((n) => [
      n.tanggal,
      n.toko,
      kategori.get(n.kategoriId) ?? '',
      n.tahapId ? tahap.get(n.tahapId) ?? '' : '',
      n.pembeliId ? pembeli.get(n.pembeliId) ?? '' : '',
      n.status,
      n.items.length,
      n.ongkosKirim,
      n.total,
    ])

  return keCsv(
    ['Tanggal', 'Toko', 'Kategori', 'Tahap', 'Yang belanja', 'Status', 'Jumlah rincian', 'Ongkir', 'Total'],
    baris,
  )
}

export function csvRincian(db: BasisData): string {
  const baris: Array<Array<string | number>> = []
  for (const n of hidup(db.nota)) {
    for (const i of n.items) {
      baris.push([n.tanggal, n.toko, i.namaBahan, i.jumlah, i.satuan, i.hargaSatuan, i.jumlah * i.hargaSatuan])
    }
  }
  baris.sort((a, b) => String(a[0]).localeCompare(String(b[0])))
  return keCsv(['Tanggal', 'Toko', 'Bahan', 'Jumlah', 'Satuan', 'Harga satuan', 'Subtotal'], baris)
}

export function csvAbsensi(db: BasisData): string {
  const pekerja = new Map(hidup(db.pekerja).map((p) => [p.id, p]))
  const baris = hidup(db.absensi)
    .slice()
    .sort((a, b) => a.tanggal.localeCompare(b.tanggal))
    .map((a) => [
      a.tanggal,
      pekerja.get(a.pekerjaId)?.nama ?? 'pekerja dihapus',
      pekerja.get(a.pekerjaId)?.peran ?? '',
      a.kehadiran,
      a.upah,
      a.dibayar ? 'lunas' : 'belum',
    ])
  return keCsv(['Tanggal', 'Nama', 'Peran', 'Kehadiran', 'Upah', 'Pembayaran'], baris)
}

export function csvKeuangan(db: BasisData): string {
  const kategori = new Map(hidup(db.kategori).map((k) => [k.id, k.nama]))
  const pekerja = new Map(hidup(db.pekerja).map((p) => [p.id, p.nama]))
  const baris: Array<Array<string | number>> = []

  for (const n of notaTerkunci(db)) {
    baris.push([n.tanggal, 'Bahan', `${n.toko || 'toko tidak tercatat'}`, kategori.get(n.kategoriId) ?? '', n.total])
  }
  for (const a of hidup(db.absensi)) {
    if (!a.upah) continue
    baris.push([a.tanggal, 'Upah', pekerja.get(a.pekerjaId) ?? 'pekerja dihapus', '', a.upah])
  }
  for (const l of hidup(db.lainnya)) {
    baris.push([l.tanggal, 'Lainnya', l.keterangan, l.kategoriId ? kategori.get(l.kategoriId) ?? '' : '', l.jumlah])
  }

  baris.sort((a, b) => String(a[0]).localeCompare(String(b[0])))
  return keCsv(['Tanggal', 'Jenis', 'Keterangan', 'Kategori', 'Jumlah'], baris)
}
