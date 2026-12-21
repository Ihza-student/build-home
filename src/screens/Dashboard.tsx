// Beranda. Perannya: dalam dua detik menjawab "uangnya masih cukup atau tidak,
// dan pekerjaannya sudah sejauh mana". Bukan layar untuk mengurus data.

import type { Halaman } from '../App'
import { useToko } from '../state/toko'
import {
  Cincin,
  GrafikBatang,
  Jalur,
  Kartu,
  Kosong,
  Stat,
  Ubin,
} from '../components/dasar'
import {
  IkonAlat,
  IkonKamera,
  IkonNota,
  IkonOrang,
  IkonPeringatan,
  IkonProgress,
  IkonSetelan,
  IkonUang,
} from '../components/ikon'
import { hariIni, persen, tanggalRamah, uang, uangPendek } from '../lib/format'
import {
  anggaranTotal,
  hidup,
  pengeluaranMingguIni,
  pengeluaranMingguan,
  progressKeseluruhan,
  ringkasKategori,
  ringkasTahap,
  sisaAnggaran,
  totalPengeluaran,
  upahBelumDibayar,
} from '../lib/hitung'

export function Dashboard({
  pindah,
  onScan,
}: {
  pindah: (h: Halaman) => void
  onScan: () => void
}) {
  const { db } = useToko()

  const anggaran = anggaranTotal(db)
  const keluar = totalPengeluaran(db)
  const sisa = sisaAnggaran(db)
  const rasio = anggaran > 0 ? keluar / anggaran : 0
  const progress = progressKeseluruhan(db)
  const minggu = pengeluaranMingguIni(db)
  const belumBayar = upahBelumDibayar(db)
  const mingguan = pengeluaranMingguan(db, 8)

  const mendahului = ringkasTahap(db).filter((t) => t.biayaMendahului)
  const kategoriJebol = ringkasKategori(db).filter((k) => k.status === 'jebol')
  const draf = hidup(db.nota).filter((n) => n.status === 'draf')
  const notaTerakhir = hidup(db.nota)
    .sort((a, b) => (a.tanggal === b.tanggal ? b.diubah - a.diubah : b.tanggal.localeCompare(a.tanggal)))
    .slice(0, 4)
  const hadirHariIni = hidup(db.absensi).filter(
    (a) => a.tanggal === hariIni() && a.kehadiran !== 'libur',
  )
  const petaPekerja = new Map(hidup(db.pekerja).map((p) => [p.id, p]))
  // Cukup dua nama di layar HP, sisanya dihitung. Daftar panjang bikin
  // blok ini melipat tiga baris dan menutupi angkanya.
  const semuaNamaHadir = hadirHariIni.map((a) => petaPekerja.get(a.pekerjaId)?.nama ?? '?')
  const namaHadir =
    semuaNamaHadir.length > 2
      ? `${semuaNamaHadir.slice(0, 2).join(', ')} dan ${semuaNamaHadir.length - 2} lagi`
      : semuaNamaHadir.join(', ')

  const adaPerhatian =
    kategoriJebol.length > 0 || mendahului.length > 0 || belumBayar > 0 || draf.length > 0

  const kepala = (
    <header className="kepala-layar">
      <div>
        <h1>Beranda</h1>
        <p className="sub">{hidup(db.proyek)[0]?.nama ?? 'Rumah kami'}</p>
      </div>
      <button
        className="tombol tombol-kecil hanya-sempit"
        onClick={() => pindah('pengaturan')}
        aria-label="Pengaturan"
      >
        <IkonSetelan />
      </button>
    </header>
  )

  const aksiCepat = (
    <Kartu className="rapat">
      <div className="ubin-petak">
        <Ubin nama="Foto nota" ikon={<IkonKamera />} onClick={onScan} />
        <Ubin nama="Progress" ikon={<IkonProgress />} nada="hijau" onClick={() => pindah('progress')} />
        <Ubin nama="Pekerja" ikon={<IkonOrang />} nada="ungu" onClick={() => pindah('pekerja')} />
        <Ubin nama="Hitung bahan" ikon={<IkonAlat />} nada="oranye" onClick={() => pindah('alat')} />
      </div>
    </Kartu>
  )

  // Belum ada apa pun: satu jalan masuk saja, bukan dua tombol sejajar.
  if (anggaran === 0 && keluar === 0) {
    return (
      <>
        {kepala}
        <Kartu>
          <Kosong
            judul="Mulai dari anggaran"
            pesan="Isi total anggaran dan target ukuran tiap pekerjaan. Setelah itu aplikasi bisa membandingkan rencana dengan kenyataan di lapangan."
            aksi={
              <button className="tombol tombol-utama" onClick={() => pindah('keuangan')}>
                Atur anggaran
              </button>
            }
          />
        </Kartu>
        {aksiCepat}
      </>
    )
  }

  return (
    <>
      {kepala}

      {/* Berita utama: sisa uang, lalu dua rel sejajar supaya ketimpangan terlihat */}
      <Kartu className="sorot">
        <div className="label">Sisa uang</div>
        <div className="angka-besar">{uang(sisa)}</div>
        <p className="lembut tabular">
          {anggaran > 0
            ? `${uangPendek(keluar)} terpakai dari ${uangPendek(anggaran)}`
            : `${uangPendek(keluar)} sudah keluar, anggaran belum diisi`}
        </p>

        <div style={{ marginTop: 10 }}>
          <Jalur nama="Biaya" rasio={rasio} nada={rasio > 1 ? 'jebol' : 'biaya'} />
          <Jalur nama="Pekerjaan" rasio={progress} nada="kerja" />
        </div>

        <div className="sorot-petak">
          <div>
            <div className="label">Minggu ini</div>
            <div className="angka">{uangPendek(minggu)}</div>
          </div>
          <div>
            <div className="label">Hadir hari ini</div>
            <div className="angka">{hadirHariIni.length ? `${hadirHariIni.length} orang` : '-'}</div>
          </div>
          <div>
            <div className="label">Upah tertunda</div>
            <div className="angka">{belumBayar > 0 ? uangPendek(belumBayar) : 'lunas'}</div>
          </div>
        </div>
      </Kartu>

      {aksiCepat}

      <div className="petak petak-2">
        <Kartu>
          <div className="baris" style={{ gap: 'var(--sela-3)' }}>
            <Cincin rasio={progress} warna="hijau" label="jadi" />
            <div style={{ minWidth: 0 }}>
              <h2>Pekerjaan</h2>
              <p className="lembut">
                {hidup(db.tahap).filter((t) => t.targetUkuran > 0 && t.ukuranTerpasang >= t.targetUkuran).length} dari{' '}
                {hidup(db.tahap).filter((t) => t.targetUkuran > 0).length} tahap selesai
              </p>
              <button className="tombol-teks" onClick={() => pindah('progress')}>
                Lihat per tahap
              </button>
            </div>
          </div>
        </Kartu>

        <Kartu>
          <div className="baris-antara">
            <h2>Pengeluaran 8 minggu</h2>
            <span className="bantuan">{namaHadir ? `hadir: ${namaHadir}` : ''}</span>
          </div>
          <GrafikBatang data={mingguan.map((m) => ({ nama: m.nama, nilai: m.nilai }))} />
        </Kartu>
      </div>

      {adaPerhatian ? (
        <Kartu>
          <div className="kepala-kartu">
            <h2>Perlu perhatian</h2>
            <span className="chip kecil oranye">
              <IkonPeringatan />
            </span>
          </div>
          <div className="tumpuk">
            {belumBayar > 0 ? (
              <button className="perhatian" onClick={() => pindah('pekerja')}>
                <span className="chip kecil ungu">
                  <IkonOrang />
                </span>
                <span className="isi-perhatian">
                  <span className="judul">Upah belum dibayar</span>
                  <span className="bantuan tabular">{uang(belumBayar)}</span>
                </span>
              </button>
            ) : null}

            {kategoriJebol.map((k) => (
              <div key={k.kategori.id} className="perhatian bahaya">
                <span className="chip kecil merah">
                  <IkonUang />
                </span>
                <span className="isi-perhatian">
                  <span className="judul">{k.kategori.nama} lewat anggaran</span>
                  <span className="bantuan tabular">
                    lebih {uang(Math.abs(k.sisa))} dari {uangPendek(k.anggaran)}
                  </span>
                </span>
              </div>
            ))}

            {mendahului.map((t) => (
              <div key={t.tahap.id} className="perhatian">
                <span className="chip kecil oranye">
                  <IkonProgress />
                </span>
                <span className="isi-perhatian">
                  <span className="judul">{t.tahap.nama}: biaya lebih cepat dari pekerjaan</span>
                  <span className="bantuan tabular">
                    pekerjaan {persen(t.rasioUkuran)}, biaya {persen(t.rasioBiaya)}
                  </span>
                </span>
              </div>
            ))}

            {draf.length ? (
              <button className="perhatian info" onClick={() => pindah('nota')}>
                <span className="chip kecil">
                  <IkonNota />
                </span>
                <span className="isi-perhatian">
                  <span className="judul">{draf.length} nota belum dikunci</span>
                  <span className="bantuan">belum ikut dihitung sebagai pengeluaran tetap</span>
                </span>
              </button>
            ) : null}
          </div>
        </Kartu>
      ) : null}

      <Kartu>
        <div className="kepala-kartu">
          <h2>Nota terakhir</h2>
          <button className="tombol-teks" onClick={() => pindah('nota')}>
            Semua nota
          </button>
        </div>
        {notaTerakhir.length === 0 ? (
          <p className="lembut">Belum ada nota tercatat.</p>
        ) : (
          <div className="daftar">
            {notaTerakhir.map((n) => (
              <div key={n.id} className="daftar-baris">
                <span className="chip kecil">
                  <IkonNota />
                </span>
                <span className="isi-baris">
                  <span className="utama" style={{ display: 'block' }}>
                    {n.toko || 'Toko tidak tercatat'}
                  </span>
                  <span className="bantuan">
                    {tanggalRamah(n.tanggal)}
                    {n.status === 'draf' ? ' \u00b7 belum dikunci' : ''}
                  </span>
                </span>
                <span
                  className="tabular utama"
                  style={n.status === 'draf' ? { color: 'var(--teks-3)' } : undefined}
                >
                  {uang(n.total)}
                </span>
              </div>
            ))}
          </div>
        )}
      </Kartu>

      <div className="petak petak-auto">
        <Stat
          label="Total keluar"
          nilai={uangPendek(keluar)}
          catatan={`${persen(rasio)} dari anggaran`}
          ikon={<IkonUang />}
        />
        <Stat
          label="Nota tercatat"
          nilai={`${hidup(db.nota).length}`}
          catatan={draf.length ? `${draf.length} masih draf` : 'semua terkunci'}
          ikon={<IkonNota />}
          nada="hijau"
        />
        <Stat
          label="Pekerja aktif"
          nilai={`${hidup(db.pekerja).filter((p) => p.aktif).length}`}
          catatan={namaHadir || 'belum ada absensi hari ini'}
          ikon={<IkonOrang />}
          nada="ungu"
        />
      </div>
    </>
  )
}
