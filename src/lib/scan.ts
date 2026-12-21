// Baca nota dari foto. Dua jalur:
//  - "ai": kirim foto ke API AI penglihatan (kunci diisi pengguna di Pengaturan).
//  - "offline": Tesseract.js di dalam browser, foto tidak keluar dari perangkat.
// Jalur AI jauh lebih teliti; jalur offline dipakai bila AI mati atau gagal.
// Hasil scan selalu ditampilkan untuk dikoreksi, tidak pernah langsung dikunci.

import type { Satuan } from './types'
import { siapkanUntukScan } from './gambar'
import { aiSiap, bacaNotaAi, type SetelanAi } from './scanAi'

export interface ItemTerbaca {
  namaBahan: string
  jumlah: number
  satuan: Satuan
  hargaSatuan: number
}

export interface HasilScan {
  toko: string
  tanggal: string | null
  total: number
  ongkosKirim: number
  items: ItemTerbaca[]
  teksMentah: string
  /** Seberapa yakin pembacaan, 0 sampai 1. Di bawah 0,6 sebaiknya dicek penuh. */
  keyakinan: number
  sumber: 'ai' | 'offline'
  /** Terisi bila jalur AI dicoba lalu gagal, dan hasil ini dari pembaca offline. */
  catatanCadangan?: string
}

export type Kemajuan = (tahap: string, rasio: number) => void

let workerPromise: Promise<import('tesseract.js').Worker> | null = null

async function ambilWorker(lapor?: Kemajuan) {
  if (!workerPromise) {
    workerPromise = (async () => {
      const { createWorker } = await import('tesseract.js')
      return createWorker(['ind', 'eng'], 1, {
        logger: (m: { status: string; progress: number }) => {
          if (m.status === 'recognizing text') lapor?.('Membaca tulisan', m.progress)
          else if (m.status.includes('loading') || m.status.includes('initializ'))
            lapor?.('Menyiapkan pembaca', m.progress)
        },
      })
    })().catch((e) => {
      workerPromise = null
      throw e
    })
  }
  return workerPromise
}

/**
 * Baca nota. Bila setelan AI terisi, foto dikirim ke penyedia AI;
 * kalau AI gagal, otomatis jatuh ke pembaca offline dan alasannya ikut dibawa.
 */
export async function bacaNota(
  dataUrl: string,
  opsi: { ai?: SetelanAi | null; lapor?: Kemajuan } = {},
): Promise<HasilScan> {
  const { ai, lapor } = opsi
  if (aiSiap(ai)) {
    lapor?.('Mengirim ke AI', 0.3)
    try {
      const hasil = await bacaNotaAi(dataUrl, ai)
      lapor?.('Selesai', 1)
      return hasil
    } catch (e) {
      const alasan = e instanceof Error ? e.message : String(e)
      lapor?.('AI gagal, pakai pembaca offline', 0.1)
      const cadangan = await bacaNotaOffline(dataUrl, lapor)
      return { ...cadangan, catatanCadangan: alasan }
    }
  }
  return bacaNotaOffline(dataUrl, lapor)
}

export async function bacaNotaOffline(dataUrl: string, lapor?: Kemajuan): Promise<HasilScan> {
  lapor?.('Menajamkan foto', 0.1)
  const siap = await siapkanUntukScan(dataUrl)
  const worker = await ambilWorker(lapor)
  const { data } = await worker.recognize(siap)
  const teks = data.text ?? ''
  const keyakinanOcr = (data.confidence ?? 0) / 100
  const urai = uraiTeksNota(teks)
  return {
    ...urai,
    ongkosKirim: 0,
    teksMentah: teks,
    keyakinan: Math.min(1, keyakinanOcr * 0.5 + urai.keyakinanUraian * 0.5),
    sumber: 'offline',
  }
}

export async function tutupPembaca(): Promise<void> {
  if (!workerPromise) return
  const w = await workerPromise.catch(() => null)
  workerPromise = null
  await w?.terminate()
}

// ---------- Penguraian teks ----------

const KATA_TOTAL = ['total', 'jumlah', 'tagihan', 'grand total', 'ttl', 'total bayar', 'net sales']
const KATA_ABAIKAN = ['kembali', 'kembalian', 'tunai', 'cash', 'bayar', 'ppn', 'pajak', 'diskon', 'disc']

const SATUAN_TEKS: Array<[RegExp, Satuan]> = [
  [/\b(m2|m²|meter persegi)\b/i, 'm2'],
  [/\b(m3|m³|kubik)\b/i, 'm3'],
  [/\b(sak|zak|sack)\b/i, 'sak'],
  [/\b(btg|batang|lonjor)\b/i, 'batang'],
  [/\b(kg|kilo)\b/i, 'kg'],
  [/\b(rit|truk|dump)\b/i, 'rit'],
  [/\b(pcs|bh|buah|biji|unit|set)\b/i, 'buah'],
  [/\b(m|mtr|meter)\b/i, 'm'],
]

function angkaDariTeks(s: string): number {
  const bersih = s.replace(/[^\d.,]/g, '')
  if (!bersih) return 0
  // Nota Indonesia umumnya 1.250.000 atau 1.250.000,00
  let t = bersih
  if (/,\d{1,2}$/.test(t)) t = t.replace(/\./g, '').replace(',', '.')
  else t = t.replace(/[.,]/g, '')
  const n = Number.parseFloat(t)
  return Number.isFinite(n) ? n : 0
}

