// Satu wadah keadaan aplikasi. Semua layar membaca dari sini,
// dan setiap perubahan langsung ditulis ke IndexedDB.

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import {
  hapusBaris as hapusDb,
  idBaru,
  muatPengaturan,
  muatSemua,
  PENGATURAN_AWAL,
  simpanBanyak,
  simpanBaris,
  simpanPengaturan,
  tulisSemua,
} from '../lib/db'
import { buatDataAwal } from '../lib/awal'
import type { BasisData, NamaTabel, Pengaturan } from '../lib/types'
import { TABEL } from '../lib/types'

const KOSONG: BasisData = {
  proyek: [], kategori: [], bahan: [], tahap: [], pembeli: [],
  nota: [], pekerja: [], absensi: [], lainnya: [],
}

export interface Roti {
  id: string
  pesan: string
  nada: 'biasa' | 'bahaya'
}

interface Wadah {
  db: BasisData
  pengaturan: Pengaturan
  siap: boolean
  online: boolean
  roti: Roti | null
  /** Simpan satu baris. Id dan waktu ubah diisi otomatis bila kosong. */
  simpan: <T extends NamaTabel>(
    tabel: T,
    baris: Omit<BasisData[T][number], 'id' | 'diubah'> & { id?: string },
  ) => Promise<string>
  simpanSemua: <T extends NamaTabel>(tabel: T, baris: BasisData[T]) => Promise<void>
  hapus: (tabel: NamaTabel, id: string) => Promise<void>
  ubahPengaturan: (ubah: Partial<Pengaturan>) => Promise<void>
  muatUlang: () => Promise<void>
  terapkanData: (data: BasisData) => Promise<void>
  beriTahu: (pesan: string, nada?: Roti['nada']) => void
}

const Konteks = createContext<Wadah | null>(null)

export function PenyediaToko({ children }: { children: ReactNode }) {
  const [db, setDb] = useState<BasisData>(KOSONG)
  const [pengaturan, setPengaturan] = useState<Pengaturan>(PENGATURAN_AWAL)
  const [siap, setSiap] = useState(false)
  const [online, setOnline] = useState(navigator.onLine)
  const [roti, setRoti] = useState<Roti | null>(null)
  const jamRoti = useRef<number | undefined>(undefined)

  const muatUlang = useCallback(async () => {
    const data = await muatSemua()
    setDb(data)
  }, [])

  useEffect(() => {
    let batal = false
    ;(async () => {
      const [data, setelan] = await Promise.all([muatSemua(), muatPengaturan()])
      if (batal) return
      const kosong = TABEL.every((t) => (data[t]?.length ?? 0) === 0)
      if (kosong) {
        const awal = buatDataAwal()
        await tulisSemua(awal)
        setDb(awal)
      } else {
        setDb(data)
      }
      setPengaturan(setelan)
      setSiap(true)
    })()
    return () => {
      batal = true
    }
  }, [])

  useEffect(() => {
    const naik = () => setOnline(true)
    const turun = () => setOnline(false)
    window.addEventListener('online', naik)
    window.addEventListener('offline', turun)
    return () => {
      window.removeEventListener('online', naik)
      window.removeEventListener('offline', turun)
    }
  }, [])

  const beriTahu = useCallback((pesan: string, nada: Roti['nada'] = 'biasa') => {
    window.clearTimeout(jamRoti.current)
    const id = idBaru()
    setRoti({ id, pesan, nada })
    jamRoti.current = window.setTimeout(() => setRoti(null), nada === 'bahaya' ? 6000 : 3200)
  }, [])

  const simpan = useCallback<Wadah['simpan']>(async (tabel, baris) => {
    const id = (baris as { id?: string }).id ?? idBaru()
    const lengkap = { ...baris, id, diubah: Date.now() } as BasisData[typeof tabel][number]
    await simpanBaris(tabel, lengkap)
    setDb((lama) => {
      const daftar = [...(lama[tabel] as Array<{ id: string }>)]
      const i = daftar.findIndex((b) => b.id === id)
      if (i >= 0) daftar[i] = lengkap as { id: string }
      else daftar.push(lengkap as { id: string })
      return { ...lama, [tabel]: daftar } as BasisData
    })
    return id
  }, [])

  const simpanSemuaBaris = useCallback<Wadah['simpanSemua']>(async (tabel, baris) => {
    const bercap = baris.map((b) => ({ ...b, diubah: Date.now() })) as BasisData[typeof tabel]
    await simpanBanyak(tabel, bercap)
    setDb((lama) => {
      const peta = new Map((lama[tabel] as Array<{ id: string }>).map((b) => [b.id, b]))
      for (const b of bercap as Array<{ id: string }>) peta.set(b.id, b)
      return { ...lama, [tabel]: [...peta.values()] } as BasisData
    })
  }, [])

  const hapus = useCallback<Wadah['hapus']>(async (tabel, id) => {
    await hapusDb(tabel, id)
    setDb((lama) => ({
      ...lama,
      [tabel]: (lama[tabel] as Array<{ id: string; dihapus?: boolean; diubah: number }>).map((b) =>
        b.id === id ? { ...b, dihapus: true, diubah: Date.now() } : b,
      ),
    }) as BasisData)
  }, [])

  const ubahPengaturan = useCallback<Wadah['ubahPengaturan']>(async (ubah) => {
    setPengaturan((lama) => {
      const baru = { ...lama, ...ubah, diubah: Date.now() }
      void simpanPengaturan(baru)
      return baru
    })
  }, [])

  const terapkanData = useCallback<Wadah['terapkanData']>(async (data) => {
    await tulisSemua(data)
    setDb(data)
  }, [])

  const nilai = useMemo<Wadah>(
    () => ({
      db,
      pengaturan,
      siap,
      online,
      roti,
      simpan,
      simpanSemua: simpanSemuaBaris,
      hapus,
      ubahPengaturan,
      muatUlang,
      terapkanData,
      beriTahu,
    }),
    [db, pengaturan, siap, online, roti, simpan, simpanSemuaBaris, hapus, ubahPengaturan, muatUlang, terapkanData, beriTahu],
  )

  return <Konteks.Provider value={nilai}>{children}</Konteks.Provider>
}

export function useToko(): Wadah {
  const w = useContext(Konteks)
  if (!w) throw new Error('useToko dipakai di luar PenyediaToko')
  return w
}
