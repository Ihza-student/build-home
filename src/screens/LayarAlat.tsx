// Alat bantu. Perannya: menjawab "berapa bahannya, berapa harganya sekarang,
// dan bagaimana menyimpan catatannya". Bukan layar untuk mencatat pengeluaran.

import { useMemo, useState } from 'react'
import type { Halaman } from '../App'
import { useToko } from '../state/toko'
import { Isian, IsianPilih, IsianUang, Kartu, KepalaKartu, Kosong, Lencana } from '../components/dasar'
import { IkonCari, IkonCetak, IkonKalkulator, IkonLabel, IkonUnduh } from '../components/ikon'
import { RESEP, hitungEstimasi } from '../lib/estimasi'
import { hidup, riwayatHarga } from '../lib/hitung'
import { SATUAN_LABEL } from '../lib/types'
import { jumlah, persen, tanggalPendek, uang, uangPendek } from '../lib/format'
import { csvAbsensi, csvKeuangan, csvNota, csvRincian, unduhTeks } from '../lib/ekspor'

type Bagian = 'hitung' | 'harga' | 'simpan'

const BAGIAN: Array<{ id: Bagian; nama: string }> = [
  { id: 'hitung', nama: 'Hitung bahan' },
  { id: 'harga', nama: 'Harga bahan' },
  { id: 'simpan', nama: 'Laporan' },
]

export function LayarAlat({ pindah }: { pindah: (h: Halaman) => void }) {
  const [bagian, setBagian] = useState<Bagian>('hitung')

  return (
    <>
      <header className="kepala-layar">
        <div>
          <h1>Alat</h1>
          <p className="sub">Hitung kebutuhan, bandingkan harga, simpan laporan</p>
        </div>
      </header>

      <div className="pil-bungkus">
        {BAGIAN.map((b) => (
          <button
            key={b.id}
            className="pil"
            aria-pressed={bagian === b.id}
            onClick={() => setBagian(b.id)}
          >
            {b.nama}
          </button>
        ))}
      </div>

      {bagian === 'hitung' ? <Kalkulator /> : null}
      {bagian === 'harga' ? <DaftarHarga /> : null}
      {bagian === 'simpan' ? <Laporan pindah={pindah} /> : null}
    </>
  )
}

/* ---------- Hitung kebutuhan bahan ---------- */

