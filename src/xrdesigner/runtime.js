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
  studio: { sky: '#161a24', horizon: '#3b4258', floor: '#2a2f3a', floorStyle: 'polished', light: 'studio', stars: false },
  gallery: { sky: '#d9d4cc', horizon: '#f7f4ef', floor: '#b78b5c', floorStyle: 'wood', light: 'day', stars: false },
  day: { sky: '#5ea8ff', horizon: '#e6f3ff', floor: '#5d8f45', floorStyle: 'grass', light: 'day', stars: false },
  sunset: { sky: '#40306b', horizon: '#ffad66', floor: '#c9a27a', floorStyle: 'sand', light: 'sunset', stars: false },
  night: { sky: '#04061a', horizon: '#1f2552', floor: '#1a1d33', floorStyle: 'polished', light: 'night', stars: true },
  neon: { sky: '#090316', horizon: '#3d0f5e', floor: '#2a1d44', floorStyle: 'polished', light: 'studio', stars: false },
  space: { sky: '#000000', horizon: '#0b0b26', floor: '#0b0b12', floorStyle: 'concrete', light: 'night', stars: true },
};
export const FLOOR_STYLES = ['polished', 'wood', 'tiles', 'concrete', 'grass', 'sand', 'plain'];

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
function placeModel(holder, url, fileType, mixers, color, seed) {
  if (!url) {
    // No model chosen yet: show a polished sample so the scene still looks finished.
    holder.add(sampleSculpture(color, seed));
    return;
  }
  const placeholder = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1, 0.6), new THREE.MeshBasicMaterial({ color: 0x5eead4, wireframe: true }));
  placeholder.position.y = 0.5;
  holder.add(placeholder);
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

// box: [width, height] to fit the picture inside, centred (frames and screens);
// without it the picture stands on the ground.
function mediaPlane(url, kind, holder, videos, seed = 1, box = null) {
  const mat = new THREE.MeshBasicMaterial({ color: 0x333333, side: THREE.DoubleSide, toneMapped: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.9), mat);
  mesh.position.y = 0.45;
  holder.add(mesh);
  const fit = (w, h) => {
    const aspect = w / h || 16 / 9;
    mesh.geometry.dispose();
    if (box) {
      const W = Math.min(box[0], box[1] * aspect);
      mesh.geometry = new THREE.PlaneGeometry(W, W / aspect);
      mesh.position.y = 0;
      return;
    }
    const H = aspect >= 1 ? 1 : 1.2;
    mesh.geometry = new THREE.PlaneGeometry(H * aspect, H);
    mesh.position.y = H / 2;
  };
  if (box) mesh.position.y = 0;
  if (!url) {
    // Nothing chosen yet: generated artwork (or a video card) instead of a grey box.
    const art = kind === 'video' ? textCanvas('Your video here', { color: '#ffffff', bg: '#1b1730', width: 960 }).canvas : abstractArt(seed);
    const tex = new THREE.CanvasTexture(art);
    tex.colorSpace = THREE.SRGBColorSpace;
    mat.map = tex;
    mat.color.set(0xffffff);
    fit(art.width, art.height);
    return;
  }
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

// ─── Procedural art and surfaces (so templates look finished before you add your own) ─
function abstractArt(seed, w = 512, h = 640) {
  const rnd = seeded(seed);
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const g = cv.getContext('2d');
  const hues = [rnd() * 360, rnd() * 360, rnd() * 360];
  const grad = g.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, `hsl(${hues[0]},55%,28%)`);
  grad.addColorStop(1, `hsl(${hues[1]},60%,14%)`);
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 7; i++) {
    g.globalAlpha = 0.35 + rnd() * 0.5;
    g.fillStyle = `hsl(${hues[i % 3] + rnd() * 40},${60 + rnd() * 30}%,${45 + rnd() * 25}%)`;
    g.beginPath();
    if (rnd() < 0.5) g.arc(rnd() * w, rnd() * h, 30 + rnd() * 160, 0, Math.PI * 2);
    else g.rect(rnd() * w * 0.8, rnd() * h * 0.8, 40 + rnd() * 220, 20 + rnd() * 260);
    g.fill();
  }
  g.globalAlpha = 1;
  return cv;
}

