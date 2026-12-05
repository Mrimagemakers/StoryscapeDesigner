// StoryScape WebXR runtime: builds and plays a 3D/VR website, game or app from a
// scene description. The WebXR Designer uses it for editing and preview, and the
// same file is embedded in exported and published pages, so it may only import
// from 'three' and 'three/examples/jsm/...' (an import map supplies those).

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { VRButton } from 'three/examples/jsm/webxr/VRButton.js';
import { ARButton } from 'three/examples/jsm/webxr/ARButton.js';

export const RUNTIME_VERSION = 1;

export const ENV_PRESETS = {
  studio: { sky: '#12151b', floor: '#1d2128', light: 'studio', stars: false },
  day: { sky: '#8cc4ff', floor: '#4f7d3a', light: 'day', stars: false },
  sunset: { sky: '#f2a36b', floor: '#c9a27a', light: 'sunset', stars: false },
  night: { sky: '#070a1a', floor: '#121528', light: 'night', stars: true },
  space: { sky: '#000000', floor: '#0b0b12', light: 'night', stars: true },
};

// What each object type does when visitors click it, unless the object says otherwise.
const DEFAULT_ACTION = { collectible: 'collect', target: 'hit', answer: 'answer', info: 'info', portal: 'link', button: 'link' };

// ─── Small helpers ────────────────────────────────────────────────────────────
const deg = THREE.MathUtils.degToRad;

function hashString(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Draws wrapped text on a canvas and returns { canvas, aspect }.
export function textCanvas(text, { color = '#ffffff', bg = null, font = 'bold 64px system-ui, sans-serif', width = 1024, padding = 48, align = 'center' } = {}) {
  const cv = document.createElement('canvas');
  const g = cv.getContext('2d');
  g.font = font;
  const lineHeight = parseInt(font.match(/(\d+)px/)?.[1] || '64', 10) * 1.25;
  const maxW = width - padding * 2;
  const lines = [];
  for (const para of String(text || '').split('\n')) {
    let line = '';
    for (const word of para.split(/\s+/)) {
      const test = line ? `${line} ${word}` : word;
      if (g.measureText(test).width > maxW && line) {
        lines.push(line);
        line = word;
      } else line = test;
    }
    lines.push(line);
  }
  cv.width = width;
  cv.height = Math.max(lineHeight + padding * 2, lines.length * lineHeight + padding * 2);
  g.font = font;
  if (bg) {
    g.fillStyle = bg;
    const r = 36;
    g.beginPath();
    g.roundRect(0, 0, cv.width, cv.height, r);
    g.fill();
  }
  g.fillStyle = color;
  g.textBaseline = 'middle';
  g.textAlign = align;
  const x = align === 'left' ? padding : cv.width / 2;
  lines.forEach((l, i) => g.fillText(l, x, padding + lineHeight * (i + 0.5)));
  return { canvas: cv, aspect: cv.width / cv.height };
}

function textPlane(text, opts = {}, height = 0.5) {
  const { canvas, aspect } = textCanvas(text, opts);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(height * aspect, height),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, toneMapped: false }),
  );
  return mesh;
}

// ─── Models (cached per address so editing doesn't download them again) ─────
const modelCache = new Map();

function loadModel(url, fileType) {
  const type = (fileType || url.split('?')[0].split('.').pop() || 'glb').toLowerCase();
  const key = `${type}|${url}`;
  if (!modelCache.has(key)) {
    let p;
    if (type === 'fbx') p = new FBXLoader().loadAsync(url).then((o) => ({ scene: o, animations: o.animations || [] }));
    else if (type === 'obj') p = new OBJLoader().loadAsync(url).then((o) => ({ scene: o, animations: [] }));
    else p = new GLTFLoader().loadAsync(url).then((g) => ({ scene: g.scene, animations: g.animations || [] }));
    modelCache.set(key, p);
    p.catch(() => modelCache.delete(key));
  }
  return modelCache.get(key).then((m) => ({ scene: cloneSkinned(m.scene), animations: m.animations }));
}

