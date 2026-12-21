// Potongan tampilan kecil yang dipakai berulang.
// Semua grafik digambar sendiri dengan SVG, tanpa paket tambahan,
// supaya aplikasi tetap ringan dan bisa dibuka tanpa internet.

import type { HTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from 'react'
import { bacaAngka, uang } from '../lib/format'

export function Kartu({
  children,
  className = '',
  ...sisa
}: { children: ReactNode; className?: string } & HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={`kartu ${className}`} {...sisa}>
      {children}
    </div>
  )
}

/** Nama lama, dibiarkan supaya layar yang belum dirapikan tetap jalan. */
export const Kaca = Kartu

export function KepalaKartu({
  judul,
  aksi,
  keterangan,
}: {
  judul: string
  keterangan?: string
  aksi?: ReactNode
}) {
  return (
    <div className="kepala-kartu">
      <div style={{ minWidth: 0 }}>
        <h2>{judul}</h2>
        {keterangan ? <p className="bantuan">{keterangan}</p> : null}
      </div>
      {aksi}
    </div>
  )
}

export function Isian({
  label,
  bantuan,
  children,
}: {
  label: string
  bantuan?: string
  children: ReactNode
}) {
  return (
    <label className="isian">
      <span>{label}</span>
      {children}
      {bantuan ? <span className="bantuan">{bantuan}</span> : null}
    </label>
  )
}

export function IsianTeks({
  label,
  bantuan,
  ...sisa
}: { label: string; bantuan?: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <Isian label={label} bantuan={bantuan}>
      <input {...sisa} />
    </Isian>
  )
}

export function IsianPilih({
  label,
  bantuan,
  children,
  ...sisa
}: { label: string; bantuan?: string; children: ReactNode } & SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <Isian label={label} bantuan={bantuan}>
      <select {...sisa}>{children}</select>
    </Isian>
  )
}

/** Isian uang: menerima ketikan bebas seperti "1.250.000" atau "85rb". */
export function IsianUang({
  label,
  nilai,
  onNilai,
  bantuan,
}: {
  label: string
  nilai: number
  onNilai: (n: number) => void
  bantuan?: string
}) {
  return (
    <Isian label={label} bantuan={bantuan ?? (nilai > 0 ? uang(nilai) : 'Boleh ditulis 85rb atau 1,2jt')}>
      <input
        inputMode="decimal"
        value={nilai ? nilai.toLocaleString('id-ID') : ''}
        placeholder="0"
        onChange={(e) => onNilai(bacaAngka(e.target.value))}
      />
    </Isian>
  )
}

export type NadaBilah = 'aman' | 'waspada' | 'jebol' | 'tanpa-anggaran' | 'biaya' | 'kerja'

