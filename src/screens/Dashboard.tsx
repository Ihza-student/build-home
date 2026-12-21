import { useState } from 'react'
import type { Halaman } from '../App'
import { useToko } from '../state/toko'
import { Bilah, Kaca, KartuAngka, Kosong, Tanda } from '../components/dasar'
import { IkonKamera, IkonSetelan } from '../components/ikon'
import { FormNota } from './FormNota'
import { hariIni, persen, tanggalRamah, uang, uangPendek } from '../lib/format'
import {
  anggaranTotal,
  hidup,
  pengeluaranMingguIni,
  progressKeseluruhan,
  ringkasKategori,
  ringkasTahap,
  sisaAnggaran,
  totalPengeluaran,
  upahBelumDibayar,
} from '../lib/hitung'

export function Dashboard({ pindah }: { pindah: (h: Halaman) => void }) {
  const { db } = useToko()
  const [bukaNota, setBukaNota] = useState(false)

  const anggaran = anggaranTotal(db)
  const keluar = totalPengeluaran(db)
  const sisa = sisaAnggaran(db)
  const rasio = anggaran > 0 ? keluar / anggaran : 0
  const progress = progressKeseluruhan(db)
  const minggu = pengeluaranMingguIni(db)
  const belumBayar = upahBelumDibayar(db)

  const nadaAnggaran = rasio > 1 ? 'jebol' : rasio >= 0.75 ? 'waspada' : 'aman'
  const peringatan = ringkasTahap(db).filter((t) => t.biayaMendahului)
  const kategoriJebol = ringkasKategori(db).filter((k) => k.status === 'jebol')
  const notaTerakhir = hidup(db.nota)
    .sort((a, b) => (a.tanggal === b.tanggal ? b.diubah - a.diubah : b.tanggal.localeCompare(a.tanggal)))
    .slice(0, 4)
  const hadirHariIni = hidup(db.absensi).filter(
    (a) => a.tanggal === hariIni() && a.kehadiran !== 'libur',
  )
  const petaPekerja = new Map(hidup(db.pekerja).map((p) => [p.id, p]))

  if (anggaran === 0 && keluar === 0) {
    return (
      <>
        <header className="kepala-layar">
          <div>
            <h1>Build Home</h1>
            <p className="sub">Catatan pembangunan rumah</p>
          </div>
        </header>
        <Kaca>
          <Kosong
            judul="Mulai dari anggaran"
            pesan="Isi total anggaran dan target ukuran tiap pekerjaan, supaya aplikasi bisa membandingkan rencana dengan kenyataan."
            aksi={
              <div className="baris" style={{ flexWrap: 'wrap', justifyContent: 'center' }}>
                <button className="tombol tombol-utama" onClick={() => pindah('keuangan')}>
                  Atur anggaran
                </button>
                <button className="tombol" onClick={() => setBukaNota(true)}>
                  Foto nota dulu
                </button>
              </div>
            }
          />
        </Kaca>
        <FormNota terbuka={bukaNota} onTutup={() => setBukaNota(false)} langsungScan />
      </>
    )
  }

  return (
    <>
      <header className="kepala-layar">
        <div>
          <h1>Beranda</h1>
          <p className="sub">{hidup(db.proyek)[0]?.nama ?? 'Rumah kami'}</p>
        </div>
        <button className="tombol" onClick={() => pindah('pengaturan')} aria-label="Pengaturan dan sinkron">
          <IkonSetelan />
          <span className="hanya-lebar">Pengaturan</span>
        </button>
      </header>

      <Kaca>
        <div className="baris-antara">
          <div className="label">Sisa anggaran</div>
          <Tanda nada={nadaAnggaran}>
            {anggaran > 0 ? `${persen(rasio)} terpakai` : 'anggaran belum diisi'}
          </Tanda>
        </div>
        <div
          className="angka-besar"
          style={{ color: sisa < 0 ? 'var(--bahaya)' : undefined }}
        >
          {uang(sisa)}
        </div>
        <div className="lembut tabular" style={{ marginBottom: 10 }}>
          {uang(keluar)} keluar dari {uang(anggaran)}
        </div>
        <div className="bilah-ganda">
          <Bilah rasio={rasio} status={nadaAnggaran} label="Anggaran terpakai" />
          <Bilah rasio={progress} label="Progress pekerjaan" />
        </div>
        <div className="baris-antara" style={{ marginTop: 8 }}>
          <span className="bantuan">Biaya {persen(rasio)}</span>
          <span className="bantuan">Pekerjaan {persen(progress)}</span>
        </div>
      </Kaca>

      <div className="petak petak-auto">
        <KartuAngka label="Minggu ini" nilai={uangPendek(minggu)} catatan="bahan, upah, lainnya" />
        <KartuAngka
          label="Upah belum dibayar"
          nilai={uangPendek(belumBayar)}
          catatan={belumBayar > 0 ? 'segera dilunasi' : 'semua lunas'}
          nada={belumBayar > 0 ? 'waspada' : undefined}
        />
        <KartuAngka
          label="Pekerja hadir"
          nilai={`${hadirHariIni.length}`}
          catatan={hadirHariIni.length ? hadirHariIni.map((a) => petaPekerja.get(a.pekerjaId)?.nama ?? '?').join(', ') : 'belum ada absen hari ini'}
        />
      </div>

      {peringatan.length || kategoriJebol.length ? (
        <Kaca>
          <h2>Perlu diperhatikan</h2>
          <div className="tumpuk" style={{ marginTop: 10 }}>
            {kategoriJebol.map((k) => (
              <div key={k.kategori.id} className="baris-antara">
                <span>
                  <span className="titik-warna" style={{ background: k.kategori.warna, display: 'inline-block', marginRight: 8 }} />
                  {k.kategori.nama} lewat anggaran
                </span>
                <span className="tabular" style={{ color: 'var(--bahaya)' }}>
                  {uang(Math.abs(k.sisa))} lebih
                </span>
              </div>
            ))}
            {peringatan.map((t) => (
              <div key={t.tahap.id} className="baris-antara">
                <span>{t.tahap.nama}: biaya lari lebih cepat dari pekerjaan</span>
                <Tanda nada="waspada">
                  {persen(t.rasioUkuran)} kerja / {persen(t.rasioBiaya)} biaya
                </Tanda>
              </div>
            ))}
          </div>
        </Kaca>
      ) : null}

      <Kaca>
        <div className="baris-antara">
          <h2>Nota terakhir</h2>
          <button className="tombol tombol-kecil" onClick={() => pindah('nota')}>
            Lihat semua
          </button>
        </div>
        {notaTerakhir.length === 0 ? (
          <p className="lembut" style={{ marginTop: 10 }}>
            Belum ada nota tercatat.
          </p>
        ) : (
          <div className="daftar" style={{ marginTop: 6 }}>
            {notaTerakhir.map((n) => (
              <div key={n.id} className="daftar-baris">
                <span style={{ minWidth: 0, flex: 1 }}>
                  <span className="utama" style={{ display: 'block' }}>
                    {n.toko || 'Toko tidak tercatat'}
                  </span>
                  <span className="lembut">{tanggalRamah(n.tanggal)}</span>
                </span>
                <span className="tabular utama">{uang(n.total)}</span>
                {n.status === 'draf' ? <Tanda nada="waspada">Draf</Tanda> : null}
              </div>
            ))}
          </div>
        )}
      </Kaca>

      <button className="tombol tombol-utama tombol-scan hanya-sempit" onClick={() => setBukaNota(true)}>
        <IkonKamera />
        Foto nota
      </button>

      <FormNota terbuka={bukaNota} onTutup={() => setBukaNota(false)} langsungScan />
    </>
  )
}
