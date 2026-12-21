// Baca nota memakai AI penglihatan (vision) lewat API.
// Kunci API diisi sendiri oleh pengguna di layar Pengaturan dan hanya tersimpan
// di perangkat itu: tidak pernah ikut ke data proyek (data/db.json) di GitHub.
//
// Catatan penting: mode ini MENGIRIM foto nota ke server penyedia AI.
// Kalau foto tidak boleh keluar dari perangkat, pakai mode "Offline (di HP saja)".

import type { Satuan } from './types'
import type { HasilScan, ItemTerbaca } from './scan'

export type PenyediaAi = 'mati' | 'openai' | 'gemini' | 'anthropic'

export interface SetelanAi {
  penyedia: PenyediaAi
  model: string
  kunci: string
}

export const PENYEDIA_LABEL: Record<PenyediaAi, string> = {
  mati: 'Offline (di HP saja)',
  openai: 'OpenAI',
  gemini: 'Google Gemini',
  anthropic: 'Anthropic Claude',
}

/** Model bawaan tiap penyedia. Boleh diganti sendiri di Pengaturan. */
export const MODEL_BAWAAN: Record<PenyediaAi, string> = {
  mati: '',
  openai: 'gpt-4o-mini',
  gemini: 'gemini-2.5-flash',
  anthropic: 'claude-sonnet-5-5',
}

/** Halaman tempat mengambil kunci API, dipakai sebagai petunjuk di Pengaturan. */
export const HALAMAN_KUNCI: Record<PenyediaAi, string> = {
  mati: '',
  openai: 'https://platform.openai.com/api-keys',
  gemini: 'https://aistudio.google.com/app/apikey',
  anthropic: 'https://console.anthropic.com/settings/keys',
}

export function aiSiap(s: SetelanAi | undefined | null): s is SetelanAi {
  return !!s && s.penyedia !== 'mati' && s.kunci.trim().length > 10
}

const SATUAN_SAH: Satuan[] = [
  'm2',
  'm3',
  'm',
  'buah',
  'sak',
  'batang',
  'kg',
  'rit',
  'titik',
  'unit',
  'hari',
]

const PERINTAH = `Kamu membaca foto nota/struk belanja bahan bangunan di Indonesia.
Balas HANYA satu objek JSON, tanpa penjelasan dan tanpa pagar kode.

Bentuknya:
{
  "toko": string,            // nama toko, "" bila tidak terbaca
  "tanggal": string|null,    // "YYYY-MM-DD", null bila tidak terbaca
  "total": number,           // total yang harus dibayar, rupiah, angka saja
  "ongkosKirim": number,     // 0 bila tidak ada
  "items": [
    {
      "namaBahan": string,   // apa adanya seperti di nota
      "jumlah": number,
      "satuan": "m2"|"m3"|"m"|"buah"|"sak"|"batang"|"kg"|"rit"|"titik"|"unit"|"hari",
      "hargaSatuan": number  // harga per satuan, rupiah
    }
  ],
  "keyakinan": number        // 0..1, seberapa yakin kamu pada angka di atas
}

Aturan:
- Angka rupiah tanpa titik/koma pemisah. "1.250.000" jadi 1250000.
- Jangan masukkan baris kembalian, tunai, diskon, atau PPN sebagai item.
- Kalau nota hanya menulis total per baris, bagi dengan jumlah untuk hargaSatuan.
- Satuan di luar daftar dipetakan ke yang paling dekat; kalau ragu pakai "buah".
- Jangan menebak angka yang tidak terlihat. Lebih baik 0 atau "" daripada karangan.`

function bagianDataUrl(dataUrl: string): { mime: string; base64: string } {
  const m = dataUrl.match(/^data:([^;]+);base64,(.*)$/)
  if (!m) throw new Error('Foto tidak dalam bentuk data URL base64.')
  return { mime: m[1] ?? 'image/jpeg', base64: m[2] ?? '' }
}

function ambilJson(teks: string): unknown {
  const bersih = teks.trim().replace(/^```(?:json)?/i, '').replace(/```$/, '').trim()
  try {
    return JSON.parse(bersih)
  } catch {
    const awal = bersih.indexOf('{')
    const akhir = bersih.lastIndexOf('}')
    if (awal >= 0 && akhir > awal) return JSON.parse(bersih.slice(awal, akhir + 1))
    throw new Error('Jawaban AI bukan JSON yang bisa dibaca.')
  }
}

function angka(x: unknown): number {
  if (typeof x === 'number' && Number.isFinite(x)) return x
  if (typeof x === 'string') {
    const n = Number.parseFloat(x.replace(/[^\d.-]/g, ''))
    return Number.isFinite(n) ? n : 0
  }
  return 0
}

function teks(x: unknown): string {
  return typeof x === 'string' ? x.trim() : ''
}

function satuanSah(x: unknown): Satuan {
  const s = teks(x).toLowerCase()
  return (SATUAN_SAH as string[]).includes(s) ? (s as Satuan) : 'buah'
}

function tanggalSah(x: unknown): string | null {
  const s = teks(x)
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : null
}

