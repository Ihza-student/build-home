// Isi awal saat aplikasi pertama kali dibuka: kategori dan tahap yang lazim
// pada pembangunan rumah. Semuanya boleh diubah, dihapus, atau ditambah.

import { idBaru } from './db'
import type { BasisData, Kategori, Tahap } from './types'

interface Benih {
  nama: string
  warna: string
  satuan: Tahap['satuan']
  tahap: string[]
}

const BENIH: Benih[] = [
  { nama: 'Persiapan', warna: '#8e9bb3', satuan: 'm2', tahap: ['Bersih lahan', 'Bouwplank dan ukur'] },
  { nama: 'Pondasi', warna: '#c08a5a', satuan: 'm3', tahap: ['Galian tanah', 'Pondasi batu kali', 'Sloof'] },
  { nama: 'Struktur', warna: '#7a8ca6', satuan: 'm3', tahap: ['Kolom', 'Balok dan ring', 'Plat lantai'] },
  { nama: 'Dinding', warna: '#d98f4f', satuan: 'm2', tahap: ['Pasang dinding', 'Plester dan aci'] },
  { nama: 'Atap', warna: '#5f9ea0', satuan: 'm2', tahap: ['Rangka atap', 'Penutup atap dan plafon'] },
  { nama: 'Lantai', warna: '#b48ead', satuan: 'm2', tahap: ['Urug dan cor lantai', 'Pasang keramik'] },
  { nama: 'Listrik', warna: '#e0c15a', satuan: 'titik', tahap: ['Instalasi titik listrik'] },
  { nama: 'Air', warna: '#6ba8e0', satuan: 'titik', tahap: ['Pipa air bersih dan kotor', 'Septic tank'] },
  { nama: 'Pintu dan jendela', warna: '#a3b37a', satuan: 'unit', tahap: ['Kusen', 'Daun pintu dan jendela'] },
  { nama: 'Finishing', warna: '#9b8cf0', satuan: 'm2', tahap: ['Cat dinding', 'Sanitair dan perapihan'] },
]

/** Bahan contoh per kategori, menunjukkan kategori yang fleksibel: satu kategori banyak pilihan bahan. */
const BAHAN_CONTOH: Record<string, Array<[string, Tahap['satuan']]>> = {
  Dinding: [
    ['Bata merah', 'buah'],
    ['Hebel / bata ringan', 'm3'],
    ['Batako', 'buah'],
    ['Semen', 'sak'],
    ['Pasir pasang', 'rit'],
    ['Semen instan', 'sak'],
  ],
  Pondasi: [
    ['Batu kali', 'rit'],
    ['Semen', 'sak'],
    ['Besi 10 mm', 'batang'],
    ['Pasir cor', 'rit'],
  ],
  Struktur: [
    ['Besi 12 mm', 'batang'],
    ['Kawat bendrat', 'kg'],
    ['Kayu bekisting', 'batang'],
    ['Beton ready mix', 'm3'],
  ],
  Atap: [
    ['Baja ringan', 'm2'],
    ['Genteng', 'buah'],
    ['Plafon gipsum', 'm2'],
  ],
  Lantai: [
    ['Keramik 40x40', 'm2'],
    ['Granit 60x60', 'm2'],
    ['Nat keramik', 'kg'],
  ],
  Listrik: [
    ['Kabel NYM 2x1,5', 'm'],
    ['Saklar', 'buah'],
    ['Stop kontak', 'buah'],
  ],
  Air: [
    ['Pipa PVC 3 inci', 'batang'],
    ['Pipa PVC 1/2 inci', 'batang'],
    ['Kran', 'buah'],
  ],
  Finishing: [
    ['Cat tembok', 'kg'],
    ['Plamir', 'kg'],
    ['Kloset', 'unit'],
  ],
}

export function buatDataAwal(): BasisData {
  const t = Date.now()
  const kategori: Kategori[] = []
  const tahap: Tahap[] = []
  const bahan: BasisData['bahan'] = []

  BENIH.forEach((b, i) => {
    const k: Kategori = {
      id: idBaru(),
      diubah: t,
      nama: b.nama,
      warna: b.warna,
      anggaran: 0,
      urutan: i,
    }
    kategori.push(k)
    b.tahap.forEach((namaTahap, j) => {
      tahap.push({
        id: idBaru(),
        diubah: t,
        nama: namaTahap,
        kategoriId: k.id,
        satuan: b.satuan,
        targetUkuran: 0,
        ukuranTerpasang: 0,
        urutan: i * 10 + j,
      })
    })
    for (const [nama, satuan] of BAHAN_CONTOH[b.nama] ?? []) {
      bahan.push({
        id: idBaru(),
        diubah: t,
        nama,
        kategoriId: k.id,
        satuan,
        hargaTerakhir: 0,
      })
    }
  })

  return {
    proyek: [
      {
        id: idBaru(),
        diubah: t,
        nama: 'Rumah kami',
        luasTanah: 0,
        luasBangunan: 0,
        jumlahLantai: 1,
        anggaranTotal: 0,
        tanggalMulai: new Date().toISOString().slice(0, 10),
      },
    ],
    kategori,
    bahan,
    tahap,
    pembeli: [
      { id: idBaru(), diubah: t, nama: 'Bapak', peran: 'ortu', titipanMasuk: 0 },
      { id: idBaru(), diubah: t, nama: 'Ibu', peran: 'ortu', titipanMasuk: 0 },
    ],
    nota: [],
    pekerja: [],
    absensi: [],
    lainnya: [],
  }
}
