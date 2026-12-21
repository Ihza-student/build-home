// Pengaturan: peran perangkat, sambungan GitHub, sinkron, dan cadangan manual.

import { useState } from 'react'
import { useToko } from '../state/toko'
import { Kartu, Tanda, IsianTeks, IsianPilih } from '../components/dasar'
import { sinkron, tarikFotoHilang, ujiSambungan } from '../lib/sinkron'
import {
  HALAMAN_KUNCI,
  MODEL_BAWAAN,
  PENYEDIA_LABEL,
  ujiKunciAi,
  type PenyediaAi,
} from '../lib/scanAi'
import { muatSemua } from '../lib/db'
import { uang } from '../lib/format'
import { hidup, totalPengeluaran } from '../lib/hitung'
import { TABEL } from '../lib/types'

export function LayarPengaturan() {
  const { db, pengaturan, ubahPengaturan, muatUlang, beriTahu, online } = useToko()
  const [sibuk, setSibuk] = useState(false)
  const [status, setStatus] = useState('')
  const [tokenTampak, setTokenTampak] = useState(false)
  const [kunciTampak, setKunciTampak] = useState(false)
  const [statusAi, setStatusAi] = useState('')

  const jumlahCatatan = TABEL.reduce((s, t) => s + hidup(db[t] as Array<{ dihapus?: boolean }>).length, 0)

  async function jalankanSinkron() {
    setSibuk(true)
    setStatus('Mulai sinkron')
    try {
      const hasil = await sinkron(pengaturan, setStatus)
      await muatUlang()
      const data = await muatSemua()
      const foto = await tarikFotoHilang(pengaturan, data)
      await ubahPengaturan({ sinkronTerakhir: Date.now() })
      setStatus(`${hasil.pesan}${foto ? ` ${foto} foto diambil.` : ''}`)
      beriTahu('Sinkron selesai.')
    } catch (e) {
      const pesan = e instanceof Error ? e.message : 'Sinkron gagal.'
      setStatus(pesan)
      beriTahu(pesan, 'bahaya')
    } finally {
      setSibuk(false)
    }
  }

  async function uji() {
    setSibuk(true)
    try {
      setStatus(await ujiSambungan(pengaturan))
    } catch (e) {
      const pesan = e instanceof Error ? e.message : 'Gagal menguji sambungan.'
      setStatus(pesan)
      beriTahu(pesan, 'bahaya')
    } finally {
      setSibuk(false)
    }
  }

  async function gantiPenyedia(p: PenyediaAi) {
    setStatusAi('')
    await ubahPengaturan({ aiPenyedia: p, aiModel: MODEL_BAWAAN[p] })
  }

  async function ujiAi() {
    setSibuk(true)
    setStatusAi('Menguji kunci...')
    try {
      setStatusAi(
        await ujiKunciAi({
          penyedia: pengaturan.aiPenyedia,
          model: pengaturan.aiModel,
          kunci: pengaturan.aiKunci,
        }),
      )
    } catch (e) {
      const pesan = e instanceof Error ? e.message : 'Kunci AI gagal diuji.'
      setStatusAi(pesan)
      beriTahu(pesan, 'bahaya')
    } finally {
      setSibuk(false)
    }
  }

  async function unduhCadangan() {
    const data = await muatSemua()
    const berkas = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(berkas)
    const a = document.createElement('a')
    a.href = url
    a.download = `build-home-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
    beriTahu('Cadangan terunduh.')
  }

  return (
    <>
      <header className="kepala-layar">
        <div>
          <h1>Pengaturan</h1>
          <p className="sub">
            {jumlahCatatan} catatan · {uang(totalPengeluaran(db))} tercatat
          </p>
        </div>
      </header>

      <Kartu>
        <h2>Perangkat ini dipakai sebagai</h2>
        <div className="pil-bungkus" style={{ marginTop: 10 }}>
          <button
            className="pil"
            aria-pressed={pengaturan.peran === 'admin'}
            onClick={() => void ubahPengaturan({ peran: 'admin' })}
          >
            Admin (anak, di PC)
          </button>
          <button
            className="pil"
            aria-pressed={pengaturan.peran === 'pencatat'}
            onClick={() => void ubahPengaturan({ peran: 'pencatat' })}
          >
            Pencatat (ortu, di HP)
          </button>
        </div>
        <p className="bantuan" style={{ marginTop: 8 }}>
          Pilihan ini hanya menyesuaikan tampilan, bukan kunci keamanan. Aplikasi ini memang tanpa login.
        </p>
      </Kartu>

      <Kartu>
        <div className="baris-antara">
          <h2>Scan nota pakai AI</h2>
          <Tanda nada={pengaturan.aiPenyedia === 'mati' ? 'waspada' : 'aman'}>
            {pengaturan.aiPenyedia === 'mati' ? 'offline' : PENYEDIA_LABEL[pengaturan.aiPenyedia]}
          </Tanda>
        </div>
        <p className="bantuan" style={{ margin: '6px 0 12px' }}>
          Mode AI membaca nota jauh lebih teliti, tapi <b>fotonya dikirim ke server penyedia AI</b>.
          Mode offline membaca di HP sendiri: foto tidak ke mana-mana, hasilnya lebih sering meleset.
          Angka hasil scan selalu bisa dikoreksi sebelum nota dikunci.
        </p>

        <div className="tumpuk">
          <IsianPilih
            label="Pembaca nota"
            value={pengaturan.aiPenyedia}
            onChange={(e) => void gantiPenyedia(e.target.value as PenyediaAi)}
          >
            {(Object.keys(PENYEDIA_LABEL) as PenyediaAi[]).map((p) => (
              <option key={p} value={p}>
                {PENYEDIA_LABEL[p]}
              </option>
            ))}
          </IsianPilih>

          {pengaturan.aiPenyedia !== 'mati' ? (
            <>
              <IsianTeks
                label="Model"
                bantuan={`Bawaan: ${MODEL_BAWAAN[pengaturan.aiPenyedia]}. Ganti kalau akunmu pakai model lain.`}
                value={pengaturan.aiModel}
                placeholder={MODEL_BAWAAN[pengaturan.aiPenyedia]}
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
                onChange={(e) => void ubahPengaturan({ aiModel: e.target.value.trim() })}
              />
              <IsianTeks
                label="Kunci API"
                bantuan="Tersimpan di perangkat ini saja, tidak pernah ikut ke data proyek di GitHub."
                type={kunciTampak ? 'text' : 'password'}
                value={pengaturan.aiKunci}
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
                onChange={(e) => void ubahPengaturan({ aiKunci: e.target.value.trim() })}
              />
              <p className="bantuan">
                Ambil kuncinya di{' '}
                <a href={HALAMAN_KUNCI[pengaturan.aiPenyedia]} target="_blank" rel="noreferrer">
                  {HALAMAN_KUNCI[pengaturan.aiPenyedia]}
                </a>
              </p>
              <div className="baris" style={{ flexWrap: 'wrap' }}>
                <button className="tombol-teks" onClick={() => setKunciTampak((v) => !v)}>
                  {kunciTampak ? 'Sembunyikan kunci' : 'Tampilkan kunci'}
                </button>
                <button
                  className="tombol tombol-kecil"
                  onClick={() => void ujiAi()}
                  disabled={sibuk || !online || pengaturan.aiKunci.trim().length < 10}
                >
                  Uji kunci AI
                </button>
              </div>
            </>
          ) : null}
        </div>

        {statusAi ? (
          <p className="bantuan" style={{ marginTop: 10 }} aria-live="polite">
            {statusAi}
          </p>
        ) : null}
      </Kartu>

      <Kartu>
        <div className="baris-antara">
          <h2>Sinkron lewat GitHub</h2>
          <Tanda nada={online ? 'aman' : 'waspada'}>{online ? 'online' : 'tanpa internet'}</Tanda>
        </div>
        <p className="bantuan" style={{ margin: '6px 0 12px' }}>
          Bagian ini <b>boleh dikosongkan</b>. Tanpa token, aplikasi tetap jalan penuh: semua catatan
          tersimpan di perangkat masing-masing, dan pindah data lewat tombol Unduh cadangan.
          Token diisi kalau mau HP ortu dan PC melihat data yang sama: data ditulis sebagai berkas di repo
          privat milikmu, dan tiap sinkron jadi titik pulih kalau ada yang salah hapus.
        </p>
        <p className="bantuan" style={{ marginBottom: 12, color: 'var(--merah)' }}>
          Pakai repo <b>privat</b> khusus data. Jangan arahkan ke repo aplikasinya yang publik, karena
          nota, foto, dan keuangan akan bisa dibaca siapa saja.
        </p>

        <div className="tumpuk">
          <IsianTeks
            label="Repo"
            placeholder="namapengguna/build-home-data"
            value={pengaturan.repo}
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            onChange={(e) => void ubahPengaturan({ repo: e.target.value.trim() })}
          />
          <IsianTeks
            label="Cabang"
            value={pengaturan.cabang}
            onChange={(e) => void ubahPengaturan({ cabang: e.target.value.trim() || 'main' })}
          />
          <IsianTeks
            label="Token akses GitHub"
            bantuan="Fine-grained token, izin Contents: read and write, hanya untuk repo itu. Tersimpan di perangkat ini saja."
            type={tokenTampak ? 'text' : 'password'}
            value={pengaturan.token}
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            onChange={(e) => void ubahPengaturan({ token: e.target.value.trim() })}
          />
          <button className="tombol-teks" onClick={() => setTokenTampak((v) => !v)}>
            {tokenTampak ? 'Sembunyikan token' : 'Tampilkan token'}
          </button>
        </div>

        <div className="baris" style={{ marginTop: 14, flexWrap: 'wrap' }}>
          <button className="tombol" onClick={() => void uji()} disabled={sibuk}>
            Uji sambungan
          </button>
          <button className="tombol tombol-utama" onClick={() => void jalankanSinkron()} disabled={sibuk || !online}>
            {sibuk ? 'Sedang sinkron...' : 'Sinkron sekarang'}
          </button>
        </div>

        {status ? (
          <p className="bantuan" style={{ marginTop: 10 }} aria-live="polite">
            {status}
          </p>
        ) : null}

        {pengaturan.sinkronTerakhir ? (
          <p className="bantuan" style={{ marginTop: 6 }}>
            Sinkron terakhir {new Date(pengaturan.sinkronTerakhir).toLocaleString('id-ID')}
          </p>
        ) : null}
      </Kartu>

      <Kartu>
        <h2>Cadangan</h2>
        <p className="bantuan" style={{ margin: '6px 0 12px' }}>
          Simpan satu berkas berisi seluruh catatan. Berguna sebelum mengubah banyak data.
        </p>
        <button className="tombol" onClick={() => void unduhCadangan()}>
          Unduh cadangan
        </button>
      </Kartu>

      <Kartu>
        <h2>Tampilan</h2>
        <p className="bantuan" style={{ margin: '6px 0 10px' }}>
          Terang atau gelap mengikuti setelan HP atau komputer, jadi tidak perlu diatur di sini.
        </p>
        <label className="baris" style={{ gap: 10, marginTop: 8 }}>
          <input
            type="checkbox"
            checked={pengaturan.kurangiGerak}
            onChange={(e) => void ubahPengaturan({ kurangiGerak: e.target.checked })}
          />
          <span>Kurangi gerak dan animasi</span>
        </label>
      </Kartu>
    </>
  )
}