/** Jawaban AI tidak pernah dipercaya mentah-mentah: semua dibersihkan dulu. */
function rapikan(mentah: unknown, jawabanMentah: string): HasilScan {
  const o = (mentah ?? {}) as Record<string, unknown>
  const daftar = Array.isArray(o['items']) ? (o['items'] as unknown[]) : []
  const items: ItemTerbaca[] = []
  for (const it of daftar.slice(0, 60)) {
    const r = (it ?? {}) as Record<string, unknown>
    const nama = teks(r['namaBahan']).slice(0, 48)
    const jumlah = angka(r['jumlah'])
    const hargaSatuan = Math.round(angka(r['hargaSatuan']))
    if (!nama || jumlah <= 0 || hargaSatuan <= 0) continue
    items.push({ namaBahan: nama, jumlah, satuan: satuanSah(r['satuan']), hargaSatuan })
  }
  const total = Math.round(angka(o['total']))
  const ongkosKirim = Math.round(angka(o['ongkosKirim']))
  let keyakinan = angka(o['keyakinan'])
  if (keyakinan > 1) keyakinan = keyakinan / 100
  if (keyakinan <= 0) keyakinan = total > 0 ? 0.6 : 0.2
  return {
    toko: teks(o['toko']).slice(0, 48),
    tanggal: tanggalSah(o['tanggal']),
    total: total > 0 ? total : 0,
    ongkosKirim: ongkosKirim > 0 ? ongkosKirim : 0,
    items,
    teksMentah: jawabanMentah,
    keyakinan: Math.min(1, Math.max(0, keyakinan)),
    sumber: 'ai',
  }
}

function pesanGagal(penyedia: PenyediaAi, status: number, badan: string): string {
  if (status === 401 || status === 403)
    return `Kunci API ${PENYEDIA_LABEL[penyedia]} ditolak. Cek lagi kuncinya di Pengaturan.`
  if (status === 404) return `Model tidak ditemukan di ${PENYEDIA_LABEL[penyedia]}. Ganti nama modelnya.`
  if (status === 429) return 'Jatah pemakaian AI sedang penuh atau habis. Coba lagi nanti.'
  if (status >= 500) return `Server ${PENYEDIA_LABEL[penyedia]} sedang bermasalah. Coba lagi nanti.`
  const potong = badan.slice(0, 200)
  return `Scan AI gagal (${status}). ${potong}`
}

async function kirim(url: string, init: RequestInit, penyedia: PenyediaAi): Promise<unknown> {
  let res: Response
  try {
    res = await fetch(url, init)
  } catch {
    return Promise.reject(new Error('Tidak bisa menghubungi server AI. Cek sambungan internet.'))
  }
  if (!res.ok) throw new Error(pesanGagal(penyedia, res.status, await res.text().catch(() => '')))
  return res.json()
}

async function viaOpenai(dataUrl: string, s: SetelanAi): Promise<string> {
  const data = (await kirim(
    'https://api.openai.com/v1/chat/completions',
    {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${s.kunci.trim()}` },
      body: JSON.stringify({
        model: s.model || MODEL_BAWAAN.openai,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'user',
            content: [
              { type: 'text', text: PERINTAH },
              { type: 'image_url', image_url: { url: dataUrl, detail: 'high' } },
            ],
          },
        ],
      }),
    },
    'openai',
  )) as { choices?: Array<{ message?: { content?: string } }> }
  return data.choices?.[0]?.message?.content ?? ''
}

async function viaGemini(dataUrl: string, s: SetelanAi): Promise<string> {
  const { mime, base64 } = bagianDataUrl(dataUrl)
  const model = s.model || MODEL_BAWAAN.gemini
  const data = (await kirim(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
    {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': s.kunci.trim() },
      body: JSON.stringify({
        contents: [
          { role: 'user', parts: [{ text: PERINTAH }, { inline_data: { mime_type: mime, data: base64 } }] },
        ],
        generationConfig: { responseMimeType: 'application/json', temperature: 0 },
      }),
    },
    'gemini',
  )) as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> }
  return data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? ''
}

async function viaAnthropic(dataUrl: string, s: SetelanAi): Promise<string> {
  const { mime, base64 } = bagianDataUrl(dataUrl)
  const data = (await kirim(
    'https://api.anthropic.com/v1/messages',
    {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': s.kunci.trim(),
        'anthropic-version': '2023-06-01',
        // Tanpa baris ini, Anthropic menolak panggilan langsung dari browser.
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify({
        model: s.model || MODEL_BAWAAN.anthropic,
        max_tokens: 2048,
        messages: [
          {
            role: 'user',
            content: [
              { type: 'image', source: { type: 'base64', media_type: mime, data: base64 } },
              { type: 'text', text: PERINTAH },
            ],
          },
        ],
      }),
    },
    'anthropic',
  )) as { content?: Array<{ type?: string; text?: string }> }
  return (data.content ?? []).filter((c) => c.type === 'text').map((c) => c.text ?? '').join('')
}

/** Baca nota lewat AI. Melempar error bila gagal, supaya pemanggil bisa jatuh ke mode offline. */
export async function bacaNotaAi(dataUrl: string, s: SetelanAi): Promise<HasilScan> {
  const jawaban =
    s.penyedia === 'openai'
      ? await viaOpenai(dataUrl, s)
      : s.penyedia === 'gemini'
        ? await viaGemini(dataUrl, s)
        : await viaAnthropic(dataUrl, s)
  if (!jawaban.trim()) throw new Error('AI tidak mengembalikan apa-apa.')
  return rapikan(ambilJson(jawaban), jawaban)
}

/** Uji kunci API dengan gambar 1x1 piksel, tanpa menghabiskan kuota besar. */
export async function ujiKunciAi(s: SetelanAi): Promise<string> {
  const titik =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='
  await bacaNotaAi(titik, s).catch((e: unknown) => {
    const pesan = e instanceof Error ? e.message : String(e)
    // Gambar kosong wajar bikin jawaban aneh; yang penting bukan ditolak servernya.
    if (/ditolak|tidak ditemukan|penuh|bermasalah|menghubungi/i.test(pesan)) throw e
  })
  return `Kunci ${PENYEDIA_LABEL[s.penyedia]} dipakai, model "${s.model || MODEL_BAWAAN[s.penyedia]}" menjawab.`
}
