import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createHoloScene, RENDER_SIZE, makeShape, makeText, makeImageObject, loadModelFile } from '../hologram/scene.js'
import { makeHQSampler, samplePolarHQ, applyCalibration, makePreviewMap, drawPolar, COLOR_ORDERS } from '../hologram/polar.js'
import { MEDIA_ACCEPT, loadClip, disposeClip, clipLength, seekClip, drawClip, locate, sourceTime, CLIP_DEFAULTS } from '../hologram/media.js'
import { encodeFrame, buildFile, parseFile, newPolar, FRAME_BYTES, HEADER_BYTES } from '../hologram/fanFormat.js'
import { drawTestPattern } from '../hologram/pattern.js'
import { addAsset, listAssets, getAsset, removeAsset } from '../hologram/cloudLibrary.js'
import { openShowroom } from '../hologram/showroom.js'

function download(blob, name) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
}

// Hologram Studio: builds animated 3D content for a 3D holographic LED fan.
// Content can be a PenGame character or any 3D model (with its animations), a
// logo, 3D text, a ready-made shape or the calibration pattern. Several scenes
// chain into a brand ad. The live preview shows exactly what the fan will show;
// the export is the .bin file the fan plays. Any hologram can also be placed on
// a virtual fan in the 3D rooms to view in VR or AR.

const PREVIEW = 520
const JOBS_KEY = 'storyscape-hologram-jobs-v2'
const CALIB_KEY = 'storyscape-hologram-calibration-v1'
const MAX_XR_FRAMES = 600
const FADE = 0.5 // seconds a scene takes to grow in and out in an ad

const DEFAULTS = {
  source: 'shape',
  shape: 'knot',
  color: '#ffc21a',
  text: 'PenGame',
  textColor: '#ffc21a',
  imageStyle: 'card',
  imageUrl: '',
  edgeColor: '#d4af37',
  modelId: '',
  animClip: 0,
  animSpeed: 1,
  caption: '',
  captionColor: '#ffffff',
  halo: true,
  haloColor: '#5eead4',
  sparkles: false,
  sparkleColor: '#ffe08a',
  spins: 1,
  reverse: false,
  tilt: 8,
  bob: 0.4,
  pulse: 0,
  zoom: 1,
  duration: 10,
}
// quality: 'high' averages 16 samples per LED and dithers to the fan's 64 levels.
const LOOK = { fps: 30, brightness: 1, gamma: 1, cutoff: 8, saturation: 1.15, quality: 'high' }
const BRAND = { name: 'PenGame', tagline: 'Stories that come alive', cta: 'Visit Booth 214', primary: '#ffc21a', accent: '#5eead4', logoUrl: '', productId: '' }
const DEFAULT_CALIB = { rotate: 0, mirror: false, colorOrder: 'RGB' }
const DEFAULT_JOB = { client: '', event: '', project: 'Hologram' }
const CONTENT_KEYS = ['source', 'shape', 'color', 'text', 'textColor', 'imageUrl', 'imageStyle', 'edgeColor', 'modelId', 'halo', 'haloColor', 'sparkles', 'sparkleColor', 'caption', 'captionColor']

let sceneUid = 1
const sceneId = () => `s${Date.now().toString(36)}${(sceneUid++).toString(36)}`

function readJson(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}
function writeJson(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}
const slug = (v) => (v || '').trim().replace(/[^A-Za-z0-9_-]+/g, '_').replace(/^_+|_+$/g, '')
const contentKey = (st) => CONTENT_KEYS.map((k) => st[k]).join('|')

// Builds one scene's object and extras. Models come from the library on this device.
async function buildSpec(st) {
  let main = null
  let animations = []
  let fit = 'unit'
  if (st.source === 'shape') main = makeShape(st.shape, st.color)
  else if (st.source === 'text' && st.text.trim()) {
    main = makeText(st.text.trim(), st.textColor)
    fit = 'width'
  } else if (st.source === 'image' && st.imageUrl) main = await makeImageObject(st.imageUrl, st.imageStyle, st.edgeColor)
  else if (st.source === 'model' && st.modelId) {
    const asset = await getAsset(st.modelId)
    if (!asset) throw new Error('That model is no longer in the library. Add it again.')
    const loaded = await loadModelFile(asset.source, asset.fileName)
    main = loaded.object
    animations = loaded.animations
  }
  const showExtras = st.source !== 'test'
  return {
    main,
    animations,
    fit,
    extras: {
      halo: showExtras && st.halo,
      haloColor: st.haloColor,
      sparkles: showExtras && st.sparkles,
      sparkleColor: st.sparkleColor,
      caption: showExtras ? st.caption : '',
      captionColor: st.captionColor,
    },
  }
}

// Where in the loop (or the ad) time T falls.
function timeline(T, single, seq, soloActive) {
  if (!seq.on || !seq.scenes.length) return { index: 0, local: T % single.duration, m: single, enter: 1, source: single.source }
  const scenes = soloActive ? [seq.scenes[seq.active]] : seq.scenes
  const total = scenes.reduce((a, sc) => a + sc.settings.duration, 0)
  let t = T % total
  for (let i = 0; i < scenes.length; i++) {
    const m = scenes[i].settings
    if (t < m.duration || i === scenes.length - 1) {
      const enter = scenes.length > 1 ? Math.max(0, Math.min(1, t / FADE, (m.duration - t) / FADE)) : 1
      return { index: soloActive ? seq.active : i, local: t, m, enter, source: m.source }
    }
    t -= m.duration
  }
  return { index: 0, local: 0, m: single, enter: 1, source: single.source }
}

function brandScenes(b) {
  const base = { ...DEFAULTS }
  const logo = b.logoUrl
    ? { source: 'image', imageUrl: b.logoUrl, imageStyle: 'coin', edgeColor: b.accent, caption: b.name.slice(0, 28), captionColor: b.primary }
    : { source: 'text', text: b.name.slice(0, 24), textColor: b.primary, caption: '' }
  const product = b.productId
    ? { source: 'model', modelId: b.productId, animClip: 0 }
    : { source: 'shape', shape: 'gem', color: b.primary }
  return [
    { id: sceneId(), name: 'Logo reveal', settings: { ...base, ...logo, halo: true, haloColor: b.accent, sparkles: true, sparkleColor: b.accent, spins: 1, bob: 0.3, duration: 5 } },
    { id: sceneId(), name: 'Spotlight', settings: { ...base, ...product, caption: b.tagline.slice(0, 28), captionColor: '#ffffff', halo: true, haloColor: b.accent, spins: 1, tilt: 10, duration: 7 } },
    { id: sceneId(), name: 'Call to action', settings: { ...base, source: 'text', text: b.cta.slice(0, 24), textColor: b.primary, caption: b.name.slice(0, 28), captionColor: b.accent, spins: 0, tilt: 0, bob: 0.5, pulse: 0.6, halo: false, sparkles: true, sparkleColor: b.primary, duration: 5 } },
  ]
}