// Puts a model in `holder`, scaled so it stands 1 unit tall on the ground.
function placeModel(holder, url, fileType, mixers) {
  const placeholder = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1, 0.6), new THREE.MeshBasicMaterial({ color: 0x5eead4, wireframe: true }));
  placeholder.position.y = 0.5;
  holder.add(placeholder);
  if (!url) return;
  loadModel(url, fileType)
    .then(({ scene, animations }) => {
      const box = new THREE.Box3().setFromObject(scene);
      const size = box.getSize(new THREE.Vector3());
      const s = size.y > 0 ? 1 / Math.max(size.y, size.x * 0.6, size.z * 0.6) : 1;
      scene.scale.setScalar(s);
      const b2 = new THREE.Box3().setFromObject(scene);
      const c = b2.getCenter(new THREE.Vector3());
      scene.position.x -= c.x;
      scene.position.z -= c.z;
      scene.position.y -= b2.min.y;
      holder.remove(placeholder);
      holder.add(scene);
      if (animations.length) {
        const mixer = new THREE.AnimationMixer(scene);
        mixer.clipAction(animations[0]).play();
        mixers.push(mixer);
      }
    })
    .catch(() => {
      placeholder.material.color.set(0xff5555);
    });
}

function mediaPlane(url, kind, holder, videos) {
  const mat = new THREE.MeshBasicMaterial({ color: 0x333333, side: THREE.DoubleSide, toneMapped: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.9), mat);
  mesh.position.y = 0.45;
  holder.add(mesh);
  if (!url) return;
  const fit = (w, h) => {
    const aspect = w / h || 16 / 9;
    const H = aspect >= 1 ? 1 : 1.2;
    mesh.geometry.dispose();
    mesh.geometry = new THREE.PlaneGeometry(H * aspect, H);
    mesh.position.y = H / 2;
  };
  if (kind === 'video') {
    const v = document.createElement('video');
    v.src = url;
    v.crossOrigin = 'anonymous';
    v.loop = true;
    v.muted = true;
    v.playsInline = true;
    v.addEventListener('loadedmetadata', () => fit(v.videoWidth, v.videoHeight));
    v.play().catch(() => {});
    const tex = new THREE.VideoTexture(v);
    tex.colorSpace = THREE.SRGBColorSpace;
    mat.map = tex;
    mat.color.set(0xffffff);
    mat.needsUpdate = true;
    videos.push(v);
    mesh.userData.video = v;
  } else {
    new THREE.TextureLoader().setCrossOrigin('anonymous').load(url, (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      mat.map = tex;
      mat.color.set(0xffffff);
      mat.transparent = true;
      mat.alphaTest = 0.05;
      mat.needsUpdate = true;
      fit(tex.image.width, tex.image.height);
    });
  }
}