function cariTanggal(teks: string): string | null {
  const pola = [
    /(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/, // 2026-12-21
    /(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/, // 21/12/2026
    /(\d{1,2})[-/.](\d{1,2})[-/.](\d{2})\b/, // 21-12-26
  ]
  for (const [i, p] of pola.entries()) {
    const m = teks.match(p)
    if (!m) continue
    let th: number
    let bl: number
    let tg: number
    if (i === 0) {
      th = Number(m[1])
      bl = Number(m[2])
      tg = Number(m[3])
    } else {
      tg = Number(m[1])
      bl = Number(m[2])
      th = Number(m[3])
      if (th < 100) th += 2000
    }
    if (bl < 1 || bl > 12 || tg < 1 || tg > 31) continue
    if (th < 2000 || th > 2100) continue
    const p2 = (x: number) => String(x).padStart(2, '0')
    return `${th}-${p2(bl)}-${p2(tg)}`
  }
  return null
}

function cariToko(baris: string[]): string {
  for (const b of baris.slice(0, 6)) {
    const bersih = b.trim()
    if (bersih.length < 4) continue
    const hurufSaja = bersih.replace(/[^a-z]/gi, '')
    if (hurufSaja.length < 4) continue
    if (/\d{4,}/.test(bersih)) continue // kemungkinan nomor nota atau telepon
    if (/(jl\.?|jalan|telp|no\.)/i.test(bersih)) continue
    return bersih.replace(/\s{2,}/g, ' ').slice(0, 48)
  }
  return ''
}

function cariTotal(baris: string[]): number {
  const kandidat: number[] = []
  for (const b of baris) {
    const rendah = b.toLowerCase()
    if (!KATA_TOTAL.some((k) => rendah.includes(k))) continue
    if (KATA_ABAIKAN.some((k) => rendah.startsWith(k))) continue
    const angka = b.match(/[\d][\d.,]{2,}/g)
    if (!angka?.length) continue
    const n = angkaDariTeks(angka[angka.length - 1]!)
    if (n > 0) kandidat.push(n)
  }
  if (kandidat.length) return Math.max(...kandidat)

  // Cadangan: ambil angka terbesar yang masuk akal di seluruh nota.
  const semua = baris
    .flatMap((b) => b.match(/[\d][\d.,]{3,}/g) ?? [])
    .map(angkaDariTeks)
    .filter((n) => n >= 1000 && n < 1_000_000_000)
  return semua.length ? Math.max(...semua) : 0
}

function tebakSatuan(teks: string): Satuan {
  for (const [p, s] of SATUAN_TEKS) if (p.test(teks)) return s
  return 'buah'
}

function cariItems(baris: string[]): ItemTerbaca[] {
  const items: ItemTerbaca[] = []
  for (const b of baris) {
    const rendah = b.toLowerCase()
    if (KATA_TOTAL.some((k) => rendah.includes(k))) continue
    if (KATA_ABAIKAN.some((k) => rendah.includes(k))) continue

    // Pola umum: "Semen Tiga Roda  10 x 65.000  650.000"
    const m = b.match(/^(.*?)\s+(\d+(?:[.,]\d+)?)\s*(?:x|@|\*)\s*([\d][\d.,]*)/i)
    if (m) {
      const nama = (m[1] ?? '').replace(/[^\w\s.,/-]/g, '').trim()
      const jumlah = Number.parseFloat((m[2] ?? '0').replace(',', '.'))
      const harga = angkaDariTeks(m[3] ?? '')
      if (nama.length >= 3 && jumlah > 0 && harga > 0) {
        items.push({ namaBahan: nama.slice(0, 48), jumlah, satuan: tebakSatuan(b), hargaSatuan: harga })
        continue
      }
    }

    // Pola cadangan: "Pasir 2 rit 1.400.000"
    const m2 = b.match(/^(.*?)\s+(\d+(?:[.,]\d+)?)\s*(sak|zak|btg|batang|pcs|bh|buah|kg|rit|m2|m3|m)\b.*?([\d][\d.,]{3,})\s*$/i)
    if (m2) {
      const nama = (m2[1] ?? '').trim()
      const jumlah = Number.parseFloat((m2[2] ?? '0').replace(',', '.'))
      const totalBaris = angkaDariTeks(m2[4] ?? '')
      if (nama.length >= 3 && jumlah > 0 && totalBaris > 0) {
        items.push({
          namaBahan: nama.slice(0, 48),
          jumlah,
          satuan: tebakSatuan(m2[3] ?? ''),
          hargaSatuan: Math.round(totalBaris / jumlah),
        })
      }
    }
  }
  return items.slice(0, 40)
}

export function uraiTeksNota(teks: string): {
  toko: string
  tanggal: string | null
  total: number
  items: ItemTerbaca[]
  keyakinanUraian: number
} {
  const baris = teks
    .split(/\r?\n/)
    .map((b) => b.replace(/\s+/g, ' ').trim())
    .filter(Boolean)

  const toko = cariToko(baris)
  const tanggal = cariTanggal(teks)
  const total = cariTotal(baris)
  const items = cariItems(baris)

  // Keyakinan naik bila bagian penting ketemu, dan bila rincian mendekati total.
  let skor = 0
  if (toko) skor += 0.2
  if (tanggal) skor += 0.2
  if (total > 0) skor += 0.3
  if (items.length) skor += 0.15
  const jumlahItem = items.reduce((s, i) => s + i.jumlah * i.hargaSatuan, 0)
  if (total > 0 && jumlahItem > 0 && Math.abs(jumlahItem - total) / total < 0.1) skor += 0.15

  return { toko, tanggal, total, items, keyakinanUraian: Math.min(1, skor) }
}
