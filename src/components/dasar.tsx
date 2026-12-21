// Potongan tampilan kecil yang dipakai berulang.

import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from 'react'
import { bacaAngka, uang } from '../lib/format'

export function Kaca({
  children,
  className = '',
  ...sisa
}: { children: ReactNode; className?: string } & React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={`kaca ${className}`} {...sisa}>
      {children}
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

export function Bilah({
  rasio,
  status,
  label,
}: {
  rasio: number
  status?: 'aman' | 'waspada' | 'jebol' | 'tanpa-anggaran'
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

export function Tanda({ nada, children }: { nada?: string; children: ReactNode }) {
  return <span className={`tanda ${nada ?? ''}`}>{children}</span>
}

export function Kosong({
  ikon = '\u00b7',
  judul,
  pesan,
  aksi,
}: {
  ikon?: string
  judul: string
  pesan: string
  aksi?: ReactNode
}) {
  return (
    <div className="kosong">
      <div className="ikon" aria-hidden="true">
        {ikon}
      </div>
      <h3>{judul}</h3>
      <p className="lembut">{pesan}</p>
      {aksi}
    </div>
  )
}

export function KartuAngka({
  label,
  nilai,
  catatan,
  nada,
}: {
  label: string
  nilai: string
  catatan?: string
  nada?: 'aman' | 'waspada' | 'jebol'
}) {
  const warna =
    nada === 'jebol' ? 'var(--bahaya)' : nada === 'waspada' ? 'var(--waspada)' : undefined
  return (
    <Kaca>
      <div className="label">{label}</div>
      <div className="angka-besar" style={warna ? { color: warna } : undefined}>
        {nilai}
      </div>
      {catatan ? <div className="lembut">{catatan}</div> : null}
    </Kaca>
  )
}
