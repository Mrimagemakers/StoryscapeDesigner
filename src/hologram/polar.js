import { LEDS, LINES, newPolar } from './fanFormat.js'

// Converts square renders into the fan's polar layout, applies the brightness
// curve and the fan calibration, and draws polar images back as a round preview.

// Lookup of pixel offsets into a size x size RGBA buffer whose first row is the
// bottom of the picture (as WebGL readPixels returns it).
export function makeSampler(size) {
  const table = new Int32Array(LINES * LEDS)
  const c = size / 2
  for (let line = 0; line < LINES; line++) {
    const a = (line / LINES) * Math.PI * 2
    const cos = Math.cos(a)
    const sin = Math.sin(a)
    for (let ring = 0; ring < LEDS; ring++) {
      const r = ((ring + 0.5) / LEDS) * c
      const x = Math.min(size - 1, Math.max(0, Math.floor(c + r * cos)))
      const y = Math.min(size - 1, Math.max(0, Math.floor(c + r * sin)))
      table[line * LEDS + ring] = (y * size + x) * 4
    }
  }
  return table
}

// Brightness curve: gain, gamma, and a cutoff that turns faint haze fully off.
export function makeCurve({ brightness = 1, gamma = 1, cutoff = 6 }) {
  const lut = new Uint8ClampedArray(256)
  for (let i = 0; i < 256; i++) {
    const v = 255 * Math.pow(i / 255, gamma) * brightness
    lut[i] = v < cutoff ? 0 : v
  }
  return lut
}

export function samplePolar(rgba, table, lut, out = newPolar()) {
  for (let i = 0, o = 0; i < table.length; i++, o += 3) {
    const p = table[i]
    out[o] = lut[rgba[p]]
    out[o + 1] = lut[rgba[p + 1]]
    out[o + 2] = lut[rgba[p + 2]]
  }
  return out
}

// Fan calibration: rotate the picture, mirror it, and swap colour channels if a
// fan wires its LEDs differently from the samples.
export const COLOR_ORDERS = ['RGB', 'RBG', 'GRB', 'GBR', 'BRG', 'BGR']

export function applyCalibration(polar, { rotate = 0, mirror = false, colorOrder = 'RGB' }, out = newPolar()) {
  const shift = Math.round((((rotate % 360) + 360) % 360) / 360 * LINES)
  const order = [...colorOrder].map((ch) => 'RGB'.indexOf(ch))
  for (let line = 0; line < LINES; line++) {
    let dstLine = mirror ? (LINES - line) % LINES : line
    dstLine = (dstLine + shift) % LINES
    const s = line * LEDS * 3
    const d = dstLine * LEDS * 3
    for (let k = 0; k < LEDS * 3; k += 3) {
      out[d + k] = polar[s + k + order[0]]
      out[d + k + 1] = polar[s + k + order[1]]
      out[d + k + 2] = polar[s + k + order[2]]
    }
  }
  return out
}

// Lookup from preview pixels (first row at the top) to polar entries; -1 outside the disc.
export function makePreviewMap(size) {
  const map = new Int32Array(size * size).fill(-1)
  const c = size / 2
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = x + 0.5 - c
      const dy = c - (y + 0.5)
      const r = Math.sqrt(dx * dx + dy * dy) / c
      if (r >= 1) continue
      let a = Math.atan2(dy, dx)
      if (a < 0) a += Math.PI * 2
      const line = Math.floor((a / (Math.PI * 2)) * LINES) % LINES
      const ring = Math.min(LEDS - 1, Math.floor(r * LEDS))
      map[y * size + x] = (line * LEDS + ring) * 3
    }
  }
  return map
}

export function drawPolar(ctx, polar, map, size, image) {
  const img = image || ctx.createImageData(size, size)
  const d = img.data
  for (let i = 0, o = 0; i < map.length; i++, o += 4) {
    const p = map[i]
    if (p < 0) {
      d[o] = 8
      d[o + 1] = 6
      d[o + 2] = 5
      d[o + 3] = 0
    } else {
      // The fan shows 64 levels per colour; the preview does the same.
      d[o] = polar[p] & 0xfc
      d[o + 1] = polar[p + 1] & 0xfc
      d[o + 2] = polar[p + 2] & 0xfc
      d[o + 3] = 255
    }
  }
  ctx.putImageData(img, 0, 0)
  return img
}

