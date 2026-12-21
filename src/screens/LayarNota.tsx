// Daftar nota. Perannya: menemukan satu nota dengan cepat dan melihat
// mana yang belum dikunci. Tombol foto nota ada di menu bawah, bukan di sini.

import { useMemo, useState } from 'react'
import { useToko } from '../state/toko'
import { FormNota } from './FormNota'
import { Kartu, Kosong, Lencana } from '../components/dasar'
import { IkonCari, IkonNota, IkonTambah } from '../components/ikon'
import { tanggalRamah, uang, uangPendek } from '../lib/format'
import { hidup } from '../lib/hitung'
import type { ID } from '../lib/types'

export function LayarNota() {
  const { db } = useToko()
  const [buka, setBuka] = useState(false)
  const [scanLangsung, setScanLangsung] = useState(false)
  const [pilih, setPilih] = useState<ID | undefined>(undefined)
  const [cari, setCari] = useState('')
  const [saringKategori, setSaringKategori] = useState<string>('semua')
  const [saringStatus, setSaringStatus] = useState<'semua' | 'draf' | 'terkunci'>('semua')

  const kategori = hidup(db.kategori).sort((a, b) => a.urutan - b.urutan)
  const petaKategori = useMemo(() => new Map(kategori.map((k) => [k.id, k])), [kategori])
  const petaPembeli = useMemo(() => new Map(hidup(db.pembeli).map((p) => [p.id, p])), [db.pembeli])

  const daftar = useMemo(() => {
    const kata = cari.trim().toLowerCase()
    return hidup(db.nota)
      .filter((n) => saringKategori === 'semua' || n.kategoriId === saringKategori)
      .filter((n) => saringStatus === 'semua' || n.status === saringStatus)
      .filter((n) => {
        if (!kata) return true
        const isi = [n.toko, n.catatan ?? '', ...n.items.map((i) => i.namaBahan)].join(' ').toLowerCase()
        return isi.includes(kata)
      })
      .sort((a, b) => (a.tanggal === b.tanggal ? b.diubah - a.diubah : b.tanggal.localeCompare(a.tanggal)))
  }, [db.nota, saringKategori, saringStatus, cari])

  const totalTampil = daftar
    .filter((n) => n.status === 'terkunci')
    .reduce((s, n) => s + n.total, 0)
  const banyakDraf = daftar.filter((n) => n.status === 'draf').length

  const bukaBaru = (langsung: boolean) => {
    setPilih(undefined)
    setScanLangsung(langsung)
    setBuka(true)
  }

  return (
    <>
      <header className="kepala-layar">
        <div>
          <h1>Nota</h1>
          <p className="sub">
            {daftar.length} nota &middot; {uang(totalTampil)} terkunci
          </p>
        </div>
        <button className="tombol tombol-utama hanya-lebar" onClick={() => bukaBaru(false)}>
          <IkonTambah />
          Nota baru
        </button>
      </header>

      {/* Saringan di satu tempat: cari, kategori, lalu status. */}
      <Kartu className="rapat">
        <div className="tumpuk" style={{ gap: 'var(--sela-1)' }}>
          <div className="baris" style={{ flexWrap: 'wrap', gap: 'var(--sela-1)' }}>
            <div className="cari">
              <IkonCari />
              <input
                value={cari}
                placeholder="Cari toko atau bahan"
                aria-label="Cari nota"
                onChange={(e) => setCari(e.target.value)}
              />
            </div>
            <select
              aria-label="Saring kategori"
              value={saringKategori}
              onChange={(e) => setSaringKategori(e.target.value)}
              style={{ maxWidth: 200, minHeight: 42, width: 'auto' }}
            >
              <option value="semua">Semua kategori</option>
              {kategori.map((k) => (
                <option key={k.id} value={k.id}>
                  {k.nama}
                </option>
              ))}
            </select>
          </div>

          <div className="pil-bungkus" role="group" aria-label="Saring status">
            {(['semua', 'terkunci', 'draf'] as const).map((s) => (
              <button key={s} className="pil" aria-pressed={saringStatus === s} onClick={() => setSaringStatus(s)}>
                {s === 'semua' ? 'Semua' : s === 'terkunci' ? 'Terkunci' : `Draf${banyakDraf ? ` (${banyakDraf})` : ''}`}
              </button>
            ))}
          </div>
        </div>
      </Kartu>

      {daftar.length === 0 ? (
        <Kartu>
          <Kosong
            judul={cari ? 'Tidak ada yang cocok' : 'Belum ada nota'}
            pesan={
              cari
                ? 'Coba kata lain, atau hapus saringan kategori dan statusnya.'
                : 'Foto nota belanja pertama. Angka toko, tanggal, dan total dibaca otomatis.'
            }
            aksi={
              <button className="tombol tombol-utama" onClick={() => bukaBaru(true)}>
                Foto nota sekarang
              </button>
            }
          />
        </Kartu>
      ) : (
        <Kartu>
          <div className="daftar">
            {daftar.map((n) => {
              const k = petaKategori.get(n.kategoriId)
              const p = n.pembeliId ? petaPembeli.get(n.pembeliId) : undefined
              return (
                <button
                  key={n.id}
                  className="daftar-baris"
                  onClick={() => {
                    setPilih(n.id)
                    setScanLangsung(false)
                    setBuka(true)
                  }}
                >
                  <span
                    className="chip kecil"
                    style={
                      k?.warna
                        ? { background: `${k.warna}22`, color: k.warna }
                        : undefined
                    }
                  >
                    <IkonNota />
                  </span>
                  <span className="isi-baris">
                    <span className="utama" style={{ display: 'block' }}>
                      {n.toko || 'Toko tidak tercatat'}
                    </span>
                    <span className="bantuan">
                      {tanggalRamah(n.tanggal)} &middot; {k?.nama ?? 'tanpa kategori'}
                      {p ? ` \u00b7 ${p.nama}` : ''}
                      {n.koreksiDariId ? ' \u00b7 koreksi' : ''}
                    </span>
                  </span>
                  <span style={{ textAlign: 'right' }}>
                    <span
                      className="utama tabular"
                      style={{ display: 'block', ...(n.status === 'draf' ? { color: 'var(--teks-3)' } : {}) }}
                    >
                      {uangPendek(n.total)}
                    </span>
                    {n.status === 'draf' ? <Lencana nada="waspada">draf</Lencana> : null}
                  </span>
                </button>
              )
            })}
          </div>
        </Kartu>
      )}

      {banyakDraf ? (
        <p className="bantuan">
          Nota yang belum dikunci belum ikut dihitung. Buka notanya, lalu tekan Kunci nota kalau
          angkanya sudah pasti.
        </p>
      ) : null}

      <FormNota terbuka={buka} onTutup={() => setBuka(false)} notaId={pilih} langsungScan={scanLangsung} />
    </>
  )
}
