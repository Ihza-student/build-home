// Pekerja dan absensi. Target utamanya: absen harian cukup satu ketukan per orang.

import { useMemo, useState } from 'react'
import { useToko } from '../state/toko'
import { Kartu, Kosong, IsianTeks, IsianUang } from '../components/dasar'
import { IkonOrang, IkonTambah } from '../components/ikon'
import { Lembar } from '../components/Lembar'
import { hariIni, tanggalRamah, uang, uangPendek } from '../lib/format'
import { hidup, totalUpah, upahBelumDibayar, upahHariItu } from '../lib/hitung'
import type { Absensi, Kehadiran, Pekerja } from '../lib/types'

const PILIHAN: Array<{ nilai: Kehadiran; label: string }> = [
  { nilai: 'penuh', label: 'Hadir' },
  { nilai: 'setengah', label: '½ hari' },
  { nilai: 'libur', label: 'Libur' },
]

export function LayarPekerja() {
  const { db, simpan, hapus, beriTahu } = useToko()
  const [tanggal, setTanggal] = useState(hariIni())
  const [edit, setEdit] = useState<{ isi: Pekerja; baru: boolean } | null>(null)

  const pekerja = hidup(db.pekerja).filter((p) => p.aktif)
  const nonAktif = hidup(db.pekerja).filter((p) => !p.aktif)
  const absensi = hidup(db.absensi)

  const absenHariIni = useMemo(() => {
    const peta = new Map<string, Absensi>()
    for (const a of absensi) if (a.tanggal === tanggal) peta.set(a.pekerjaId, a)
    return peta
  }, [absensi, tanggal])

  const upahHari = [...absenHariIni.values()].reduce((s, a) => s + a.upah, 0)
  const belumBayar = upahBelumDibayar(db)

  async function setAbsen(p: Pekerja, kehadiran: Kehadiran) {
    const ada = absenHariIni.get(p.id)
    const upah = upahHariItu(p.upahHarian, kehadiran)
    await simpan('absensi', {
      ...(ada ? { id: ada.id } : {}),
      pekerjaId: p.id,
      tanggal,
      kehadiran,
      upah,
      dibayar: ada?.dibayar ?? false,
    })
  }

  async function tandaiLunas() {
    const belum = absensi.filter((a) => !a.dibayar)
    if (!belum.length) {
      beriTahu('Tidak ada upah yang menunggu dibayar.')
      return
    }
    for (const a of belum) await simpan('absensi', { ...a, dibayar: true })
    beriTahu(`${belum.length} hari kerja ditandai lunas.`)
  }

  return (
    <>
      <header className="kepala-layar">
        <div>
          <h1>Pekerja</h1>
          <p className="sub">
            {pekerja.length} aktif · total upah {uangPendek(totalUpah(db))}
          </p>
        </div>
        <button
          className="tombol tombol-utama"
          onClick={() =>
            setEdit({
              baru: true,
              isi: { id: '', diubah: 0, nama: '', peran: 'Tukang', upahHarian: 0, aktif: true },
            })
          }
        >
          <IkonTambah />
          <span className="hanya-lebar">Tambah pekerja</span>
        </button>
      </header>

      {belumBayar > 0 ? (
        <Kartu className="sorot">
          <div className="baris-antara">
            <div>
              <div className="label">Upah belum dibayar</div>
              <div className="angka-besar">
                {uang(belumBayar)}
              </div>
            </div>
            <button className="tombol" onClick={() => void tandaiLunas()}>
              Tandai lunas
            </button>
          </div>
        </Kartu>
      ) : null}

      <Kartu>
        <div className="baris-antara">
          <h2>Absen</h2>
          <input
            type="date"
            value={tanggal}
            max={hariIni()}
            onChange={(e) => setTanggal(e.target.value)}
            style={{ minHeight: 40, width: 'auto' }}
          />
        </div>
        <p className="bantuan" style={{ marginTop: 4 }}>
          {tanggalRamah(tanggal)} · upah hari ini {uang(upahHari)}
        </p>

        {pekerja.length === 0 ? (
          <Kosong
            judul="Belum ada pekerja"
            pesan="Tambahkan tukang dan kenek beserta upah hariannya, lalu absen cukup sekali ketuk."
          />
        ) : (
          <div style={{ marginTop: 10 }}>
            {pekerja.map((p) => {
              const a = absenHariIni.get(p.id)
              return (
                <div key={p.id} className="baris-pekerja">
                  <div className="baris-antara">
                    <button
                      className="daftar-baris"
                      style={{ minHeight: 'auto', padding: 0, flex: 1 }}
                      onClick={() => setEdit({ isi: p, baru: false })}
                    >
                      <span className="chip kecil ungu">
                        <IkonOrang />
                      </span>
                      <span style={{ minWidth: 0 }}>
                        <span className="utama" style={{ display: 'block' }}>{p.nama}</span>
                        <span className="bantuan">
                          {p.peran} · {uang(p.upahHarian)} per hari
                        </span>
                      </span>
                    </button>
                    {/* Uang ditulis sebagai angka, bukan label berwarna. Yang perlu
                        menonjol cuma kalau upahnya belum dibayar. */}
                    {a && a.upah > 0 ? (
                      <span style={{ textAlign: 'right', flexShrink: 0 }}>
                        <span className="tabular" style={{ display: 'block' }}>{uangPendek(a.upah)}</span>
                        {/* Huruf kecil, bukan label mencolok: totalnya sudah
                            diteriakkan di atas, di sini cukup penanda saja. */}
                        <span className="bantuan">{a.dibayar ? 'lunas' : 'belum dibayar'}</span>
                      </span>
                    ) : null}
                  </div>
                  <div className="pil-bungkus" style={{ marginTop: 8 }}>
                    {PILIHAN.map((pil) => (
                      <button
                        key={pil.nilai}
                        className="pil"
                        aria-pressed={a?.kehadiran === pil.nilai}
                        onClick={() => void setAbsen(p, pil.nilai)}
                      >
                        {pil.label}
                      </button>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </Kartu>

      {nonAktif.length ? (
        <Kartu>
          <h2>Tidak aktif</h2>
          <div className="daftar" style={{ marginTop: 6 }}>
            {nonAktif.map((p) => (
              <button key={p.id} className="daftar-baris" onClick={() => setEdit({ isi: p, baru: false })}>
                <span className="utama" style={{ flex: 1 }}>{p.nama}</span>
                <span className="lembut">{p.peran}</span>
              </button>
            ))}
          </div>
        </Kartu>
      ) : null}

      <Lembar
        terbuka={edit !== null}
        onTutup={() => setEdit(null)}
        judul={edit?.baru ? 'Pekerja baru' : (edit?.isi.nama ?? 'Pekerja')}
        keterangan="Nama panggilan saja sudah cukup."
        kaki={
          edit ? (
            <>
              {!edit.baru ? (
                <button
                  className="tombol tombol-bahaya"
                  onClick={() => {
                    void hapus('pekerja', edit.isi.id)
                    setEdit(null)
                    beriTahu('Pekerja dihapus. Riwayat absensi tetap tersimpan.')
                  }}
                >
                  Hapus
                </button>
              ) : null}
              <button
                className="tombol tombol-utama"
                onClick={() => {
                  if (!edit.isi.nama.trim()) {
                    beriTahu('Nama belum diisi.', 'bahaya')
                    return
                  }
                  const { id, diubah, ...isi } = edit.isi
                  void diubah
                  void simpan('pekerja', { ...isi, ...(id ? { id } : {}) })
                  setEdit(null)
                  beriTahu('Pekerja tersimpan.')
                }}
              >
                Simpan
              </button>
            </>
          ) : null
        }
      >
        {edit ? (
          <>
            <IsianTeks
              label="Nama"
              placeholder="Pak Udin"
              value={edit.isi.nama}
              onChange={(e) => setEdit({ ...edit, isi: { ...edit.isi, nama: e.target.value } })}
            />
            <IsianTeks
              label="Peran"
              placeholder="Tukang, kenek, mandor"
              value={edit.isi.peran}
              onChange={(e) => setEdit({ ...edit, isi: { ...edit.isi, peran: e.target.value } })}
            />
            <IsianUang
              label="Upah harian"
              nilai={edit.isi.upahHarian}
              onNilai={(n) => setEdit({ ...edit, isi: { ...edit.isi, upahHarian: n } })}
            />
            <label className="baris" style={{ gap: 10 }}>
              <input
                type="checkbox"
                checked={edit.isi.aktif}
                style={{ width: 22, height: 22 }}
                onChange={(e) => setEdit({ ...edit, isi: { ...edit.isi, aktif: e.target.checked } })}
              />
              <span>Masih aktif bekerja</span>
            </label>
          </>
        ) : null}
      </Lembar>
    </>
  )
}