// ─── Building one object ──────────────────────────────────────────────────────
function buildObject(o, ctx) {
  const holder = new THREE.Group();
  holder.name = o.name || o.type;
  holder.userData = { id: o.id, data: o };
  const color = new THREE.Color(o.color || '#ffc21a');
  const std = (extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0.2, ...extra });
  const add = (m) => {
    holder.add(m);
    return m;
  };

  switch (o.type) {
    case 'box':
      add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), std())).position.y = 0.5;
      break;
    case 'sphere':
      add(new THREE.Mesh(new THREE.SphereGeometry(0.5, 40, 24), std())).position.y = 0.5;
      break;
    case 'cylinder':
      add(new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 1, 40), std())).position.y = 0.5;
      break;
    case 'pedestal': {
      add(new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 0.9, 40), std({ roughness: 0.3 }))).position.y = 0.45;
      break;
    }
    case 'wall':
      add(new THREE.Mesh(new THREE.BoxGeometry(4, 3, 0.15), std({ roughness: 0.8 }))).position.y = 1.5;
      break;
    case 'model':
      placeModel(holder, o.url, o.fileType, ctx.mixers);
      break;
    case 'image':
    case 'video':
      mediaPlane(o.url, o.type, holder, ctx.videos);
      break;
    case 'text': {
      const m = add(textPlane(o.text || 'Text', { color: o.color || '#ffffff', bg: o.panel ? 'rgba(10,12,20,0.78)' : null }, 0.4));
      m.position.y = 0.2;
      break;
    }
    case 'portal': {
      const ring = add(new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.07, 16, 64), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.2 })));
      ring.position.y = 1.05;
      const disc = add(new THREE.Mesh(new THREE.CircleGeometry(0.72, 48), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.25, side: THREE.DoubleSide })));
      disc.position.y = 1.05;
      holder.userData.spinPart = disc;
      if (o.text) add(textPlane(o.text, { color: '#ffffff' }, 0.22)).position.y = 2.05;
      break;
    }
    case 'collectible': {
      const gem = add(new THREE.Mesh(new THREE.OctahedronGeometry(0.25, 0), std({ emissive: color, emissiveIntensity: 0.5, metalness: 0.6, flatShading: true })));
      gem.position.y = 1;
      holder.userData.spinPart = gem;
      break;
    }
    case 'target': {
      const t = new THREE.Group();
      [0.5, 0.36, 0.22, 0.09].forEach((r, i) => {
        const m = new THREE.Mesh(new THREE.CircleGeometry(r, 40), new THREE.MeshStandardMaterial({ color: i % 2 ? 0xffffff : color, side: THREE.DoubleSide }));
        m.position.z = i * 0.002;
        t.add(m);
      });
      t.position.y = 1.4;
      add(t);
      break;
    }
    case 'info': {
      const sign = add(new THREE.Mesh(new THREE.CircleGeometry(0.22, 40), new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, toneMapped: false })));
      sign.position.y = 1.5;
      const i = add(textPlane('i', { color: '#111111', font: 'bold 160px Georgia, serif', width: 256, padding: 20 }, 0.3));
      i.position.set(0, 1.5, 0.005);
      if (o.text) add(textPlane(o.text, { color: '#ffffff' }, 0.16)).position.y = 1.9;
      add(new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.3, 8), new THREE.MeshStandardMaterial({ color: 0x777777 }))).position.y = 0.65;
      break;
    }
    case 'button':
    case 'answer': {
      const pad = add(new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.36, 0.12), std({ emissive: color, emissiveIntensity: 0.25 })));
      pad.position.y = 1.2;
      holder.userData.pad = pad;
      const label = add(textPlane(o.text || (o.type === 'answer' ? 'Answer' : 'Button'), { color: '#ffffff', font: 'bold 72px system-ui, sans-serif' }, 0.26));
      label.position.set(0, 1.2, 0.065);
      break;
    }
    case 'light': {
      const l = new THREE.PointLight(color, (o.intensity ?? 1) * 8, 12, 2);
      l.position.y = 2.5;
      add(l);
      if (ctx.editor) add(new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 8), new THREE.MeshBasicMaterial({ color }))).position.y = 2.5;
      break;
    }
    case 'spawn': {
      if (ctx.editor) {
        const m = add(new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.5, 4), new THREE.MeshBasicMaterial({ color: 0x22c55e, wireframe: true })));
        m.rotation.x = Math.PI / 2;
        m.position.set(0, 0.3, -0.2);
        add(new THREE.Mesh(new THREE.RingGeometry(0.3, 0.38, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x22c55e }))).position.y = 0.01;
      }
      break;
    }
    default:
      add(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), std()));
  }

  const p = o.position || [0, 0, 0];
  const r = o.rotation || [0, 0, 0];
  const s = o.scale || [1, 1, 1];
  holder.position.set(p[0], p[1], p[2]);
  holder.rotation.set(deg(r[0]), deg(r[1]), deg(r[2]));
  holder.scale.set(s[0], s[1], s[2]);
  holder.userData.base = holder.position.clone();
  holder.userData.phase = (hashString(String(o.id)) % 1000) / 1000;
  return holder;
}

