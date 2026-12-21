import { useMemo, useState } from 'react'
import { useToko } from '../state/toko'
import { FormNota } from './FormNota'
import { Kaca, Kosong, Tanda } from '../components/dasar'
import { IkonKamera } from '../components/ikon'
import { tanggalRamah, uang } from '../lib/format'
import { hidup } from '../lib/hitung'
import type { ID } from '../lib/types'

export function LayarNota() {
  const { db, hapus, beriTahu } = useToko()
  const [buka, setBuka] = useState(false)
  const [scanLangsung, setScanLangsung] = useState(false)
  const [pilih, setPilih] = useState<ID | undefined>(undefined)
  const [saringKategori, setSaringKategori] = useState<string>('semua')
  const [saringStatus, setSaringStatus] = useState<'semua' | 'draf' | 'terkunci'>('semua')

  const kategori = hidup(db.kategori).sort((a, b) => a.urutan - b.urutan)
  const petaKategori = useMemo(() => new Map(kategori.map((k) => [k.id, k])), [kategori])
  const petaPembeli = useMemo(() => new Map(hidup(db.pembeli).map((p) => [p.id, p])), [db.pembeli])

  const daftar = useMemo(() => {
    return hidup(db.nota)
      .filter((n) => saringKategori === 'semua' || n.kategoriId === saringKategori)
      .filter((n) => saringStatus === 'semua' || n.status === saringStatus)
      .sort((a, b) => (a.tanggal === b.tanggal ? b.diubah - a.diubah : b.tanggal.localeCompare(a.tanggal)))
  }, [db.nota, saringKategori, saringStatus])

  const totalTampil = daftar
    .filter((n) => n.status === 'terkunci')
    .reduce((s, n) => s + n.total, 0)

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
            {daftar.length} nota \u00b7 {uang(totalTampil)} terkunci
          </p>
        </div>
        <button className="tombol tombol-utama hanya-lebar" onClick={() => bukaBaru(false)}>
          Nota baru
        </button>
      </header>

      <div className="pil-bungkus" role="group" aria-label="Saring kategori">
        <button
          className="pil"
          aria-pressed={saringKategori === 'semua'}
          onClick={() => setSaringKategori('semua')}
        >
          Semua
        </button>
        {kategori.map((k) => (
          <button
            key={k.id}
            className="pil"
            aria-pressed={saringKategori === k.id}
            onClick={() => setSaringKategori(k.id)}
          >
            <span className="titik-warna" style={{ background: k.warna }} />
            {k.nama}
          </button>
        ))}
      </div>

      <div className="pil-bungkus" role="group" aria-label="Saring status">
        {(['semua', 'terkunci', 'draf'] as const).map((s) => (
          <button key={s} className="pil" aria-pressed={saringStatus === s} onClick={() => setSaringStatus(s)}>
            {s === 'semua' ? 'Semua status' : s === 'terkunci' ? 'Terkunci' : 'Draf'}
          </button>
        ))}
      </div>

      {daftar.length === 0 ? (
        <Kaca>
          <Kosong
            judul="Belum ada nota"
            pesan="Foto nota belanja pertama. Angka toko, tanggal, dan total dibaca otomatis."
            aksi={
              <button className="tombol tombol-utama" onClick={() => bukaBaru(true)}>
                Foto nota sekarang
              </button>
            }
          />
        </Kaca>
      ) : (
        <Kaca>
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
                  <span className="titik-warna" style={{ background: k?.warna ?? 'var(--teks-samar)' }} />
                  <span style={{ minWidth: 0, flex: 1 }}>
                    <span className="utama" style={{ display: 'block' }}>
                      {n.toko || 'Toko tidak tercatat'}
                    </span>
                    <span className="lembut">
                      {tanggalRamah(n.tanggal)} \u00b7 {k?.nama ?? 'tanpa kategori'}
                      {p ? ` \u00b7 ${p.nama}` : ''}
                    </span>
                  </span>
                  <span style={{ textAlign: 'right' }}>
                    <span className="utama tabular" style={{ display: 'block' }}>
                      {uang(n.total)}
                    </span>
                    {n.status === 'draf' ? <Tanda nada="waspada">Draf</Tanda> : null}
                    {n.koreksiDariId ? <Tanda nada="biru">Koreksi</Tanda> : null}
                  </span>
                </button>
              )
            })}
          </div>
        </Kaca>
      )}

      {daftar.some((n) => n.status === 'draf') ? (
        <p className="bantuan">
          Nota draf belum dihitung sebagai pengeluaran. Buka lalu tekan Kunci nota kalau sudah pasti.
        </p>
      ) : null}

      {/* Hapus hanya untuk draf: yang terkunci diperbaiki lewat koreksi, bukan dihapus. */}
      {pilih && db.nota.find((n) => n.id === pilih)?.status === 'draf' ? (
        <button
          className="tombol tombol-bahaya"
          onClick={() => {
            void hapus('nota', pilih)
            setPilih(undefined)
            beriTahu('Draf nota dihapus.')
          }}
        >
          Hapus draf terpilih
        </button>
      ) : null}

      <button className="tombol tombol-utama tombol-scan hanya-sempit" onClick={() => bukaBaru(true)}>
        <IkonKamera />
        Foto nota
      </button>

      <FormNota terbuka={buka} onTutup={() => setBuka(false)} notaId={pilih} langsungScan={scanLangsung} />
    </>
  )
}
