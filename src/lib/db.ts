// Penyimpanan di perangkat memakai IndexedDB, tanpa paket tambahan.
// Semua tulis masuk ke sini dulu, jadi aplikasi tetap jalan tanpa internet.

import type { BasisData, Foto, NamaTabel, Pengaturan } from './types'
import { TABEL } from './types'

const NAMA_DB = 'build-home'
const VERSI = 1
const TOKO_FOTO = 'foto'
const TOKO_SETELAN = 'setelan'

let koneksi: Promise<IDBDatabase> | null = null

function buka(): Promise<IDBDatabase> {
  if (koneksi) return koneksi
  koneksi = new Promise((resolve, reject) => {
    const req = indexedDB.open(NAMA_DB, VERSI)
    req.onupgradeneeded = () => {
      const db = req.result
      for (const t of TABEL) {
        if (!db.objectStoreNames.contains(t)) db.createObjectStore(t, { keyPath: 'id' })
      }
      if (!db.objectStoreNames.contains(TOKO_FOTO)) db.createObjectStore(TOKO_FOTO, { keyPath: 'id' })
      if (!db.objectStoreNames.contains(TOKO_SETELAN)) db.createObjectStore(TOKO_SETELAN, { keyPath: 'id' })
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
  return koneksi
}

function selesai(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
    tx.onabort = () => reject(tx.error)
  })
}

function hasil<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

export function idBaru(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

/** Baca seluruh isi basis data ke memori. Ukuran data proyek rumah masih kecil, jadi aman. */
export async function muatSemua(): Promise<BasisData> {
  const db = await buka()
  const tx = db.transaction(TABEL, 'readonly')
  const entri = await Promise.all(
    TABEL.map(async (t) => [t, await hasil(tx.objectStore(t).getAll())] as const),
  )
  await selesai(tx)
  const data = Object.fromEntries(entri) as unknown as BasisData
  const wadah = data as unknown as Record<string, unknown[]>
  for (const t of TABEL) if (!wadah[t]) wadah[t] = []
  return data
}

export async function simpanBaris<T extends NamaTabel>(
  tabel: T,
  baris: BasisData[T][number],
): Promise<void> {
  const db = await buka()
  const tx = db.transaction(tabel, 'readwrite')
  tx.objectStore(tabel).put(baris)
  await selesai(tx)
}

export async function simpanBanyak<T extends NamaTabel>(
  tabel: T,
  baris: BasisData[T],
): Promise<void> {
  if (!baris.length) return
  const db = await buka()
  const tx = db.transaction(tabel, 'readwrite')
  const store = tx.objectStore(tabel)
  for (const b of baris) store.put(b)
  await selesai(tx)
}

/** Hapus lunak: baris ditandai dihapus, bukan dibuang, supaya sinkron tetap cocok. */
export async function hapusBaris<T extends NamaTabel>(tabel: T, id: string): Promise<void> {
  const db = await buka()
  const tx = db.transaction(tabel, 'readwrite')
  const store = tx.objectStore(tabel)
  const lama = await hasil<BasisData[T][number] | undefined>(store.get(id))
  if (lama) store.put({ ...lama, dihapus: true, diubah: Date.now() })
  await selesai(tx)
}

export async function simpanFoto(foto: Foto): Promise<void> {
  const db = await buka()
  const tx = db.transaction(TOKO_FOTO, 'readwrite')
  tx.objectStore(TOKO_FOTO).put(foto)
  await selesai(tx)
}

export async function ambilFoto(id: string): Promise<Foto | undefined> {
  const db = await buka()
  const tx = db.transaction(TOKO_FOTO, 'readonly')
  const f = await hasil<Foto | undefined>(tx.objectStore(TOKO_FOTO).get(id))
  await selesai(tx)
  return f
}

export async function semuaFoto(): Promise<Foto[]> {
  const db = await buka()
  const tx = db.transaction(TOKO_FOTO, 'readonly')
  const f = await hasil<Foto[]>(tx.objectStore(TOKO_FOTO).getAll())
  await selesai(tx)
  return f
}

export const PENGATURAN_AWAL: Pengaturan = {
  id: 'pengaturan',
  diubah: 0,
  peran: 'admin',
  repo: '',
  cabang: 'main',
  token: '',
  kurangiGerak: false,
  aiPenyedia: 'mati',
  aiModel: '',
  aiKunci: '',
}

export async function muatPengaturan(): Promise<Pengaturan> {
  const db = await buka()
  const tx = db.transaction(TOKO_SETELAN, 'readonly')
  const p = await hasil<Pengaturan | undefined>(tx.objectStore(TOKO_SETELAN).get('pengaturan'))
  await selesai(tx)
  return { ...PENGATURAN_AWAL, ...(p ?? {}) }
}

export async function simpanPengaturan(p: Pengaturan): Promise<void> {
  const db = await buka()
  const tx = db.transaction(TOKO_SETELAN, 'readwrite')
  tx.objectStore(TOKO_SETELAN).put({ ...p, diubah: Date.now() })
  await selesai(tx)
}

/** Dipakai saat sinkron menarik data dari GitHub: tulis seluruh hasil gabungan. */
export async function tulisSemua(data: BasisData): Promise<void> {
  const db = await buka()
  const tx = db.transaction(TABEL, 'readwrite')
  for (const t of TABEL) {
    const store = tx.objectStore(t)
    for (const baris of data[t] as { id: string }[]) store.put(baris)
  }
  await selesai(tx)
}
