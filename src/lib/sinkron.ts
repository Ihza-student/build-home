// Sinkron ke repo GitHub privat sebagai pusat data.
// Pola: tarik -> gabung per catatan -> dorong. Tidak pernah menimpa membabi buta.
// Nota yang sudah dikunci diperlakukan khusus: tidak boleh ditimpa oleh versi lain.

import type { BasisData, Foto, NamaTabel, Nota, Pengaturan } from './types'
import { TABEL } from './types'
import { muatSemua, semuaFoto, simpanFoto, tulisSemua } from './db'

const BERKAS_DATA = 'data/db.json'
const FOLDER_FOTO = 'data/foto'

export interface HasilSinkron {
  ditarik: number
  didorong: number
  fotoDidorong: number
  pesan: string
}

interface Isi {
  content: string
  sha: string
}

function kepala(token: string) {
  return {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  }
}

function periksa(p: Pengaturan): string | null {
  if (!p.token) return 'Kunci akses GitHub belum diisi di Pengaturan.'
  if (!/^[\w.-]+\/[\w.-]+$/.test(p.repo)) return 'Nama repo harus berbentuk pengguna/nama-repo.'
  return null
}

const keB64 = (teks: string) => {
  const byte = new TextEncoder().encode(teks)
  let biner = ''
  for (const b of byte) biner += String.fromCharCode(b)
  return btoa(biner)
}

const dariB64 = (b64: string) => {
  const biner = atob(b64.replace(/\s/g, ''))
  const byte = Uint8Array.from(biner, (c) => c.charCodeAt(0))
  return new TextDecoder().decode(byte)
}

async function ambilBerkas(p: Pengaturan, jalur: string): Promise<Isi | null> {
  const url = `https://api.github.com/repos/${p.repo}/contents/${jalur}?ref=${encodeURIComponent(p.cabang)}`
  const res = await fetch(url, { headers: kepala(p.token) })
  if (res.status === 404) return null
  if (!res.ok) throw new Error(await pesanGagal(res))
  const json = (await res.json()) as { content?: string; sha: string }
  return { content: json.content ? dariB64(json.content) : '', sha: json.sha }
}

/** Khusus foto: base64 diambil apa adanya, tidak boleh didekode sebagai teks (nanti rusak). */
async function ambilBase64(p: Pengaturan, jalur: string): Promise<string | null> {
  const url = `https://api.github.com/repos/${p.repo}/contents/${jalur}?ref=${encodeURIComponent(p.cabang)}`
  const res = await fetch(url, { headers: kepala(p.token) })
  if (res.status === 404) return null
  if (!res.ok) throw new Error(await pesanGagal(res))
  const json = (await res.json()) as { content?: string }
  return (json.content ?? '').replace(/\s/g, '')
}

async function tulisBerkas(
  p: Pengaturan,
  jalur: string,
  isiTeks: string,
  sha: string | undefined,
  pesan: string,
): Promise<void> {
  const url = `https://api.github.com/repos/${p.repo}/contents/${jalur}`
  const res = await fetch(url, {
    method: 'PUT',
    headers: { ...kepala(p.token), 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message: pesan,
      content: keB64(isiTeks),
      branch: p.cabang,
      ...(sha ? { sha } : {}),
    }),
  })
  if (!res.ok) throw new Error(await pesanGagal(res))
}

async function pesanGagal(res: Response): Promise<string> {
  let detail = ''
  try {
    const j = (await res.json()) as { message?: string }
    detail = j.message ?? ''
  } catch {
    detail = res.statusText
  }
  if (res.status === 401) return 'Kunci akses GitHub ditolak. Cek lagi tokennya di Pengaturan.'
  if (res.status === 403) return 'Akses ditolak. Token belum punya izin tulis ke repo ini.'
  if (res.status === 404) return 'Repo atau cabang tidak ditemukan. Cek nama repo dan cabang.'
  if (res.status === 409) return 'Ada perubahan lebih baru di GitHub. Coba sinkron sekali lagi.'
  return `Gagal menghubungi GitHub (${res.status}). ${detail}`
}

/** Gabung dua daftar per id: yang waktu ubahnya lebih baru menang. */
function gabungTabel<T extends { id: string; diubah: number }>(lokal: T[], jauh: T[]): T[] {
  const peta = new Map<string, T>()
  for (const b of jauh) peta.set(b.id, b)
  for (const b of lokal) {
    const ada = peta.get(b.id)
    if (!ada || b.diubah >= ada.diubah) peta.set(b.id, b)
  }
  return [...peta.values()]
}

/** Nota terkunci bersifat final: versi terkunci selalu menang atas versi draf. */
function gabungNota(lokal: Nota[], jauh: Nota[]): Nota[] {
  const peta = new Map<string, Nota>()
  for (const n of [...jauh, ...lokal]) {
    const ada = peta.get(n.id)
    if (!ada) {
      peta.set(n.id, n)
      continue
    }
    if (ada.status === 'terkunci' && n.status !== 'terkunci') continue
    if (n.status === 'terkunci' && ada.status !== 'terkunci') {
      peta.set(n.id, n)
      continue
    }
    if (n.diubah >= ada.diubah) peta.set(n.id, n)
  }
  return [...peta.values()]
}

