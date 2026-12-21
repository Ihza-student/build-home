// Membuat icon-192.png dan icon-512.png tanpa paket tambahan.
// Jalankan sekali: node scripts/make-icons.mjs
import { deflateSync } from 'node:zlib'
import { writeFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const outDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'public')
mkdirSync(outDir, { recursive: true })

const crcTable = (() => {
  const t = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    t[n] = c >>> 0
  }
  return t
})()

function crc32(buf) {
  let c = 0xffffffff
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

function chunk(type, data) {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(body))
  return Buffer.concat([len, body, crc])
}

function encodePng(width, height, rgba) {
  const stride = width * 4
  const raw = Buffer.alloc((stride + 1) * height)
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0 // filter: none
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride)
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(width, 0)
  ihdr.writeUInt32BE(height, 4)
  ihdr[8] = 8 // bit depth
  ihdr[9] = 6 // RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

// Warna sama persis dengan tampilan v2: biru, putih, hijau progres.
const TINTA = [45, 76, 219] // biru di antara --biru dan --biru-tua
const KERTAS = [255, 255, 255]
const OKER = [47, 207, 156] // hijau, rel progres di bawah rumah

function render(size) {
  const px = Buffer.alloc(size * size * 4)
  const s = size / 512 // skala dari rancangan 512x512
  const put = (x, y, [r, g, b]) => {
    if (x < 0 || x >= size || y < 0 || y >= size) return
    const i = (y * size + x) * 4
    px[i] = r
    px[i + 1] = g
    px[i + 2] = b
    px[i + 3] = 255
  }
  const kotak = (x, y, w, h, warna) => {
    for (let j = Math.floor(y * s); j < Math.ceil((y + h) * s); j++) {
      for (let i = Math.floor(x * s); i < Math.ceil((x + w) * s); i++) put(i, j, warna)
    }
  }

  // Latar penuh dan rata (maskable: tanpa sudut transparan, aman dipotong bulat)
  kotak(0, 0, 512, 512, TINTA)

  // Atap: segitiga penuh dari puncak (256,120) ke (104,244) dan (408,244)
  const puncak = [256 * s, 120 * s]
  const kiri = [104 * s, 244 * s]
  const kanan = [408 * s, 244 * s]
  for (let y = Math.floor(puncak[1]); y <= Math.ceil(kiri[1]); y++) {
    const t = (y - puncak[1]) / (kiri[1] - puncak[1])
    const x0 = puncak[0] + (kiri[0] - puncak[0]) * t
    const x1 = puncak[0] + (kanan[0] - puncak[0]) * t
    for (let x = Math.floor(x0); x <= Math.ceil(x1); x++) put(x, y, KERTAS)
  }

  // Badan rumah, pintu dilubangi, lalu satu rel oker sebagai alas
  kotak(152, 236, 208, 148, KERTAS)
  kotak(228, 306, 56, 78, TINTA)
  kotak(112, 398, 288, 20, OKER)

  return encodePng(size, size, px)
}

for (const size of [192, 512]) {
  writeFileSync(join(outDir, `icon-${size}.png`), render(size))
  console.log(`icon-${size}.png dibuat`)
}
