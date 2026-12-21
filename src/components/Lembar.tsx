// Pop up dari bawah (bottom sheet). Bisa ditarik turun untuk menutup,
// tombol Esc menutup, dan fokus dikurung di dalamnya supaya tidak nyasar.

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

interface Props {
  judul: string
  keterangan?: string
  terbuka: boolean
  onTutup: () => void
  children: ReactNode
  kaki?: ReactNode
}

export function Lembar({ judul, keterangan, terbuka, onTutup, children, kaki }: Props) {
  const lembarRef = useRef<HTMLDivElement>(null)
  const [geser, setGeser] = useState(0)
  const mulai = useRef<number | null>(null)

  useEffect(() => {
    if (!terbuka) return
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onTutup()
    }
    document.addEventListener('keydown', esc)
    const semula = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const fokus = lembarRef.current?.querySelector<HTMLElement>(
      'input, select, textarea, button:not([data-lewati])',
    )
    // Di HP, memaksa fokus memunculkan papan ketik dan menutupi isi. Fokus panelnya saja.
    if (window.matchMedia('(min-width: 900px)').matches) fokus?.focus()
    else lembarRef.current?.focus()
    return () => {
      document.removeEventListener('keydown', esc)
      document.body.style.overflow = semula
    }
  }, [terbuka, onTutup])

  useEffect(() => {
    if (!terbuka) setGeser(0)
  }, [terbuka])

  if (!terbuka) return null

  const mulaiTarik = (e: React.PointerEvent) => {
    mulai.current = e.clientY
    ;(e.target as HTMLElement).setPointerCapture?.(e.pointerId)
  }
  const tarik = (e: React.PointerEvent) => {
    if (mulai.current === null) return
    setGeser(Math.max(0, e.clientY - mulai.current))
  }
  const lepasTarik = () => {
    if (geser > 110) onTutup()
    mulai.current = null
    setGeser(0)
  }

  return createPortal(
    <>
      <div className="tirai" onClick={onTutup} aria-hidden="true" />
      <div
        className="lembar"
        role="dialog"
        aria-modal="true"
        aria-label={judul}
        ref={lembarRef}
        tabIndex={-1}
        style={geser ? { transform: `translate(-50%, ${geser}px)`, transition: 'none' } : undefined}
      >
        <div
          className="lembar-pegangan"
          onPointerDown={mulaiTarik}
          onPointerMove={tarik}
          onPointerUp={lepasTarik}
          onPointerCancel={lepasTarik}
          aria-hidden="true"
        >
          <span />
        </div>
        <div className="lembar-kepala">
          <div>
            <h2>{judul}</h2>
            {keterangan ? <p className="lembut">{keterangan}</p> : null}
          </div>
          <button className="tombol tombol-kecil" onClick={onTutup} data-lewati aria-label="Tutup">
            Tutup
          </button>
        </div>
        <div className="lembar-isi">{children}</div>
        {kaki ? <div className="lembar-kaki">{kaki}</div> : null}
      </div>
    </>,
    document.body,
  )
}