const btn = (active = false) => ({
  padding: '8px 12px',
  borderRadius: 10,
  border: '1px solid rgba(255,214,170,.18)',
  background: active ? '#ffc21a' : 'rgba(255,255,255,.06)',
  color: active ? '#2a1405' : '#efe9e4',
  fontFamily: 'inherit',
  fontWeight: 700,
  fontSize: 13,
  cursor: 'pointer',
  whiteSpace: 'nowrap',
})
const field = { width: '100%', padding: '7px 9px', borderRadius: 8, border: '1px solid rgba(255,214,170,.18)', background: 'rgba(255,255,255,.05)', color: '#efe9e4', fontFamily: 'inherit', fontSize: 13 }
const label = { display: 'grid', gap: 4, fontSize: 12, color: '#b3a497' }
const section = { display: 'grid', gap: 10, padding: 12, borderRadius: 12, border: '1px solid rgba(255,214,170,.12)', background: 'rgba(255,255,255,.03)' }
const heading = { margin: 0, font: '700 14px "Chakra Petch", system-ui, sans-serif', color: '#ffc21a', letterSpacing: '.02em' }
const hint = { margin: 0, fontSize: 12, color: '#b3a497' }

function Slider({ name, value, min, max, step, onChange, unit = '' }) {
  return (
    <label style={label}>
      <span style={{ display: 'flex', justifyContent: 'space-between' }}>
        <span>{name}</span>
        <span style={{ color: '#efe9e4' }}>{value}{unit}</span>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  )
}
function Color({ name, value, onChange }) {
  return (
    <label style={{ ...label, gridTemplateColumns: '1fr auto', alignItems: 'center' }}>
      <span>{name}</span>
      <input type="color" value={value} onChange={(e) => onChange(e.target.value)} style={{ width: 44, height: 28, border: 0, background: 'none' }} />
    </label>
  )
}
function Check({ name, value, onChange }) {
  return (
    <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
      <input type="checkbox" checked={value} onChange={(e) => onChange(e.target.checked)} />
      {name}
    </label>
  )
}
function Text({ name, value, onChange, ...rest }) {
  return (
    <label style={label}>
      {name}
      <input style={field} value={value} onChange={(e) => onChange(e.target.value)} {...rest} />
    </label>
  )
}

// Full-screen WebXR showroom with the hologram on a virtual fan.
function Showroom({ clip, onClose }) {
  const ref = useRef(null)
  useEffect(() => {
    let close = null
    try {
      close = openShowroom(ref.current, clip)
    } catch {
      ref.current.textContent = '3D viewing is unavailable in this browser.'
    }
    return () => close?.()
  }, [clip])
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 30, background: '#070505' }}>
      <div ref={ref} style={{ position: 'absolute', inset: 0 }} />
      <div style={{ position: 'absolute', top: 12, left: 12, right: 12, display: 'flex', alignItems: 'center', gap: 8, pointerEvents: 'none' }}>
        <p style={{ margin: 0, flex: 1, color: '#efe9e4', fontSize: 14 }}>
          Drag to walk around the fan. On a Meta Quest press Enter VR; on an AR phone or headset press Enter AR to stand it in your room.
        </p>
        <button style={{ ...btn(), pointerEvents: 'auto' }} onClick={onClose}>Back to the studio</button>
      </div>
    </div>
  )
}

