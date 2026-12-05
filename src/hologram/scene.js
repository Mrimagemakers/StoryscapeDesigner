import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js'
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js'
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js'
import { FontLoader } from 'three/examples/jsm/loaders/FontLoader.js'
import { TextGeometry } from 'three/examples/jsm/geometries/TextGeometry.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import fontJson from 'three/examples/fonts/helvetiker_bold.typeface.json'

// Renders hologram content off screen into a square, black-background picture.
// Black means "LED off", so anything black disappears and the object floats in air.

// Rendered at about 8 pixels per LED at the rim, then averaged down for clean edges.
export const RENDER_SIZE = 896
const font = new FontLoader().parse(fontJson)

export function createHoloScene() {
  const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: false, alpha: false })
  renderer.setPixelRatio(1)
  renderer.setSize(RENDER_SIZE, RENDER_SIZE, false)
  renderer.setClearColor(0x000000, 1)
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.15

  const target = new THREE.WebGLRenderTarget(RENDER_SIZE, RENDER_SIZE, { samples: 4, colorSpace: THREE.SRGBColorSpace })
  const pixels = new Uint8Array(RENDER_SIZE * RENDER_SIZE * 4)

  const scene = new THREE.Scene()
  const pmrem = new THREE.PMREMGenerator(renderer)
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50)
  camera.position.set(0, 0, 4.2)
  camera.lookAt(0, 0, 0)

  scene.add(new THREE.HemisphereLight(0xffffff, 0x223344, 0.8))
  const key = new THREE.DirectionalLight(0xffffff, 1.6)
  key.position.set(2, 3, 4)
  scene.add(key)
  const rim = new THREE.DirectionalLight(0x66ccff, 1.2)
  rim.position.set(-3, 1, -2)
  scene.add(rim)

  // Each slot is one scene of an ad (a single hologram has one slot). A slot holds
  // its object, its halo, sparkles and caption, and its animation mixer.
  let slots = []

  function disposeTree(obj) {
    obj.traverse((o) => {
      o.geometry?.dispose?.()
      const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : []
      mats.forEach((m) => {
        m.map?.dispose?.()
        m.dispose?.()
      })
    })
  }

  function clearSlots() {
    slots.forEach((slot) => {
      scene.remove(slot.group)
      slot.mixer?.stopAllAction()
      disposeTree(slot.group)
    })
    slots = []
  }

  // specs: [{ main, animations, extras }]
  function setSlots(specs) {
    clearSlots()
    slots = specs.map((spec) => {
      const group = new THREE.Group()
      const root = new THREE.Group() // float and pulse
      const tilt = new THREE.Group()
      const spinner = new THREE.Group()
      root.add(tilt)
      tilt.add(spinner)
      group.add(root)
      const slot = { group, root, tilt, spinner, mixer: null, clips: [], action: null, clipIndex: -1 }
      if (spec.main) {
        spinner.add(spec.fit === 'width' ? fitToWidth(spec.main) : fitToUnit(spec.main))
        if (spec.animations?.length) {
          slot.mixer = new THREE.AnimationMixer(spec.main)
          slot.clips = spec.animations
        }
      }
      addExtras(slot, spec.extras || {})
      group.visible = false
      scene.add(group)
      return slot
    })
  }

  function addExtras(slot, { halo: showHalo, haloColor, sparkles: showSparkles, sparkleColor, caption: text, captionColor }) {
    const extras = new THREE.Group()
    slot.group.add(extras)
    if (showHalo) {
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(1.02, 0.018, 8, 160),
        new THREE.MeshBasicMaterial({ color: haloColor, toneMapped: false }),
      )
      halo.rotation.x = Math.PI / 2.25
      extras.add(halo)
      slot.halo = halo
    }
    if (showSparkles) {
      const n = 140
      const pos = new Float32Array(n * 3)
      const seed = new Float32Array(n)
      for (let i = 0; i < n; i++) {
        const a = rand(i * 3.1) * Math.PI * 2
        const r = 0.55 + rand(i * 7.7) * 0.5
        pos[i * 3] = Math.cos(a) * r
        pos[i * 3 + 1] = (rand(i * 1.3) - 0.5) * 1.8
        pos[i * 3 + 2] = Math.sin(a) * r
        seed[i] = rand(i * 9.9)
      }
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
      const sparkles = new THREE.Points(g, new THREE.PointsMaterial({ color: sparkleColor, size: 0.05, toneMapped: false, transparent: true }))
      sparkles.userData.base = pos.slice()
      sparkles.userData.seed = seed
      extras.add(sparkles)
      slot.sparkles = sparkles
    }
    if (text && text.trim()) {
      const caption = makeText(text.trim(), captionColor, 0.12)
      const box = new THREE.Box3().setFromObject(caption)
      const w = box.max.x - box.min.x
      caption.scale.setScalar(Math.min(1, 1.25 / w))
      caption.position.y = -0.7
      extras.add(caption)
      slot.caption = caption
    }
  }

  function clipsOf(i = 0) {
    return (slots[i]?.clips || []).map((c) => ({ name: c.name || 'Animation', duration: c.duration }))
  }

  // t runs from 0 to m.duration; everything loops cleanly at the end.
  // enter: 0..1 grows the scene in and out between scenes of an ad.
  function pose(t, m, index = 0, enter = 1) {
    slots.forEach((slot, i) => {
      slot.group.visible = i === index
    })
    const slot = slots[index]
    if (!slot) return
    const u = m.duration > 0 ? (t % m.duration) / m.duration : 0
    const wave = Math.sin(u * Math.PI * 2)
    slot.spinner.rotation.y = (m.reverse ? -1 : 1) * u * Math.PI * 2 * m.spins + (enter < 1 ? (1 - enter) * Math.PI : 0)
    slot.tilt.rotation.x = THREE.MathUtils.degToRad(m.tilt)
    const lift = slot.caption ? 0.18 : 0
    slot.root.position.y = lift + wave * m.bob * 0.12
    const e = enter * enter * (3 - 2 * enter)
    slot.root.scale.setScalar(Math.max(0.001, e * m.zoom * (slot.caption ? 0.8 : 1) * (1 + Math.sin(u * Math.PI * 4) * m.pulse * 0.06)))
    if (slot.caption) slot.caption.scale.y = slot.caption.scale.x * Math.max(0.001, e)
    if (slot.mixer) {
      const want = m.animClip ?? 0
      if (want !== slot.clipIndex) {
        slot.mixer.stopAllAction()
        slot.action = want >= 0 && slot.clips[want] ? slot.mixer.clipAction(slot.clips[want]) : null
        slot.action?.play()
        slot.clipIndex = want
      }
      if (slot.action) slot.mixer.setTime(t * (m.animSpeed ?? 1))
    }
    if (slot.halo) slot.halo.rotation.z = u * Math.PI * 2
    if (slot.sparkles) {
      const { base, seed } = slot.sparkles.userData
      const p = slot.sparkles.geometry.attributes.position
      for (let i = 0; i < seed.length; i++) {
        const k = (u + seed[i]) % 1
        p.array[i * 3 + 1] = ((base[i * 3 + 1] / 1.8 + 0.5 + k) % 1 - 0.5) * 1.8
      }
      p.needsUpdate = true
      slot.sparkles.rotation.y = -u * Math.PI * 2
    }
  }

  function render() {
    renderer.setRenderTarget(target)
    renderer.render(scene, camera)
    renderer.readRenderTargetPixels(target, 0, 0, RENDER_SIZE, RENDER_SIZE, pixels)
    renderer.setRenderTarget(null)
    return pixels
  }

  function dispose() {
    clearSlots()
    target.dispose()
    pmrem.dispose()
    scene.environment?.dispose()
    renderer.dispose()
    renderer.forceContextLoss?.()
  }

  return { setSlots, clipsOf, pose, render, dispose }
}