export function gabungData(lokal: BasisData, jauh: BasisData): BasisData {
  const hasil = {} as BasisData
  for (const t of TABEL) {
    if (t === 'nota') {
      hasil.nota = gabungNota(lokal.nota ?? [], jauh.nota ?? [])
      continue
    }
    const kiri = (lokal[t] ?? []) as Array<{ id: string; diubah: number }>
    const kanan = (jauh[t] ?? []) as Array<{ id: string; diubah: number }>
    ;(hasil as Record<NamaTabel, unknown>)[t] = gabungTabel(kiri, kanan)
  }
  return hasil
}

function hitungBaris(d: BasisData): number {
  return TABEL.reduce((s, t) => s + (d[t]?.length ?? 0), 0)
}

export async function sinkron(p: Pengaturan, lapor?: (pesan: string) => void): Promise<HasilSinkron> {
  const salah = periksa(p)
  if (salah) throw new Error(salah)
  if (!navigator.onLine) throw new Error('Belum ada internet. Data tetap aman di perangkat ini.')

  lapor?.('Menarik data dari GitHub')
  const berkas = await ambilBerkas(p, BERKAS_DATA)
  let jauh: BasisData = {
    proyek: [], kategori: [], bahan: [], tahap: [], pembeli: [],
    nota: [], pekerja: [], absensi: [], lainnya: [],
  }
  if (berkas?.content) {
    try {
      jauh = { ...jauh, ...(JSON.parse(berkas.content) as Partial<BasisData>) }
    } catch {
      throw new Error('Berkas data di GitHub rusak atau bukan JSON. Perbaiki dulu sebelum sinkron.')
    }
  }

  const lokal = await muatSemua()
  const gabung = gabungData(lokal, jauh)

  lapor?.('Menyimpan hasil gabungan di perangkat')
  await tulisSemua(gabung)

  lapor?.('Mengirim foto nota')
  const fotoDidorong = await dorongFoto(p, gabung)

  lapor?.('Mengirim data ke GitHub')
  const isiBaru = JSON.stringify(gabung, null, 2)
  if (!berkas || berkas.content.trim() !== isiBaru.trim()) {
    await tulisBerkas(
      p,
      BERKAS_DATA,
      isiBaru,
      berkas?.sha,
      `Sinkron Build Home ${new Date().toISOString().slice(0, 16).replace('T', ' ')}`,
    )
  }

  return {
    ditarik: hitungBaris(jauh),
    didorong: hitungBaris(gabung),
    fotoDidorong,
    pesan: `Selesai. ${hitungBaris(gabung)} catatan tersimpan di GitHub.`,
  }
}

/** Foto diunggah satu per satu, hanya yang belum ada di repo. */
async function dorongFoto(p: Pengaturan, data: BasisData): Promise<number> {
  const dipakai = new Set(data.nota.map((n) => n.fotoId).filter(Boolean) as string[])
  if (!dipakai.size) return 0
  const lokal = (await semuaFoto()).filter((f) => dipakai.has(f.id))
  let terkirim = 0
  for (const f of lokal) {
    const jalur = `${FOLDER_FOTO}/${f.id}.jpg`
    const ada = await ambilBase64(p, jalur).catch(() => null)
    if (ada) continue
    const b64 = f.data.split(',')[1] ?? ''
    if (!b64) continue
    const res = await fetch(`https://api.github.com/repos/${p.repo}/contents/${jalur}`, {
      method: 'PUT',
      headers: { ...kepala(p.token), 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: `Foto nota ${f.id}`, content: b64, branch: p.cabang }),
    })
    if (res.ok) terkirim += 1
  }
  return terkirim
}

/** Ambil foto yang ada di GitHub tapi belum ada di perangkat ini. */
export async function tarikFotoHilang(p: Pengaturan, data: BasisData): Promise<number> {
  const adaLokal = new Set((await semuaFoto()).map((f) => f.id))
  const perlu = [...new Set(data.nota.map((n) => n.fotoId).filter(Boolean) as string[])].filter(
    (id) => !adaLokal.has(id),
  )
  let diambil = 0
  for (const id of perlu) {
    const b64 = await ambilBase64(p, `${FOLDER_FOTO}/${id}.jpg`).catch(() => null)
    if (!b64) continue
    const foto: Foto = {
      id,
      diubah: Date.now(),
      data: `data:image/jpeg;base64,${b64}`,
      lebar: 0,
      tinggi: 0,
    }
    await simpanFoto(foto)
    diambil += 1
  }
  return diambil
}

/** Uji cepat dari layar Pengaturan, supaya salah token ketahuan sebelum data dikirim. */
export async function ujiSambungan(p: Pengaturan): Promise<string> {
  const salah = periksa(p)
  if (salah) throw new Error(salah)
  const res = await fetch(`https://api.github.com/repos/${p.repo}`, { headers: kepala(p.token) })
  if (!res.ok) throw new Error(await pesanGagal(res))
  const json = (await res.json()) as { full_name: string; private: boolean; permissions?: { push?: boolean } }
  if (!json.permissions?.push) throw new Error('Token hanya bisa membaca. Perlu izin tulis (Contents: read and write).')
  const catatan = json.private ? 'repo privat' : 'PERHATIAN: repo ini publik, sebaiknya dijadikan privat'
  return `Tersambung ke ${json.full_name} (${catatan}).`
}
