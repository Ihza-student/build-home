// Keuangan: anggaran total, anggaran per kategori (fleksibel), uang titipan pembeli,
// dan pengeluaran di luar nota.

import { useState } from 'react'
import { useToko } from '../state/toko'
import {
  Bilah,
  Donat,
  Jalur,
  Kartu,
  Kosong,
  Lencana,
  IsianPilih,
  IsianTeks,
  IsianUang,
} from '../components/dasar'
import { IkonDompet, IkonOrang } from '../components/ikon'
import { Lembar } from '../components/Lembar'
import { hariIni, tanggalPendek, uang, uangPendek } from '../lib/format'
import {
  anggaranTotal,
  belanjaBahan,
  hidup,
  ringkasKategori,
  ringkasPembeli,
  sisaAnggaran,
  totalLainnya,
  totalPengeluaran,
  totalUpah,
} from '../lib/hitung'
import type { Kategori, Lainnya, Pembeli } from '../lib/types'

type Dialog =
  | { jenis: 'tutup' }
  | { jenis: 'proyek' }
  | { jenis: 'kategori'; isi: Kategori; baru: boolean }
  | { jenis: 'pembeli'; isi: Pembeli; baru: boolean }
  | { jenis: 'lainnya'; isi: Lainnya; baru: boolean }

// Warna kategori: cerah tapi tetap terbaca di tema terang maupun gelap.
const WARNA = ['#3a63f3', '#12a87a', '#f5881f', '#7c5cf5', '#0ea5b7', '#e14b4b', '#e8b008', '#2b7fd4']