function rand(x) {
  const s = Math.sin(x * 12.9898) * 43758.5453
  return s - Math.floor(s)
}

// Text and wide logos fit by width so they read large across the fan.
function fitToWidth(obj) {
  const wrap = new THREE.Group()
  wrap.add(obj)
  const box = new THREE.Box3().setFromObject(obj)
  const c = box.getCenter(new THREE.Vector3())
  const w = Math.max(box.max.x - box.min.x, (box.max.y - box.min.y) * 1.6)
  obj.position.sub(c)
  if (w > 0) wrap.scale.setScalar(1.8 / w)
  return wrap
}

// Centres an object and scales it to fit inside a sphere of radius 1.
function fitToUnit(obj) {
  const wrap = new THREE.Group()
  wrap.add(obj)
  const box = new THREE.Box3().setFromObject(obj)
  const sphere = box.getBoundingSphere(new THREE.Sphere())
  if (sphere.radius > 0) {
    obj.position.sub(sphere.center)
    wrap.scale.setScalar(0.95 / sphere.radius)
  }
  return wrap
}

export function makeText(text, color, depth = 0.25) {
  const geo = new TextGeometry(text, {
    font,
    size: 0.5,
    depth,
    curveSegments: 6,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.02,
    bevelSegments: 3,
  })
  geo.center()
  const mat = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.35, metalness: 0.4, roughness: 0.3 })
  return new THREE.Mesh(geo, mat)
}