function Kalkulator() {
  const { db } = useToko()
  const [resepId, setResepId] = useState(RESEP[0]!.id)
  const [panjang, setPanjang] = useState(0)
  const [tinggi, setTinggi] = useState(0)
  const [tebal, setTebal] = useState(0)
  const [banyak, setBanyak] = useState(1)
  const [manual, setManual] = useState(0)
  const [lebih, setLebih] = useState(5)

  const resep = RESEP.find((r) => r.id === resepId) ?? RESEP[0]!
  const pakaiTebal = resep.satuanKerja === 'm3'

  // Upah diambil dari pekerja yang sudah terdaftar, bukan angka tebakan.
  const pekerja = hidup(db.pekerja).filter((p) => p.aktif)
  const rata = (saring: (peran: string) => boolean, cadangan: number) => {
    const cocok = pekerja.filter((p) => saring(p.peran.toLowerCase()) && p.upahHarian > 0)
    if (!cocok.length) return cadangan
    return Math.round(cocok.reduce((s, p) => s + p.upahHarian, 0) / cocok.length)
  }
  const [upahTukang, setUpahTukang] = useState(() => rata((p) => p.includes('tukang') || p.includes('mandor'), 0))
  const [upahKenek, setUpahKenek] = useState(() => rata((p) => p.includes('kenek') || p.includes('laden'), 0))

  const hitungVolume = panjang * (tinggi || 1) * (pakaiTebal ? tebal || 1 : 1) * (banyak || 1)
  const volume = manual > 0 ? manual : hitungVolume

  const hargaDikenal = useMemo(
    () => riwayatHarga(db).map((h) => ({ nama: h.nama, harga: h.terakhir })),
    [db],
  )

  const hasil = useMemo(
    () => hitungEstimasi(resep, volume, hargaDikenal, upahTukang, upahKenek, lebih),
    [resep, volume, hargaDikenal, upahTukang, upahKenek, lebih],
  )

  const adaYangKosong = hasil.butir.some((b) => !b.adaHarga)

  return (
    <>
      <Kartu>
        <KepalaKartu
          judul="Ukuran pekerjaan"
          keterangan="Isi ukuran di lapangan, aplikasi menghitung bahan dan hari kerjanya."
        />
        <div className="tumpuk">
          <IsianPilih
            label="Jenis pekerjaan"
            value={resepId}
            onChange={(e) => setResepId(e.target.value)}
            bantuan={resep.keterangan}
          >
            {RESEP.map((r) => (
              <option key={r.id} value={r.id}>
                {r.nama}
              </option>
            ))}
          </IsianPilih>

          <div className="petak petak-auto">
            <Isian label="Panjang (m)">
              <input
                inputMode="decimal"
                value={panjang || ''}
                placeholder="0"
                onChange={(e) => setPanjang(Number(e.target.value.replace(',', '.')) || 0)}
              />
            </Isian>
            <Isian label={pakaiTebal ? 'Lebar (m)' : 'Tinggi (m)'}>
              <input
                inputMode="decimal"
                value={tinggi || ''}
                placeholder="0"
                onChange={(e) => setTinggi(Number(e.target.value.replace(',', '.')) || 0)}
              />
            </Isian>
            {pakaiTebal ? (
              <Isian label="Tebal (m)">
                <input
                  inputMode="decimal"
                  value={tebal || ''}
                  placeholder="0"
                  onChange={(e) => setTebal(Number(e.target.value.replace(',', '.')) || 0)}
                />
              </Isian>
            ) : null}
            <Isian label="Banyak bidang">
              <input
                inputMode="numeric"
                value={banyak || ''}
                placeholder="1"
                onChange={(e) => setBanyak(Number(e.target.value) || 0)}
              />
            </Isian>
          </div>

          <div className="perhatian info">
            <span className={`chip kecil ${volume > 0 ? '' : 'oranye'}`}>
              <IkonKalkulator />
            </span>
            <span className="isi-perhatian">
              <span className="judul">
                Volume {jumlah(volume)} {SATUAN_LABEL[resep.satuanKerja]}
              </span>
              <span className="bantuan">
                {manual > 0
                  ? 'Diisi langsung, ukuran di atas diabaikan.'
                  : `${jumlah(panjang)} x ${jumlah(tinggi || 1)}${pakaiTebal ? ` x ${jumlah(tebal || 1)}` : ''} x ${banyak || 1} bidang`}
              </span>
            </span>
          </div>

          <div className="petak petak-auto">
            <Isian label="Isi volume langsung" bantuan="Kosongkan bila sudah pakai ukuran di atas">
              <input
                inputMode="decimal"
                value={manual || ''}
                placeholder="0"
                onChange={(e) => setManual(Number(e.target.value.replace(',', '.')) || 0)}
              />
            </Isian>
            <Isian label="Dilebihkan (%)" bantuan="Untuk bahan yang pecah atau terbuang">
              <input
                inputMode="numeric"
                value={lebih}
                onChange={(e) => setLebih(Number(e.target.value) || 0)}
              />
            </Isian>
          </div>

          <div className="petak petak-auto">
            <IsianUang label="Upah tukang per hari" nilai={upahTukang} onNilai={setUpahTukang} />
            <IsianUang label="Upah kenek per hari" nilai={upahKenek} onNilai={setUpahKenek} />
          </div>
        </div>
      </Kartu>

      <Kartu className="sorot">
        <div className="label">Perkiraan biaya</div>
        <div className="angka-besar">{uang(hasil.total)}</div>
        <p className="lembut">
          {resep.nama.toLowerCase()} {jumlah(volume)} {SATUAN_LABEL[resep.satuanKerja]}
        </p>
        <div className="sorot-petak">
          <div>
            <div className="label">Bahan</div>
            <div className="angka">{uangPendek(hasil.biayaBahan)}</div>
          </div>
          <div>
            <div className="label">Upah</div>
            <div className="angka">{uangPendek(hasil.biayaUpah)}</div>
          </div>
          <div>
            <div className="label">Hari tukang</div>
            <div className="angka">{jumlah(Math.ceil(hasil.hariTukang))}</div>
          </div>
          <div>
            <div className="label">Hari kenek</div>
            <div className="angka">{jumlah(Math.ceil(hasil.hariKenek))}</div>
          </div>
        </div>
      </Kartu>

      <Kartu>
        <KepalaKartu judul="Daftar belanja" keterangan="Sudah termasuk kelebihan yang kamu isi." />
        {volume <= 0 ? (
          <Kosong judul="Ukurannya belum diisi" pesan="Isi panjang dan tinggi dulu, hasilnya langsung muncul di sini." />
        ) : (
          <table className="tabel">
            <thead>
              <tr>
                <th>Bahan</th>
                <th className="angka">Perlu</th>
                <th className="angka">Harga</th>
                <th className="angka">Biaya</th>
              </tr>
            </thead>
            <tbody>
              {hasil.butir.map((b) => (
                <tr key={b.nama}>
                  <td>
                    {b.nama}
                    {!b.adaHarga ? (
                      <>
                        <br />
                        <Lencana nada="waspada">harga belum tercatat</Lencana>
                      </>
                    ) : null}
                  </td>
                  <td className="angka">
                    {jumlah(Math.ceil(b.jumlah * 100) / 100)} {SATUAN_LABEL[b.satuan]}
                  </td>
                  <td className="angka">{b.adaHarga ? uangPendek(b.harga) : '-'}</td>
                  <td className="angka utama">{b.adaHarga ? uangPendek(b.biaya) : '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {adaYangKosong && volume > 0 ? (
          <p className="bantuan" style={{ marginTop: 12 }}>
            Bahan bertanda kuning belum pernah masuk nota, jadi harganya belum bisa dihitung. Catat
            satu nota bahan itu, lalu buka lagi halaman ini.
          </p>
        ) : null}
        <p className="bantuan" style={{ marginTop: 10 }}>
          Angka ini perkiraan kasar untuk belanja, bukan pengganti hitungan RAB oleh ahli.
        </p>
      </Kartu>
    </>
  )
}

/* ---------- Harga bahan ---------- */

function DaftarHarga() {
  const { db } = useToko()
  const [cari, setCari] = useState('')
  const semua = useMemo(() => riwayatHarga(db), [db])
  const daftar = semua.filter((h) => h.nama.toLowerCase().includes(cari.trim().toLowerCase()))
  const naik = semua.filter((h) => h.naikPersen > 0.1)

  return (
    <>
      {naik.length ? (
        <Kartu className="rapat">
          <div className="perhatian">
            <span className="chip kecil oranye">
              <IkonLabel />
            </span>
            <span className="isi-perhatian">
              <span className="judul">{naik.length} bahan naik lebih dari 10%</span>
              <span className="bantuan">
                dibanding harga termurah yang pernah kamu bayar: {naik.slice(0, 3).map((h) => h.nama).join(', ')}
              </span>
            </span>
          </div>
        </Kartu>
      ) : null}

      <Kartu>
        <KepalaKartu
          judul="Harga yang pernah dibayar"
          keterangan="Diambil dari rincian nota yang sudah dikunci."
        />
        <div className="cari" style={{ marginBottom: 12 }}>
          <IkonCari />
          <input
            value={cari}
            placeholder="Cari bahan, misalnya semen"
            onChange={(e) => setCari(e.target.value)}
          />
        </div>

        {semua.length === 0 ? (
          <Kosong
            judul="Belum ada harga tersimpan"
            pesan="Setiap nota yang dikunci akan menambah daftar harga di sini, lengkap dengan toko termurahnya."
          />
        ) : daftar.length === 0 ? (
          <p className="lembut">Tidak ada bahan yang cocok dengan "{cari}".</p>
        ) : (
          <div className="daftar">
            {daftar.map((h) => (
              <div key={h.nama} className="daftar-baris">
                <span className="isi-baris">
                  <span className="utama" style={{ display: 'block' }}>
                    {h.nama}
                  </span>
                  <span className="bantuan">
                    termurah {uangPendek(h.termurah)} di {h.tokoTermurah} &middot; {h.banyakBeli}x beli
                    &middot; {tanggalPendek(h.tanggalTerakhir)}
                  </span>
                </span>
                <span style={{ textAlign: 'right' }}>
                  <span className="utama tabular" style={{ display: 'block' }}>
                    {uang(h.terakhir)}
                  </span>
                  {h.naikPersen > 0.001 ? (
                    <Lencana nada={h.naikPersen > 0.1 ? 'jebol' : 'waspada'}>
                      naik {persen(h.naikPersen)}
                    </Lencana>
                  ) : (
                    <Lencana nada="aman">harga terbaik</Lencana>
                  )}
                </span>
              </div>
            ))}
          </div>
        )}
      </Kartu>
    </>
  )
}

/* ---------- Laporan dan ekspor ---------- */

function Laporan({ pindah }: { pindah: (h: Halaman) => void }) {
  const { db, beriTahu } = useToko()
  const proyek = hidup(db.proyek)[0]

  const simpan = (nama: string, isi: string, banyak: number) => {
    if (banyak === 0) {
      beriTahu('Belum ada data untuk diekspor', 'bahaya')
      return
    }
    unduhTeks(nama, isi)
    beriTahu(`${nama} tersimpan di folder unduhan`)
  }

  const nama = (proyek?.nama ?? 'build-home').toLowerCase().replace(/[^a-z0-9]+/g, '-')

  return (
    <>
      <Kartu>
        <KepalaKartu
          judul="Cetak laporan"
          keterangan="Halaman keuangan dan progress bisa langsung dicetak atau disimpan jadi PDF."
        />
        <div className="tumpuk">
          <button className="tombol tombol-utama" onClick={() => window.print()}>
            <IkonCetak />
            Cetak halaman ini
          </button>
          <div className="petak petak-auto">
            <button className="tombol" onClick={() => pindah('keuangan')}>
              Buka keuangan
            </button>
            <button className="tombol" onClick={() => pindah('progress')}>
              Buka progress
            </button>
          </div>
          <p className="bantuan">
            Buka halaman yang mau dicetak, lalu tekan cetak di sana. Tombol dan menu otomatis hilang
            saat dicetak, jadi kertasnya bersih.
          </p>
        </div>
      </Kartu>

      <Kartu>
        <KepalaKartu
          judul="Ekspor ke Excel"
          keterangan="Berkas CSV, bisa dibuka di Excel atau Google Sheets."
        />
        <div className="petak petak-2">
          <button
            className="tombol"
            onClick={() => simpan(`${nama}-nota.csv`, csvNota(db), hidup(db.nota).length)}
          >
            <IkonUnduh />
            Daftar nota
          </button>
          <button
            className="tombol"
            onClick={() => simpan(`${nama}-rincian-bahan.csv`, csvRincian(db), hidup(db.nota).length)}
          >
            <IkonUnduh />
            Rincian bahan
          </button>
          <button
            className="tombol"
            onClick={() => simpan(`${nama}-absensi.csv`, csvAbsensi(db), hidup(db.absensi).length)}
          >
            <IkonUnduh />
            Absensi pekerja
          </button>
          <button
            className="tombol"
            onClick={() =>
              simpan(
                `${nama}-pengeluaran.csv`,
                csvKeuangan(db),
                hidup(db.nota).length + hidup(db.absensi).length + hidup(db.lainnya).length,
              )
            }
          >
            <IkonUnduh />
            Semua pengeluaran
          </button>
        </div>
        <p className="bantuan" style={{ marginTop: 12 }}>
          Foto nota tidak ikut di berkas CSV. Untuk cadangan lengkap termasuk foto, pakai sinkron
          GitHub di halaman Pengaturan.
        </p>
      </Kartu>
    </>
  )
}
