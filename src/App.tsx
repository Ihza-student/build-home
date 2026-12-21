import { useEffect, useState, type ReactElement } from 'react'
import { useToko } from './state/toko'
import {
  IkonAlat,
  IkonKamera,
  IkonLainnya,
  IkonNota,
  IkonPekerja,
  IkonProgress,
  IkonRumah,
  IkonSetelan,
  IkonUang,
} from './components/ikon'
import { Lembar } from './components/Lembar'
import { Dashboard } from './screens/Dashboard'
import { LayarNota } from './screens/LayarNota'
import { LayarProgress } from './screens/LayarProgress'
import { LayarKeuangan } from './screens/LayarKeuangan'
import { LayarPekerja } from './screens/LayarPekerja'
import { LayarAlat } from './screens/LayarAlat'
import { LayarPengaturan } from './screens/LayarPengaturan'
import { FormNota } from './screens/FormNota'

export type Halaman =
  | 'dashboard'
  | 'nota'
  | 'progress'
  | 'keuangan'
  | 'pekerja'
  | 'alat'
  | 'pengaturan'

type Butir = { id: Halaman; label: string; Ikon: (p: { className?: string }) => ReactElement }

const SEMUA: Butir[] = [
  { id: 'dashboard', label: 'Beranda', Ikon: IkonRumah },
  { id: 'nota', label: 'Nota', Ikon: IkonNota },
  { id: 'progress', label: 'Progress', Ikon: IkonProgress },
  { id: 'keuangan', label: 'Keuangan', Ikon: IkonUang },
  { id: 'pekerja', label: 'Pekerja', Ikon: IkonPekerja },
  { id: 'alat', label: 'Alat', Ikon: IkonAlat },
  { id: 'pengaturan', label: 'Pengaturan', Ikon: IkonSetelan },
]

// Di HP hanya empat tujuan yang muat di samping tombol foto nota.
// Sisanya masuk ke menu "Lainnya" yang muncul dari bawah.
const TAB_HP: Halaman[] = ['dashboard', 'nota', 'progress', 'keuangan']
const MENU_LAIN: Halaman[] = ['keuangan', 'pekerja', 'alat', 'pengaturan']

export default function App() {
  const { siap, roti, pengaturan, online } = useToko()
  const [halaman, setHalaman] = useState<Halaman>(() => {
    const dari = window.location.hash.replace('#', '')
    return (SEMUA.some((m) => m.id === dari) ? dari : 'dashboard') as Halaman
  })
  const [menuLain, setMenuLain] = useState(false)
  const [scan, setScan] = useState(false)

  useEffect(() => {
    window.location.hash = halaman
  }, [halaman])

  useEffect(() => {
    document.body.classList.toggle('tanpa-gerak', pengaturan.kurangiGerak)
  }, [pengaturan.kurangiGerak])

  const pindah = (h: Halaman) => {
    setHalaman(h)
    setMenuLain(false)
    window.scrollTo({ top: 0 })
  }

  if (!siap) {
    return (
      <div className="isi">
        <p className="lembut" style={{ marginTop: '35vh', textAlign: 'center' }}>
          Membuka catatan pembangunan...
        </p>
      </div>
    )
  }

  const tombolTab = (b: Butir, kelas = '') => (
    <button
      key={b.id}
      className={`tab-tombol ${kelas}`}
      aria-current={halaman === b.id ? 'page' : undefined}
      onClick={() => pindah(b.id)}
    >
      <b.Ikon />
      {b.label}
    </button>
  )

  return (
    <div className="rangka">
      <nav className="tab" aria-label="Menu utama">
        <div className="tab-merek hanya-lebar">
          <IkonRumah />
          Build Home
        </div>

        {/* Layar lebar: semua tujuan berjajar di sidebar. */}
        {SEMUA.map((b) => tombolTab(b, 'hanya-lebar'))}

        {/* HP: empat tujuan, tombol foto nota di tengah, sisanya di menu Lainnya. */}
        {TAB_HP.slice(0, 2).map((id) => tombolTab(SEMUA.find((b) => b.id === id)!, 'hanya-sempit'))}

        <div className="tab-pusat hanya-sempit">
          <button className="tombol-pusat" onClick={() => setScan(true)} aria-label="Foto nota">
            <IkonKamera />
          </button>
        </div>

        {TAB_HP.slice(2, 3).map((id) => tombolTab(SEMUA.find((b) => b.id === id)!, 'hanya-sempit'))}

        <button
          className="tab-tombol hanya-sempit"
          aria-current={MENU_LAIN.includes(halaman) ? 'page' : undefined}
          onClick={() => setMenuLain(true)}
        >
          <IkonLainnya />
          Lainnya
        </button>
      </nav>

      <main className="isi">
        {!online ? (
          <p className="lencana waspada" style={{ alignSelf: 'flex-start' }}>
            Tanpa internet · catatan tetap tersimpan di perangkat ini
          </p>
        ) : null}

        {halaman === 'dashboard' ? <Dashboard pindah={pindah} onScan={() => setScan(true)} /> : null}
        {halaman === 'nota' ? <LayarNota /> : null}
        {halaman === 'progress' ? <LayarProgress /> : null}
        {halaman === 'keuangan' ? <LayarKeuangan /> : null}
        {halaman === 'pekerja' ? <LayarPekerja /> : null}
        {halaman === 'alat' ? <LayarAlat pindah={pindah} /> : null}
        {halaman === 'pengaturan' ? <LayarPengaturan /> : null}
      </main>

      <Lembar
        terbuka={menuLain}
        onTutup={() => setMenuLain(false)}
        judul="Menu lainnya"
        keterangan="Bagian yang tidak muat di menu bawah."
      >
        <div className="menu-lembar">
          {MENU_LAIN.map((id) => {
            const b = SEMUA.find((x) => x.id === id)!
            return (
              <button key={id} onClick={() => pindah(id)}>
                <span className="chip kecil">
                  <b.Ikon />
                </span>
                {b.label}
              </button>
            )
          })}
        </div>
      </Lembar>

      <FormNota terbuka={scan} onTutup={() => setScan(false)} langsungScan />

      {roti ? (
        <div className={`roti ${roti.nada === 'bahaya' ? 'bahaya' : ''}`} role="status" aria-live="polite">
          {roti.pesan}
        </div>
      ) : null}
    </div>
  )
}
