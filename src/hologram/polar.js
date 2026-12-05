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