// ─── The world ────────────────────────────────────────────────────────────────
export function createWorld(data, { editor = false } = {}) {
  const env = { ...ENV_PRESETS[data.env?.preset || 'studio'], ...(data.env || {}) };
  const scene = new THREE.Scene();
  const root = new THREE.Group(); // everything visitors see; scaled down for AR tabletop view
  scene.add(root);
  scene.background = new THREE.Color(env.sky);
  if (env.fog) scene.fog = new THREE.Fog(env.sky, 12, 45);

  // Lighting
  const hemi = new THREE.HemisphereLight(0xffffff, 0x222233, env.light === 'night' ? 0.5 : 1.0);
  root.add(hemi);
  const sun = new THREE.DirectionalLight(env.light === 'sunset' ? 0xffc49a : 0xffffff, env.light === 'night' ? 0.4 : 1.6);
  sun.position.set(6, 10, 4);
  root.add(sun);
  if (env.light === 'studio') {
    const rim = new THREE.DirectionalLight(0x88ccff, 0.8);
    rim.position.set(-6, 5, -6);
    root.add(rim);
  }

  // Floor
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(env.size || 30, 64).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: env.floor, roughness: 0.95 }),
  );
  floor.name = 'floor';
  root.add(floor);
  if (env.grid !== false) {
    const grid = new THREE.GridHelper((env.size || 30) * 2, (env.size || 30), 0xffffff, 0xffffff);
    grid.material.transparent = true;
    grid.material.opacity = 0.06;
    grid.position.y = 0.003;
    root.add(grid);
  }
  if (env.stars) {
    const rnd = seeded(7);
    const pts = new Float32Array(1500 * 3);
    for (let i = 0; i < 1500; i++) {
      const v = new THREE.Vector3(rnd() * 2 - 1, rnd() * 0.9 + 0.05, rnd() * 2 - 1).normalize().multiplyScalar(80);
      pts.set([v.x, v.y, v.z], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pts, 3));
    root.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 0.25, sizeAttenuation: true })));
  }

  const ctx = { editor, mixers: [], videos: [] };
  const objects = new Map();
  for (const o of data.objects || []) {
    const obj = buildObject(o, ctx);
    root.add(obj);
    objects.set(o.id, obj);
  }

  function update(dt, t) {
    ctx.mixers.forEach((m) => m.update(dt));
    // In the editor things stay where they are placed; motion shows in Play.
    if (editor) return;
    objects.forEach((obj) => {
      const o = obj.userData.data;
      if (!obj.visible) return;
      const ph = obj.userData.phase * Math.PI * 2;
      if (o.bob) obj.position.y = obj.userData.base.y + Math.sin(t * 2 + ph) * 0.12;
      const part = obj.userData.spinPart;
      if (part) part.rotation.y += dt * 1.5;
      else if (o.spin) obj.rotation.y += dt * 0.8;
    });
  }

  function replaceObject(o) {
    const old = objects.get(o.id);
    const obj = buildObject(o, ctx);
    if (old) {
      root.remove(old);
      disposeTree(old);
    }
    root.add(obj);
    objects.set(o.id, obj);
    return obj;
  }

  function removeObject(id) {
    const old = objects.get(id);
    if (old) {
      root.remove(old);
      disposeTree(old);
      objects.delete(id);
    }
  }

  function dispose() {
    ctx.videos.forEach((v) => {
      v.pause();
      v.removeAttribute('src');
      v.load();
    });
    disposeTree(scene);
  }

  return { scene, root, floor, objects, update, replaceObject, removeObject, dispose, ctx, env };
}

function disposeTree(obj) {
  obj.traverse((o) => {
    o.geometry?.dispose?.();
    const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
    mats.forEach((m) => {
      m.map?.dispose?.();
      m.dispose?.();
    });
  });
}

