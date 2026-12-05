// Calibration picture: play it once on the fan to check which way is up, whether
// the picture is mirrored, and whether the colours are right.
export function drawTestPattern(size) {
  const cv = document.createElement('canvas')
  cv.width = cv.height = size
  const g = cv.getContext('2d')
  const c = size / 2
  g.fillStyle = '#000'
  g.fillRect(0, 0, size, size)
  g.lineWidth = size * 0.012
  g.strokeStyle = '#ffffff'
  g.beginPath()
  g.arc(c, c, c * 0.97, 0, Math.PI * 2)
  g.stroke()
  // Up arrow and TOP
  g.fillStyle = '#ffffff'
  g.beginPath()
  g.moveTo(c, size * 0.06)
  g.lineTo(c + size * 0.09, size * 0.2)
  g.lineTo(c - size * 0.09, size * 0.2)
  g.closePath()
  g.fill()
  g.font = `700 ${size * 0.08}px Arial, sans-serif`
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText('TOP', c, size * 0.27)
  // Big R shows mirroring at a glance
  g.font = `700 ${size * 0.28}px Arial, sans-serif`
  g.fillText('R', c, c + size * 0.04)
  // Colour dots: red left, green bottom, blue right
  const dot = (x, y, col, label) => {
    g.fillStyle = col
    g.beginPath()
    g.arc(x, y, size * 0.07, 0, Math.PI * 2)
    g.fill()
    g.fillStyle = '#000'
    g.font = `700 ${size * 0.06}px Arial, sans-serif`
    g.fillText(label, x, y + 1)
  }
  dot(size * 0.2, c, '#ff0000', 'R')
  dot(size * 0.8, c, '#0000ff', 'B')
  dot(c, size * 0.8, '#00ff00', 'G')
  // Flip rows so the first row is the bottom, matching the 3D renders.
  const src = g.getImageData(0, 0, size, size).data
  const out = new Uint8Array(size * size * 4)
  const row = size * 4
  for (let y = 0; y < size; y++) out.set(src.subarray((size - 1 - y) * row, (size - y) * row), y * row)
  return out
}