export function makeShape(kind, color) {
  const c = new THREE.Color(color)
  if (kind === 'globe') {
    const g = new THREE.Group()
    g.add(new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), new THREE.MeshBasicMaterial({ color: c, wireframe: true, toneMapped: false })))
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.96, 32, 24), new THREE.MeshStandardMaterial({ color: c.clone().multiplyScalar(0.25), emissive: c, emissiveIntensity: 0.12, transparent: true, opacity: 0.6 })))
    return g
  }
  if (kind === 'gem') {
    return new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.25, metalness: 0.6, roughness: 0.15, flatShading: true }))
  }
  if (kind === 'ring') {
    return new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.22, 32, 96), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.2, metalness: 0.8, roughness: 0.25 }))
  }
  if (kind === 'cube') {
    return new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1, 1, 1, 1), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.2, metalness: 0.5, roughness: 0.3 }))
  }
  return new THREE.Mesh(new THREE.TorusKnotGeometry(0.6, 0.2, 200, 24), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.25, metalness: 0.7, roughness: 0.2 }))
}

// A logo or photo as a floating card (keeps transparent areas see-through) or a coin.
export async function makeImageObject(url, style, edgeColor) {
  const tex = await new THREE.TextureLoader().loadAsync(url)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  const aspect = tex.image.width / tex.image.height
  if (style === 'coin') {
    const face = new THREE.MeshStandardMaterial({ map: tex, metalness: 0.2, roughness: 0.5, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.35 })
    const edge = new THREE.MeshStandardMaterial({ color: edgeColor, metalness: 0.9, roughness: 0.25 })
    const coin = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.14, 96), [edge, face, face])
    coin.rotation.x = Math.PI / 2
    const g = new THREE.Group()
    g.add(coin)
    return g
  }
  const w = aspect >= 1 ? 2 : 2 * aspect
  const h = aspect >= 1 ? 2 / aspect : 2
  const mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide, transparent: true, alphaTest: 0.2, toneMapped: false })
  const g = new THREE.Group()
  // A few stacked layers give the flat card a little thickness as it turns.
  for (let i = 0; i < 4; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), i === 0 ? mat : mat.clone())
    m.position.z = (i - 1.5) * 0.012
    g.add(m)
  }
  return g
}

// Returns { object, animations }. source is a File, a Blob, or a web address of the
// model; fileName tells which kind of model it is.
export async function loadModelFile(source, fileName = source.name) {
  const name = (fileName || '').toLowerCase().split('?')[0]
  const isUrl = typeof source === 'string'
  const url = isUrl ? source : URL.createObjectURL(source)
  try {
    if (name.endsWith('.glb') || name.endsWith('.gltf')) {
      const gltf = await new GLTFLoader().loadAsync(url)
      return { object: gltf.scene, animations: gltf.animations || [] }
    }
    if (name.endsWith('.obj')) {
      const obj = await new OBJLoader().loadAsync(url)
      obj.traverse((o) => {
        if (o.isMesh && (!o.material || o.material.type === 'MeshPhongMaterial')) {
          o.material = new THREE.MeshStandardMaterial({ color: 0xdddddd, metalness: 0.3, roughness: 0.45 })
        }
      })
      return { object: obj, animations: [] }
    }
    if (name.endsWith('.fbx')) {
      const fbx = await new FBXLoader().loadAsync(url)
      return { object: fbx, animations: fbx.animations || [] }
    }
    if (name.endsWith('.stl')) {
      const geo = await new STLLoader().loadAsync(url)
      geo.computeVertexNormals()
      const color = geo.hasColors ? 0xffffff : 0xcfd8e3
      return { object: new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, vertexColors: !!geo.hasColors, metalness: 0.35, roughness: 0.4 })), animations: [] }
    }
    throw new Error('Use a .glb, .gltf, .fbx, .obj or .stl model.')
  } finally {
    if (!isUrl) URL.revokeObjectURL(url)
  }
}
