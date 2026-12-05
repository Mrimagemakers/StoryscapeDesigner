import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js';
import { createWorld } from './runtime.js';

// The WebXR Designer's 3D editing view: orbit the camera, click an object to
// select it, then drag the gizmo to move, turn or resize it.

const round = (v, d = 2) => Math.round(v * 10 ** d) / 10 ** d;
const TRANSFORM_KEYS = new Set(['position', 'rotation', 'scale']);

function sameExceptTransform(a, b) {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const k of keys) {
    if (TRANSFORM_KEYS.has(k)) continue;
    if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) return false;
  }
  return true;
}

export function createEditorView(container, { onSelect, onTransform }) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  const camera = new THREE.PerspectiveCamera(55, container.clientWidth / container.clientHeight, 0.05, 300);
  camera.position.set(8, 7, 12);
  const orbit = new OrbitControls(camera, renderer.domElement);
  orbit.target.set(0, 1, 0);
  orbit.maxPolarAngle = Math.PI * 0.495;
  orbit.update();

  const gizmo = new TransformControls(camera, renderer.domElement);
  gizmo.setSize(0.9);
  gizmo.addEventListener('dragging-changed', (e) => {
    orbit.enabled = !e.value;
  });
  gizmo.addEventListener('mouseUp', () => {
    const o = gizmo.object;
    if (!o) return;
    onTransform?.(o.userData.id, {
      position: o.position.toArray().map((v) => round(v)),
      rotation: [o.rotation.x, o.rotation.y, o.rotation.z].map((v) => round(THREE.MathUtils.radToDeg(v), 1)),
      scale: o.scale.toArray().map((v) => round(Math.max(0.01, v))),
    });
    o.userData.base = o.position.clone();
  });

  let world = null;
  let helper = null;
  let selected = null;
  let last = new Map(); // id -> object data as last applied

  function attach() {
    const obj = selected && world?.objects.get(selected);
    if (obj) gizmo.attach(obj);
    else gizmo.detach();
  }

  function setData(data) {
    if (world) {
      gizmo.detach();
      world.scene.remove(helper);
      world.dispose();
    }
    world = createWorld(data, { editor: true });
    helper = gizmo.getHelper();
    world.scene.add(helper);
    last = new Map((data.objects || []).map((o) => [o.id, o]));
    attach();
  }

  // Applies only what changed in the object list (fast while editing).
  function syncObjects(objects) {
    if (!world) return;
    const seen = new Set();
    for (const o of objects) {
      seen.add(o.id);
      const prev = last.get(o.id);
      if (prev === o) continue;
      const existing = world.objects.get(o.id);
      if (prev && existing && sameExceptTransform(prev, o)) {
        const p = o.position || [0, 0, 0];
        const r = o.rotation || [0, 0, 0];
        const s = o.scale || [1, 1, 1];
        existing.position.set(...p);
        existing.rotation.set(...r.map((v) => THREE.MathUtils.degToRad(v)));
        existing.scale.set(...s);
        existing.userData.base = existing.position.clone();
        existing.userData.data = o;
      } else {
        world.replaceObject(o);
        if (o.id === selected) attach();
      }
      last.set(o.id, o);
    }
    for (const id of [...last.keys()]) {
      if (!seen.has(id)) {
        if (id === selected) gizmo.detach();
        world.removeObject(id);
        last.delete(id);
      }
    }
  }

  function select(id) {
    selected = id;
    attach();
  }

  function setMode(mode) {
    gizmo.setMode(mode);
    // Turning only around the vertical axis is what people want most of the time.
    gizmo.showX = mode !== 'rotate';
    gizmo.showZ = mode !== 'rotate';
  }

  function focus(id) {
    const obj = world?.objects.get(id);
    if (!obj) return;
    const box = new THREE.Box3().setFromObject(obj);
    const c = box.getCenter(new THREE.Vector3());
    const size = Math.max(1.5, box.getSize(new THREE.Vector3()).length());
    const dir = camera.position.clone().sub(orbit.target).normalize();
    orbit.target.copy(c);
    camera.position.copy(c).addScaledVector(dir, size * 1.8);
    orbit.update();
  }

  // Where the camera is looking on the floor, for placing new things.
  function dropPoint() {
    const t = orbit.target;
    return [round(t.x), 0, round(t.z)];
  }

  function snapshot(width = 640) {
    renderer.render(world.scene, camera);
    const src = renderer.domElement;
    const cv = document.createElement('canvas');
    cv.width = width;
    cv.height = Math.round((width * src.height) / src.width);
    cv.getContext('2d').drawImage(src, 0, 0, cv.width, cv.height);
    return new Promise((r) => cv.toBlob(r, 'image/jpeg', 0.82));
  }

  // Click (without dragging) to select.
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let down = null;
  const onDown = (e) => {
    down = { x: e.clientX, y: e.clientY };
  };
  const onUp = (e) => {
    if (!down || Math.abs(e.clientX - down.x) + Math.abs(e.clientY - down.y) > 5 || gizmo.dragging) {
      down = null;
      return;
    }
    down = null;
    const rect = renderer.domElement.getBoundingClientRect();
    ndc.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObjects([...world.objects.values()], true);
    let id = null;
    for (const h of hits) {
      let o = h.object;
      while (o && !o.userData.id) o = o.parent;
      if (o?.userData.id) {
        id = o.userData.id;
        break;
      }
    }
    onSelect?.(id);
  };
  renderer.domElement.addEventListener('pointerdown', onDown);
  renderer.domElement.addEventListener('pointerup', onUp);

  const onResize = () => {
    if (!container.clientWidth || !container.clientHeight) return;
    camera.aspect = container.clientWidth / container.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(container.clientWidth, container.clientHeight);
  };
  const ro = new ResizeObserver(onResize);
  ro.observe(container);

  const clock = new THREE.Clock();
  let t = 0;
  renderer.setAnimationLoop(() => {
    const dt = Math.min(0.05, clock.getDelta());
    t += dt;
    if (world) {
      world.update(dt, t);
      renderer.render(world.scene, camera);
    }
  });

  return {
    setData,
    syncObjects,
    select,
    setMode,
    focus,
    dropPoint,
    snapshot,
    dispose() {
      renderer.setAnimationLoop(null);
      ro.disconnect();
      gizmo.dispose();
      orbit.dispose();
      world?.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