export function LayarKeuangan() {
  const { db, simpan, hapus, beriTahu } = useToko()
  const [dialog, setDialog] = useState<Dialog>({ jenis: 'tutup' })

  const proyek = hidup(db.proyek)[0]
  const anggaran = anggaranTotal(db)
  const keluar = totalPengeluaran(db)
  const sisa = sisaAnggaran(db)
  const rasio = anggaran > 0 ? keluar / anggaran : 0
  const kategori = ringkasKategori(db)
  const pembeli = ringkasPembeli(db)
  const lainnya = hidup(db.lainnya).sort((a, b) => b.tanggal.localeCompare(a.tanggal))
  // Potongan donat: kategori yang benar-benar sudah makan uang, plus upah.
  const potongan = [
    ...kategori
      .filter((k) => k.terpakai > 0)
      .sort((a, b) => b.terpakai - a.terpakai)
      .slice(0, 6)
      .map((k) => ({ nama: k.kategori.nama, nilai: k.terpakai, warna: k.kategori.warna })),
    ...(totalUpah(db) > 0 ? [{ nama: 'Upah pekerja', nilai: totalUpah(db), warna: '#7c5cf5' }] : []),
  ].sort((a, b) => b.nilai - a.nilai)
  const jumlahAnggaranKategori = kategori.reduce((s, k) => s + k.anggaran, 0)
  const selisihAnggaran = anggaran - jumlahAnggaranKategori

  const tutup = () => setDialog({ jenis: 'tutup' })

  return (
    <>
      <header className="kepala-layar">
        <div>
          <h1>Keuangan</h1>
          <p className="sub">{uang(keluar)} keluar dari {uang(anggaran)}</p>
        </div>
        <button className="tombol tombol-utama" onClick={() => setDialog({ jenis: 'proyek' })}>
          <IkonDompet />
          Atur anggaran
        </button>
      </header>

      <Kartu className="sorot">
        <div className="label">Sisa</div>
        <div className="angka-besar">{uang(sisa)}</div>
        <div style={{ marginTop: 8 }}>
          <Jalur
            nama="Terpakai"
            rasio={rasio}
            nada={rasio > 1 ? 'jebol' : rasio >= 0.75 ? 'waspada' : 'biaya'}
          />
        </div>
        <div className="sorot-petak">
          <div>
            <div className="label">Bahan</div>
            <div className="angka">{uangPendek(belanjaBahan(db))}</div>
          </div>
          <div>
            <div className="label">Upah</div>
            <div className="angka">{uangPendek(totalUpah(db))}</div>
          </div>
          <div>
            <div className="label">Lainnya</div>
            <div className="angka">{uangPendek(totalLainnya(db))}</div>
          </div>
        </div>
      </Kartu>

      {/* Ke mana uangnya pergi */}
      {keluar > 0 && potongan.length ? (
        <Kartu>
          <div className="kepala-kartu">
            <h2>Ke mana uangnya pergi</h2>
            <span className="bantuan">{uangPendek(keluar)} total</span>
          </div>
          <div className="baris" style={{ gap: 'var(--sela-3)', alignItems: 'center', flexWrap: 'wrap' }}>
            <Donat
              data={potongan}
              tengah={
                <>
                  <span className="angka" style={{ fontSize: '1rem' }}>
                    {potongan[0] ? Math.round((potongan[0].nilai / keluar) * 100) : 0}%
                  </span>
                  <span className="kecil">{potongan[0]?.nama ?? ''}</span>
                </>
              }
            />
            <div className="legenda" style={{ flex: 1, minWidth: 180 }}>
              {potongan.map((p) => (
                <div key={p.nama} className="baris-legenda">
                  <span className="titik-warna" style={{ background: p.warna }} />
                  <span className="nama">{p.nama}</span>
                  <span className="tabular lembut">{uangPendek(p.nilai)}</span>
                </div>
              ))}
            </div>
          </div>
        </Kartu>
      ) : null}

      {/* Anggaran per kategori */}
      <Kartu>
        <div className="baris-antara">
          <h2>Anggaran per kategori</h2>
          <button
            className="tombol-teks"
            onClick={() =>
              setDialog({
                jenis: 'kategori',
                baru: true,
                isi: {
                  id: '',
                  diubah: 0,
                  nama: '',
                  warna: WARNA[hidup(db.kategori).length % WARNA.length]!,
                  anggaran: 0,
                  urutan: (hidup(db.kategori).at(-1)?.urutan ?? 0) + 1,
                },
              })
            }
          >
            Tambah kategori
          </button>
        </div>

        {anggaran > 0 && Math.abs(selisihAnggaran) > 0 ? (
          <p className="bantuan" style={{ marginTop: 6 }}>
            {selisihAnggaran > 0
              ? `${uang(selisihAnggaran)} dari anggaran total belum dibagi ke kategori.`
              : `Jumlah anggaran kategori lebih ${uang(-selisihAnggaran)} dari anggaran total.`}
          </p>
        ) : null}

        <div className="daftar" style={{ marginTop: 8 }}>
          {kategori.map((k) => (
            <button
              key={k.kategori.id}
              className="daftar-baris"
              onClick={() => setDialog({ jenis: 'kategori', isi: k.kategori, baru: false })}
              style={{ flexDirection: 'column', alignItems: 'stretch', gap: 7 }}
            >
              <span className="baris-antara" style={{ width: '100%' }}>
                <span className="baris">
                  <span className="titik-warna" style={{ background: k.kategori.warna }} />
                  <span className="utama">{k.kategori.nama}</span>
                </span>
                <span className="tabular lembut">
                  {uangPendek(k.terpakai)}
                  {k.anggaran > 0 ? ` / ${uangPendek(k.anggaran)}` : ''}
                </span>
              </span>
              {k.anggaran > 0 ? (
                <Bilah rasio={k.rasio} status={k.status} label={`Anggaran ${k.kategori.nama}`} />
              ) : (
                <span className="bantuan">anggaran belum diisi</span>
              )}
            </button>
          ))}
        </div>
      </Kartu>

      {/* Pembeli dan uang titipan */}
      <Kartu>
        <div className="baris-antara">
          <h2>Pembeli dan uang titipan</h2>
          <button
            className="tombol-teks"
            onClick={() =>
              setDialog({
                jenis: 'pembeli',
                baru: true,
                isi: { id: '', diubah: 0, nama: '', peran: 'tukang', titipanMasuk: 0 },
              })
            }
          >
            Tambah
          </button>
        </div>
        {pembeli.length === 0 ? (
          <Kosong judul="Belum ada pembeli" pesan="Catat siapa saja yang belanja, supaya uang titipan ikut terlacak." />
        ) : (
          <div className="daftar" style={{ marginTop: 8 }}>
            {pembeli.map((p) => (
              <button
                key={p.id}
                className="daftar-baris"
                onClick={() => {
                  const asli = db.pembeli.find((x) => x.id === p.id)
                  if (asli) setDialog({ jenis: 'pembeli', isi: asli, baru: false })
                }}
              >
                <span className="chip kecil ungu">
                  <IkonOrang />
                </span>
                <span className="isi-baris">
                  <span className="utama" style={{ display: 'block' }}>{p.nama}</span>
                  <span className="bantuan">{p.peran} &middot; terpakai {uangPendek(p.terpakai)}</span>
                </span>
                {p.titipanMasuk > 0 ? (
                  <Lencana nada={p.sisa < 0 ? 'jebol' : 'aman'}>
                    sisa {uangPendek(p.sisa)}
                  </Lencana>
                ) : (
                  <span className="bantuan">tanpa titipan</span>
                )}
              </button>
            ))}
          </div>
        )}
      </Kartu>

      {/* Pengeluaran lain */}
      <Kartu>
        <div className="baris-antara">
          <h2>Pengeluaran lain</h2>
          <button
            className="tombol-teks"
            onClick={() =>
              setDialog({
                jenis: 'lainnya',
                baru: true,
                isi: { id: '', diubah: 0, tanggal: hariIni(), keterangan: '', jumlah: 0 },
              })
            }
          >
            Tambah
          </button>
        </div>
        <p className="bantuan" style={{ marginTop: 4 }}>
          Sewa alat, izin, konsumsi tukang, dan hal lain di luar nota bahan.
        </p>
        {lainnya.length ? (
          <div className="daftar" style={{ marginTop: 8 }}>
            {lainnya.map((l) => (
              <button
                key={l.id}
                className="daftar-baris"
                onClick={() => setDialog({ jenis: 'lainnya', isi: l, baru: false })}
              >
                <span style={{ minWidth: 0, flex: 1 }}>
                  <span className="utama" style={{ display: 'block' }}>{l.keterangan}</span>
                  <span className="lembut">{tanggalPendek(l.tanggal)}</span>
                </span>
                <span className="tabular utama">{uang(l.jumlah)}</span>
              </button>
            ))}
          </div>
        ) : null}
      </Kartu>

      {/* ---- Dialog ---- */}

      <Lembar
        terbuka={dialog.jenis === 'proyek'}
        onTutup={tutup}
        judul="Anggaran dan data rumah"
        keterangan="Dipakai sebagai pembanding semua pengeluaran."
        kaki={
          <button
            className="tombol tombol-utama"
            onClick={() => {
              tutup()
              beriTahu('Anggaran tersimpan.')
            }}
          >
            Selesai
          </button>
        }
      >
        {proyek ? (
          <>
            <IsianTeks
              label="Nama proyek"
              value={proyek.nama}
              onChange={(e) => void simpan('proyek', { ...proyek, nama: e.target.value })}
            />
            <IsianUang
              label="Anggaran total"
              nilai={proyek.anggaranTotal}
              onNilai={(n) => void simpan('proyek', { ...proyek, anggaranTotal: n })}
            />
            <div className="petak petak-2">
              <IsianTeks
                label="Luas tanah (m²)"
                inputMode="decimal"
                value={proyek.luasTanah ? String(proyek.luasTanah) : ''}
                onChange={(e) => void simpan('proyek', { ...proyek, luasTanah: Number(e.target.value) || 0 })}
              />
              <IsianTeks
                label="Luas bangunan (m²)"
                inputMode="decimal"
                value={proyek.luasBangunan ? String(proyek.luasBangunan) : ''}
                onChange={(e) => void simpan('proyek', { ...proyek, luasBangunan: Number(e.target.value) || 0 })}
              />
            </div>
            <div className="petak petak-2">
              <IsianTeks
                label="Jumlah lantai"
                inputMode="numeric"
                value={String(proyek.jumlahLantai)}
                onChange={(e) => void simpan('proyek', { ...proyek, jumlahLantai: Number(e.target.value) || 1 })}
              />
              <IsianTeks
                label="Tanggal mulai"
                type="date"
                value={proyek.tanggalMulai}
                onChange={(e) => void simpan('proyek', { ...proyek, tanggalMulai: e.target.value })}
              />
            </div>
            {proyek.luasBangunan > 0 && keluar > 0 ? (
              <p className="bantuan">
                Biaya sejauh ini setara {uang(keluar / proyek.luasBangunan)} per m² bangunan.
              </p>
            ) : null}
          </>
        ) : null}
      </Lembar>

      <Lembar
        terbuka={dialog.jenis === 'kategori'}
        onTutup={tutup}
        judul={dialog.jenis === 'kategori' && dialog.baru ? 'Kategori baru' : 'Ubah kategori'}
        keterangan="Kategori bebas kamu tentukan. Contoh: Dinding berisi bata, hebel, dan semen."
        kaki={
          dialog.jenis === 'kategori' ? (
            <>
              {!dialog.baru ? (
                <button
                  className="tombol tombol-bahaya"
                  onClick={() => {
                    void hapus('kategori', dialog.isi.id)
                    tutup()
                    beriTahu('Kategori dihapus. Nota lama tetap tersimpan.')
                  }}
                >
                  Hapus
                </button>
              ) : null}
              <button
                className="tombol tombol-utama"
                onClick={() => {
                  if (!dialog.isi.nama.trim()) {
                    beriTahu('Nama kategori belum diisi.', 'bahaya')
                    return
                  }
                  const { id, diubah, ...isi } = dialog.isi
                  void diubah
                  void simpan('kategori', { ...isi, ...(id ? { id } : {}) })
                  tutup()
                  beriTahu('Kategori tersimpan.')
                }}
              >
                Simpan
              </button>
            </>
          ) : null
        }
      >
        {dialog.jenis === 'kategori' ? (
          <>
            <IsianTeks
              label="Nama kategori"
              placeholder="Dinding"
              value={dialog.isi.nama}
              onChange={(e) => setDialog({ ...dialog, isi: { ...dialog.isi, nama: e.target.value } })}
            />
            <IsianUang
              label="Anggaran kategori"
              nilai={dialog.isi.anggaran}
              onNilai={(n) => setDialog({ ...dialog, isi: { ...dialog.isi, anggaran: n } })}
            />
            <div className="isian">
              <span>Warna penanda</span>
              <div className="pil-bungkus">
                {WARNA.map((w) => (
                  <button
                    key={w}
                    className="pil"
                    aria-pressed={dialog.isi.warna === w}
                    aria-label={`Warna ${w}`}
                    onClick={() => setDialog({ ...dialog, isi: { ...dialog.isi, warna: w } })}
                  >
                    <span className="titik-warna" style={{ background: w }} />
                  </button>
                ))}
              </div>
            </div>
            <BahanKategori kategoriId={dialog.isi.id} />
          </>
        ) : null}
      </Lembar>

      <Lembar
        terbuka={dialog.jenis === 'pembeli'}
        onTutup={tutup}
        judul={dialog.jenis === 'pembeli' && dialog.baru ? 'Pembeli baru' : 'Ubah pembeli'}
        keterangan="Cukup nama panggilan. Tidak perlu data pribadi."
        kaki={
          dialog.jenis === 'pembeli' ? (
            <>
              {!dialog.baru ? (
                <button
                  className="tombol tombol-bahaya"
                  onClick={() => {
                    void hapus('pembeli', dialog.isi.id)
                    tutup()
                  }}
                >
                  Hapus
                </button>
              ) : null}
              <button
                className="tombol tombol-utama"
                onClick={() => {
                  if (!dialog.isi.nama.trim()) {
                    beriTahu('Nama belum diisi.', 'bahaya')
                    return
                  }
                  const { id, diubah, ...isi } = dialog.isi
                  void diubah
                  void simpan('pembeli', { ...isi, ...(id ? { id } : {}) })
                  tutup()
                  beriTahu('Pembeli tersimpan.')
                }}
              >
                Simpan
              </button>
            </>
          ) : null
        }
      >
        {dialog.jenis === 'pembeli' ? (
          <>
            <IsianTeks
              label="Nama panggilan"
              placeholder="Pak Udin"
              value={dialog.isi.nama}
              onChange={(e) => setDialog({ ...dialog, isi: { ...dialog.isi, nama: e.target.value } })}
            />
            <IsianPilih
              label="Peran"
              value={dialog.isi.peran}
              onChange={(e) =>
                setDialog({ ...dialog, isi: { ...dialog.isi, peran: e.target.value as Pembeli['peran'] } })
              }
            >
              <option value="ortu">Orang tua</option>
              <option value="anak">Anak</option>
              <option value="tukang">Tukang</option>
              <option value="lainnya">Lainnya</option>
            </IsianPilih>
            <IsianUang
              label="Uang titipan yang diserahkan"
              bantuan="Total uang yang pernah dititipkan ke orang ini untuk belanja."
              nilai={dialog.isi.titipanMasuk}
              onNilai={(n) => setDialog({ ...dialog, isi: { ...dialog.isi, titipanMasuk: n } })}
            />
          </>
        ) : null}
      </Lembar>

      <Lembar
        terbuka={dialog.jenis === 'lainnya'}
        onTutup={tutup}
        judul={dialog.jenis === 'lainnya' && dialog.baru ? 'Pengeluaran lain' : 'Ubah pengeluaran'}
        kaki={
          dialog.jenis === 'lainnya' ? (
            <>
              {!dialog.baru ? (
                <button
                  className="tombol tombol-bahaya"
                  onClick={() => {
                    void hapus('lainnya', dialog.isi.id)
                    tutup()
                  }}
                >
                  Hapus
                </button>
              ) : null}
              <button
                className="tombol tombol-utama"
                onClick={() => {
                  if (!dialog.isi.keterangan.trim() || dialog.isi.jumlah <= 0) {
                    beriTahu('Keterangan dan jumlah wajib diisi.', 'bahaya')
                    return
                  }
                  const { id, diubah, ...isi } = dialog.isi
                  void diubah
                  void simpan('lainnya', { ...isi, ...(id ? { id } : {}) })
                  tutup()
                  beriTahu('Pengeluaran tersimpan.')
                }}
              >
                Simpan
              </button>
            </>
          ) : null
        }
      >
        {dialog.jenis === 'lainnya' ? (
          <>
            <IsianTeks
              label="Keterangan"
              placeholder="Sewa molen 2 hari"
              value={dialog.isi.keterangan}
              onChange={(e) => setDialog({ ...dialog, isi: { ...dialog.isi, keterangan: e.target.value } })}
            />
            <div className="petak petak-2">
              <IsianTeks
                label="Tanggal"
                type="date"
                value={dialog.isi.tanggal}
                onChange={(e) => setDialog({ ...dialog, isi: { ...dialog.isi, tanggal: e.target.value } })}
              />
              <IsianPilih
                label="Kategori"
                value={dialog.isi.kategoriId ?? ''}
                onChange={(e) =>
                  setDialog({ ...dialog, isi: { ...dialog.isi, kategoriId: e.target.value || undefined } })
                }
              >
                <option value="">Tanpa kategori</option>
                {hidup(db.kategori).map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.nama}
                  </option>
                ))}
              </IsianPilih>
            </div>
            <IsianUang
              label="Jumlah"
              nilai={dialog.isi.jumlah}
              onNilai={(n) => setDialog({ ...dialog, isi: { ...dialog.isi, jumlah: n } })}
            />
          </>
        ) : null}
      </Lembar>
    </>
  )
}

