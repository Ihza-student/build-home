// Perkiraan kebutuhan bahan dan tenaga dari ukuran pekerjaan.
//
// Angka koefisien di bawah ini memakai kebiasaan lapangan di Indonesia
// (mendekati SNI analisa harga satuan). Hasilnya PERKIRAAN KASAR untuk
// belanja, bukan pengganti hitungan RAB oleh ahli. Selalu lebihkan sedikit
// untuk bahan yang gampang pecah atau terbuang.

import type { Satuan } from './types'

export interface ButirKebutuhan {
  nama: string
  /** Kebutuhan per satu satuan kerja, misalnya per m² dinding. */
  per: number
  satuan: Satuan
  /** Kata kunci untuk mencocokkan dengan bahan yang sudah pernah dibeli. */
  cocok: string[]
}

export interface ResepPekerjaan {
  id: string
  nama: string
  satuanKerja: Satuan
  keterangan: string
  bahan: ButirKebutuhan[]
  /** Hari kerja tukang per satu satuan kerja. */
  tukangPer: number
  kenekPer: number
}

export const RESEP: ResepPekerjaan[] = [
  {
    id: 'dinding-bata',
    nama: 'Dinding bata merah',
    satuanKerja: 'm2',
    keterangan: 'Pasangan setengah bata, adukan 1 semen : 5 pasir.',
    bahan: [
      { nama: 'Bata merah', per: 70, satuan: 'buah', cocok: ['bata merah', 'bata'] },
      { nama: 'Semen 50 kg', per: 0.23, satuan: 'sak', cocok: ['semen'] },
      { nama: 'Pasir pasang', per: 0.043, satuan: 'm3', cocok: ['pasir'] },
    ],
    tukangPer: 0.3,
    kenekPer: 0.15,
  },
  {
    id: 'dinding-hebel',
    nama: 'Dinding bata ringan (hebel)',
    satuanKerja: 'm2',
    keterangan: 'Blok 60x20x10 cm dengan semen instan.',
    bahan: [
      { nama: 'Bata ringan 60x20x10', per: 8.4, satuan: 'buah', cocok: ['hebel', 'bata ringan', 'celcon'] },
      { nama: 'Semen instan 40 kg', per: 0.12, satuan: 'sak', cocok: ['semen instan', 'mortar', 'perekat'] },
    ],
    tukangPer: 0.2,
    kenekPer: 0.1,
  },
  {
    id: 'plester',
    nama: 'Plesteran dinding',
    satuanKerja: 'm2',
    keterangan: 'Tebal 1,5 cm, adukan 1 semen : 4 pasir. Hitung dua sisi bila dua-duanya diplester.',
    bahan: [
      { nama: 'Semen 50 kg', per: 0.13, satuan: 'sak', cocok: ['semen'] },
      { nama: 'Pasir ayak', per: 0.024, satuan: 'm3', cocok: ['pasir'] },
    ],
    tukangPer: 0.2,
    kenekPer: 0.1,
  },
  {
    id: 'acian',
    nama: 'Acian dinding',
    satuanKerja: 'm2',
    keterangan: 'Lapisan halus penutup plesteran.',
    bahan: [{ nama: 'Semen 50 kg', per: 0.065, satuan: 'sak', cocok: ['semen'] }],
    tukangPer: 0.15,
    kenekPer: 0.07,
  },
  {
    id: 'cor-beton',
    nama: 'Cor beton (sloof, kolom, balok)',
    satuanKerja: 'm3',
    keterangan: 'Mutu sekitar K-225, campur manual 1 : 2 : 3.',
    bahan: [
      { nama: 'Semen 50 kg', per: 7, satuan: 'sak', cocok: ['semen'] },
      { nama: 'Pasir beton', per: 0.54, satuan: 'm3', cocok: ['pasir'] },
      { nama: 'Kerikil / split', per: 0.82, satuan: 'm3', cocok: ['split', 'kerikil', 'koral'] },
    ],
    tukangPer: 1.65,
    kenekPer: 3.3,
  },
  {
    id: 'pondasi-batu',
    nama: 'Pondasi batu kali',
    satuanKerja: 'm3',
    keterangan: 'Adukan 1 semen : 4 pasir.',
    bahan: [
      { nama: 'Batu kali', per: 1.2, satuan: 'm3', cocok: ['batu kali', 'batu belah'] },
      { nama: 'Semen 50 kg', per: 3.9, satuan: 'sak', cocok: ['semen'] },
      { nama: 'Pasir pasang', per: 0.54, satuan: 'm3', cocok: ['pasir'] },
    ],
    tukangPer: 0.75,
    kenekPer: 1.5,
  },
  {
    id: 'keramik',
    nama: 'Pasang keramik lantai',
    satuanKerja: 'm2',
    keterangan: 'Sudah termasuk kelebihan 5% untuk potongan.',
    bahan: [
      { nama: 'Keramik', per: 1.05, satuan: 'm2', cocok: ['keramik', 'granit', 'ubin'] },
      { nama: 'Semen 50 kg', per: 0.2, satuan: 'sak', cocok: ['semen'] },
      { nama: 'Pasir ayak', per: 0.045, satuan: 'm3', cocok: ['pasir'] },
      { nama: 'Nat keramik', per: 0.15, satuan: 'kg', cocok: ['nat', 'grout'] },
    ],
    tukangPer: 0.35,
    kenekPer: 0.17,
  },
  {
    id: 'atap-baja',
    nama: 'Rangka atap baja ringan',
    satuanKerja: 'm2',
    keterangan: 'Diukur dari luas bidang miring atap.',
    bahan: [
      { nama: 'Baja ringan', per: 4.2, satuan: 'kg', cocok: ['baja ringan', 'kanal c', 'reng'] },
      { nama: 'Sekrup atap', per: 14, satuan: 'buah', cocok: ['sekrup', 'baut'] },
    ],
    tukangPer: 0.2,
    kenekPer: 0.1,
  },
  {
    id: 'genteng',
    nama: 'Pasang genteng',
    satuanKerja: 'm2',
    keterangan: 'Genteng beton atau keramik ukuran biasa.',
    bahan: [{ nama: 'Genteng', per: 14, satuan: 'buah', cocok: ['genteng'] }],
    tukangPer: 0.12,
    kenekPer: 0.06,
  },
  {
    id: 'cat',
    nama: 'Cat tembok',
    satuanKerja: 'm2',
    keterangan: 'Dua lapis cat di atas acian yang sudah kering.',
    bahan: [
      { nama: 'Cat tembok', per: 0.22, satuan: 'kg', cocok: ['cat'] },
      { nama: 'Plamir / dempul', per: 0.1, satuan: 'kg', cocok: ['plamir', 'dempul', 'wall filler'] },
    ],
    tukangPer: 0.1,
    kenekPer: 0.05,
  },
]

