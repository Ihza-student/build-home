// Ikon garis, digambar sendiri supaya tidak perlu paket ikon dan
// satu tebal garis dipakai di seluruh aplikasi.

type Props = { className?: string }

const dasar = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
}

export const IkonRumah = (p: Props) => (
  <svg {...dasar} {...p}>
    <path d="M3 10.5 12 3l9 7.5" />
    <path d="M5.5 9.5V20h13V9.5" />
    <path d="M9.5 20v-5.5h5V20" />
  </svg>
)

export const IkonNota = (p: Props) => (
  <svg {...dasar} {...p}>
    <path d="M6 3h12v18l-2.2-1.6L13.6 21l-1.6-1.6L10.4 21l-2.2-1.6L6 21Z" />
    <path d="M9 8h6M9 12h6M9 16h3" />
  </svg>
)

export const IkonProgress = (p: Props) => (
  <svg {...dasar} {...p}>
    <path d="M4 19V5" />
    <path d="M4 19h16" />
    <path d="M8 15h3v4H8zM13 10h3v9h-3z" />
  </svg>
)

export const IkonUang = (p: Props) => (
  <svg {...dasar} {...p}>
    <rect x="3" y="6" width="18" height="12" rx="2.5" />
    <circle cx="12" cy="12" r="2.6" />
    <path d="M6.5 12h.01M17.5 12h.01" />
  </svg>
)

export const IkonPekerja = (p: Props) => (
  <svg {...dasar} {...p}>
    <path d="M4 11a8 8 0 0 1 16 0" />
    <path d="M3 11h18" />
    <path d="M12 3v3" />
    <path d="M6 15c1.6 2.4 3.6 3.6 6 3.6s4.4-1.2 6-3.6" />
  </svg>
)

export const IkonKamera = (p: Props) => (
  <svg {...dasar} {...p}>
    <path d="M4 8h3l1.5-2h7L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z" />
    <circle cx="12" cy="13" r="3.4" />
  </svg>
)

export const IkonTambah = (p: Props) => (
  <svg {...dasar} {...p}>
    <path d="M12 5v14M5 12h14" />
  </svg>
)

/* Mur segi enam: lebih jujur untuk aplikasi bangunan daripada ikon berkilau. */
export const IkonSetelan = (p: Props) => (
  <svg {...dasar} {...p}>
    <path d="M12 3.6 19.3 7.8v8.4L12 20.4 4.7 16.2V7.8Z" />
    <circle cx="12" cy="12" r="3.2" />
  </svg>
)

export const IkonSinkron = (p: Props) => (
  <svg {...dasar} {...p}>
    <path d="M20 11a8 8 0 0 0-14-4.6L4 8" />
    <path d="M4 5v3h3" />
    <path d="M4 13a8 8 0 0 0 14 4.6L20 16" />
    <path d="M20 19v-3h-3" />
  </svg>
)

export const IkonCari = (p: Props) => (
  <svg {...dasar} {...p}>
    <circle cx="11" cy="11" r="6.5" />
    <path d="m16 16 4.5 4.5" />
  </svg>
)

/* Alat: kunci pas, untuk kumpulan alat hitung. */
export const IkonAlat = (p: Props) => (
  <svg {...dasar} {...p}>
    <path d="M15.6 3.4a5 5 0 0 0-6 6.4L3.6 15.8a2 2 0 0 0 2.8 2.8l6-6a5 5 0 0 0 6.4-6l-3 3-2.4-2.4Z" />
  </svg>
)

export const IkonKalkulator = (p: Props) => (
  <svg {...dasar} {...p}>
    <rect x="4.5" y="3" width="15" height="18" rx="2.5" />
    <path d="M8 7.5h8" />
    <path d="M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16h.01M12 16h.01M15.5 16h.01" />
  </svg>
)

export const IkonLabel = (p: Props) => (
  <svg {...dasar} {...p}>
    <path d="M3.5 12.6V5a1.5 1.5 0 0 1 1.5-1.5h7.6a2 2 0 0 1 1.4.6l6 6a2 2 0 0 1 0 2.8l-6.6 6.6a2 2 0 0 1-2.8 0l-6-6a2 2 0 0 1-.6-1.4Z" />
    <circle cx="8" cy="8" r="1.4" />
  </svg>
)

export const IkonCetak = (p: Props) => (
  <svg {...dasar} {...p}>
    <path d="M7 9V3.5h10V9" />
    <rect x="3.5" y="9" width="17" height="7" rx="2" />
    <path d="M7 14h10v6.5H7z" />
  </svg>
)

export const IkonUnduh = (p: Props) => (
  <svg {...dasar} {...p}>
    <path d="M12 3.5v11" />
    <path d="m7.5 10.5 4.5 4.5 4.5-4.5" />
    <path d="M4.5 19.5h15" />
  </svg>
)

export const IkonLainnya = (p: Props) => (
  <svg {...dasar} {...p}>
    <rect x="3.5" y="3.5" width="7" height="7" rx="2" />
    <rect x="13.5" y="3.5" width="7" height="7" rx="2" />
    <rect x="3.5" y="13.5" width="7" height="7" rx="2" />
    <rect x="13.5" y="13.5" width="7" height="7" rx="2" />
  </svg>
)

export const IkonPeringatan = (p: Props) => (
  <svg {...dasar} {...p}>
    <path d="M12 4.5 21 19.5H3Z" />
    <path d="M12 10v4M12 17h.01" />
  </svg>
)

export const IkonCentang = (p: Props) => (
  <svg {...dasar} {...p}>
    <path d="m5 12.5 4.5 4.5L19 7" />
  </svg>
)

export const IkonKanan = (p: Props) => (
  <svg {...dasar} {...p}>
    <path d="m9 5 7 7-7 7" />
  </svg>
)

export const IkonKalender = (p: Props) => (
  <svg {...dasar} {...p}>
    <rect x="3.5" y="5" width="17" height="16" rx="2.5" />
    <path d="M3.5 10h17M8 3v4M16 3v4" />
  </svg>
)

export const IkonOrang = (p: Props) => (
  <svg {...dasar} {...p}>
    <circle cx="12" cy="8" r="3.6" />
    <path d="M4.5 20c.9-3.6 3.9-5.5 7.5-5.5s6.6 1.9 7.5 5.5" />
  </svg>
)

export const IkonDompet = (p: Props) => (
  <svg {...dasar} {...p}>
    <path d="M3.5 7.5A2.5 2.5 0 0 1 6 5h11.5a2 2 0 0 1 2 2v1.5" />
    <rect x="3.5" y="7.5" width="17" height="12" rx="2.5" />
    <path d="M16.5 13.5h2" />
  </svg>
)
