// Bentuk data Build Home.
// Aturan: tiap catatan punya id, waktu ubah, dan penanda hapus,
// supaya sinkron antar perangkat bisa menggabungkan tanpa menimpa.

export type ID = string

export interface Base {
  id: ID
  /** Waktu ubah terakhir, milidetik epoch. Dipakai saat sinkron. */
  diubah: number
  /** Penanda hapus lunak. Catatan tidak benar-benar dibuang supaya sinkron tetap konsisten. */
  dihapus?: boolean
}

/** Satuan ukur yang dipakai untuk bahan dan target pekerjaan. */
export type Satuan =
  | 'm2'
  | 'm3'
  | 'm'
  | 'buah'
  | 'sak'
  | 'batang'
  | 'kg'
  | 'rit'
  | 'titik'
  | 'unit'
  | 'hari'

export const SATUAN_LABEL: Record<Satuan, string> = {
  m2: 'm²',
  m3: 'm³',
  m: 'meter',
  buah: 'buah',
  sak: 'sak',
  batang: 'batang',
  kg: 'kg',
  rit: 'rit',
  titik: 'titik',
  unit: 'unit',
  hari: 'hari',
}

export interface Proyek extends Base {
  nama: string
  luasTanah: number
  luasBangunan: number
  jumlahLantai: number
  anggaranTotal: number
  tanggalMulai: string // YYYY-MM-DD
  targetSelesai?: string
}

/** Kategori bebas buatan pengguna, misalnya "Dinding" berisi bata, hebel, bata ringan. */
export interface Kategori extends Base {
  nama: string
  warna: string
  anggaran: number
  urutan: number
}

export interface Bahan extends Base {
  nama: string
  kategoriId: ID
  satuan: Satuan
  hargaTerakhir: number
  /** Kata kunci tambahan supaya scan nota bisa mencocokkan tulisan toko. */
  aliasScan?: string[]
}

/** Tahap pekerjaan dengan target ukuran. Progress dihitung dari ukuran, bukan ditebak. */
export interface Tahap extends Base {
  nama: string
  kategoriId: ID
  satuan: Satuan
  targetUkuran: number
  ukuranTerpasang: number
  urutan: number
  catatan?: string
}

/** Pembeli: siapa yang belanja. Nama panggilan saja, tanpa data pribadi. */
export interface Pembeli extends Base {
  nama: string
  peran: 'ortu' | 'anak' | 'tukang' | 'lainnya'
  /** Uang titipan yang diserahkan ke orang ini. */
  titipanMasuk: number
}

export interface NotaItem {
  id: ID
  bahanId?: ID
  /** Nama bebas bila bahan belum terdaftar. Bisa diangkat jadi bahan baru kapan saja. */
  namaBahan: string
  jumlah: number
  satuan: Satuan
  hargaSatuan: number
}

export type StatusNota = 'draf' | 'terkunci'

export interface Nota extends Base {
  tanggal: string // YYYY-MM-DD
  toko: string
  kategoriId: ID
  tahapId?: ID
  pembeliId?: ID
  items: NotaItem[]
  /** Total yang dipakai untuk keuangan. Boleh beda dari jumlah rincian (ongkos kirim, diskon). */
  total: number
  ongkosKirim: number
  catatan?: string
  fotoId?: ID
  status: StatusNota
  /** Terisi bila nota ini adalah koreksi dari nota yang sudah dikunci. */
  koreksiDariId?: ID
  /** Hasil mentah scan, disimpan untuk penelusuran bila angka dicurigai salah. */
  hasilScan?: string
}

export interface Pekerja extends Base {
  nama: string
  peran: string // tukang, kenek, mandor, ditulis bebas
  upahHarian: number
  aktif: boolean
}

export type Kehadiran = 'penuh' | 'setengah' | 'libur'

export interface Absensi extends Base {
  pekerjaId: ID
  tanggal: string // YYYY-MM-DD
  kehadiran: Kehadiran
  /** Upah hari itu. Dihitung dari upah harian, tapi boleh ditimpa (lembur, borongan). */
  upah: number
  dibayar: boolean
  catatan?: string
}

/** Pengeluaran di luar nota dan upah: sewa alat, izin, konsumsi. */
export interface Lainnya extends Base {
  tanggal: string
  keterangan: string
  kategoriId?: ID
  jumlah: number
  pembeliId?: ID
}

/** Foto nota disimpan terpisah supaya daftar nota tetap ringan. */
export interface Foto {
  id: ID
  diubah: number
  /** JPEG terkompres sebagai data URL. */
  data: string
  lebar: number
  tinggi: number
}

export interface Pengaturan {
  id: 'pengaturan'
  diubah: number
  peran: 'admin' | 'pencatat'
  /** Repo GitHub tujuan sinkron, bentuk "pengguna/nama-repo". */
  repo: string
  cabang: string
  /** Token GitHub. Disimpan hanya di perangkat ini, tidak pernah ikut ke data proyek. */
  token: string
  sinkronTerakhir?: number
  kurangiGerak: boolean
  /** Penyedia AI untuk scan nota. 'mati' berarti pakai pembaca offline di perangkat. */
  aiPenyedia: 'mati' | 'openai' | 'gemini' | 'anthropic'
  aiModel: string
  /** Kunci API AI. Sama seperti token GitHub: hanya di perangkat ini, tidak ikut ke data proyek. */
  aiKunci: string
}

/** Kolom yang tidak pernah ikut tersimpan ke data proyek di GitHub. */
export const RAHASIA_PERANGKAT = ['token', 'aiKunci'] as const

export interface BasisData {
  proyek: Proyek[]
  kategori: Kategori[]
  bahan: Bahan[]
  tahap: Tahap[]
  pembeli: Pembeli[]
  nota: Nota[]
  pekerja: Pekerja[]
  absensi: Absensi[]
  lainnya: Lainnya[]
}

export type NamaTabel = keyof BasisData

export const TABEL: NamaTabel[] = [
  'proyek',
  'kategori',
  'bahan',
  'tahap',
  'pembeli',
  'nota',
  'pekerja',
  'absensi',
  'lainnya',
]
