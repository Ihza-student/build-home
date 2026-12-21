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

const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t))

function render(size) {
  const px = Buffer.alloc(size * size * 4)
  const s = size / 512 // skala dari rancangan 512x512
  const put = (x, y, [r, g, b], alpha = 1) => {
    const i = (y * size + x) * 4
    const prev = [px[i], px[i + 1], px[i + 2]]
    const out = mix(prev, [r, g, b], alpha)
    px[i] = out[0]
    px[i + 1] = out[1]
    px[i + 2] = out[2]
    px[i + 3] = Math.max(px[i + 3], Math.round(alpha * 255))
  }

  // Latar penuh (maskable: tanpa sudut transparan, biar aman dipotong bulat)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const t = (x / size + y / size) / 2
      put(x, y, mix([27, 42, 74], [11, 18, 32], t), 1)
    }
  }

  // Atap: segitiga dari (256,112) ke (98,232) dan (414,232)
  const apex = [256 * s, 120 * s]
  const left = [100 * s, 240 * s]
  const right = [412 * s, 240 * s]
  for (let y = Math.floor(apex[1]); y <= Math.ceil(left[1]); y++) {
    const t = (y - apex[1]) / (left[1] - apex[1])
    const x0 = apex[0] + (left[0] - apex[0]) * t
    const x1 = apex[0] + (right[0] - apex[0]) * t
    for (let x = Math.floor(x0); x <= Math.ceil(x1); x++) {
      if (x < 0 || x >= size || y < 0 || y >= size) continue
      put(x, y, mix([124, 196, 255], [75, 140, 245], (x - x0) / Math.max(1, x1 - x0)))
    }
  }

  // Badan rumah
  const body = { x: 148 * s, y: 240 * s, w: 216 * s, h: 152 * s }
  for (let y = Math.floor(body.y); y < body.y + body.h; y++) {
    for (let x = Math.floor(body.x); x < body.x + body.w; x++) {
      if (x < 0 || x >= size || y < 0 || y >= size) continue
      put(x, y, mix([110, 180, 250], [66, 126, 230], (y - body.y) / body.h))
    }
  }

  // Tiga garis "nota" di dalam badan rumah
  const lines = [
    { x: 182, y: 282, w: 148 },
    { x: 182, y: 316, w: 104 },
    { x: 182, y: 350, w: 124 },
  ]
  for (const ln of lines) {
    for (let y = Math.floor(ln.y * s); y < (ln.y + 16) * s; y++) {
      for (let x = Math.floor(ln.x * s); x < (ln.x + ln.w) * s; x++) {
        if (x < 0 || x >= size || y < 0 || y >= size) continue
        put(x, y, [11, 18, 32], 0.82)
      }
    }
  }

  return encodePng(size, size, px)
}

for (const size of [192, 512]) {
  writeFileSync(join(outDir, `icon-${size}.png`), render(size))
  console.log(`icon-${size}.png dibuat`)
}
