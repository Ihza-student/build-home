// Ikon garis sederhana, digambar sendiri supaya tidak perlu paket ikon
// dan bentuknya konsisten dengan gaya tipis ala Apple.

type Props = { className?: string }

const dasar = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.7,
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

export const IkonSetelan = (p: Props) => (
  <svg {...dasar} {...p}>
    <circle cx="12" cy="12" r="3" />
    <path d="M12 2.8v2.4M12 18.8v2.4M4.6 4.6l1.7 1.7M17.7 17.7l1.7 1.7M2.8 12h2.4M18.8 12h2.4M4.6 19.4l1.7-1.7M17.7 6.3l1.7-1.7" />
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
