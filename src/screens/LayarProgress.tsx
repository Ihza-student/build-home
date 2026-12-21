// Progress dihitung dari ukuran terpasang dibanding target.
// Tiap baris juga menunjukkan biaya, supaya selisih kerja dan biaya kelihatan.

import { useState } from 'react'
import { useToko } from '../state/toko'
import { Bilah, Kaca, Kosong, Tanda, IsianPilih, IsianTeks } from '../components/dasar'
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
          Tambah pekerjaan
        </button>
      </header>

      {adaTarget ? (
        <Kaca>
          <div className="label">Progress keseluruhan</div>
          <div className="angka-besar">{persen(total)}</div>
          <Bilah rasio={total} label="Progress keseluruhan" />
          <p className="bantuan" style={{ marginTop: 8 }}>
            Ditimbang dengan anggaran tiap kategori, jadi pekerjaan besar berbobot lebih besar.
          </p>
        </Kaca>
      ) : (
        <Kaca>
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
        </Kaca>
      )}

      {kategori.map((k) => {
        const isi = ringkas.filter((r) => r.tahap.kategoriId === k.id)
        if (!isi.length) return null
        return (
          <Kaca key={k.id}>
            <div className="baris" style={{ marginBottom: 10 }}>
              <span className="titik-warna" style={{ background: k.warna }} />
              <h2>{k.nama}</h2>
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
                    <span className="lembut tabular">
                      {r.tahap.targetUkuran > 0
                        ? `${jumlah(r.tahap.ukuranTerpasang)} / ${jumlah(r.tahap.targetUkuran)} ${SATUAN_LABEL[r.tahap.satuan]}`
                        : 'target belum diisi'}
                    </span>
                  </span>
                  <span className="bilah-ganda" style={{ width: '100%' }}>
                    <Bilah rasio={r.rasioUkuran} label={`Pekerjaan ${r.tahap.nama}`} />
                    <Bilah
                      rasio={r.rasioBiaya}
                      status={r.rasioBiaya > 1 ? 'jebol' : r.rasioBiaya >= 0.75 ? 'waspada' : 'aman'}
                      label={`Biaya ${r.tahap.nama}`}
                    />
                  </span>
                  <span className="baris-antara" style={{ width: '100%' }}>
                    <span className="bantuan">
                      kerja {persen(r.rasioUkuran)} · biaya {uang(r.biaya)}
                    </span>
                    {r.biayaMendahului ? <Tanda nada="waspada">biaya mendahului</Tanda> : null}
                  </span>
                </button>
              ))}
            </div>
          </Kaca>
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
