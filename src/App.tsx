import { useEffect, useState, type ReactElement } from 'react'
import { useToko } from './state/toko'
import { IkonNota, IkonPekerja, IkonProgress, IkonRumah, IkonSetelan, IkonUang } from './components/ikon'
import { Dashboard } from './screens/Dashboard'
import { LayarNota } from './screens/LayarNota'
import { LayarProgress } from './screens/LayarProgress'
import { LayarKeuangan } from './screens/LayarKeuangan'
import { LayarPekerja } from './screens/LayarPekerja'
import { LayarPengaturan } from './screens/LayarPengaturan'

export type Halaman = 'dashboard' | 'nota' | 'progress' | 'keuangan' | 'pekerja' | 'pengaturan'

const MENU: Array<{ id: Halaman; label: string; Ikon: (p: { className?: string }) => ReactElement }> = [
  { id: 'dashboard', label: 'Beranda', Ikon: IkonRumah },
  { id: 'nota', label: 'Nota', Ikon: IkonNota },
  { id: 'progress', label: 'Progress', Ikon: IkonProgress },
  { id: 'keuangan', label: 'Keuangan', Ikon: IkonUang },
  { id: 'pekerja', label: 'Pekerja', Ikon: IkonPekerja },
]

export default function App() {
  const { siap, roti, pengaturan, online } = useToko()
  const [halaman, setHalaman] = useState<Halaman>(() => {
    const dari = window.location.hash.replace('#', '')
    return (MENU.some((m) => m.id === dari) || dari === 'pengaturan' ? dari : 'dashboard') as Halaman
  })

  useEffect(() => {
    window.location.hash = halaman
  }, [halaman])

  useEffect(() => {
    document.body.classList.toggle('tanpa-gerak', pengaturan.kurangiGerak)
  }, [pengaturan.kurangiGerak])

  if (!siap) {
    return (
      <div className="isi">
        <div className="kaca" style={{ marginTop: '30vh', textAlign: 'center' }}>
          <p className="lembut">Membuka catatan pembangunan...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="rangka">
      <nav className="tab" aria-label="Menu utama">
        {MENU.map(({ id, label, Ikon }) => (
          <button
            key={id}
            className="tab-tombol"
            aria-current={halaman === id ? 'page' : undefined}
            onClick={() => setHalaman(id)}
          >
            <Ikon />
            {label}
          </button>
        ))}
        <button
          key="pengaturan"
          className="tab-tombol hanya-lebar"
          aria-current={halaman === 'pengaturan' ? 'page' : undefined}
          onClick={() => setHalaman('pengaturan')}
        >
          <IkonSetelan />
          Pengaturan
        </button>
      </nav>

      <main className="isi">
        {!online ? (
          <div className="tanda waspada" style={{ alignSelf: 'flex-start' }}>
            Tanpa internet. Catatan tetap tersimpan di perangkat ini.
          </div>
        ) : null}

        {halaman === 'dashboard' ? <Dashboard pindah={setHalaman} /> : null}
        {halaman === 'nota' ? <LayarNota /> : null}
        {halaman === 'progress' ? <LayarProgress /> : null}
        {halaman === 'keuangan' ? <LayarKeuangan /> : null}
        {halaman === 'pekerja' ? <LayarPekerja /> : null}
        {halaman === 'pengaturan' ? <LayarPengaturan /> : null}
      </main>

      {roti ? (
        <div className={`roti ${roti.nada === 'bahaya' ? 'bahaya' : ''}`} role="status" aria-live="polite">
          {roti.pesan}
        </div>
      ) : null}
    </div>
  )
}
