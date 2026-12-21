// Semua angka turunan dihitung di sini, satu sumber kebenaran.
// Inti aturan: pengeluaran = nota terkunci + upah + lainnya, dan selalu
// bisa dibandingkan dengan progress ukuran per tahap.

import type { BasisData, ID, Kategori, Nota, Tahap } from './types'
import { awalMinggu } from './format'

export const hidup = <T extends { dihapus?: boolean }>(xs: T[]): T[] => xs.filter((x) => !x.dihapus)

export const totalItem = (n: Nota) =>
  n.items.reduce((s, i) => s + (i.jumlah || 0) * (i.hargaSatuan || 0), 0)

/** Nota draf belum dihitung sebagai pengeluaran. Hanya yang terkunci yang mengikat. */
export const notaTerkunci = (db: BasisData) =>
  hidup(db.nota).filter((n) => n.status === 'terkunci')

export const belanjaBahan = (db: BasisData) =>
  notaTerkunci(db).reduce((s, n) => s + (n.total || 0), 0)

export const totalUpah = (db: BasisData) =>
  hidup(db.absensi).reduce((s, a) => s + (a.upah || 0), 0)

export const upahBelumDibayar = (db: BasisData) =>
  hidup(db.absensi).filter((a) => !a.dibayar).reduce((s, a) => s + (a.upah || 0), 0)

export const totalLainnya = (db: BasisData) =>
  hidup(db.lainnya).reduce((s, l) => s + (l.jumlah || 0), 0)

export const totalPengeluaran = (db: BasisData) =>
  belanjaBahan(db) + totalUpah(db) + totalLainnya(db)

export const anggaranTotal = (db: BasisData) => hidup(db.proyek)[0]?.anggaranTotal ?? 0

export const sisaAnggaran = (db: BasisData) => anggaranTotal(db) - totalPengeluaran(db)

export function pengeluaranMingguIni(db: BasisData): number {
  const batas = awalMinggu()
  const nota = notaTerkunci(db)
    .filter((n) => n.tanggal >= batas)
    .reduce((s, n) => s + (n.total || 0), 0)
  const upah = hidup(db.absensi)
    .filter((a) => a.tanggal >= batas)
    .reduce((s, a) => s + (a.upah || 0), 0)
  const lain = hidup(db.lainnya)
    .filter((l) => l.tanggal >= batas)
    .reduce((s, l) => s + (l.jumlah || 0), 0)
  return nota + upah + lain
}

export interface RingkasKategori {
  kategori: Kategori
  anggaran: number
  terpakai: number
  sisa: number
  rasio: number
  /** aman di bawah 75%, waspada 75-100%, jebol di atas anggaran. */
  status: 'aman' | 'waspada' | 'jebol' | 'tanpa-anggaran'
}

export function ringkasKategori(db: BasisData): RingkasKategori[] {
  const nota = notaTerkunci(db)
  const lain = hidup(db.lainnya)
  return hidup(db.kategori)
    .slice()
    .sort((a, b) => a.urutan - b.urutan)
    .map((kategori) => {
      const terpakai =
        nota.filter((n) => n.kategoriId === kategori.id).reduce((s, n) => s + (n.total || 0), 0) +
        lain.filter((l) => l.kategoriId === kategori.id).reduce((s, l) => s + (l.jumlah || 0), 0)
      const anggaran = kategori.anggaran || 0
      const rasio = anggaran > 0 ? terpakai / anggaran : 0
      const status: RingkasKategori['status'] =
        anggaran <= 0 ? 'tanpa-anggaran' : rasio > 1 ? 'jebol' : rasio >= 0.75 ? 'waspada' : 'aman'
      return { kategori, anggaran, terpakai, sisa: anggaran - terpakai, rasio, status }
    })
}

export interface RingkasTahap {
  tahap: Tahap
  rasioUkuran: number
  biaya: number
  anggaranKategori: number
  rasioBiaya: number
  /** Peringatan inti: biaya lari lebih cepat daripada pekerjaan. */
  biayaMendahului: boolean
}

export function ringkasTahap(db: BasisData): RingkasTahap[] {
  const nota = notaTerkunci(db)
  const kategori = new Map(hidup(db.kategori).map((k) => [k.id, k]))
  const tahapPerKategori = new Map<ID, number>()
  for (const t of hidup(db.tahap)) {
    tahapPerKategori.set(t.kategoriId, (tahapPerKategori.get(t.kategoriId) ?? 0) + 1)
  }

  return hidup(db.tahap)
    .slice()
    .sort((a, b) => a.urutan - b.urutan)
    .map((tahap) => {
      const biaya = nota
        .filter((n) => n.tahapId === tahap.id)
        .reduce((s, n) => s + (n.total || 0), 0)
      const jumlahTahap = tahapPerKategori.get(tahap.kategoriId) ?? 1
      // Anggaran kategori dibagi rata antar tahap di kategori itu, sebagai perkiraan kasar.
      const anggaranKategori = (kategori.get(tahap.kategoriId)?.anggaran ?? 0) / jumlahTahap
      const rasioUkuran =
        tahap.targetUkuran > 0 ? Math.min(1.5, tahap.ukuranTerpasang / tahap.targetUkuran) : 0
      const rasioBiaya = anggaranKategori > 0 ? biaya / anggaranKategori : 0
      return {
        tahap,
        rasioUkuran,
        biaya,
        anggaranKategori,
        rasioBiaya,
        biayaMendahului: rasioBiaya - rasioUkuran > 0.15 && biaya > 0,
      }
    })
}

/** Progress keseluruhan ditimbang dengan anggaran kategori, bukan rata-rata polos. */
export function progressKeseluruhan(db: BasisData): number {
  const tahap = hidup(db.tahap).filter((t) => t.targetUkuran > 0)
  if (!tahap.length) return 0
  const kategori = new Map(hidup(db.kategori).map((k) => [k.id, k]))
  let atas = 0
  let bawah = 0
  for (const t of tahap) {
    const bobot = Math.max(1, kategori.get(t.kategoriId)?.anggaran ?? 1)
    atas += Math.min(1, t.ukuranTerpasang / t.targetUkuran) * bobot
    bawah += bobot
  }
  return bawah > 0 ? atas / bawah : 0
}

export interface RingkasPembeli {
  id: ID
  nama: string
  peran: string
  titipanMasuk: number
  terpakai: number
  sisa: number
}

export function ringkasPembeli(db: BasisData): RingkasPembeli[] {
  const nota = notaTerkunci(db)
  const lain = hidup(db.lainnya)
  return hidup(db.pembeli).map((p) => {
    const terpakai =
      nota.filter((n) => n.pembeliId === p.id).reduce((s, n) => s + (n.total || 0), 0) +
      lain.filter((l) => l.pembeliId === p.id).reduce((s, l) => s + (l.jumlah || 0), 0)
    return {
      id: p.id,
      nama: p.nama,
      peran: p.peran,
      titipanMasuk: p.titipanMasuk || 0,
      terpakai,
      sisa: (p.titipanMasuk || 0) - terpakai,
    }
  })
}

export function upahHariItu(upahHarian: number, kehadiran: 'penuh' | 'setengah' | 'libur'): number {
  if (kehadiran === 'penuh') return upahHarian
  if (kehadiran === 'setengah') return Math.round(upahHarian / 2)
  return 0
}
