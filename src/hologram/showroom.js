import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { VRButton } from 'three/examples/jsm/webxr/VRButton.js'
import { ARButton } from 'three/examples/jsm/webxr/ARButton.js'
import { addVirtualFan } from './virtualFan.js'

// A small Three.js showroom with the virtual hologram fan on its stand.
// On a computer you can orbit around it; on a Meta Quest use Enter VR, and on an
// AR phone or headset use Enter AR to stand the fan in your real space.

export function openShowroom(container, clip) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio))
  renderer.setSize(container.clientWidth, container.clientHeight)
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.xr.enabled = true
  container.appendChild(renderer.domElement)

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(60, container.clientWidth / container.clientHeight, 0.05, 100)
  camera.position.set(0, 1.6, 0)
  camera.lookAt(0, 1.6, -1)

  // The room: a dark booth floor and soft light, hidden in AR so the real room shows.
  const room = new THREE.Group()
  room.add(new THREE.Mesh(
    new THREE.CircleGeometry(6, 64).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0x15100d, roughness: 0.9 }),
  ))
  const grid = new THREE.GridHelper(12, 24, 0x3a2a1c, 0x24190f)
  grid.position.y = 0.002
  room.add(grid)
  scene.add(room)
  scene.background = new THREE.Color(0x070505)
  scene.add(new THREE.HemisphereLight(0xffffff, 0x221a14, 0.9))
  const key = new THREE.DirectionalLight(0xffffff, 1)
  key.position.set(2, 4, 2)
  scene.add(key)

  const content = new THREE.Group()
  scene.add(content)

  const updates = new Set()
  const stage = {
    camera,
    content,
    onUpdate(fn) {
      updates.add(fn)
      return () => updates.delete(fn)
    },
  }
  const removeFan = addVirtualFan(stage, clip)
  const fan = content.getObjectByName('virtual-hologram-fan')

  const controls = new OrbitControls(camera, renderer.domElement)
  controls.target.copy(fan.position)
  controls.minDistance = 0.6
  controls.maxDistance = 5
  controls.update()

  const buttons = document.createElement('div')
  buttons.style.cssText = 'position:absolute;left:0;right:0;bottom:16px;display:flex;justify-content:center;gap:12px;pointer-events:none'
  container.appendChild(buttons)
  const vr = VRButton.createButton(renderer)
  const ar = ARButton.createButton(renderer, { optionalFeatures: ['local-floor'] })
  for (const b of [vr, ar]) {
    b.style.position = 'static'
    b.style.pointerEvents = 'auto'
    buttons.appendChild(b)
  }

  renderer.xr.addEventListener('sessionstart', () => {
    const session = renderer.xr.getSession()
    const passthrough = session && session.environmentBlendMode && session.environmentBlendMode !== 'opaque'
    room.visible = !passthrough
    scene.background = passthrough ? null : new THREE.Color(0x070505)
  })
  renderer.xr.addEventListener('sessionend', () => {
    room.visible = true
    scene.background = new THREE.Color(0x070505)
  })

  const onResize = () => {
    camera.aspect = container.clientWidth / container.clientHeight
    camera.updateProjectionMatrix()
    renderer.setSize(container.clientWidth, container.clientHeight)
  }
  window.addEventListener('resize', onResize)

  const clock = new THREE.Clock()
  renderer.setAnimationLoop(() => {
    const dt = clock.getDelta()
    updates.forEach((fn) => fn(dt))
    if (!renderer.xr.isPresenting) controls.update()
    renderer.render(scene, camera)
  })

  return () => {
    renderer.setAnimationLoop(null)
    renderer.xr.getSession()?.end()
    window.removeEventListener('resize', onResize)
    removeFan()
    controls.dispose()
    buttons.remove()
    renderer.dispose()
    renderer.domElement.remove()
  }
}