export interface HasilButir extends ButirKebutuhan {
  jumlah: number
  harga: number
  biaya: number
  /** Harga diambil dari pembelian sebelumnya, bukan tebakan aplikasi. */
  adaHarga: boolean
}

export interface HasilEstimasi {
  butir: HasilButir[]
  biayaBahan: number
  hariTukang: number
  hariKenek: number
  biayaUpah: number
  total: number
}

/**
 * Menghitung kebutuhan dari volume pekerjaan.
 * Harga diambil dari daftar harga yang sudah pernah tercatat di nota,
 * jadi semakin sering nota dicatat, perkiraan ini semakin dekat kenyataan.
 */
export function hitungEstimasi(
  resep: ResepPekerjaan,
  volume: number,
  hargaDikenal: Array<{ nama: string; harga: number }>,
  upahTukang: number,
  upahKenek: number,
  lebihPersen = 5,
): HasilEstimasi {
  const lebih = 1 + Math.max(0, lebihPersen) / 100

  const butir: HasilButir[] = resep.bahan.map((b) => {
    const jumlah = b.per * Math.max(0, volume) * lebih
    const ketemu = hargaDikenal.find((h) => {
      const n = h.nama.toLowerCase()
      return b.cocok.some((c) => n.includes(c))
    })
    const harga = ketemu?.harga ?? 0
    return {
      ...b,
      jumlah,
      harga,
      adaHarga: Boolean(ketemu),
      biaya: jumlah * harga,
    }
  })

  const biayaBahan = butir.reduce((s, b) => s + b.biaya, 0)
  const hariTukang = resep.tukangPer * Math.max(0, volume)
  const hariKenek = resep.kenekPer * Math.max(0, volume)
  const biayaUpah = hariTukang * upahTukang + hariKenek * upahKenek

  return { butir, biayaBahan, hariTukang, hariKenek, biayaUpah, total: biayaBahan + biayaUpah }
}
