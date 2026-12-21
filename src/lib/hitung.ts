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

/** Pengeluaran per minggu untuk grafik batang. Minggu terakhir ada di paling kanan. */
export function pengeluaranMingguan(
  db: BasisData,
  banyakMinggu = 8,
): Array<{ nama: string; nilai: number; mulai: string }> {
  const hasil: Array<{ nama: string; nilai: number; mulai: string }> = []
  const nota = notaTerkunci(db)
  const absensi = hidup(db.absensi)
  const lain = hidup(db.lainnya)

  const p = (x: number) => String(x).padStart(2, '0')
  const iso = (d: Date) => `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`

  const senin = new Date()
  senin.setHours(0, 0, 0, 0)
  senin.setDate(senin.getDate() - ((senin.getDay() + 6) % 7))

  for (let i = banyakMinggu - 1; i >= 0; i--) {
    const mulai = new Date(senin)
    mulai.setDate(mulai.getDate() - i * 7)
    const selesai = new Date(mulai)
    selesai.setDate(selesai.getDate() + 7)
    const a = iso(mulai)
    const b = iso(selesai)
    const dalam = (t: string) => t >= a && t < b
    const nilai =
      nota.filter((n) => dalam(n.tanggal)).reduce((s, n) => s + (n.total || 0), 0) +
      absensi.filter((x) => dalam(x.tanggal)).reduce((s, x) => s + (x.upah || 0), 0) +
      lain.filter((l) => dalam(l.tanggal)).reduce((s, l) => s + (l.jumlah || 0), 0)
    hasil.push({ nama: `${mulai.getDate()}/${mulai.getMonth() + 1}`, nilai, mulai: a })
  }
  return hasil
}

export interface HargaBahan {
  nama: string
  satuan: string
  terakhir: number
  termurah: number
  termahal: number
  tokoTermurah: string
  tanggalTerakhir: string
  banyakBeli: number
  /** Selisih harga terakhir terhadap harga termurah yang pernah tercatat. */
  naikPersen: number
}

/** Riwayat harga tiap bahan dari seluruh rincian nota terkunci. */
export function riwayatHarga(db: BasisData): HargaBahan[] {
  const peta = new Map<
    string,
    { satuan: string; catatan: Array<{ harga: number; toko: string; tanggal: string }> }
  >()

  for (const n of notaTerkunci(db)) {
    for (const i of n.items) {
      const nama = (i.namaBahan || '').trim().toLowerCase()
      if (!nama || !(i.hargaSatuan > 0)) continue
      const isi = peta.get(nama) ?? { satuan: i.satuan, catatan: [] }
      isi.catatan.push({ harga: i.hargaSatuan, toko: n.toko || 'toko tidak tercatat', tanggal: n.tanggal })
      peta.set(nama, isi)
    }
  }

  return [...peta.entries()]
    .map(([nama, isi]) => {
      const urut = isi.catatan.slice().sort((a, b) => a.tanggal.localeCompare(b.tanggal))
      const harga = urut.map((c) => c.harga)
      const termurah = Math.min(...harga)
      const termahal = Math.max(...harga)
      const terakhir = urut.at(-1)!
      const murah = urut.find((c) => c.harga === termurah)!
      return {
        nama: nama.replace(/\b\w/g, (c) => c.toUpperCase()),
        satuan: isi.satuan,
        terakhir: terakhir.harga,
        termurah,
        termahal,
        tokoTermurah: murah.toko,
        tanggalTerakhir: terakhir.tanggal,
        banyakBeli: urut.length,
        naikPersen: termurah > 0 ? (terakhir.harga - termurah) / termurah : 0,
      }
    })
    .sort((a, b) => b.naikPersen - a.naikPersen)
}

export function upahHariItu(upahHarian: number, kehadiran: 'penuh' | 'setengah' | 'libur'): number {
  if (kehadiran === 'penuh') return upahHarian
  if (kehadiran === 'setengah') return Math.round(upahHarian / 2)
  return 0
}