function floorTexture(style) {
  const S = 256;
  const cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const g = cv.getContext('2d');
  const rnd = seeded(hashString(style));
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, S, S);
  const speck = (n, a, size) => {
    for (let i = 0; i < n; i++) {
      const v = 200 + rnd() * 55;
      g.fillStyle = `rgba(${v},${v},${v},${a})`;
      g.fillRect(rnd() * S, rnd() * S, size, size);
    }
  };
  if (style === 'wood') {
    for (let i = 0; i < 8; i++) {
      const v = 205 + rnd() * 50;
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.fillRect(0, i * 32, S, 31);
      g.fillStyle = 'rgba(0,0,0,0.25)';
      g.fillRect(0, i * 32 + 31, S, 1);
      g.fillRect(rnd() * S, i * 32, 1, 31);
      for (let k = 0; k < 6; k++) {
        g.fillStyle = 'rgba(0,0,0,0.05)';
        g.fillRect(0, i * 32 + rnd() * 30, S, 1);
      }
    }
  } else if (style === 'tiles' || style === 'polished') {
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        const v = style === 'tiles' ? ((x + y) % 2 ? 235 : 255) : 240 + rnd() * 15;
        g.fillStyle = `rgb(${v},${v},${v})`;
        g.fillRect(x * 64, y * 64, 64, 64);
      }
    }
    g.fillStyle = style === 'polished' ? 'rgba(0,0,0,0.18)' : 'rgba(0,0,0,0.3)';
    for (let i = 0; i <= 4; i++) {
      g.fillRect(i * 64, 0, 1, S);
      g.fillRect(0, i * 64, S, 1);
    }
  } else if (style === 'grass') {
    for (let i = 0; i < 2500; i++) {
      const v = 150 + rnd() * 105;
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.fillRect(rnd() * S, rnd() * S, 1, 3 + rnd() * 4);
    }
  } else if (style === 'sand' || style === 'concrete') {
    speck(5000, 0.6, style === 'sand' ? 1 : 2);
    if (style === 'concrete') {
      g.fillStyle = 'rgba(0,0,0,0.12)';
      g.fillRect(0, 127, S, 1);
      g.fillRect(127, 0, 1, S);
    }
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function neonText(text, color) {
  const font = 'bold 120px system-ui, sans-serif';
  const probe = document.createElement('canvas').getContext('2d');
  probe.font = font;
  const w = Math.min(2048, Math.ceil(probe.measureText(text).width + 120));
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = 220;
  const g = cv.getContext('2d');
  g.font = font;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.shadowColor = color;
  for (const blur of [40, 20, 8]) {
    g.shadowBlur = blur;
    g.fillStyle = color;
    g.fillText(text, w / 2, 110);
  }
  g.shadowBlur = 0;
  g.fillStyle = '#ffffff';
  g.globalAlpha = 0.85;
  g.fillText(text, w / 2, 110);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const h = 0.5;
  return new THREE.Mesh(
    new THREE.PlaneGeometry((h * w) / 220, h),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }),
  );
}