/** Daftar bahan di dalam satu kategori, bisa ditambah tanpa ubah kode. */
function BahanKategori({ kategoriId }: { kategoriId: string }) {
  const { db, simpan, hapus } = useToko()
  const [nama, setNama] = useState('')
  const bahan = hidup(db.bahan).filter((b) => b.kategoriId === kategoriId)

  if (!kategoriId) {
    return <p className="bantuan">Simpan kategorinya dulu, baru bahan bisa ditambahkan.</p>
  }

  return (
    <div className="tumpuk">
      <h3>Bahan di kategori ini</h3>
      {bahan.length === 0 ? <p className="bantuan">Belum ada bahan.</p> : null}
      <div className="daftar">
        {bahan.map((b) => (
          <div key={b.id} className="daftar-baris">
            <span style={{ flex: 1, minWidth: 0 }}>
              <span className="utama" style={{ display: 'block' }}>{b.nama}</span>
              {b.hargaTerakhir > 0 ? (
                <span className="lembut">terakhir {uang(b.hargaTerakhir)}</span>
              ) : null}
            </span>
            <button className="tombol tombol-kecil tombol-bahaya" onClick={() => void hapus('bahan', b.id)}>
              Hapus
            </button>
          </div>
        ))}
      </div>
      <div className="baris">
        <input
          value={nama}
          placeholder="Nama bahan baru"
          style={{ flex: 1 }}
          onChange={(e) => setNama(e.target.value)}
        />
        <button
          className="tombol"
          disabled={!nama.trim()}
          onClick={() => {
            void simpan('bahan', {
              nama: nama.trim(),
              kategoriId,
              satuan: 'buah',
              hargaTerakhir: 0,
            })
            setNama('')
          }}
        >
          Tambah
        </button>
      </div>
    </div>
  )
}
