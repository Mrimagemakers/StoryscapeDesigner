// Reader and writer for the .bin files that the 3D holographic LED fan plays.
//
// The layout was worked out from the sample files that came with the fan:
//
//   header   4096 bytes
//            0x00  u32 BE  4096 + count * FRAME_BYTES (count as below)
//            0x04  vendor tag  bf c6 bc bc
//            0x08  u16 BE  count = frames stored in the file + 1
//            0x10  u16 BE  1
//            0x12  u16 BE  count
//            0x14  01 01
//            0xbd0 vendor tag  bf b5 d2 a2 bf c6 bc bc
//   frames   FRAME_BYTES each, one after another
//
// A frame is one full turn of the blade: LINES angular lines of LINE_BYTES each,
// then zero padding. Each line holds PLANES bit-planes (most significant first)
// of PLANE_BYTES each. A plane is LEDS LEDs x 3 bits, packed most significant bit
// first, in the order Blue, Green, Red for each LED. LED 0 sits at the rim of the
// blade and LED 111 at the hub. Line 0 points to 3 o'clock and the lines run
// anticlockwise as seen from the front.
//
// The sample files show 6 bits per colour, so the fan shows 64 levels per channel.

export const LEDS = 112
export const LINES = 455
export const PLANES = 6
export const PLANE_BYTES = (LEDS * 3) / 8 // 42
export const LINE_BYTES = PLANE_BYTES * PLANES // 252
export const FRAME_BYTES = 114688 // 455 * 252 = 114660, padded to 224 * 512
export const HEADER_BYTES = 4096

const TAG_A = [0xbf, 0xc6, 0xbc, 0xbc]
const TAG_B = [0xbf, 0xb5, 0xd2, 0xa2, 0xbf, 0xc6, 0xbc, 0xbc]

// A "polar image" is a Uint8ClampedArray of LINES * LEDS * 3 bytes in R, G, B order,
// indexed [line][ring][channel], where ring 0 is the hub and ring LEDS-1 the rim.
export function newPolar() {
  return new Uint8ClampedArray(LINES * LEDS * 3)
}

// The fan's wire order for the three bits of each LED.
const WIRE = [2, 1, 0] // blue, green, red

export function encodeFrame(polar, out = new Uint8Array(FRAME_BYTES), offset = 0) {
  out.fill(0, offset, offset + FRAME_BYTES)
  for (let line = 0; line < LINES; line++) {
    const lineBase = offset + line * LINE_BYTES
    for (let led = 0; led < LEDS; led++) {
      const ring = LEDS - 1 - led
      const src = (line * LEDS + ring) * 3
      for (let w = 0; w < 3; w++) {
        const v6 = polar[src + WIRE[w]] >> 2
        if (!v6) continue
        const bit = led * 3 + w
        const byteInPlane = bit >> 3
        const mask = 0x80 >> (bit & 7)
        for (let p = 0; p < PLANES; p++) {
          if (v6 & (1 << (PLANES - 1 - p))) out[lineBase + p * PLANE_BYTES + byteInPlane] |= mask
        }
      }
    }
  }
  return out
}

export function decodeFrame(bytes, offset = 0, polar = newPolar()) {
  for (let line = 0; line < LINES; line++) {
    const lineBase = offset + line * LINE_BYTES
    for (let led = 0; led < LEDS; led++) {
      const ring = LEDS - 1 - led
      const dst = (line * LEDS + ring) * 3
      for (let w = 0; w < 3; w++) {
        const bit = led * 3 + w
        const byteInPlane = bit >> 3
        const mask = 0x80 >> (bit & 7)
        let v6 = 0
        for (let p = 0; p < PLANES; p++) {
          if (bytes[lineBase + p * PLANE_BYTES + byteInPlane] & mask) v6 |= 1 << (PLANES - 1 - p)
        }
        polar[dst + WIRE[w]] = (v6 * 255) / 63
      }
    }
  }
  return polar
}

export function buildHeader(frameCount) {
  const h = new Uint8Array(HEADER_BYTES)
  const dv = new DataView(h.buffer)
  const count = frameCount + 1
  dv.setUint32(0, HEADER_BYTES + count * FRAME_BYTES)
  h.set(TAG_A, 4)
  dv.setUint16(8, count)
  dv.setUint16(0x10, 1)
  dv.setUint16(0x12, count)
  h[0x14] = 1
  h[0x15] = 1
  h.set(TAG_B, 0xbd0)
  return h
}

// frames: array of Uint8Array(FRAME_BYTES), already encoded.
export function buildFile(frames) {
  return [buildHeader(frames.length), ...frames]
}

export function parseFile(buffer) {
  const bytes = new Uint8Array(buffer)
  if (bytes.length < HEADER_BYTES + FRAME_BYTES) throw new Error('This file is too small to be a fan video.')
  const tagOk = TAG_A.every((b, i) => bytes[4 + i] === b)
  if (!tagOk) {
    throw new Error('This file is not in the format this fan model uses. It may come from a different fan or be encrypted.')
  }
  const frameCount = Math.floor((bytes.length - HEADER_BYTES) / FRAME_BYTES)
  return {
    frameCount,
    frame: (k, polar) => decodeFrame(bytes, HEADER_BYTES + k * FRAME_BYTES, polar),
  }
}