// ─── Playing an experience ────────────────────────────────────────────────────
// container: an element that fills the screen (or the preview area).
// Returns { dispose }.
export function runExperience(container, data, { onExit } = {}) {
  if (getComputedStyle(container).position === 'static') container.style.position = 'relative';
  container.style.overflow = 'hidden';
  container.style.touchAction = 'none';

  const world = createWorld(data);
  const { scene, root, floor, objects } = world;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.xr.enabled = true;
  container.appendChild(renderer.domElement);

  const camera = new THREE.PerspectiveCamera(70, container.clientWidth / container.clientHeight, 0.05, 200);
  const rig = new THREE.Group(); // moves the visitor around (and carries VR controllers)
  rig.add(camera);
  scene.add(rig);
  const spawn = (data.objects || []).find((o) => o.type === 'spawn');
  const start = new THREE.Vector3(...(spawn?.position || [0, 0, 6]));
  const startYaw = deg(spawn?.rotation?.[1] || 0);
  let yaw = startYaw;
  let pitch = 0;
  const resetPlayer = () => {
    rig.position.copy(start);
    yaw = startYaw;
    pitch = 0;
  };
  resetPlayer();
  camera.position.y = 1.6;

  // ── HUD (screen) ──
  const css = (el, s) => Object.assign(el.style, s);
  const hud = document.createElement('div');
  css(hud, { position: 'absolute', top: '12px', left: '12px', right: '12px', display: 'flex', justifyContent: 'space-between', pointerEvents: 'none', font: '600 16px system-ui, sans-serif', color: '#fff', textShadow: '0 1px 3px #000' });
  const hudLeft = document.createElement('div');
  const hudRight = document.createElement('div');
  hud.append(hudLeft, hudRight);
  container.appendChild(hud);

  const panel = document.createElement('div');
  css(panel, { position: 'absolute', left: '50%', bottom: '80px', transform: 'translateX(-50%)', maxWidth: 'min(560px, 90%)', background: 'rgba(12,14,22,.92)', color: '#fff', border: '1px solid rgba(255,255,255,.15)', borderRadius: '14px', padding: '16px 18px', font: '15px/1.5 system-ui, sans-serif', display: 'none', whiteSpace: 'pre-wrap' });
  container.appendChild(panel);

  const overlay = document.createElement('div');
  css(overlay, { position: 'absolute', inset: '0', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,.55)', color: '#fff', font: '16px/1.5 system-ui, sans-serif', textAlign: 'center' });
  container.appendChild(overlay);

  const xrButtons = document.createElement('div');
  css(xrButtons, { position: 'absolute', left: '0', right: '0', bottom: '14px', display: 'flex', justifyContent: 'center', gap: '10px', pointerEvents: 'none' });
  container.appendChild(xrButtons);
  const addXrButton = (b) => {
    b.style.position = 'static';
    b.style.pointerEvents = 'auto';
    xrButtons.appendChild(b);
  };
  if ('xr' in navigator) {
    navigator.xr.isSessionSupported('immersive-vr').then((ok) => ok && addXrButton(VRButton.createButton(renderer))).catch(() => {});
    navigator.xr.isSessionSupported('immersive-ar').then((ok) => ok && addXrButton(ARButton.createButton(renderer, { optionalFeatures: ['local-floor'] }))).catch(() => {});
  }

  // ── HUD inside VR: a small text card that follows the view ──
  const vrHud = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.125), new THREE.MeshBasicMaterial({ transparent: true, depthTest: false, toneMapped: false }));
  vrHud.position.set(0, -0.18, -0.7);
  vrHud.renderOrder = 999;
  vrHud.visible = false;
  camera.add(vrHud);
  const vrPanel = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.4), new THREE.MeshBasicMaterial({ transparent: true, depthTest: false, toneMapped: false }));
  vrPanel.position.set(0, 0, -1);
  vrPanel.renderOrder = 1000;
  vrPanel.visible = false;
  camera.add(vrPanel);
  const setCardTexture = (mesh, text, w) => {
    const { canvas, aspect } = textCanvas(text, { color: '#fff', bg: 'rgba(12,14,22,.9)', font: '600 44px system-ui, sans-serif', width: w, align: 'center' });
    mesh.material.map?.dispose();
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    mesh.material.map = tex;
    mesh.material.needsUpdate = true;
    mesh.geometry.dispose();
    const width = w === 1024 ? 0.9 : 0.5;
    mesh.geometry = new THREE.PlaneGeometry(width, width / aspect);
  };

  // ── Game state ──
  const game = { mode: data.game?.mode || 'none', time: Number(data.game?.time_limit) || 0, ...data.game };
  const state = { score: 0, total: 0, left: game.time, over: false, started: false, answered: new Set() };
  const collectibles = [...objects.values()].filter((o) => o.userData.data.type === 'collectible');
  const answerGroups = new Set([...objects.values()].filter((o) => o.userData.data.type === 'answer').map((o) => o.userData.data.group || 'q1'));
  if (game.mode === 'collect') state.total = collectibles.length;
  if (game.mode === 'quiz') state.total = answerGroups.size;
  const rnd = seeded(hashString(data.title || 'x'));

  function hudText() {
    if (game.mode === 'none') return '';
    const parts = [];
    if (game.mode === 'collect') parts.push(`${game.item_label || 'Collected'}: ${state.score} / ${state.total}`);
    else if (game.mode === 'quiz') parts.push(`Correct: ${state.score} / ${state.total}`);
    else parts.push(`Score: ${state.score}`);
    if (game.time) parts.push(`Time: ${Math.max(0, Math.ceil(state.left))}s`);
    return parts.join('   ');
  }
  let lastHud = '';
  function refreshHud() {
    const t = hudText();
    hudLeft.textContent = data.title || '';
    hudRight.textContent = t;
    if (renderer.xr.isPresenting && t && t !== lastHud) {
      setCardTexture(vrHud, t, 512);
      vrHud.visible = true;
    }
    lastHud = t;
  }

  function showMessage(text, { final = false } = {}) {
    if (renderer.xr.isPresenting) {
      setCardTexture(vrPanel, text, 1024);
      vrPanel.visible = true;
      vrPanel.userData.until = performance.now() + (final ? 8000 : 5000);
    } else {
      panel.textContent = text;
      panel.style.display = 'block';
      clearTimeout(panel._t);
      panel._t = setTimeout(() => (panel.style.display = 'none'), final ? 12000 : 7000);
    }
  }

  function endGame(won) {
    if (state.over) return;
    state.over = true;
    const msg = won ? game.win_text || 'You did it!' : game.lose_text || "Time's up!";
    showMessage(`${msg}\n${hudText()}`, { final: true });
    if (!renderer.xr.isPresenting) showStart(true);
  }

  function restartGame() {
    state.score = 0;
    state.left = game.time;
    state.over = false;
    state.answered.clear();
    objects.forEach((obj) => {
      obj.visible = true;
      const pad = obj.userData.pad;
      if (pad) pad.material.color.set(obj.userData.data.color || '#ffc21a');
    });
    resetPlayer();
    refreshHud();
  }

  function openLink(url) {
    if (!/^https?:\/\//i.test(url || '')) return;
    const session = renderer.xr.getSession();
    if (session) session.end().then(() => window.open(url, '_blank', 'noopener'));
    else window.open(url, '_blank', 'noopener');
  }

  function act(obj) {
    const o = obj.userData.data;
    const action = o.action || DEFAULT_ACTION[o.type] || 'none';
    if (action === 'link') {
      if (o.link) openLink(o.link);
      else if (o.info) showMessage(o.info);
    } else if (action === 'info') showMessage(o.info || o.text || '');
    else if (action === 'teleport') {
      const target = (data.objects || []).find((x) => x.id === o.target);
      if (target) rig.position.set(target.position[0], 0, target.position[2] + 1.5);
    } else if (action === 'collect' && !state.over) {
      obj.visible = false;
      state.score++;
      if (o.info) showMessage(o.info);
      if (game.mode === 'collect' && state.score >= state.total) endGame(true);
    } else if (action === 'hit' && !state.over) {
      state.score++;
      const r = game.area || 8;
      obj.position.set((rnd() * 2 - 1) * r, 0, -2 - rnd() * r);
      obj.userData.base.copy(obj.position);
      obj.lookAt(rig.position.x, 0, rig.position.z);
    } else if (action === 'answer' && !state.over) {
      const group = o.group || 'q1';
      if (state.answered.has(group)) return;
      state.answered.add(group);
      objects.forEach((x) => {
        const d = x.userData.data;
        if (d.type === 'answer' && (d.group || 'q1') === group && x.userData.pad) x.userData.pad.material.color.set(d.correct ? '#22c55e' : '#555a66');
      });
      if (o.correct) state.score++;
      else obj.userData.pad?.material.color.set('#ef4444');
      showMessage(o.correct ? o.info || 'Correct!' : o.info || 'Not quite.');
      if (state.answered.size >= state.total) endGame(true);
    }
    refreshHud();
  }

  // ── Start screen ──
  function showStart(again = false) {
    overlay.style.display = 'flex';
    overlay.innerHTML = '';
    const box = document.createElement('div');
    css(box, { maxWidth: '520px', padding: '24px' });
    const h = document.createElement('h1');
    h.textContent = data.title || 'Welcome';
    css(h, { margin: '0 0 8px', font: '700 28px system-ui, sans-serif' });
    const p = document.createElement('p');
    p.textContent = again ? hudText() : data.intro || 'Look around and click things to interact.';
    css(p, { margin: '0 0 14px', opacity: '.9' });
    const tips = document.createElement('p');
    tips.textContent = 'Drag to look · WASD or tap the floor to move · Click or tap objects · Enter VR or AR below when available';
    css(tips, { margin: '0 0 18px', fontSize: '13px', opacity: '.7' });
    const go = document.createElement('button');
    go.textContent = again ? 'Play again' : 'Start';
    css(go, { padding: '12px 26px', borderRadius: '999px', border: '0', background: '#ffc21a', color: '#1a1205', font: '700 16px system-ui, sans-serif', cursor: 'pointer' });
    go.onclick = () => {
      overlay.style.display = 'none';
      if (again) restartGame();
      state.started = true;
      world.ctx.videos.forEach((v) => v.play().catch(() => {}));
    };
    box.append(h, p, tips, go);
    if (onExit) {
      const exit = document.createElement('button');
      exit.textContent = 'Back to the designer';
      css(exit, { marginLeft: '10px', padding: '12px 18px', borderRadius: '999px', border: '1px solid #fff6', background: 'transparent', color: '#fff', font: '600 14px system-ui, sans-serif', cursor: 'pointer' });
      exit.onclick = onExit;
      box.append(exit);
    }
    overlay.appendChild(box);
  }
  showStart();
  refreshHud();

  // ── Pointer: drag to look, click to act or walk ──
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const interactive = () => [...objects.values()].filter((o) => o.visible && (o.userData.data.action || DEFAULT_ACTION[o.userData.data.type]) && (o.userData.data.action || DEFAULT_ACTION[o.userData.data.type]) !== 'none');
  let walkTo = null;
  let drag = null;

  function pick(origin, dir) {
    ray.set(origin, dir);
    const hits = ray.intersectObjects([...interactive(), floor], true);
    for (const h of hits) {
      let o = h.object;
      while (o && !o.userData.id && o !== floor) o = o.parent;
      if (o === floor) return { floor: h.point };
      if (o?.userData.id) return { obj: o };
    }
    return null;
  }

  const onDown = (e) => {
    drag = { x: e.clientX, y: e.clientY, yaw, pitch, moved: false };
    renderer.domElement.setPointerCapture?.(e.pointerId);
  };
  const onMove = (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    if (Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true;
    yaw = drag.yaw - dx * 0.005;
    pitch = Math.max(-1.2, Math.min(1.2, drag.pitch - dy * 0.005));
  };
  const onUp = (e) => {
    if (drag && !drag.moved && state.started) {
      const rect = renderer.domElement.getBoundingClientRect();
      ndc.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      const hit = pick(ray.ray.origin, ray.ray.direction);
      if (hit?.obj) act(hit.obj);
      else if (hit?.floor) walkTo = hit.floor.clone().sub(root.position).divideScalar(root.scale.x);
    }
    drag = null;
  };
  renderer.domElement.addEventListener('pointerdown', onDown);
  renderer.domElement.addEventListener('pointermove', onMove);
  renderer.domElement.addEventListener('pointerup', onUp);

  const keys = new Set();
  const onKey = (e) => {
    if (e.type === 'keydown') keys.add(e.code);
    else keys.delete(e.code);
  };
  window.addEventListener('keydown', onKey);
  window.addEventListener('keyup', onKey);

  // ── VR controllers: point and pull the trigger to act or teleport ──
  const controllers = [0, 1].map((i) => {
    const c = renderer.xr.getController(i);
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0, -5)]), new THREE.LineBasicMaterial({ color: 0x5eead4 }));
    c.add(line);
    c.addEventListener('select', () => {
      if (vrPanel.visible) {
        vrPanel.visible = false;
        return;
      }
      const m = c.matrixWorld;
      const origin = new THREE.Vector3().setFromMatrixPosition(m);
      const dir = new THREE.Vector3(0, 0, -1).applyMatrix4(new THREE.Matrix4().extractRotation(m)).normalize();
      const hit = pick(origin, dir);
      if (hit?.obj) act(hit.obj);
      else if (hit?.floor && !renderer.xr.getSession()?.environmentBlendMode?.includes('alpha')) {
        const local = hit.floor.clone();
        rig.position.x = local.x - camera.position.x;
        rig.position.z = local.z - camera.position.z;
      }
    });
    rig.add(c);
    return c;
  });

  // AR: shrink the world onto a table-sized area in front of the visitor.
  renderer.xr.addEventListener('sessionstart', () => {
    state.started = true;
    overlay.style.display = 'none';
    const session = renderer.xr.getSession();
    const ar = session.environmentBlendMode && session.environmentBlendMode !== 'opaque';
    yaw = 0;
    pitch = 0;
    camera.rotation.set(0, 0, 0);
    if (ar) {
      scene.background = null;
      floor.visible = false;
      root.scale.setScalar(0.08);
      root.position.set(-start.x * 0.08, 0.8, -start.z * 0.08 - 1.2);
      rig.position.set(0, 0, 0);
    }
    lastHud = '';
    refreshHud();
  });
  renderer.xr.addEventListener('sessionend', () => {
    scene.background = new THREE.Color(world.env.sky);
    floor.visible = true;
    root.scale.setScalar(1);
    root.position.set(0, 0, 0);
    vrHud.visible = false;
    vrPanel.visible = false;
    resetPlayer();
    camera.position.set(0, 1.6, 0);
  });

  const onResize = () => {
    camera.aspect = container.clientWidth / container.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(container.clientWidth, container.clientHeight);
  };
  window.addEventListener('resize', onResize);
  const ro = new ResizeObserver(onResize);
  ro.observe(container);

  // ── Main loop ──
  const clock = new THREE.Clock();
  let elapsed = 0;
  const fwd = new THREE.Vector3();
  const side = new THREE.Vector3();
  renderer.setAnimationLoop(() => {
    const dt = Math.min(0.05, clock.getDelta());
    elapsed += dt;
    world.update(dt, elapsed);

    if (!renderer.xr.isPresenting) {
      camera.rotation.set(pitch, yaw, 0, 'YXZ');
      fwd.set(-Math.sin(yaw), 0, -Math.cos(yaw));
      side.set(Math.cos(yaw), 0, -Math.sin(yaw));
      const speed = (data.player?.speed || 3) * dt;
      let moved = false;
      if (keys.has('KeyW') || keys.has('ArrowUp')) { rig.position.addScaledVector(fwd, speed); moved = true; }
      if (keys.has('KeyS') || keys.has('ArrowDown')) { rig.position.addScaledVector(fwd, -speed); moved = true; }
      if (keys.has('KeyA') || keys.has('ArrowLeft')) { rig.position.addScaledVector(side, -speed); moved = true; }
      if (keys.has('KeyD') || keys.has('ArrowRight')) { rig.position.addScaledVector(side, speed); moved = true; }
      if (moved) walkTo = null;
      if (walkTo) {
        const d = new THREE.Vector3(walkTo.x - rig.position.x, 0, walkTo.z - rig.position.z);
        const len = d.length();
        if (len < 0.1) walkTo = null;
        else rig.position.addScaledVector(d.normalize(), Math.min(len, speed * 1.5));
      }
      const limit = (world.env.size || 30) - 1;
      const r = Math.hypot(rig.position.x, rig.position.z);
      if (r > limit) rig.position.multiplyScalar(limit / r);
    } else if (vrPanel.visible && performance.now() > (vrPanel.userData.until || 0)) {
      vrPanel.visible = false;
    }

    if (state.started && !state.over && game.time) {
      state.left -= dt;
      if (Math.ceil(state.left) !== Math.ceil(state.left + dt)) refreshHud();
      if (state.left <= 0) {
        if (game.mode === 'targets') endGame(true);
        else endGame(false);
      }
    }
    renderer.render(scene, camera);
  });

  return {
    renderer,
    dispose() {
      renderer.setAnimationLoop(null);
      renderer.xr.getSession()?.end();
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKey);
      window.removeEventListener('resize', onResize);
      ro.disconnect();
      controllers.forEach((c) => c.removeFromParent());
      world.dispose();
      renderer.dispose();
      container.innerHTML = '';
    },
  };
}