export function Bilah({
  rasio,
  status,
  label,
}: {
  rasio: number
  status?: NadaBilah
  label?: string
}) {
  const kelas = status && status !== 'tanpa-anggaran' ? status : ''
  return (
    <div
      className={`bilah ${kelas}`}
      role="progressbar"
      aria-valuenow={Math.round(Math.min(1, rasio) * 100)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
    >
      <i style={{ width: `${Math.min(100, Math.max(0, rasio * 100))}%` }} />
    </div>
  )
}

/** Satu rel pembanding: nama di kiri, bilah di tengah, persen di kanan. */
export function Jalur({
  nama,
  rasio,
  nada,
}: {
  nama: string
  rasio: number
  nada?: NadaBilah
}) {
  return (
    <div className="jalur">
      <span className="nama">{nama}</span>
      <Bilah rasio={rasio} status={nada} label={nama} />
      <span className="angka">{Math.round(Math.min(999, rasio * 100))}%</span>
    </div>
  )
}

export function Lencana({ nada, children }: { nada?: string; children: ReactNode }) {
  return <span className={`lencana ${nada ?? ''}`}>{children}</span>
}

export function Tanda({ nada, children }: { nada?: string; children: ReactNode }) {
  return <span className={`tanda ${nada ?? ''}`}>{children}</span>
}

const WARNA_NADA: Record<string, string> = {
  biru: 'var(--biru)',
  hijau: 'var(--hijau)',
  oranye: 'var(--oranye)',
  merah: 'var(--merah)',
  ungu: 'var(--ungu)',
}

/** Cincin progres. Dipakai untuk angka tunggal yang harus langsung terbaca. */
export function Cincin({
  rasio,
  ukuran = 112,
  tebal = 11,
  warna = 'hijau',
  label,
  isi,
}: {
  rasio: number
  ukuran?: number
  tebal?: number
  warna?: 'biru' | 'hijau' | 'oranye' | 'merah' | 'ungu'
  label?: string
  isi?: ReactNode
}) {
  const r = (ukuran - tebal) / 2
  const keliling = 2 * Math.PI * r
  const isiRasio = Math.max(0, Math.min(1, rasio))
  return (
    <div className="cincin" style={{ width: ukuran, height: ukuran }}>
      <svg width={ukuran} height={ukuran} aria-hidden="true">
        <circle
          cx={ukuran / 2}
          cy={ukuran / 2}
          r={r}
          fill="none"
          stroke="var(--rel)"
          strokeWidth={tebal}
        />
        <circle
          cx={ukuran / 2}
          cy={ukuran / 2}
          r={r}
          fill="none"
          stroke={WARNA_NADA[warna]}
          strokeWidth={tebal}
          strokeLinecap="round"
          strokeDasharray={`${keliling * isiRasio} ${keliling}`}
          style={{ transition: 'stroke-dasharray .5s cubic-bezier(.22,.9,.3,1)' }}
        />
      </svg>
      <div className="isi-cincin">
        {isi ?? (
          <>
            <span className="angka">{Math.round(rasio * 100)}%</span>
            {label ? <span className="kecil">{label}</span> : null}
          </>
        )}
      </div>
    </div>
  )
}

export interface PotonganDonat {
  nama: string
  nilai: number
  warna: string
}

/** Donat kategori: bagian mana yang paling banyak makan uang. */
export function Donat({
  data,
  ukuran = 140,
  tebal = 22,
  tengah,
}: {
  data: PotonganDonat[]
  ukuran?: number
  tebal?: number
  tengah?: ReactNode
}) {
  const total = data.reduce((s, d) => s + Math.max(0, d.nilai), 0)
  const r = (ukuran - tebal) / 2
  const keliling = 2 * Math.PI * r
  let jalan = 0

  return (
    <div className="cincin" style={{ width: ukuran, height: ukuran }}>
      <svg width={ukuran} height={ukuran} aria-hidden="true">
        <circle cx={ukuran / 2} cy={ukuran / 2} r={r} fill="none" stroke="var(--rel)" strokeWidth={tebal} />
        {total > 0
          ? data.map((d) => {
              const bagian = Math.max(0, d.nilai) / total
              const potong = (
                <circle
                  key={d.nama}
                  cx={ukuran / 2}
                  cy={ukuran / 2}
                  r={r}
                  fill="none"
                  stroke={d.warna}
                  strokeWidth={tebal}
                  strokeDasharray={`${keliling * bagian} ${keliling}`}
                  strokeDashoffset={-keliling * jalan}
                />
              )
              jalan += bagian
              return potong
            })
          : null}
      </svg>
      {tengah ? <div className="isi-cincin">{tengah}</div> : null}
    </div>
  )
}

export interface BatangData {
  nama: string
  nilai: number
}

/** Grafik batang sederhana, misalnya pengeluaran delapan minggu terakhir. */
export function GrafikBatang({ data }: { data: BatangData[] }) {
  const puncak = Math.max(1, ...data.map((d) => d.nilai))
  return (
    <div className="grafik-batang">
      {data.map((d, i) => (
        <div key={`${d.nama}-${i}`} className={`kolom ${d.nilai === puncak && d.nilai > 0 ? 'puncak' : ''}`}>
          <div
            className="batang"
            style={{ height: `${Math.max(3, (d.nilai / puncak) * 100)}%` }}
            title={`${d.nama}: ${d.nilai}`}
          />
          <span className="nama">{d.nama}</span>
        </div>
      ))}
    </div>
  )
}

export function Kosong({
  judul,
  pesan,
  aksi,
}: {
  judul: string
  pesan: string
  aksi?: ReactNode
}) {
  return (
    <div className="kosong">
      <h3>{judul}</h3>
      <p>{pesan}</p>
      {aksi}
    </div>
  )
}

/** Kartu angka kecil dengan ikon berwarna lembut. */
export function Stat({
  label,
  nilai,
  catatan,
  ikon,
  nada = 'biru',
}: {
  label: string
  nilai: string
  catatan?: string
  ikon?: ReactNode
  nada?: 'biru' | 'hijau' | 'oranye' | 'merah' | 'ungu' | 'kuning'
}) {
  return (
    <div className="stat">
      {ikon ? <span className={`chip kecil ${nada}`}>{ikon}</span> : null}
      <div className="label">{label}</div>
      <div className="angka">{nilai}</div>
      {catatan ? <div className="bantuan">{catatan}</div> : null}
    </div>
  )
}

/** Nama lama supaya layar yang belum dirapikan tetap terkompilasi. */
export function KartuAngka({
  label,
  nilai,
  catatan,
}: {
  label: string
  nilai: string
  catatan?: string
  nada?: 'aman' | 'waspada' | 'jebol'
}) {
  return <Stat label={label} nilai={nilai} catatan={catatan} />
}

/** Ubin aksi cepat: ikon berwarna di atas, nama pendek di bawah. */
export function Ubin({
  nama,
  ikon,
  nada = 'biru',
  onClick,
}: {
  nama: string
  ikon: ReactNode
  nada?: 'biru' | 'hijau' | 'oranye' | 'merah' | 'ungu' | 'kuning'
  onClick: () => void
}) {
  return (
    <button className="ubin" onClick={onClick}>
      <span className={`chip ${nada}`}>{ikon}</span>
      {nama}
    </button>
  )
}
