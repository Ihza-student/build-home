// Progress dihitung dari ukuran terpasang dibanding target.
// Tiap baris juga menunjukkan biaya, supaya selisih kerja dan biaya kelihatan.

import { useState } from 'react'
import { useToko } from '../state/toko'
import { Bilah, Cincin, Kartu, Kosong, Lencana, IsianPilih, IsianTeks } from '../components/dasar'
import { IkonTambah } from '../components/ikon'
import { Lembar } from '../components/Lembar'
import { bacaAngka, jumlah, persen, uang } from '../lib/format'
import { hidup, progressKeseluruhan, ringkasTahap } from '../lib/hitung'
import { SATUAN_LABEL, type ID, type Satuan, type Tahap } from '../lib/types'

export function LayarProgress() {
  const { db, simpan, hapus, beriTahu } = useToko()
  const [edit, setEdit] = useState<Tahap | null>(null)
  const [baru, setBaru] = useState(false)

  const kategori = hidup(db.kategori).sort((a, b) => a.urutan - b.urutan)
  const petaKategori = new Map(kategori.map((k) => [k.id, k]))
  const ringkas = ringkasTahap(db)
  const total = progressKeseluruhan(db)
  const adaTarget = ringkas.some((r) => r.tahap.targetUkuran > 0)

  const bukaBaru = () => {
    setEdit({
      id: '',
      diubah: 0,
      nama: '',
      kategoriId: kategori[0]?.id ?? '',
      satuan: 'm2',
      targetUkuran: 0,
      ukuranTerpasang: 0,
      urutan: (hidup(db.tahap).at(-1)?.urutan ?? 0) + 1,
    })
    setBaru(true)
  }

  async function simpanTahap() {
    if (!edit) return
    if (!edit.nama.trim()) {
      beriTahu('Nama pekerjaan belum diisi.', 'bahaya')
      return
    }
    const { id, diubah, ...isi } = edit
    void diubah
    await simpan('tahap', { ...isi, ...(id ? { id } : {}) })
    beriTahu(baru ? 'Pekerjaan ditambahkan.' : 'Progress diperbarui.')
    setEdit(null)
    setBaru(false)
  }

  return (
    <>
      <header className="kepala-layar">
        <div>
          <h1>Progress</h1>
          <p className="sub">{adaTarget ? `${persen(total)} dari seluruh pekerjaan` : 'target ukuran belum diisi'}</p>
        </div>
        <button className="tombol tombol-utama" onClick={bukaBaru}>
          <IkonTambah />
          <span className="hanya-lebar">Tambah pekerjaan</span>
        </button>
      </header>

      {adaTarget ? (
        <Kartu>
          <div className="baris" style={{ gap: 'var(--sela-3)', alignItems: 'center' }}>
            <Cincin rasio={total} warna="hijau" label="jadi" />
            <div style={{ minWidth: 0, flex: 1 }}>
              <h2>Progress keseluruhan</h2>
              <p className="lembut">
                {ringkas.filter((r) => r.tahap.targetUkuran > 0 && r.rasioUkuran >= 1).length} dari{' '}
                {ringkas.filter((r) => r.tahap.targetUkuran > 0).length} pekerjaan selesai
              </p>
              <p className="bantuan" style={{ marginTop: 6 }}>
                Ditimbang dengan anggaran tiap kategori, jadi pekerjaan besar berbobot lebih besar.
              </p>
            </div>
          </div>
        </Kartu>
      ) : (
        <Kartu>
          <Kosong
            judul="Isi target ukurannya dulu"
            pesan="Contoh: dinding 180 m², cor lantai 24 m³. Tanpa target, persen tidak bisa dihitung."
            aksi={
              ringkas[0] ? (
                <button className="tombol tombol-utama" onClick={() => { setEdit(ringkas[0]!.tahap); setBaru(false) }}>
                  Mulai dari {ringkas[0].tahap.nama}
                </button>
              ) : undefined
            }
          />
        </Kartu>
      )}

      {kategori.map((k) => {
        const isi = ringkas.filter((r) => r.tahap.kategoriId === k.id)
        if (!isi.length) return null
        const berTarget = isi.filter((r) => r.tahap.targetUkuran > 0)
        const rataKategori = berTarget.length
          ? berTarget.reduce((s, r) => s + Math.min(1, r.rasioUkuran), 0) / berTarget.length
          : 0
        return (
          <Kartu key={k.id}>
            <div className="kepala-kartu">
              <div className="baris">
                <span className="titik-warna" style={{ background: k.warna }} />
                <h2>{k.nama}</h2>
              </div>
              {berTarget.length ? (
                <Lencana nada={rataKategori >= 1 ? 'aman' : 'info'}>{persen(rataKategori)}</Lencana>
              ) : (
                <Lencana nada="waspada">target kosong</Lencana>
              )}
            </div>
            <div className="daftar">
              {isi.map((r) => (
                <button
                  key={r.tahap.id}
                  className="daftar-baris"
                  onClick={() => {
                    setEdit(r.tahap)
                    setBaru(false)
                  }}
                  style={{ alignItems: 'stretch', flexDirection: 'column', gap: 8 }}
                >
                  <span className="baris-antara" style={{ width: '100%' }}>
                    <span className="utama">{r.tahap.nama}</span>
                    <span className="bantuan tabular">
                      {r.tahap.targetUkuran > 0
                        ? `${jumlah(r.tahap.ukuranTerpasang)} / ${jumlah(r.tahap.targetUkuran)} ${SATUAN_LABEL[r.tahap.satuan]}`
                        : 'target belum diisi'}
                    </span>
                  </span>
                  <Bilah
                    rasio={r.rasioUkuran}
                    status={r.biayaMendahului ? 'waspada' : 'kerja'}
                    label={`Pekerjaan ${r.tahap.nama}`}
                  />
                  {r.biaya > 0 || r.biayaMendahului ? (
                    <span className="baris-antara" style={{ width: '100%' }}>
                      <span className="bantuan tabular">
                        {r.biaya > 0 ? `biaya ${uang(r.biaya)}` : 'biaya belum tercatat'}
                      </span>
                      {r.biayaMendahului ? <Lencana nada="waspada">biaya mendahului</Lencana> : null}
                    </span>
                  ) : null}
                </button>
              ))}
            </div>
          </Kartu>
        )
      })}

      <Lembar
        terbuka={edit !== null}
        onTutup={() => {
          setEdit(null)
          setBaru(false)
        }}
        judul={baru ? 'Pekerjaan baru' : (edit?.nama ?? 'Pekerjaan')}
        keterangan="Isi ukuran yang sudah benar-benar terpasang di lapangan."
        kaki={
          <>
            {!baru && edit?.id ? (
              <button
                className="tombol tombol-bahaya"
                onClick={() => {
                  void hapus('tahap', edit.id as ID)
                  setEdit(null)
                  beriTahu('Pekerjaan dihapus.')
                }}
              >
                Hapus
              </button>
            ) : null}
            <button className="tombol tombol-utama" onClick={() => void simpanTahap()}>
              Simpan
            </button>
          </>
        }
      >
        {edit ? (
          <>
            <IsianTeks
              label="Nama pekerjaan"
              value={edit.nama}
              placeholder="Pasang dinding lantai 1"
              onChange={(e) => setEdit({ ...edit, nama: e.target.value })}
            />
            <div className="petak petak-2">
              <IsianPilih
                label="Kategori"
                value={edit.kategoriId}
                onChange={(e) => setEdit({ ...edit, kategoriId: e.target.value })}
              >
                {kategori.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.nama}
                  </option>
                ))}
              </IsianPilih>
              <IsianPilih
                label="Satuan ukur"
                value={edit.satuan}
                onChange={(e) => setEdit({ ...edit, satuan: e.target.value as Satuan })}
              >
                {Object.entries(SATUAN_LABEL).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </IsianPilih>
            </div>
            <div className="petak petak-2">
              <IsianTeks
                label={`Target (${SATUAN_LABEL[edit.satuan]})`}
                inputMode="decimal"
                value={edit.targetUkuran ? String(edit.targetUkuran) : ''}
                onChange={(e) => setEdit({ ...edit, targetUkuran: bacaAngka(e.target.value) })}
              />
              <IsianTeks
                label={`Sudah terpasang (${SATUAN_LABEL[edit.satuan]})`}
                inputMode="decimal"
                value={edit.ukuranTerpasang ? String(edit.ukuranTerpasang) : ''}
                onChange={(e) => setEdit({ ...edit, ukuranTerpasang: bacaAngka(e.target.value) })}
              />
            </div>
            {edit.targetUkuran > 0 ? (
              <>
                <Bilah
                  rasio={edit.ukuranTerpasang / edit.targetUkuran}
                  label="Perkiraan progress"
                />
                <p className="bantuan">
                  Progress jadi {persen(Math.min(1, edit.ukuranTerpasang / edit.targetUkuran))}.
                  {petaKategori.get(edit.kategoriId)?.anggaran
                    ? ` Anggaran kategori ${petaKategori.get(edit.kategoriId)?.nama}: ${uang(petaKategori.get(edit.kategoriId)!.anggaran)}.`
                    : ''}
                </p>
              </>
            ) : null}
            <p className="bantuan">
              Biaya pekerjaan ini datang dari nota yang kamu tempelkan ke tahap ini, bukan diisi di sini.
            </p>
          </>
        ) : null}
      </Lembar>
    </>
  )
}
