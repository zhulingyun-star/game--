// 生成一张 1440x2560 纯黑 PNG（黑客终端风卡片背景）
const zlib = require('zlib')
const fs = require('fs')

const W = 1440, H = 2560
// 每行: filter byte (0) + RGB pixels
const row = Buffer.alloc(1 + W * 3)
const raw = Buffer.alloc((1 + W * 3) * H)
for (let y = 0; y < H; y++) {
  row.copy(raw, y * (1 + W * 3))
}
const compressed = zlib.deflateSync(raw, { level: 9 })

function crc32(buf) {
  let c, table = []
  for (let n = 0; n < 256; n++) {
    c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    table[n] = c >>> 0
  }
  let crc = 0xffffffff
  for (let i = 0; i < buf.length; i++) crc = table[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8)
  return (crc ^ 0xffffffff) >>> 0
}

function chunk(type, data) {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const td = Buffer.concat([Buffer.from(type), data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(td))
  return Buffer.concat([len, td, crc])
}

const ihdr = Buffer.alloc(13)
ihdr.writeUInt32BE(W, 0)
ihdr.writeUInt32BE(H, 4)
ihdr[8] = 8   // bit depth
ihdr[9] = 2   // color type: RGB
ihdr[10] = 0  // compression
ihdr[11] = 0  // filter
ihdr[12] = 0  // interlace

const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk('IHDR', ihdr),
  chunk('IDAT', compressed),
  chunk('IEND', Buffer.alloc(0)),
])

fs.writeFileSync(process.argv[2] || 'card-bg.png', png)
console.log('OK', png.length, 'bytes')
