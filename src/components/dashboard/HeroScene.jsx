import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

// The home screen's projected-light object: a cloud of glowing particles that
// forms an open book, then reshapes into a hologram fan disc, a portal or a cube
// to match the thing the visitor is about to make. It tilts toward the pointer.

const COUNT = 2600;
const PALETTE = ['#8B7CFF', '#5BE3F0', '#FFB547', '#FF7AD9'].map((c) => new THREE.Color(c));

function rand(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

// Each shape returns COUNT points, roughly 2.4 units across.
const SHAPES = {
  book(r) {
    // An open book seen from the front: two pages rising in a shallow V from the
    // spine, with crisp outer edges, and a thread of light lifting off the pages.
    const out = [];
    const W = 1.1; // page width
    const H = 1.5; // page height (depth into the scene)
    for (let i = 0; i < COUNT; i++) {
      const side = i % 2 ? 1 : -1;
      const kind = i % 10;
      let u = r();
      let v = r() - 0.5;
      if (kind === 0) u = 1; // outer edge
      else if (kind === 1) v = r() < 0.5 ? -0.5 : 0.5; // top and bottom edges
      if (kind === 2 && i % 4 < 2) {
        // story lifting into 3D: a spiral column rising above the spine
        const h = r();
        const a = h * 9 + r() * 0.4;
        out.push(Math.cos(a) * 0.25 * (1 - h * 0.6), 0.15 + h * 1.25, Math.sin(a) * 0.25 * (1 - h * 0.6));
        continue;
      }
      const x = side * u * W;
      const y = 0.38 * u + Math.sin(u * Math.PI) * 0.12; // pages lift away from the spine and curl
      out.push(x, y - 0.35, v * H);
    }
    return out;
  },
  disc(r) {
    const out = [];
    for (let i = 0; i < COUNT; i++) {
      const a = r() * Math.PI * 2;
      // the spinning blade's rings, plus bright spokes
      const spoke = i % 9 === 0;
      const rad = spoke ? r() * 1.2 : 1.05 + (r() - 0.5) * 0.08 * (i % 3) + (i % 4 === 0 ? -0.5 * r() : 0);
      const ang = spoke ? Math.floor(a / (Math.PI / 4)) * (Math.PI / 4) : a;
      out.push(Math.cos(ang) * rad, Math.sin(ang) * rad, (r() - 0.5) * 0.04);
    }
    return out;
  },
  portal(r) {
    const out = [];
    for (let i = 0; i < COUNT; i++) {
      const a = r() * Math.PI * 2;
      if (i % 3 === 0) {
        // the swirl inside
        const t = r();
        const sa = a + t * 6;
        out.push(Math.cos(sa) * t * 0.95, Math.sin(sa) * t * 0.95 + 0.05, (r() - 0.5) * 0.1);
      } else {
        const b = r() * Math.PI * 2;
        const R = 1.1;
        const tube = 0.12;
        out.push((R + tube * Math.cos(b)) * Math.cos(a), (R + tube * Math.cos(b)) * Math.sin(a) + 0.05, tube * Math.sin(b));
      }
    }
    return out;
  },
  cube(r) {
    const out = [];
    const s = 0.85;
    for (let i = 0; i < COUNT; i++) {
      const p = [r() * 2 - 1, r() * 2 - 1, r() * 2 - 1];
      // push to the edges and faces so the cube reads clearly
      const axis = i % 3;
      p[axis] = Math.sign(p[axis] || 1);
      if (i % 2 === 0) p[(axis + 1) % 3] = Math.sign(p[(axis + 1) % 3] || 1);
      out.push(p[0] * s, p[1] * s, p[2] * s);
    }
    return out;
  },
};

function dotTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.35, 'rgba(255,255,255,0.55)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

export default function HeroScene({ shape = 'book', className = '' }) {
  const holder = useRef(null);
  const shapeRef = useRef(shape);
  shapeRef.current = shape;

  useEffect(() => {
    const el = holder.current;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      return undefined; // no WebGL: the page still works without the hero object
    }
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
    renderer.setSize(el.clientWidth, el.clientHeight);
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, el.clientWidth / el.clientHeight, 0.1, 50);
    camera.position.set(0, 1.25, 4.4);
    camera.lookAt(0, 0.05, 0);

    const targets = {};
    for (const [name, fn] of Object.entries(SHAPES)) targets[name] = new Float32Array(fn(rand(7 + name.length)));
    const pos = new Float32Array(targets.book);
    const colors = new Float32Array(COUNT * 3);
    const r = rand(42);
    for (let i = 0; i < COUNT; i++) {
      const a = PALETTE[i % PALETTE.length];
      const b = PALETTE[(i + 1) % PALETTE.length];
      const c = a.clone().lerp(b, r());
      colors.set([c.r, c.g, c.b], i * 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const tex = dotTexture();
    const mat = new THREE.PointsMaterial({
      size: 0.05,
      map: tex,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const points = new THREE.Points(geo, mat);
    const group = new THREE.Group();
    group.add(points);
    scene.add(group);

    // A faint floor ring, like light landing on a table
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.15, 1.17, 96).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0x8b7cff, transparent: true, opacity: 0.18 }),
    );
    ring.position.y = -0.55;
    scene.add(ring);

    const pointer = { x: 0, y: 0 };
    const onMove = (e) => {
      const rect = el.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    };
    window.addEventListener('pointermove', onMove);

    let visible = true;
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    io.observe(el);

    const ro = new ResizeObserver(() => {
      if (!el.clientWidth || !el.clientHeight) return;
      camera.aspect = el.clientWidth / el.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(el.clientWidth, el.clientHeight);
    });
    ro.observe(el);

    const clock = new THREE.Clock();
    let t = 0;
    renderer.setAnimationLoop(() => {
      if (!visible) return;
      const dt = Math.min(0.05, clock.getDelta());
      t += dt;
      const target = targets[shapeRef.current] || targets.book;
      const k = reduce ? 1 : 1 - Math.pow(0.02, dt); // ease toward the new shape
      for (let i = 0; i < pos.length; i++) pos[i] += (target[i] - pos[i]) * k;
      if (!reduce) {
        // a gentle shimmer so it reads as light, not a solid
        for (let i = 1; i < pos.length; i += 3 * 7) pos[i] += Math.sin(t * 2 + i) * 0.0015;
      }
      geo.attributes.position.needsUpdate = true;
      const spin = reduce ? 0 : t * 0.18;
      group.rotation.y += (spin + pointer.x * 0.5 - group.rotation.y) * 0.06;
      group.rotation.x += (pointer.y * 0.25 - group.rotation.x) * 0.06;
      renderer.render(scene, camera);
    });

    return () => {
      renderer.setAnimationLoop(null);
      window.removeEventListener('pointermove', onMove);
      io.disconnect();
      ro.disconnect();
      geo.dispose();
      mat.dispose();
      tex.dispose();
      ring.geometry.dispose();
      ring.material.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return <div ref={holder} className={className} aria-hidden="true" />;
}