// A shiny sample sculpture shown where a 3D model has not been chosen yet.
function sampleSculpture(color, seed) {
  const kinds = [
    () => new THREE.TorusKnotGeometry(0.32, 0.11, 160, 20),
    () => new THREE.IcosahedronGeometry(0.42, 0),
    () => new THREE.TorusGeometry(0.34, 0.12, 24, 64),
  ];
  const geo = kinds[seed % kinds.length]();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, metalness: 0.75, roughness: 0.18, emissive: color, emissiveIntensity: 0.12, flatShading: seed % 3 === 1 }));
  m.position.y = 0.5;
  m.userData.sample = true;
  return m;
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
      placeModel(holder, o.url, o.fileType, ctx.mixers, color, hashString(String(o.id)) % 3);
      break;
    case 'image':
    case 'video':
      mediaPlane(o.url, o.type, holder, ctx.videos, hashString(String(o.id)));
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
    case 'column': {
      const c = std({ roughness: 0.35 });
      add(new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.15, 0.7), c)).position.y = 0.075;
      add(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 2.9, 32), c)).position.y = 1.6;
      add(new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.15, 0.6), c)).position.y = 3.1;
      break;
    }
    case 'arch': {
      const c = std({ roughness: 0.4 });
      [-1.2, 1.2].forEach((x) => (add(new THREE.Mesh(new THREE.BoxGeometry(0.35, 2.6, 0.35), c)).position.set(x, 1.3, 0)));
      const top = add(new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.17, 16, 48, Math.PI), c));
      top.position.y = 2.6;
      const glow = add(new THREE.Mesh(new THREE.TorusGeometry(1.03, 0.025, 8, 48, Math.PI), new THREE.MeshBasicMaterial({ color: o.glow || '#8b7cff', toneMapped: false })));
      glow.position.y = 2.6;
      break;
    }
    case 'plant': {
      const pot = add(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.2, 0.5, 24), new THREE.MeshStandardMaterial({ color: o.potColor || '#e8e2d9', roughness: 0.6 })));
      pot.position.y = 0.25;
      const leaf = new THREE.MeshStandardMaterial({ color, roughness: 0.8, flatShading: true });
      const r = seeded(hashString(String(o.id)));
      for (let i = 0; i < 6; i++) {
        const b = add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.22 + r() * 0.12, 0), leaf));
        b.position.set((r() - 0.5) * 0.45, 0.75 + r() * 0.6, (r() - 0.5) * 0.45);
      }
      break;
    }
    case 'tree': {
      add(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 1.2, 10), new THREE.MeshStandardMaterial({ color: '#6b4a2f', roughness: 0.9 }))).position.y = 0.6;
      const leaf = new THREE.MeshStandardMaterial({ color, roughness: 0.85, flatShading: true });
      [[1.0, 1.3], [0.8, 1.9], [0.55, 2.45]].forEach(([rad, y]) => (add(new THREE.Mesh(new THREE.ConeGeometry(rad, 1.1, 8), leaf)).position.y = y));
      break;
    }
    case 'bench': {
      const c = std({ roughness: 0.6 });
      add(new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.08, 0.45), c)).position.y = 0.45;
      [-0.7, 0.7].forEach((x) => (add(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.45, 0.4), new THREE.MeshStandardMaterial({ color: '#2b2b33', metalness: 0.6, roughness: 0.4 }))).position.set(x, 0.225, 0)));
      break;
    }
    case 'shelf': {
      const wood = std({ roughness: 0.7 });
      const W = 1.8;
      const H = 2.1;
      [-W / 2, W / 2].forEach((x) => (add(new THREE.Mesh(new THREE.BoxGeometry(0.06, H, 0.35), wood)).position.set(x, H / 2, 0)));
      const r = seeded(hashString(String(o.id)));
      for (let s = 0; s < 4; s++) {
        const y = 0.05 + s * 0.52;
        add(new THREE.Mesh(new THREE.BoxGeometry(W, 0.05, 0.35), wood)).position.set(0, y, 0);
        let x = -W / 2 + 0.08;
        while (x < W / 2 - 0.12) {
          const bw = 0.05 + r() * 0.06;
          const bh = 0.28 + r() * 0.14;
          const book = add(new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 0.24), new THREE.MeshStandardMaterial({ color: new THREE.Color().setHSL(r(), 0.45 + r() * 0.3, 0.3 + r() * 0.25), roughness: 0.7 })));
          book.position.set(x + bw / 2, y + 0.025 + bh / 2, 0.02);
          x += bw + 0.008;
        }
      }
      add(new THREE.Mesh(new THREE.BoxGeometry(W, 0.05, 0.35), wood)).position.set(0, H, 0);
      break;
    }
    case 'frame': {
      // A picture frame on a wall: the picture is the artwork or book cover you choose.
      const W = 1.2;
      const H = 1.6;
      const frame = new THREE.MeshStandardMaterial({ color, metalness: 0.5, roughness: 0.35 });
      [[0, H / 2, W + 0.12, 0.08], [0, -H / 2, W + 0.12, 0.08], [-W / 2, 0, 0.08, H], [W / 2, 0, 0.08, H]].forEach(([x, y, w, h]) => {
        const m = add(new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.06), frame));
        m.position.set(x, y + 1.6, 0.03);
      });
      const art = new THREE.Group();
      mediaPlane(o.url, 'image', art, ctx.videos, hashString(String(o.id)), [W - 0.02, H - 0.02]);
      art.position.set(0, 1.6, 0.035);
      add(art);
      if (o.text) add(textPlane(o.text, { color: '#ffffff', font: '600 56px system-ui, sans-serif' }, 0.14)).position.set(0, 0.62, 0.04);
      break;
    }
    case 'screen': {
      const bezel = add(new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.5, 0.08), new THREE.MeshStandardMaterial({ color: '#0d0d12', metalness: 0.6, roughness: 0.3 })));
      bezel.position.y = 1.75;
      const media = new THREE.Group();
      const kind = o.fileType === 'png' || o.fileType === 'jpg' ? 'image' : 'video';
      mediaPlane(o.url, kind, media, ctx.videos, hashString(String(o.id)), [2.36, 1.33]);
      media.position.set(0, 1.75, 0.045);
      add(media);
      if (o.stand !== false) add(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 12), new THREE.MeshStandardMaterial({ color: '#30303a', metalness: 0.7 }))).position.y = 0.5;
      break;
    }
    case 'neon': {
      if (o.text) {
        const m = add(neonText(o.text, o.color || '#ff4fd8'));
        m.position.y = 0.25;
      } else {
        const ring = add(new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.03, 12, 80), new THREE.MeshBasicMaterial({ color, toneMapped: false })));
        ring.position.y = 0.6;
      }
      break;
    }
    case 'banner': {
      add(new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.1, 8).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#c9c9d1', metalness: 0.8 }))).position.y = 3;
      const { canvas } = textCanvas(o.text || 'Your brand', { color: '#ffffff', bg: o.color || '#8b7cff', font: 'bold 80px system-ui, sans-serif', width: 512, padding: 60 });
      const cv = document.createElement('canvas');
      cv.width = 512;
      cv.height = 1280;
      const g = cv.getContext('2d');
      g.fillStyle = o.color || '#8b7cff';
      g.fillRect(0, 0, 512, 1280);
      g.drawImage(canvas, 0, 640 - canvas.height / 2);
      const tex = new THREE.CanvasTexture(cv);
      tex.colorSpace = THREE.SRGBColorSpace;
      const b = add(new THREE.Mesh(new THREE.PlaneGeometry(1, 2.5), new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.9 })));
      b.position.y = 1.72;
      break;
    }
    case 'rug': {
      const cv = document.createElement('canvas');
      cv.width = cv.height = 256;
      const g = cv.getContext('2d');
      g.fillStyle = '#ffffff';
      g.fillRect(0, 0, 256, 256);
      g.strokeStyle = 'rgba(0,0,0,0.25)';
      for (let i = 1; i < 5; i++) {
        g.lineWidth = 6;
        g.beginPath();
        g.arc(128, 128, i * 26, 0, Math.PI * 2);
        g.stroke();
      }
      const tex = new THREE.CanvasTexture(cv);
      tex.colorSpace = THREE.SRGBColorSpace;
      add(new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.02, 64), new THREE.MeshStandardMaterial({ color, map: tex, roughness: 1 }))).position.y = 0.01;
      break;
    }
    case 'platform': {
      add(new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.7, 0.2, 64), std({ roughness: 0.35, metalness: 0.3 }))).position.y = 0.1;
      add(new THREE.Mesh(new THREE.TorusGeometry(1.62, 0.02, 8, 96).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: o.glow || '#5be3f0', toneMapped: false }))).position.y = 0.2;
      break;
    }
    case 'counter': {
      add(new THREE.Mesh(new THREE.BoxGeometry(2.2, 1, 0.7), std({ roughness: 0.5 }))).position.y = 0.5;
      add(new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.06, 0.8), new THREE.MeshStandardMaterial({ color: '#f4f2ee', roughness: 0.25 }))).position.y = 1.03;
      add(new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.04, 0.01), new THREE.MeshBasicMaterial({ color: o.glow || '#ffb547', toneMapped: false }))).position.set(0, 0.85, 0.351);
      break;
    }
    case 'spotlight': {
      const s = new THREE.SpotLight(color, (o.intensity ?? 1) * 30, 14, Math.PI / 7, 0.45, 1.5);
      s.position.set(0, 4, 0);
      s.castShadow = true;
      s.shadow.mapSize.set(512, 512);
      s.target.position.set(0, 0, 0);
      add(s);
      add(s.target);
      const cone = add(new THREE.Mesh(new THREE.ConeGeometry(1.6, 4, 32, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.07, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })));
      cone.position.y = 2;
      cone.userData.noShadow = true;
      if (ctx.editor) add(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 0.25, 16), new THREE.MeshStandardMaterial({ color: '#222' }))).position.y = 4;
      break;
    }
    default:
      add(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), std()));
  }

  // Solid things cast and catch shadows; glows, text and see-through parts don't.
  holder.traverse((m) => {
    if (!m.isMesh || m.userData.noShadow) return;
    const mat = Array.isArray(m.material) ? m.material[0] : m.material;
    const solid = mat && !mat.transparent && !mat.isMeshBasicMaterial;
    m.castShadow = solid;
    m.receiveShadow = solid;
  });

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
  if (env.fog) scene.fog = new THREE.Fog(env.horizon || env.sky, 12, 45);

  // Gradient sky: zenith colour fading to a lighter horizon
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(120, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: { top: { value: new THREE.Color(env.sky) }, bottom: { value: new THREE.Color(env.horizon || env.sky) } },
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform vec3 top; uniform vec3 bottom; varying vec3 vP; void main(){ float h = clamp(vP.y * 1.6 + 0.08, 0.0, 1.0); gl_FragColor = vec4(mix(bottom, top, pow(h, 0.8)), 1.0); }',
    }),
  );
  sky.name = 'sky';
  sky.renderOrder = -1;
  scene.add(sky);

  // Lighting
  const hemi = new THREE.HemisphereLight(0xffffff, 0x222233, env.light === 'night' ? 0.5 : 1.0);
  root.add(hemi);
  const sun = new THREE.DirectionalLight(env.light === 'sunset' ? 0xffc49a : 0xffffff, env.light === 'night' ? 0.4 : 1.6);
  sun.position.set(6, 10, 4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  const reach = Math.min(20, env.size || 30);
  Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 40 });
  sun.shadow.bias = -0.0005;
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
  floor.receiveShadow = true;
  const style = env.floorStyle || 'plain';
  if (style !== 'plain') {
    const tex = floorTexture(style);
    const reps = ((env.size || 30) * 2) / (style === 'wood' ? 4 : style === 'grass' || style === 'sand' ? 3 : 6);
    tex.repeat.set(reps, reps);
    floor.material.map = tex;
    floor.material.roughness = style === 'polished' ? 0.28 : style === 'wood' ? 0.65 : 0.95;
    floor.material.metalness = style === 'polished' ? 0.25 : 0;
    floor.material.needsUpdate = true;
  }
  root.add(floor);
  if (env.grid === true || (env.grid !== false && (env.floorStyle || 'plain') === 'plain')) {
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

  return { scene, root, floor, sky, objects, update, replaceObject, removeObject, dispose, ctx, env };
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
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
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
      world.sky.visible = false;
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
    world.sky.visible = true;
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