export default function HologramStudio({ onClose, start }) {
  const [s, setS] = useState(() => ({ ...DEFAULTS, ...(start || {}) }))
  const [look, setLook] = useState(LOOK)
  const [seq, setSeq] = useState({ on: false, scenes: [], active: 0 })
  const [solo, setSolo] = useState(false)
  const [brand, setBrand] = useState(BRAND)
  const [calib, setCalib] = useState(() => ({ ...DEFAULT_CALIB, ...readJson(CALIB_KEY, {}) }))
  const [job, setJob] = useState(DEFAULT_JOB)
  const [jobs, setJobs] = useState(() => readJson(JOBS_KEY, []))
  const [assets, setAssets] = useState([])
  const [uploadKind, setUploadKind] = useState('character')
  const [clips, setClips] = useState([])
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(null) // { label, done, total }
  const [playback, setPlayback] = useState(null) // { name, file }
  const [panel, setPanel] = useState('create') // create | brand | convert
  const [media, setMedia] = useState([]) // clips to convert, played one after another
  const [mediaActive, setMediaActive] = useState(0)
  const [xrClip, setXrClip] = useState(null)

  const canvasRef = useRef(null)
  const holoRef = useRef(null)
  const stateRef = useRef(null)
  stateRef.current = { s, seq, solo, look, playback, panel, media, mediaActive }
  const pausedRef = useRef(false)
  useEffect(() => {
    pausedRef.current = !!xrClip // the showroom does its own drawing
  }, [xrClip])

  const grid = look.quality === 'high' ? 4 : 1
  const sampler = useMemo(() => makeHQSampler(RENDER_SIZE, { grid }), [grid]) // 3D renders (row 0 at the bottom)
  const mediaSampler = useMemo(() => makeHQSampler(RENDER_SIZE, { grid, flipY: true }), [grid]) // pictures (row 0 at the top)
  const previewMap = useMemo(() => makePreviewMap(PREVIEW), [])
  const pattern = useMemo(() => drawTestPattern(RENDER_SIZE), [])
  const mediaCtx = useMemo(() => {
    const cv = document.createElement('canvas')
    cv.width = cv.height = RENDER_SIZE
    return cv.getContext('2d', { willReadFrequently: true })
  }, [])
  const frameNo = useRef(0)

  const refreshAssets = useCallback(() => {
    listAssets().then(setAssets).catch(() => setAssets([]))
  }, [])
  useEffect(refreshAssets, [refreshAssets])

  // Edits go to the single hologram, or to the selected scene of an ad.
  const set = useCallback((patch) => {
    setS((prev) => {
      const next = { ...prev, ...patch }
      setSeq((q) => (q.on && q.scenes[q.active] ? { ...q, scenes: q.scenes.map((sc, i) => (i === q.active ? { ...sc, settings: next } : sc)) } : q))
      return next
    })
  }, [])
  const setCal = (patch) => {
    const next = { ...calib, ...patch }
    setCalib(next)
    writeJson(CALIB_KEY, next)
  }

  useEffect(() => {
    try {
      holoRef.current = createHoloScene()
    } catch {
      setNotice('3D rendering is unavailable in this browser. Try Chrome or Edge on a computer.')
    }
    return () => {
      holoRef.current?.dispose()
      holoRef.current = null
    }
  }, [])

  // Rebuild the scene objects when content changes (not when only motion changes).
  const key = seq.on ? seq.scenes.map((sc) => contentKey(sc.settings)).join('#') : contentKey(s)
  useEffect(() => {
    const holo = holoRef.current
    if (!holo) return undefined
    let cancelled = false
    const list = seq.on && seq.scenes.length ? seq.scenes.map((sc) => sc.settings) : [s]
    const needsModel = list.some((st) => st.source === 'model' && st.modelId)
    if (needsModel) setNotice('Loading models…')
    Promise.all(list.map(buildSpec))
      .then((specs) => {
        if (cancelled) return
        holo.setSlots(specs)
        setClips(holo.clipsOf(seq.on ? seq.active : 0))
        if (needsModel) setNotice('')
      })
      .catch((err) => !cancelled && setNotice(err.message || 'That file could not be opened.'))
    return () => {
      cancelled = true
    }
  }, [key]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    setClips(holoRef.current?.clipsOf(seq.on ? seq.active : 0) || [])
  }, [seq.active, seq.on])

  // Draws one moment of the hologram into a polar image (what the fan shows).
  const renderAt = useCallback((T, polar, st) => {
    frameNo.current++
    if (st.panel === 'convert') {
      // Media: the export passes the exact clip and moment; the preview shows the selected clip.
      let at = st.mediaAt
      if (!at) {
        const clip = st.media[st.mediaActive] || st.media[0]
        if (!clip) return polar.fill(0)
        const len = clipLength(clip)
        at = { clip, t: T % len, len }
        const v = clip.video
        if (v) {
          const cs = clip.settings
          const end = Math.min(cs.trimEnd ?? clip.duration, clip.duration)
          if (v.currentTime < cs.trimStart - 0.05 || v.currentTime > end) v.currentTime = cs.trimStart
        }
      }
      if (at.clip.kind === 'bin') {
        const k = Math.floor(sourceTime(at.clip, at.t) * 30) % at.clip.bin.frameCount
        return at.clip.bin.frame(k, polar)
      }
      drawClip(mediaCtx, RENDER_SIZE, at.clip, at.t, at.len)
      const px = mediaCtx.getImageData(0, 0, RENDER_SIZE, RENDER_SIZE).data
      return samplePolarHQ(px, mediaSampler, st.look, polar, frameNo.current)
    }
    const at = timeline(T, st.s, st.seq, st.solo)
    let pixels = pattern
    if (at.source !== 'test') {
      const holo = holoRef.current
      if (!holo) return polar
      holo.pose(at.local, at.m, at.index, at.enter)
      pixels = holo.render()
    }
    return samplePolarHQ(pixels, sampler, st.look, polar, frameNo.current)
  }, [pattern, sampler, mediaSampler, mediaCtx])

  // Live preview.
  useEffect(() => {
    const ctx = canvasRef.current.getContext('2d')
    const polar = newPolar()
    let img = null
    let raf = 0
    let last = 0
    const start = performance.now()
    const tick = (now) => {
      raf = requestAnimationFrame(tick)
      const st = stateRef.current
      if (pausedRef.current || now - last < 1000 / 30) return
      last = now
      const T = (now - start) / 1000
      if (st.playback) st.playback.file.frame(Math.floor(T * st.look.fps) % st.playback.file.frameCount, polar)
      else renderAt(T, polar, st)
      img = drawPolar(ctx, polar, previewMap, PREVIEW, img)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [previewMap, renderAt])

  const mediaSeconds = media.reduce((a, c) => a + clipLength(c), 0)
  const totalSeconds = panel === 'convert'
    ? Math.max(0.1, mediaSeconds)
    : seq.on && seq.scenes.length ? seq.scenes.reduce((a, sc) => a + sc.settings.duration, 0) : s.duration
  const frameCount = Math.max(1, Math.round(totalSeconds * look.fps))
  const sizeMb = ((HEADER_BYTES + (frameCount + 1) * FRAME_BYTES) / 1048576).toFixed(1)
  const baseName = [slug(job.client), slug(job.event), slug(job.project) || 'hologram'].filter(Boolean).join('-')

  async function bake(count, fps, perFrame, what) {
    pausedRef.current = true
    const st = { ...stateRef.current, solo: false }
    const polar = newPolar()
    const converting = st.panel === 'convert'
    if (converting) st.media.forEach((c) => c.video?.pause())
    try {
      for (let i = 0; i < count; i++) {
        if (converting) {
          // Step through the clips frame by frame so nothing is skipped.
          const at = locate(st.media, i / fps)
          await seekClip(at.clip, at.t)
          st.mediaAt = at
        }
        renderAt(i / fps, polar, st)
        perFrame(polar, i)
        if (i % 6 === 0) {
          setBusy({ label: what, done: i, total: count })
          await new Promise((r) => setTimeout(r, 0))
        }
      }
    } finally {
      setBusy(null)
      pausedRef.current = false
      if (converting) st.media.forEach((c) => c.video?.play().catch(() => {}))
    }
  }

  async function exportBin() {
    if (panel === 'convert' && !media.length) {
      setNotice('Add a video, GIF, picture or .bin file to convert first.')
      return
    }
    const frames = []
    const cal = newPolar()
    try {
      await bake(frameCount, look.fps, (polar) => frames.push(encodeFrame(applyCalibration(polar, calib, cal))), 'Building the fan file')
      download(new Blob(buildFile(frames), { type: 'application/octet-stream' }), `${baseName}.bin`)
      setNotice(`Saved ${baseName}.bin (${frameCount} frames). Copy it to the fan's memory card or send it with the fan's app.`)
    } catch (err) {
      setNotice(err.message || 'The fan file could not be built.')
    }
  }

  async function showInRoom() {
    const show = setXrClip
    if (playback) {
      show({ frameCount: playback.file.frameCount, fps: look.fps, frame: playback.file.frame, name: playback.name })
      return
    }
    const fps = Math.min(look.fps, Math.max(10, Math.floor(MAX_XR_FRAMES / totalSeconds)))
    const count = Math.max(1, Math.round(totalSeconds * fps))
    const frames = []
    await bake(count, fps, (polar) => frames.push(polar.slice()), 'Preparing the virtual fan')
    show({ frameCount: count, fps, frame: (k, out) => { out.set(frames[k]); return out }, name: baseName })
  }

  async function recordProof() {
    const canvas = canvasRef.current
    if (!canvas.captureStream || typeof MediaRecorder === 'undefined') {
      setNotice('Video recording is not supported in this browser.')
      return
    }
    const type = ['video/webm;codecs=vp9', 'video/webm', 'video/mp4'].find((t) => MediaRecorder.isTypeSupported(t))
    const rec = new MediaRecorder(canvas.captureStream(30), type ? { mimeType: type } : undefined)
    const chunks = []
    rec.ondataavailable = (e) => e.data.size && chunks.push(e.data)
    const secs = playback ? playback.file.frameCount / look.fps : totalSeconds
    setBusy({ label: 'Recording a preview video', done: 0, total: 1 })
    const stopped = new Promise((r) => { rec.onstop = r })
    rec.start()
    await new Promise((r) => setTimeout(r, Math.min(60, secs) * 1000))
    rec.stop()
    await stopped
    setBusy(null)
    const ext = (type || 'video/webm').includes('mp4') ? 'mp4' : 'webm'
    download(new Blob(chunks, { type: type || 'video/webm' }), `${baseName}-preview.${ext}`)
    setNotice('Preview video saved. Send it to your client to approve before the event.')
  }

  // ── Media to convert ──
  async function addMedia(fileList) {
    const files = [...(fileList || [])]
    if (!files.length) return
    setNotice('Opening…')
    const added = []
    for (const f of files) {
      try {
        if (/\.bin$/i.test(f.name)) {
          const bin = parseFile(await f.arrayBuffer())
          added.push({ kind: 'bin', name: f.name.replace(/\.bin$/i, ''), bin, duration: bin.frameCount / 30, width: 1, height: 1, settings: { ...CLIP_DEFAULTS } })
        } else {
          added.push(await loadClip(f))
        }
      } catch (err) {
        setNotice(`${f.name}: ${err.message}`)
      }
    }
    if (!added.length) return
    const notes = added.map((c) => c.note).filter(Boolean)
    setMedia((m) => {
      setMediaActive(m.length + added.length - 1)
      return [...m, ...added]
    })
    setNotice(notes[0] || `Added ${added.length} clip${added.length === 1 ? '' : 's'}. Adjust the fit below, then export.`)
  }
  const updateClip = (i, patch) => setMedia((m) => m.map((c, k) => (k === i ? { ...c, settings: { ...c.settings, ...patch } } : c)))
  function removeClip(i) {
    setMedia((m) => {
      disposeClip(m[i])
      return m.filter((_, k) => k !== i)
    })
    setMediaActive((a) => Math.max(0, Math.min(a, media.length - 2)))
  }
  function moveClip(i, d) {
    const j = i + d
    if (j < 0 || j >= media.length) return
    setMedia((m) => {
      const next = [...m]
      ;[next[i], next[j]] = [next[j], next[i]]
      return next
    })
    setMediaActive(j)
  }
  // Only the selected video plays in the preview, at its own speed.
  useEffect(() => {
    media.forEach((c, i) => {
      const v = c.video
      if (!v) return
      if (panel === 'convert' && i === mediaActive) {
        v.playbackRate = Math.max(0.0625, Math.min(4, c.settings.speed || 1))
        v.play().catch(() => {})
      } else v.pause()
    })
  }, [media, mediaActive, panel])
  const mediaRef = useRef(media)
  mediaRef.current = media
  useEffect(() => () => mediaRef.current.forEach(disposeClip), [])

  function savePng() {
    canvasRef.current.toBlob((b) => b && download(b, `${baseName}-preview.png`), 'image/png')
  }

  async function openBin(file) {
    if (!file) return
    try {
      const parsed = parseFile(await file.arrayBuffer())
      setPlayback({ name: file.name, file: parsed })
      setNotice(`Playing ${file.name}: ${parsed.frameCount} frames.`)
    } catch (err) {
      setNotice(err.message)
    }
  }

  function readImage(file, done) {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => done(reader.result)
    reader.readAsDataURL(file)
  }

  async function uploadModel(file, onAdded) {
    if (!file) return
    try {
      const name = window.prompt(uploadKind === 'character' ? 'Character name (e.g. Cloud Boy)' : 'Model name', file.name.replace(/\.[^.]+$/, ''))
      if (name === null) return
      setNotice('Adding to the library…')
      const asset = await addAsset(file, { name: name.trim() || file.name, kind: uploadKind })
      refreshAssets()
      onAdded(asset)
      setNotice(`Saved to ${asset.savedTo}.`)
    } catch (err) {
      setNotice(err.message || 'The model could not be saved to the library.')
    }
  }

  async function deleteAsset(id) {
    const where = id.startsWith('cloud:') ? 'the 3D Library (for every project)' : 'this device'
    if (!window.confirm(`Remove this model from ${where}?`)) return
    await removeAsset(id)
    refreshAssets()
    if (s.modelId === id) set({ modelId: '' })
  }

  // Ad scenes
  function startAd(scenes) {
    setSeq({ on: true, scenes, active: 0 })
    setS(scenes[0].settings)
    setPanel('create')
  }
  function selectScene(i) {
    setSeq((q) => ({ ...q, active: i }))
    setS(seq.scenes[i].settings)
  }
  function addScene() {
    const sc = { id: sceneId(), name: `Scene ${seq.scenes.length + 1}`, settings: { ...s } }
    const scenes = [...seq.scenes, sc]
    setSeq({ on: true, scenes, active: scenes.length - 1 })
  }
  function removeScene(i) {
    const scenes = seq.scenes.filter((_, k) => k !== i)
    if (!scenes.length) {
      setSeq({ on: false, scenes: [], active: 0 })
      return
    }
    const active = Math.min(seq.active, scenes.length - 1)
    setSeq({ on: true, scenes, active })
    setS(scenes[active].settings)
  }
  function moveScene(i, d) {
    const j = i + d
    if (j < 0 || j >= seq.scenes.length) return
    const scenes = [...seq.scenes]
    ;[scenes[i], scenes[j]] = [scenes[j], scenes[i]]
    setSeq({ ...seq, scenes, active: j })
  }
  function renameScene(i, name) {
    setSeq((q) => ({ ...q, scenes: q.scenes.map((sc, k) => (k === i ? { ...sc, name } : sc)) }))
  }

  function saveJob() {
    const entry = { id: Date.now().toString(36), savedAt: new Date().toISOString(), job, s, look, seq, brand }
    const same = (j) => j.job.client === job.client && j.job.event === job.event && j.job.project === job.project
    let next = [entry, ...jobs.filter((j) => !same(j))].slice(0, 40)
    let ok = writeJson(JOBS_KEY, next)
    if (!ok) {
      // Large logos may not fit; keep the job without pictures.
      const strip = (st) => ({ ...st, imageUrl: '' })
      const lite = { ...entry, s: strip(s), seq: { ...seq, scenes: seq.scenes.map((sc) => ({ ...sc, settings: strip(sc.settings) })) }, brand: { ...brand, logoUrl: '' } }
      next = [lite, ...next.slice(1)]
      ok = writeJson(JOBS_KEY, next)
      if (ok) setNotice('Job saved without logo pictures (too large to keep). Add the logos again when you reopen it.')
    } else setNotice('Job saved on this device.')
    if (!ok) setNotice('Saving is unavailable on this device.')
    else setJobs(next)
  }
  function openJob(id) {
    const e = jobs.find((j) => j.id === id)
    if (!e) return
    setJob(e.job)
    setS({ ...DEFAULTS, ...e.s })
    setLook({ ...LOOK, ...e.look })
    setSeq(e.seq || { on: false, scenes: [], active: 0 })
    setBrand({ ...BRAND, ...e.brand })
    setPlayback(null)
  }

  const disabled = !!busy
  const sourceTabs = [
    ['model', 'Character / 3D model'],
    ['image', 'Logo / image'],
    ['text', '3D text'],
    ['shape', 'Shape'],
    ['test', 'Test pattern'],
  ]
  const characters = assets.filter((a) => a.kind === 'character')
  const models = assets.filter((a) => a.kind !== 'character')
  const clip = clips[s.animClip]

  const libraryPicker = (value, onPick, emptyLabel) => (
    <select style={field} value={value} onChange={(e) => onPick(e.target.value)}>
      <option value="">{emptyLabel}</option>
      {characters.length > 0 && (
        <optgroup label="PenGame characters">
          {characters.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </optgroup>
      )}
      {models.length > 0 && (
        <optgroup label="Products and models">
          {models.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </optgroup>
      )}
    </select>
  )

  const sel = media[mediaActive]
  const convertPanel = (
    <>
      <div style={section}>
        <p style={heading}>Convert media to a fan file</p>
        <p style={hint}>Videos (.mp4, .webm, .mov), animated GIFs and WebP, pictures and existing .bin files. Add several to play them one after another in one .bin.</p>
        <label
          style={{ ...btn(), textAlign: 'center', padding: 14, borderStyle: 'dashed' }}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => { e.preventDefault(); addMedia(e.dataTransfer.files) }}
        >
          + Add videos, GIFs, pictures or .bin files
          <input type="file" multiple accept={`${MEDIA_ACCEPT},.bin`} hidden onChange={(e) => { addMedia(e.target.files); e.target.value = '' }} />
        </label>
        {media.map((c, i) => (
          <div key={`${c.name}-${i}`} style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            <button style={{ ...btn(i === mediaActive), padding: '6px 8px' }} onClick={() => setMediaActive(i)} aria-label={`Edit clip ${i + 1}`}>{i + 1}</button>
            <span style={{ flex: 1, minWidth: 0, fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={c.name}>{c.name}</span>
            <span style={{ fontSize: 12, color: '#b3a497' }}>{clipLength(c).toFixed(1)}s</span>
            <button style={{ ...btn(), padding: '6px 8px' }} onClick={() => moveClip(i, -1)} aria-label="Move up">↑</button>
            <button style={{ ...btn(), padding: '6px 8px' }} onClick={() => moveClip(i, 1)} aria-label="Move down">↓</button>
            <button style={{ ...btn(), padding: '6px 8px' }} onClick={() => removeClip(i)} aria-label="Remove clip">✕</button>
          </div>
        ))}
        {media.length > 1 && <p style={hint}>Total {mediaSeconds.toFixed(1)} s. The preview shows the selected clip; the export plays them all in order.</p>}
      </div>

      {sel && sel.kind !== 'bin' && (
        <div style={section}>
          <p style={heading}>Clip {mediaActive + 1}: fit and motion</p>
          <label style={label}>
            Fit
            <select style={field} value={sel.settings.fit} onChange={(e) => updateClip(mediaActive, { fit: e.target.value })}>
              <option value="contain">Whole picture inside the circle</option>
              <option value="cover">Fill the circle (crops the corners)</option>
            </select>
          </label>
          <Slider name="Zoom" value={sel.settings.zoom} min={0.3} max={3} step={0.05} unit="×" onChange={(v) => updateClip(mediaActive, { zoom: v })} />
          <Slider name="Move left / right" value={sel.settings.x} min={-1} max={1} step={0.02} onChange={(v) => updateClip(mediaActive, { x: v })} />
          <Slider name="Move up / down" value={sel.settings.y} min={-1} max={1} step={0.02} onChange={(v) => updateClip(mediaActive, { y: v })} />
          <Slider name="Rotate" value={sel.settings.rotate} min={-180} max={180} step={1} unit="°" onChange={(v) => updateClip(mediaActive, { rotate: v })} />
          <Slider name="Spin (turns during the clip)" value={sel.settings.spin} min={-4} max={4} step={1} onChange={(v) => updateClip(mediaActive, { spin: v })} />
          {sel.kind === 'image' ? (
            <Slider name="Length" value={sel.settings.seconds} min={1} max={60} step={0.5} unit=" s" onChange={(v) => updateClip(mediaActive, { seconds: v })} />
          ) : (
            <>
              <Slider name="Speed" value={sel.settings.speed} min={0.25} max={3} step={0.05} unit="×" onChange={(v) => updateClip(mediaActive, { speed: v })} />
              <Slider name="Start at" value={Number(sel.settings.trimStart.toFixed(1))} min={0} max={Math.max(0, Number((sel.duration - 0.2).toFixed(1)))} step={0.1} unit=" s" onChange={(v) => updateClip(mediaActive, { trimStart: v })} />
              <Slider name="End at" value={Number((sel.settings.trimEnd ?? sel.duration).toFixed(1))} min={0.2} max={Number(sel.duration.toFixed(1))} step={0.1} unit=" s" onChange={(v) => updateClip(mediaActive, { trimEnd: v })} />
            </>
          )}
        </div>
      )}

      {sel && sel.kind !== 'bin' && (
        <div style={section}>
          <p style={heading}>Remove the background</p>
          <label style={label}>
            Make this see-through (black on the fan)
            <select style={field} value={sel.settings.key} onChange={(e) => updateClip(mediaActive, { key: e.target.value })}>
              <option value="none">Nothing, keep the whole picture</option>
              <option value="black">Dark background</option>
              <option value="white">White background</option>
              <option value="green">Green screen</option>
              <option value="color">A colour I pick</option>
            </select>
          </label>
          {sel.settings.key === 'color' && <Color name="Background colour" value={sel.settings.keyColor} onChange={(v) => updateClip(mediaActive, { keyColor: v })} />}
          {sel.settings.key !== 'none' && (
            <Slider name="How much to remove" value={sel.settings.keyTolerance} min={0.05} max={0.8} step={0.01} onChange={(v) => updateClip(mediaActive, { keyTolerance: v })} />
          )}
          <p style={hint}>Holograms look best with the subject on pure black. Videos made for hologram fans usually already have a black background.</p>
        </div>
      )}
      {sel && sel.kind === 'bin' && (
        <div style={section}>
          <p style={heading}>Clip {mediaActive + 1}: existing fan file</p>
          <p style={hint}>{sel.bin.frameCount} frames. It is copied as it is, so you can join fan files into one playlist.</p>
          <Slider name="Speed" value={sel.settings.speed} min={0.25} max={3} step={0.05} unit="×" onChange={(v) => updateClip(mediaActive, { speed: v })} />
        </div>
      )}
    </>
  )
  const lookSection = (
              <div style={section}>
                <p style={heading}>Length and look</p>
                {panel !== 'convert' && <Slider name={seq.on ? 'Scene length' : 'Loop length'} value={s.duration} min={2} max={60} step={0.5} unit=" s" onChange={(v) => set({ duration: v })} />}
                <Slider name="Frames per second" value={look.fps} min={10} max={30} step={1} onChange={(v) => setLook({ ...look, fps: v })} />
                <Slider name="Brightness" value={look.brightness} min={0.5} max={1.8} step={0.05} onChange={(v) => setLook({ ...look, brightness: v })} />
                <Slider name="Contrast" value={look.gamma} min={0.6} max={2} step={0.05} onChange={(v) => setLook({ ...look, gamma: v })} />
                <Slider name="Black cut-off" value={look.cutoff} min={0} max={40} step={1} onChange={(v) => setLook({ ...look, cutoff: v })} />
                <Slider name="Colour boost" value={look.saturation ?? 1.15} min={0.6} max={1.8} step={0.05} onChange={(v) => setLook({ ...look, saturation: v })} unit="×" />
                <label style={label}>
                  Picture quality
                  <select style={field} value={look.quality || 'high'} onChange={(e) => setLook({ ...look, quality: e.target.value })}>
                    <option value="high">High: smooth edges, no colour banding</option>
                    <option value="fast">Fast: quicker to export, rougher edges</option>
                  </select>
                </label>
                <p style={hint}>{frameCount} frames · about {sizeMb} MB. Raise the cut-off to remove faint haze around the object.</p>
              </div>
  )
  const calibSection = (
              <div style={section}>
                <p style={heading}>Fan calibration</p>
                <Slider name="Rotate" value={calib.rotate} min={0} max={359} step={1} unit="°" onChange={(v) => setCal({ rotate: v })} />
                <Check name="Mirror" value={calib.mirror} onChange={(v) => setCal({ mirror: v })} />
                <label style={label}>
                  Colour order
                  <select style={field} value={calib.colorOrder} onChange={(e) => setCal({ colorOrder: e.target.value })}>
                    {COLOR_ORDERS.map((o) => <option key={o} value={o}>{o}{o === 'RGB' ? ' (as the sample files)' : ''}</option>)}
                  </select>
                </label>
                <p style={hint}>Matches the sample files by default. Only change it if the test pattern looks wrong on your fan. Saved on this device.</p>
              </div>
  )

  return (
    <div role="dialog" aria-modal="true" aria-label="Hologram Studio" style={{ position: 'fixed', inset: 0, zIndex: 21, background: '#140d0a', color: '#efe9e4', fontFamily: 'inherit', display: 'flex', flexDirection: 'column' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 12px', borderBottom: '1px solid rgba(255,214,170,.12)', flexWrap: 'wrap' }}>
        <p style={{ margin: 0, flex: 1, minWidth: 160, font: '700 18px "Chakra Petch", system-ui, sans-serif', color: '#ffc21a' }}>Hologram Studio</p>
        <button style={btn(true)} disabled={disabled || !!playback} onClick={exportBin}>Export fan file (.bin)</button>
        <button style={btn()} disabled={disabled} onClick={showInRoom}>View in VR / AR</button>
        <button style={btn()} disabled={disabled} onClick={recordProof}>Record preview video</button>
        <button style={btn()} disabled={disabled} onClick={savePng}>Save PNG</button>
        <label style={{ ...btn(), display: 'inline-block' }}>
          Open a .bin
          <input type="file" accept=".bin" hidden onChange={(e) => { openBin(e.target.files[0]); e.target.value = '' }} />
        </label>
        <button style={btn()} onClick={onClose}>Close</button>
      </div>

      <div className="holo-layout">
        <aside style={{ padding: 12, display: 'grid', gap: 12, alignContent: 'start', borderRight: '1px solid rgba(255,214,170,.12)' }}>
          <div style={{ display: 'flex', gap: 6 }}>
            <button style={{ ...btn(panel === 'create'), flex: 1 }} onClick={() => setPanel('create')}>Create</button>
            <button style={{ ...btn(panel === 'brand'), flex: 1 }} onClick={() => setPanel('brand')}>Brand ad builder</button>
            <button style={{ ...btn(panel === 'convert'), flex: 1 }} onClick={() => setPanel('convert')}>Convert</button>
          </div>

          <div style={section}>
            <p style={heading}>Client job</p>
            <Text name="Client" value={job.client} onChange={(v) => setJob({ ...job, client: v })} placeholder="Client name" />
            <Text name="Event" value={job.event} onChange={(v) => setJob({ ...job, event: v })} placeholder="Trade show or event" />
            <Text name="Project" value={job.project} onChange={(v) => setJob({ ...job, project: v })} />
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              <button style={btn()} onClick={saveJob}>Save job</button>
              {jobs.length > 0 && (
                <select style={{ ...field, width: 'auto', flex: 1 }} value="" onChange={(e) => openJob(e.target.value)} aria-label="Open a saved job">
                  <option value="">Open a saved job…</option>
                  {jobs.map((j) => <option key={j.id} value={j.id}>{[j.job.client, j.job.event, j.job.project].filter(Boolean).join(' · ')}</option>)}
                </select>
              )}
            </div>
          </div>

          {panel === 'brand' && (
            <div style={section}>
              <p style={heading}>Brand ad builder</p>
              <p style={hint}>Builds a three-scene hologram ad: logo reveal, product or character spotlight, then a call to action. Edit any scene afterwards.</p>
              <Text name="Brand name" value={brand.name} maxLength={28} onChange={(v) => setBrand({ ...brand, name: v })} />
              <Text name="Tagline" value={brand.tagline} maxLength={28} onChange={(v) => setBrand({ ...brand, tagline: v })} />
              <Text name="Call to action" value={brand.cta} maxLength={24} onChange={(v) => setBrand({ ...brand, cta: v })} />
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {['Grand opening', 'Sale today', 'Scan to win', 'New release', 'Visit Booth 214'].map((c) => (
                  <button key={c} style={{ ...btn(brand.cta === c), padding: '5px 9px', fontSize: 12 }} onClick={() => setBrand({ ...brand, cta: c })}>{c}</button>
                ))}
              </div>
              <Color name="Brand colour" value={brand.primary} onChange={(v) => setBrand({ ...brand, primary: v })} />
              <Color name="Accent colour" value={brand.accent} onChange={(v) => setBrand({ ...brand, accent: v })} />
              <label style={{ ...btn(), textAlign: 'center' }}>
                {brand.logoUrl ? 'Logo added · change' : 'Add the logo (PNG with transparency)'}
                <input type="file" accept="image/*" hidden onChange={(e) => readImage(e.target.files[0], (url) => setBrand((b) => ({ ...b, logoUrl: url })))} />
              </label>
              <label style={label}>
                Spotlight: product or character
                {libraryPicker(brand.productId, (v) => setBrand({ ...brand, productId: v }), 'None, use a gem')}
              </label>
              <button style={btn(true)} onClick={() => startAd(brandScenes(brand))}>Build the ad</button>
            </div>
          )}

          {seq.on && (
            <div style={section}>
              <p style={heading}>Ad scenes · {totalSeconds.toFixed(1)} s</p>
              {seq.scenes.map((sc, i) => (
                <div key={sc.id} style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  <button style={{ ...btn(i === seq.active), padding: '6px 8px' }} onClick={() => selectScene(i)} aria-label={`Edit scene ${i + 1}`}>{i + 1}</button>
                  <input style={{ ...field, flex: 1, minWidth: 0 }} value={sc.name} onChange={(e) => renameScene(i, e.target.value)} aria-label={`Scene ${i + 1} name`} />
                  <span style={{ fontSize: 12, color: '#b3a497' }}>{sc.settings.duration}s</span>
                  <button style={{ ...btn(), padding: '6px 8px' }} onClick={() => moveScene(i, -1)} aria-label="Move up">↑</button>
                  <button style={{ ...btn(), padding: '6px 8px' }} onClick={() => moveScene(i, 1)} aria-label="Move down">↓</button>
                  <button style={{ ...btn(), padding: '6px 8px' }} onClick={() => removeScene(i)} aria-label="Remove scene">✕</button>
                </div>
              ))}
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <button style={btn()} onClick={addScene}>+ Copy this scene</button>
                <button style={btn()} onClick={() => setSeq({ on: false, scenes: [], active: 0 })}>Back to a single hologram</button>
              </div>
              <Check name="Preview this scene only" value={solo} onChange={setSolo} />
              <p style={hint}>Scenes grow in and out of each other. The controls below edit scene {seq.active + 1}.</p>
            </div>
          )}

          {panel === 'create' && (
            <>
              <div style={section}>
                <p style={heading}>Content{seq.on ? ` · scene ${seq.active + 1}` : ''}</p>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {sourceTabs.map(([id, name]) => <button key={id} style={btn(s.source === id)} onClick={() => set({ source: id })}>{name}</button>)}
                </div>

                {s.source === 'model' && (
                  <>
                    <label style={label}>
                      From your library
                      {libraryPicker(s.modelId, (v) => set({ modelId: v, animClip: 0 }), assets.length ? 'Choose a character or model…' : 'Library is empty, add one below')}
                    </label>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <select style={{ ...field, width: 'auto' }} value={uploadKind} onChange={(e) => setUploadKind(e.target.value)} aria-label="What you are adding">
                        <option value="character">PenGame character</option>
                        <option value="model">Product or model</option>
                      </select>
                      <label style={{ ...btn(), flex: 1, textAlign: 'center' }}>
                        + Add .glb / .fbx / .obj / .stl
                        <input type="file" accept=".glb,.gltf,.fbx,.obj,.stl" hidden onChange={(e) => { uploadModel(e.target.files[0], (a) => set({ modelId: a.id, animClip: 0 })); e.target.value = '' }} />
                      </label>
                    </div>
                    {s.modelId && <button style={{ ...btn(), fontSize: 12 }} onClick={() => deleteAsset(s.modelId)}>Remove this one from the library</button>}
                    {clips.length > 0 && (
                      <>
                        <label style={label}>
                          Character animation
                          <select style={field} value={s.animClip} onChange={(e) => set({ animClip: Number(e.target.value) })}>
                            <option value={-1}>None (still pose)</option>
                            {clips.map((c, i) => <option key={i} value={i}>{c.name} · {c.duration.toFixed(1)} s</option>)}
                          </select>
                        </label>
                        <Slider name="Animation speed" value={s.animSpeed} min={0.25} max={2} step={0.05} onChange={(v) => set({ animSpeed: v })} unit="×" />
                        {clip && s.animClip >= 0 && (
                          <button style={btn()} onClick={() => {
                            const one = clip.duration / s.animSpeed
                            set({ duration: Math.round(one * Math.max(1, Math.round(s.duration / one)) * 10) / 10 })
                          }}>Match loop length to the animation</button>
                        )}
                      </>
                    )}
                    <p style={hint}>Rigged .glb characters keep their animations (walk, wave, dance). Characters from Meshy, Mixamo, Higgsfield 3D or Blender all work. This list is your 3D Library, so characters added here or there show up in both.</p>
                  </>
                )}

                {s.source === 'image' && (
                  <>
                    <label style={{ ...btn(), textAlign: 'center' }}>
                      {s.imageUrl ? 'Change logo or image' : 'Choose a logo or image'}
                      <input type="file" accept="image/*" hidden onChange={(e) => readImage(e.target.files[0], (url) => set({ imageUrl: url }))} />
                    </label>
                    <label style={label}>
                      Style
                      <select style={field} value={s.imageStyle} onChange={(e) => set({ imageStyle: e.target.value })}>
                        <option value="card">Floating cut-out (keeps transparency)</option>
                        <option value="coin">Spinning coin</option>
                      </select>
                    </label>
                    {s.imageStyle === 'coin' && <Color name="Coin edge" value={s.edgeColor} onChange={(v) => set({ edgeColor: v })} />}
                    <p style={hint}>A PNG logo with a transparent background looks best: transparent and black areas show as empty air.</p>
                  </>
                )}

                {s.source === 'text' && (
                  <>
                    <Text name="Text" value={s.text} maxLength={24} onChange={(v) => set({ text: v })} />
                    <Color name="Text colour" value={s.textColor} onChange={(v) => set({ textColor: v })} />
                    <p style={hint}>Set Turns per loop to 0 to keep words facing the audience.</p>
                  </>
                )}

                {s.source === 'shape' && (
                  <>
                    <label style={label}>
                      Shape
                      <select style={field} value={s.shape} onChange={(e) => set({ shape: e.target.value })}>
                        <option value="knot">Torus knot</option>
                        <option value="globe">Globe</option>
                        <option value="gem">Gem</option>
                        <option value="ring">Ring</option>
                        <option value="cube">Cube</option>
                      </select>
                    </label>
                    <Color name="Colour" value={s.color} onChange={(v) => set({ color: v })} />
                  </>
                )}

                {s.source === 'test' && (
                  <p style={hint}>Export this once and play it on the fan. You should see TOP at the top, a readable R, red on the left, blue on the right and green at the bottom. If not, adjust Fan calibration below and export again.</p>
                )}
              </div>

              {s.source !== 'test' && (
                <div style={section}>
                  <p style={heading}>Extras</p>
                  <Text name="Caption under the object" value={s.caption} maxLength={28} placeholder="e.g. Booth 214" onChange={(v) => set({ caption: v })} />
                  {s.caption && <Color name="Caption colour" value={s.captionColor} onChange={(v) => set({ captionColor: v })} />}
                  <Check name="Halo ring" value={s.halo} onChange={(v) => set({ halo: v })} />
                  {s.halo && <Color name="Halo colour" value={s.haloColor} onChange={(v) => set({ haloColor: v })} />}
                  <Check name="Rising sparkles" value={s.sparkles} onChange={(v) => set({ sparkles: v })} />
                  {s.sparkles && <Color name="Sparkle colour" value={s.sparkleColor} onChange={(v) => set({ sparkleColor: v })} />}
                </div>
              )}

              {s.source !== 'test' && (
                <div style={section}>
                  <p style={heading}>Motion</p>
                  <Slider name="Turns per loop" value={s.spins} min={0} max={4} step={1} onChange={(v) => set({ spins: v })} />
                  <Check name="Spin the other way" value={s.reverse} onChange={(v) => set({ reverse: v })} />
                  <Slider name="Tilt" value={s.tilt} min={-30} max={30} step={1} unit="°" onChange={(v) => set({ tilt: v })} />
                  <Slider name="Float up and down" value={s.bob} min={0} max={1} step={0.1} onChange={(v) => set({ bob: v })} />
                  <Slider name="Pulse" value={s.pulse} min={0} max={1} step={0.1} onChange={(v) => set({ pulse: v })} />
                  <Slider name="Size" value={s.zoom} min={0.5} max={1.4} step={0.05} onChange={(v) => set({ zoom: v })} />
                </div>
              )}

            </>
          )}

          {panel === 'convert' && convertPanel}
          {lookSection}
          {calibSection}
        </aside>

        <main style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, padding: 16, background: '#070505', minHeight: 0 }}>
          <canvas
            ref={canvasRef}
            width={PREVIEW}
            height={PREVIEW}
            aria-label="Live preview of what the fan will show"
            style={{ width: 'min(520px, 90vw, 70vh)', height: 'auto', aspectRatio: '1 / 1', borderRadius: '50%', boxShadow: '0 0 0 1px rgba(255,214,170,.12), 0 0 60px rgba(94,234,212,.08)' }}
          />
          <p style={{ margin: 0, fontSize: 13, color: '#b3a497', textAlign: 'center', maxWidth: 520 }}>
            {playback ? `Playing ${playback.name}.` : 'Live preview at the fan’s own resolution (112 LEDs × 455 lines, 64 levels per colour). Black areas are empty air on the fan.'}
          </p>
          {playback && <button style={btn()} onClick={() => { setPlayback(null); setNotice('') }}>Back to the editor</button>}
          {busy && (
            <div style={{ width: 'min(420px, 90%)' }}>
              <p style={{ margin: '0 0 4px', fontSize: 13 }}>{busy.label}…</p>
              <div style={{ height: 8, borderRadius: 4, background: 'rgba(255,255,255,.08)', overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${Math.round((busy.done / busy.total) * 100)}%`, background: '#ffc21a', transition: 'width .2s' }} />
              </div>
            </div>
          )}
          {notice && <p role="status" style={{ margin: 0, fontSize: 13, color: '#ffd68a', textAlign: 'center', maxWidth: 520 }}>{notice}</p>}
        </main>
      </div>
      {xrClip && <Showroom clip={xrClip} onClose={() => setXrClip(null)} />}
    </div>
  )
}
