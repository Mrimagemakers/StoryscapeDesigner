// Media converter: turns videos, animated GIF/WebP and still images into frames
// for the hologram fan. Each clip is drawn into a square, black-background
// canvas (black = LEDs off = empty air), with fit, zoom, offset, rotation,
// trimming, speed and background removal, then sampled into the fan's layout.

export const MEDIA_ACCEPT = 'video/*,image/gif,image/webp,image/png,image/jpeg,image/avif,image/bmp'

export const CLIP_DEFAULTS = {
  fit: 'contain', // contain: whole picture inside the circle; cover: fill the circle
  zoom: 1,
  x: 0, // offset, -1..1 of the radius
  y: 0,
  rotate: 0, // degrees
  spin: 0, // turns per clip (handy for logos and stills)
  speed: 1,
  trimStart: 0,
  trimEnd: null, // seconds, null = to the end
  seconds: 8, // length for still images
  key: 'none', // none | black | white | green | color
  keyColor: '#00ff00',
  keyTolerance: 0.25,
}

function kindOf(file) {
  const t = (file.type || '').toLowerCase()
  const n = file.name.toLowerCase()
  if (t.startsWith('video/') || /\.(mp4|webm|mov|m4v|ogv)$/.test(n)) return 'video'
  if (t === 'image/gif' || n.endsWith('.gif')) return 'animated'
  if (t === 'image/webp' || n.endsWith('.webp')) return 'maybe-animated'
  return 'image'
}

// Loads a file and returns a clip: { kind, name, duration, width, height, draw(t) source, ready }
export async function loadClip(file) {
  const kind = kindOf(file)
  const url = URL.createObjectURL(file)
  const base = { name: file.name.replace(/\.[^.]+$/, ''), file, url, settings: { ...CLIP_DEFAULTS } }

  if (kind === 'video') {
    const video = document.createElement('video')
    video.src = url
    video.muted = true
    video.loop = true
    video.playsInline = true
    video.preload = 'auto'
    await new Promise((resolve, reject) => {
      video.onloadeddata = resolve
      video.onerror = () => reject(new Error('This video format is not supported by the browser. Try an .mp4 (H.264) or .webm file.'))
    })
    return {
      ...base,
      kind: 'video',
      video,
      duration: Number.isFinite(video.duration) ? video.duration : 10,
      width: video.videoWidth,
      height: video.videoHeight,
    }
  }

  if ((kind === 'animated' || kind === 'maybe-animated') && 'ImageDecoder' in window) {
    try {
      const decoder = new window.ImageDecoder({ data: await file.arrayBuffer(), type: file.type || 'image/gif' })
      await decoder.tracks.ready
      const count = Math.min(decoder.tracks.selectedTrack.frameCount, 900)
      if (count > 1) {
        const frames = []
        let t = 0
        for (let i = 0; i < count; i++) {
          const { image } = await decoder.decode({ frameIndex: i })
          const dur = (image.duration || 100000) / 1e6 // microseconds -> seconds
          frames.push({ t, bitmap: await createImageBitmap(image) })
          t += Math.max(0.02, dur)
          image.close()
        }
        decoder.close()
        return { ...base, kind: 'animated', frames, duration: t, width: frames[0].bitmap.width, height: frames[0].bitmap.height }
      }
      decoder.close()
    } catch {
      // fall back to a still picture below
    }
  }
  if (kind === 'animated' && !('ImageDecoder' in window)) {
    base.note = 'Animated GIFs play in Chrome or Edge; this browser shows the first frame only.'
  }

  const img = new Image()
  img.src = url
  await img.decode().catch(() => {
    throw new Error('That picture could not be opened.')
  })
  return { ...base, kind: 'image', image: img, duration: base.settings.seconds, width: img.naturalWidth, height: img.naturalHeight }
}

export function disposeClip(clip) {
  clip?.video?.pause()
  clip?.frames?.forEach((f) => f.bitmap.close?.())
  if (clip?.url) URL.revokeObjectURL(clip.url)
}

// How long a clip lasts on the fan, after trimming and speed.
export function clipLength(clip) {
  const s = clip.settings
  if (clip.kind === 'image') return Math.max(1, s.seconds)
  const end = s.trimEnd ?? clip.duration
  return Math.max(0.2, (Math.min(end, clip.duration) - Math.min(s.trimStart, end - 0.1)) / (s.speed || 1))
}