// ─── High-quality conversion ────────────────────────────────────────────────
// Each LED position on the fan covers a small wedge of the picture. Instead of
// reading one pixel, average a grid of samples across the wedge in linear light
// (so edges are smooth and don't shimmer), then apply the look and reduce to the
// fan's 64 levels with ordered dithering that shifts every frame (so gradients
// don't band).

const SRGB_TO_LINEAR = new Float32Array(256)
for (let i = 0; i < 256; i++) {
  const c = i / 255
  SRGB_TO_LINEAR[i] = c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
}
const LINEAR_TO_SRGB = new Uint8ClampedArray(4096)
for (let i = 0; i < 4096; i++) {
  const c = i / 4095
  LINEAR_TO_SRGB[i] = 255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055)
}
// 4 × 4 Bayer matrix, values 0..15
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]

// flipY: true when row 0 of the picture is the top (2D canvas); false when it is
// the bottom (WebGL renders). grid: samples per side of each wedge (1 = fast).
export function makeHQSampler(size, { flipY = false, grid = 4 } = {}) {
  const K = grid * grid
  const table = new Int32Array(LINES * LEDS * K)
  const c = size / 2
  let n = 0
  for (let line = 0; line < LINES; line++) {
    for (let ring = 0; ring < LEDS; ring++) {
      for (let gy = 0; gy < grid; gy++) {
        for (let gx = 0; gx < grid; gx++) {
          const a = ((line + (gx + 0.5) / grid - 0.5) / LINES) * Math.PI * 2
          const r = ((ring + (gy + 0.5) / grid) / LEDS) * c
          const x = Math.min(size - 1, Math.max(0, Math.floor(c + r * Math.cos(a))))
          let y = Math.min(size - 1, Math.max(0, Math.floor(c + r * Math.sin(a))))
          if (flipY) y = size - 1 - y
          table[n++] = (y * size + x) * 4
        }
      }
    }
  }
  return { table, K }
}

// look: { brightness, gamma, cutoff, saturation, dither }
export function samplePolarHQ(rgba, hq, look, out = newPolar(), frame = 0) {
  const { table, K } = hq
  const lut = makeCurve(look)
  const sat = look.saturation ?? 1.15
  const dither = look.dither !== false
  const shift = (frame * 7) & 15
  const inv = 1 / K
  for (let cell = 0, t = 0, o = 0; cell < LINES * LEDS; cell++, o += 3) {
    let r = 0
    let g = 0
    let b = 0
    for (let k = 0; k < K; k++, t++) {
      const p = table[t]
      r += SRGB_TO_LINEAR[rgba[p]]
      g += SRGB_TO_LINEAR[rgba[p + 1]]
      b += SRGB_TO_LINEAR[rgba[p + 2]]
    }
    let R = LINEAR_TO_SRGB[Math.min(4095, (r * inv * 4095) | 0)]
    let G = LINEAR_TO_SRGB[Math.min(4095, (g * inv * 4095) | 0)]
    let B = LINEAR_TO_SRGB[Math.min(4095, (b * inv * 4095) | 0)]
    if (sat !== 1) {
      const l = 0.2126 * R + 0.7152 * G + 0.0722 * B
      R = l + (R - l) * sat
      G = l + (G - l) * sat
      B = l + (B - l) * sat
    }
    R = lut[R < 0 ? 0 : R > 255 ? 255 : R | 0]
    G = lut[G < 0 ? 0 : G > 255 ? 255 : G | 0]
    B = lut[B < 0 ? 0 : B > 255 ? 255 : B | 0]
    if (dither) {
      const line = (cell / LEDS) | 0
      const ring = cell - line * LEDS
      const d = ((BAYER[(((line & 3) << 2) | (ring & 3))] + shift) & 15) / 16
      out[o] = R ? Math.min(63, Math.floor((R * 63) / 255 + d)) * 4 : 0
      out[o + 1] = G ? Math.min(63, Math.floor((G * 63) / 255 + d)) * 4 : 0
      out[o + 2] = B ? Math.min(63, Math.floor((B * 63) / 255 + d)) * 4 : 0
    } else {
      out[o] = R
      out[o + 1] = G
      out[o + 2] = B
    }
  }
  return out
}
