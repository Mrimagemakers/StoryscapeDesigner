import * as THREE from 'three'
import { makePreviewMap, drawPolar } from './polar.js'
import { newPolar } from './fanFormat.js'

// A virtual hologram fan on a stand, placed in a StoryScape room so clients can
// see the hologram at real size in VR (Meta Quest) or AR (phone or headset).
// clip: { frameCount, fps, frame(k, polar) } — the same frames the fan plays.

const TEX = 320

export function addVirtualFan(stage, clip, { diameter = 0.65 } = {}) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = TEX
  const ctx = canvas.getContext('2d')
  const map = makePreviewMap(TEX)
  const polar = newPolar()
  let img = null
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace

  const group = new THREE.Group()
  group.name = 'virtual-hologram-fan'
  const r = diameter / 2

  // Additive blending: black pixels add nothing, so only the lit object shows, as on a real fan.
  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(r, 96),
    new THREE.MeshBasicMaterial({ map: texture, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }),
  )
  group.add(disc)

  // Faint blur of the spinning blade and the hub, like the real device when lit.
  const blur = new THREE.Mesh(
    new THREE.RingGeometry(0.03, r, 64),
    new THREE.MeshBasicMaterial({ color: 0x223344, transparent: true, opacity: 0.08, depthWrite: false, side: THREE.DoubleSide }),
  )
  blur.position.z = -0.004
  group.add(blur)
  const metal = new THREE.MeshStandardMaterial({ color: 0x2b2b30, metalness: 0.8, roughness: 0.35 })
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.05, 24), metal)
  hub.rotation.x = Math.PI / 2
  hub.position.z = -0.03
  group.add(hub)
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.5, 12), metal)
  pole.position.set(0, -0.75, -0.06)
  group.add(pole)
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 0.03, 32), metal)
  base.position.set(0, -1.5, -0.06)
  group.add(base)

  // Stand it on the floor about 1.6 metres in front of where the visitor starts.
  const cam = stage.camera
  const forward = new THREE.Vector3()
  cam.getWorldDirection(forward)
  forward.y = 0
  if (forward.lengthSq() < 1e-6) forward.set(0, 0, -1)
  forward.normalize()
  group.position.copy(cam.position).addScaledVector(forward, 1.6)
  group.position.y = 1.5
  group.lookAt(cam.position.x, 1.5, cam.position.z)
  stage.content.add(group)

  let t = 0
  let shown = -1
  const off = stage.onUpdate((dt) => {
    t += dt
    const k = Math.floor(t * clip.fps) % clip.frameCount
    if (k === shown) return
    shown = k
    clip.frame(k, polar)
    img = drawPolar(ctx, polar, map, TEX, img)
    texture.needsUpdate = true
  })

  return () => {
    off()
    group.parent?.remove(group)
    group.traverse((o) => {
      o.geometry?.dispose?.()
      o.material?.dispose?.()
    })
    texture.dispose()
  }
}