// Source time inside the clip for a moment `t` (seconds from the clip's start on the fan).
export function sourceTime(clip, t) {
  const s = clip.settings
  if (clip.kind === 'image') return 0
  const end = Math.min(s.trimEnd ?? clip.duration, clip.duration)
  const start = Math.min(s.trimStart, end - 0.05)
  const span = Math.max(0.05, end - start)
  return start + ((t * (s.speed || 1)) % span)
}

// For export: moves a video to the exact moment and waits for the frame.
export function seekClip(clip, t) {
  if (clip.kind !== 'video') return Promise.resolve()
  const v = clip.video
  const target = sourceTime(clip, t)
  if (Math.abs(v.currentTime - target) < 0.001 && v.readyState >= 2) return Promise.resolve()
  return new Promise((resolve) => {
    const done = () => {
      v.removeEventListener('seeked', done)
      clearTimeout(timer)
      resolve()
    }
    const timer = setTimeout(done, 1500)
    v.addEventListener('seeked', done)
    v.currentTime = target
  })
}

function hexToRgb(hex) {
  const n = parseInt(String(hex).replace('#', ''), 16) || 0
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

// Draws the clip at moment `t` into a square 2D canvas context.
export function drawClip(ctx, size, clip, t, clipSeconds) {
  const s = clip.settings
  ctx.save()
  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, size, size)
  let src = null
  let w = clip.width
  let h = clip.height
  if (clip.kind === 'video') src = clip.video
  else if (clip.kind === 'image') src = clip.image
  else if (clip.kind === 'animated') {
    const st = sourceTime(clip, t)
    let f = clip.frames[0]
    for (const fr of clip.frames) {
      if (fr.t <= st) f = fr
      else break
    }
    src = f.bitmap
  }
  if (!src || !w || !h) {
    ctx.restore()
    return
  }
  // The fan's picture is a circle: "contain" fits the picture inside the circle,
  // "cover" fills the whole circle.
  const r = size / 2
  const base = s.fit === 'cover' ? (2 * r) / Math.min(w, h) : (2 * r) / Math.hypot(w, h)
  const scale = base * (s.zoom || 1)
  const turns = s.spin ? (t / (clipSeconds || 1)) * s.spin : 0
  ctx.translate(r + s.x * r, r - s.y * r)
  ctx.rotate(((s.rotate || 0) * Math.PI) / 180 + turns * Math.PI * 2)
  ctx.scale(scale, scale)
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(src, -w / 2, -h / 2, w, h)
  ctx.restore()

  if (s.key && s.key !== 'none') {
    const img = ctx.getImageData(0, 0, size, size)
    const d = img.data
    const tol = Math.max(0.02, Math.min(0.9, s.keyTolerance ?? 0.25))
    if (s.key === 'black' || s.key === 'white') {
      // Fade near-black (or near-white) to black, with a soft edge.
      const lim = tol * 255
      for (let i = 0; i < d.length; i += 4) {
        const l = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]
        const dist = s.key === 'black' ? l : 255 - l
        if (dist < lim) {
          const k = Math.max(0, (dist - lim * 0.6) / (lim * 0.4))
          d[i] *= k
          d[i + 1] *= k
          d[i + 2] *= k
        }
      }
    } else {
      const [kr, kg, kb] = s.key === 'green' ? [0, 255, 0] : hexToRgb(s.keyColor)
      const lim = tol * 441.7 // longest distance in RGB space
      for (let i = 0; i < d.length; i += 4) {
        const dist = Math.hypot(d[i] - kr, d[i + 1] - kg, d[i + 2] - kb)
        if (dist < lim) {
          const k = Math.max(0, (dist - lim * 0.6) / (lim * 0.4))
          d[i] *= k
          d[i + 1] *= k
          d[i + 2] *= k
        } else if (s.key === 'green' && d[i + 1] > d[i] && d[i + 1] > d[i + 2]) {
          // Remove green spill around the subject
          d[i + 1] = Math.max(d[i], d[i + 2])
        }
      }
    }
    ctx.putImageData(img, 0, 0)
  }
}

// Which clip plays at moment T of the whole playlist, and how far into it.
export function locate(clips, T) {
  const total = clips.reduce((a, c) => a + clipLength(c), 0)
  if (!clips.length || total <= 0) return null
  let t = ((T % total) + total) % total
  for (let i = 0; i < clips.length; i++) {
    const len = clipLength(clips[i])
    if (t < len || i === clips.length - 1) return { index: i, clip: clips[i], t: Math.min(t, len), len }
    t -= len
  }
  return null
}
