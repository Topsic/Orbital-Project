// js/scenes/dice-d6-3d.js
// Dé 3D cartoon (Three.js) avec une vraie petite PHYSIQUE : il est lancé sur un tapis de jeu,
// rebondit, cogne les bords, roule… puis se pose sur la valeur tirée.
// Effets : traînée fantôme, ondes de choc et poussière à chaque impact, secousse de caméra,
// ralenti final, étoile « POW », pluie de confettis et numéro géant qui surgit.
// Astuce : la physique est simulée d'avance ; on regarde quelle face finit en haut et on
// échange les faces du dé pour que ce soit la valeur demandée. Le lancer reste 100 % naturel.
// Le lancer reste dans son cadre et dure environ 4 à 5 secondes (10 s au grand maximum).
// API conservée : createDiceD6Scene(canvas, { onRollComplete }) → { roll(face), resize(), destroy() }
import * as THREE from '../../vendor/three/three.module.js';

let playDieBounce = () => {};
import('../core/audio.js').then((audio) => {
  if (typeof audio.playDieBounce === 'function') playDieBounce = audio.playDieBounce;
}).catch(() => {});
function bounceSound(gain = 1) {
  try {
    const r = playDieBounce(Math.max(0.15, Math.min(1, gain)));
    if (r && typeof r.catch === 'function') r.catch(() => {});
  } catch { /* le son n'est qu'un plus */ }
}

const INK = 0x04050a;
// Ordre des faces de BoxGeometry : +x, -x, +y, -y, +z, -z
const AXES = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map((a) => new THREE.Vector3(...a));
const OPPOSITE = [1, 0, 3, 2, 5, 4];
const BASE_VALUES = [3, 4, 2, 5, 1, 6]; // faces opposées : somme 7
const PIPS = {
  1: [[0, 0]],
  2: [[-1, -1], [1, 1]],
  3: [[-1, -1], [0, 0], [1, 1]],
  4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]],
  6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]]
};

// Tapis : demi-largeur / demi-profondeur
const W = 4.4;
const D = 2.7;

function cssVar(name, fallback) {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v || fallback;
}

function faceTexture(value, faceColor, pipColor) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = faceColor;
  g.fillRect(0, 0, 256, 256);
  // liseré intérieur cartoon
  g.strokeStyle = 'rgba(4,5,10,.14)';
  g.lineWidth = 14;
  g.strokeRect(18, 18, 220, 220);
  PIPS[value].forEach(([x, y]) => {
    const cx = 128 + x * 62;
    const cy = 128 + y * 62;
    const r = value === 1 ? 40 : 27;
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.fillStyle = value === 1 ? '#ef4444' : pipColor;
    g.fill();
    g.lineWidth = 8;
    g.strokeStyle = '#04050a';
    g.stroke();
    g.beginPath();
    g.arc(cx - r * 0.3, cy - r * 0.3, r * 0.28, 0, Math.PI * 2);
    g.fillStyle = 'rgba(255,255,255,.55)';
    g.fill();
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function roundedCube(size, radius, seg) {
  const geo = new THREE.BoxGeometry(size, size, size, seg, seg, seg);
  const pos = geo.attributes.position;
  const nor = geo.attributes.normal;
  const inner = size / 2 - radius;
  const v = new THREE.Vector3();
  const c = new THREE.Vector3();
  const lo = new THREE.Vector3(-inner, -inner, -inner);
  const hi = new THREE.Vector3(inner, inner, inner);
  for (let i = 0; i < pos.count; i += 1) {
    v.fromBufferAttribute(pos, i);
    c.copy(v).clamp(lo, hi);
    const n = v.sub(c).normalize();
    pos.setXYZ(i, c.x + n.x * radius, c.y + n.y * radius, c.z + n.z * radius);
    nor.setXYZ(i, n.x, n.y, n.z);
  }
  return geo;
}

function spriteTexture(draw, size = 256) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ------------------------------------------------------------------
// Physique du lancer (corps rigide simplifié, coins du cube contre le sol et les bords)
// ------------------------------------------------------------------
function simulateThrow() {
  const rand = Math.random;
  const p = new THREE.Vector3(-W + 0.9, 2.8 + rand(), (rand() - 0.5) * D);
  const v = new THREE.Vector3(12 + rand() * 4, 2 + rand() * 3, (rand() - 0.5) * 6);
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rand() * 6.3, rand() * 6.3, rand() * 6.3));
  const w = new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize().multiplyScalar(16 + rand() * 10);
  const G = -38;
  const INV_I = 6; // cube de côté 1, masse 1
  const H = 0.47; // coins légèrement arrondis
  const corners = [];
  for (const x of [-H, H]) for (const y of [-H, H]) for (const z of [-H, H]) corners.push(new THREE.Vector3(x, y, z));
  const planes = [
    { n: new THREE.Vector3(0, 1, 0), d: 0, e: 0.42, floor: true },
    { n: new THREE.Vector3(-1, 0, 0), d: -W, e: 0.6 },
    { n: new THREE.Vector3(1, 0, 0), d: -W, e: 0.6 },
    { n: new THREE.Vector3(0, 0, -1), d: -D, e: 0.6 },
    { n: new THREE.Vector3(0, 0, 1), d: -D, e: 0.6 }
  ];
  const frames = [];
  const dt = 1 / 240;
  let rest = 0;
  let impact = 0;
  let impactWall = false;
  const r = new THREE.Vector3();
  const pt = new THREE.Vector3();
  const vrel = new THREE.Vector3();
  const tmp = new THREE.Vector3();
  const J = new THREE.Vector3();
  const dq = new THREE.Quaternion();

  for (let step = 0; step < 240 * 3.6; step += 1) {
    v.y += G * dt;
    p.addScaledVector(v, dt);
    const wl = w.length();
    if (wl > 1e-6) {
      dq.setFromAxisAngle(tmp.copy(w).divideScalar(wl), wl * dt);
      q.premultiply(dq).normalize();
    }
    for (const c of corners) {
      r.copy(c).applyQuaternion(q);
      pt.copy(p).add(r);
      for (const pl of planes) {
        const depth = -(pt.dot(pl.n) - pl.d);
        if (depth <= 0) continue;
        vrel.copy(w).cross(r).add(v);
        const vn = vrel.dot(pl.n);
        if (vn < 0) {
          const rn = tmp.copy(r).cross(pl.n);
          const k = 1 + INV_I * rn.lengthSq();
          const j = (-(1 + pl.e) * vn) / k;
          J.copy(pl.n).multiplyScalar(j);
          // frottement
          const vt = vrel.addScaledVector(pl.n, -vn);
          const vtl = vt.length();
          if (vtl > 1e-4) {
            vt.divideScalar(vtl);
            const rt = tmp.copy(r).cross(vt);
            const kt = 1 + INV_I * rt.lengthSq();
            const jt = Math.max(-0.5 * j, Math.min(0.5 * j, -vtl / kt));
            J.addScaledVector(vt, jt);
          }
          v.add(J);
          w.add(tmp.copy(r).cross(J).multiplyScalar(INV_I));
          if (-vn > impact) { impact = -vn; impactWall = !pl.floor; }
        }
        p.addScaledVector(pl.n, depth * 0.8);
        pt.addScaledVector(pl.n, depth * 0.8);
      }
    }
    if (p.y < 0.8) {
      w.multiplyScalar(0.992);
      v.x *= 0.995;
      v.z *= 0.995;
    }
    if (step % 4 === 3) {
      frames.push({ p: p.clone(), q: q.clone(), impact: impact > 2.2 ? impact : 0, wall: impactWall });
      impact = 0;
      impactWall = false;
    }
    if (v.length() < 0.25 && w.length() < 0.5 && p.y < 0.62) rest += dt; else rest = 0;
    if (rest > 0.15) break;
  }

  // Pose finale parfaitement à plat : la face la plus haute pointe exactement vers le ciel.
  const qEnd = frames[frames.length - 1].q.clone();
  const pEnd = frames[frames.length - 1].p.clone();
  let top = 0;
  let best = -Infinity;
  AXES.forEach((a, i) => {
    const y = a.clone().applyQuaternion(qEnd).y;
    if (y > best) { best = y; top = i; }
  });
  const worldDir = AXES[top].clone().applyQuaternion(qEnd);
  const qSnap = new THREE.Quaternion().setFromUnitVectors(worldDir, new THREE.Vector3(0, 1, 0)).multiply(qEnd);
  const pSnap = pEnd.clone();
  pSnap.y = 0.5;
  pSnap.x = Math.max(-W + 0.6, Math.min(W - 0.6, pSnap.x));
  pSnap.z = Math.max(-D + 0.6, Math.min(D - 0.6, pSnap.z));
  for (let i = 1; i <= 14; i += 1) {
    const t = i / 14;
    frames.push({ p: pEnd.clone().lerp(pSnap, t), q: qEnd.clone().slerp(qSnap, t), impact: 0 });
  }
  return { frames, top };
}

export function createDiceD6Scene(canvas, { onRollComplete } = {}) {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1.6, 0.1, 200);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x8b5cf6, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.position.set(-4, 9, 6);
  scene.add(sun);
  const rim = new THREE.DirectionalLight(0x38bdf8, 1.4);
  rim.position.set(5, 3, -6);
  scene.add(rim);

  const gradient = new THREE.DataTexture(new Uint8Array([90, 175, 255]), 3, 1, THREE.RedFormat);
  gradient.minFilter = gradient.magFilter = THREE.NearestFilter;
  gradient.needsUpdate = true;
  const outlineMat = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });

  // ---------- Tapis de jeu cartoon ----------
  const accent = cssVar('--dice-accent-light', '#38bdf8');
  const matShape = new THREE.Shape();
  const R = 0.9;
  const mw = W + 0.6;
  const md = D + 0.6;
  matShape.moveTo(-mw + R, -md);
  matShape.lineTo(mw - R, -md); matShape.quadraticCurveTo(mw, -md, mw, -md + R);
  matShape.lineTo(mw, md - R); matShape.quadraticCurveTo(mw, md, mw - R, md);
  matShape.lineTo(-mw + R, md); matShape.quadraticCurveTo(-mw, md, -mw, md - R);
  matShape.lineTo(-mw, -md + R); matShape.quadraticCurveTo(-mw, -md, -mw + R, -md);
  const matGeo = new THREE.ExtrudeGeometry(matShape, { depth: 0.35, bevelEnabled: false });
  matGeo.rotateX(-Math.PI / 2);
  matGeo.translate(0, -0.35, 0);
  const mat = new THREE.Mesh(matGeo, new THREE.MeshToonMaterial({ color: new THREE.Color(accent), gradientMap: gradient }));
  const matOutline = new THREE.Mesh(matGeo, outlineMat);
  matOutline.scale.set(1.025, 1.2, 1.04);
  matOutline.position.y = -0.04;
  scene.add(matOutline, mat);
  // Bandes et étoiles imprimées sur le tapis
  const deco = spriteTexture((g, s) => {
    g.clearRect(0, 0, s, s);
    g.strokeStyle = 'rgba(255,255,255,.55)';
    g.lineWidth = 10;
    g.setLineDash([28, 22]);
    g.strokeRect(24, 24, s - 48, s - 48);
    g.setLineDash([]);
    g.fillStyle = 'rgba(255,255,255,.35)';
    for (let i = 0; i < 9; i += 1) {
      const x = 50 + ((i * 97) % (s - 100));
      const y = 50 + ((i * 61) % (s - 100));
      g.beginPath();
      for (let k = 0; k < 10; k += 1) {
        const rr = k % 2 ? 5 : 12;
        const a = (k / 10) * Math.PI * 2;
        g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
      }
      g.fill();
    }
  }, 512);
  const decoPlane = new THREE.Mesh(new THREE.PlaneGeometry(mw * 2, md * 2), new THREE.MeshBasicMaterial({ map: deco, transparent: true, depthWrite: false }));
  decoPlane.rotation.x = -Math.PI / 2;
  decoPlane.position.y = 0.005;
  scene.add(decoPlane);

  // ---------- Le dé ----------
  const faceColor = '#ffffff';
  const pipColor = cssVar('--dice-accent', '#0284c7');
  const textures = [1, 2, 3, 4, 5, 6].reduce((acc, n) => { acc[n] = faceTexture(n, faceColor, pipColor); return acc; }, {});
  const faceMats = BASE_VALUES.map((n) => new THREE.MeshToonMaterial({ map: textures[n], gradientMap: gradient }));
  let faceValues = [...BASE_VALUES];
  const dieGeo = roundedCube(1, 0.16, 5);
  const die = new THREE.Mesh(dieGeo, faceMats);
  const dieOutline = new THREE.Mesh(dieGeo, outlineMat);
  dieOutline.scale.setScalar(1.09);
  die.add(dieOutline);
  scene.add(die);
  function applyFaces() {
    faceValues.forEach((n, i) => { faceMats[i].map = textures[n]; faceMats[i].needsUpdate = true; });
  }

  // Ombre ronde sous le dé
  const shadowTex = spriteTexture((g, s) => {
    const grd = g.createRadialGradient(s / 2, s / 2, 4, s / 2, s / 2, s / 2);
    grd.addColorStop(0, 'rgba(4,5,10,.55)');
    grd.addColorStop(1, 'rgba(4,5,10,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, s, s);
  }, 128);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.9), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.012;
  scene.add(shadow);

  // Traînée : dés fantômes
  const ghosts = [0.32, 0.2, 0.11].map((o) => {
    const m = new THREE.Mesh(dieGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color(accent), transparent: true, opacity: o, depthWrite: false }));
    m.visible = false;
    scene.add(m);
    return m;
  });

  // ---------- Effets ----------
  const puffTex = spriteTexture((g, s) => {
    g.beginPath();
    g.arc(s / 2, s / 2, s * 0.42, 0, Math.PI * 2);
    g.fillStyle = '#ffffff';
    g.fill();
    g.lineWidth = s * 0.07;
    g.strokeStyle = '#04050a';
    g.stroke();
  }, 128);
  const effects = [];
  function shockwave(x, z, strength) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.62, 40), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, 0.03, z);
    scene.add(ring);
    effects.push({ obj: ring, life: 0, max: 0.5, update(e, t) { const k = 1 + t * 5 * strength; e.obj.scale.set(k, k, k); e.obj.material.opacity = 1 - t; } });
    const n = Math.round(4 + strength * 5);
    for (let i = 0; i < n; i += 1) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, transparent: true, depthWrite: false }));
      const a = (i / n) * Math.PI * 2 + Math.random();
      sp.position.set(x, 0.25, z);
      sp.scale.setScalar(0.35 + Math.random() * 0.3);
      const vel = new THREE.Vector3(Math.cos(a), 0.6 + Math.random(), Math.sin(a)).multiplyScalar(1.5 + strength * 2);
      scene.add(sp);
      effects.push({ obj: sp, life: 0, max: 0.6 + Math.random() * 0.3, vel, update(e, t, dt) { e.obj.position.addScaledVector(e.vel, dt); e.vel.multiplyScalar(0.9); e.obj.material.opacity = 1 - t; e.obj.scale.multiplyScalar(0.985); } });
    }
  }

  const CONFETTI = 160;
  const confettiGeo = new THREE.PlaneGeometry(0.16, 0.09);
  const confetti = new THREE.InstancedMesh(confettiGeo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), CONFETTI);
  const palette = [0xef4444, 0xfacc15, 0x38bdf8, 0x8b5cf6, 0x22c55e, 0xec4899, 0xffffff].map((c) => new THREE.Color(c));
  const confettiState = [];
  for (let i = 0; i < CONFETTI; i += 1) {
    confetti.setColorAt(i, palette[i % palette.length]);
    confettiState.push({ p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Euler(), s: new THREE.Vector3() });
  }
  confetti.visible = false;
  scene.add(confetti);
  let confettiTime = -1;
  const _m = new THREE.Matrix4();
  const _q = new THREE.Quaternion();
  const _one = new THREE.Vector3(1, 1, 1);
  function launchConfetti(at) {
    confettiState.forEach((c) => {
      c.p.copy(at).add(new THREE.Vector3((Math.random() - 0.5) * 0.6, 0.6, (Math.random() - 0.5) * 0.6));
      const a = Math.random() * Math.PI * 2;
      const up = 6 + Math.random() * 7;
      c.v.set(Math.cos(a) * (1.5 + Math.random() * 3.5), up, Math.sin(a) * (1.5 + Math.random() * 3.5));
      c.r.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
      c.s.set(Math.random() * 10 - 5, Math.random() * 10 - 5, Math.random() * 10 - 5);
    });
    confettiTime = 0;
    confetti.visible = true;
  }
  function updateConfetti(dt) {
    if (confettiTime < 0) return;
    confettiTime += dt;
    confettiState.forEach((c, i) => {
      c.v.y -= 9 * dt;
      c.v.multiplyScalar(0.985);
      c.p.addScaledVector(c.v, dt);
      if (c.p.y < 0.02) { c.p.y = 0.02; c.v.set(0, 0, 0); }
      else { c.r.x += c.s.x * dt; c.r.y += c.s.y * dt; c.r.z += c.s.z * dt; }
      _q.setFromEuler(c.r);
      _m.compose(c.p, _q, _one);
      confetti.setMatrixAt(i, _m);
    });
    confetti.instanceMatrix.needsUpdate = true;
    if (confettiTime > 5) { confetti.visible = false; confettiTime = -1; }
  }

  // Étoile « POW » et numéro géant
  const burstTex = spriteTexture((g, s) => {
    g.translate(s / 2, s / 2);
    g.beginPath();
    for (let i = 0; i < 28; i += 1) {
      const rr = i % 2 ? s * 0.3 : s * 0.47;
      const a = (i / 28) * Math.PI * 2;
      g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    g.closePath();
    g.fillStyle = cssVar('--dice-burst', '#ffdf58');
    g.fill();
    g.lineWidth = s * 0.03;
    g.strokeStyle = '#04050a';
    g.stroke();
  }, 512);
  const burst = new THREE.Sprite(new THREE.SpriteMaterial({ map: burstTex, transparent: true, depthWrite: false, alphaTest: 0.5 }));
  burst.visible = false;
  scene.add(burst);

  const numberCanvas = document.createElement('canvas');
  numberCanvas.width = numberCanvas.height = 256;
  const numberTex = new THREE.CanvasTexture(numberCanvas);
  numberTex.colorSpace = THREE.SRGBColorSpace;
  const numberSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: numberTex, transparent: true, depthTest: false }));
  numberSprite.renderOrder = 5;
  numberSprite.visible = false;
  scene.add(numberSprite);
  function drawNumber(n) {
    const g = numberCanvas.getContext('2d');
    g.clearRect(0, 0, 256, 256);
    g.font = '200px Bangers, "Comic Sans MS", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    g.lineWidth = 26;
    g.strokeStyle = '#04050a';
    g.strokeText(String(n), 128, 140);
    g.fillStyle = '#ef4444';
    g.fillText(String(n), 128, 140);
    g.lineWidth = 6;
    g.strokeStyle = '#ffffff';
    g.strokeText(String(n), 128, 140);
    numberTex.needsUpdate = true;
  }

  // ---------- État ----------
  let roll = null; // { frames, i, acc, face, done }
  let landed = null; // { t, face, at }
  let shake = 0;
  const camPos = new THREE.Vector3(0, 2.9, 3.6);
  const camLook = new THREE.Vector3(0, 1.25, 0);
  const desiredPos = new THREE.Vector3();
  const desiredLook = new THREE.Vector3();
  die.position.set(0, 1.5, 0);

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(200, rect.width || 400);
    const h = Math.max(160, rect.height || 260);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Garde tout le tapis visible même en format étroit
    camera.fov = camera.aspect < 1.2 ? 58 : 42;
    camera.updateProjectionMatrix();
  }

  function rollDie(forced = null) {
    const face = Number.isInteger(forced) && forced >= 1 && forced <= 6 ? forced : Math.floor(Math.random() * 6) + 1;
    const { frames, top } = simulateThrow();
    // Échange des faces pour que la face du dessus porte la valeur demandée (en gardant « opposées = 7 »)
    faceValues = [...BASE_VALUES];
    const g = faceValues.indexOf(face);
    if (g !== top) {
      const swap = (a, b) => { [faceValues[a], faceValues[b]] = [faceValues[b], faceValues[a]]; };
      if (g === OPPOSITE[top]) swap(top, g);
      else { swap(top, g); swap(OPPOSITE[top], OPPOSITE[g]); }
    }
    applyFaces();
    roll = { frames, i: 0, acc: 0, face };
    // Coupe cinéma : plan large immédiat sur tout le tapis
    camPos.set(-1.2, 6.4, 8.2);
    camLook.set(-1.8, 0.6, 0);
    landed = null;
    burst.visible = false;
    numberSprite.visible = false;
    resize();
  }

  function finishRoll() {
    const last = roll.frames[roll.frames.length - 1];
    landed = { t: 0, face: roll.face, at: last.p.clone() };
    roll = null;
    drawNumber(landed.face);
    burst.visible = true;
    numberSprite.visible = true;
    launchConfetti(landed.at);
    shockwave(landed.at.x, landed.at.z, 1.2);
    if (!reducedMotion) shake = 0.35;
    bounceSound(1);
    window.setTimeout(() => onRollComplete?.(landed?.face ?? 1), 450);
  }

  const elastic = (t) => (t >= 1 ? 1 : Math.pow(2, -9 * t) * Math.sin((t - 0.08) * (2 * Math.PI) / 0.32) + 1);

  let last = performance.now();
  let rafId = 0;
  let destroyed = false;
  function frame(now) {
    if (destroyed) return;
    const rawDt = Math.max(0, (now - last) / 1000);
    const dt = Math.min(0.05, rawDt);
    last = now;
    rafId = window.requestAnimationFrame(frame);
    if (document.hidden || canvas.offsetParent === null) return;

    if (roll) {
      const remaining = roll.frames.length - roll.i;
      const speed = remaining < 26 ? 0.4 : 1.15; // ralenti juste avant l'arrêt
      roll.acc += Math.min(0.5, rawDt) * 60 * speed; // temps réel : le lancer finit même si l'écran rame
      while (roll.acc >= 1 && roll.i < roll.frames.length - 1) {
        roll.acc -= 1;
        roll.i += 1;
        const f = roll.frames[roll.i];
        if (f.impact) {
          const s = Math.min(1.4, f.impact / 9);
          shockwave(f.p.x, f.p.z, s);
          if (!reducedMotion) shake = Math.max(shake, 0.06 + s * 0.16);
          bounceSound(s);
        }
      }
      const f = roll.frames[roll.i];
      die.position.copy(f.p);
      die.quaternion.copy(f.q);
      ghosts.forEach((gm, k) => {
        const old = roll.frames[Math.max(0, roll.i - (k + 1) * 3)];
        const moving = old.p.distanceTo(f.p) > 0.35;
        gm.visible = moving;
        gm.position.copy(old.p);
        gm.quaternion.copy(old.q);
      });
      // Caméra : large pendant le lancer, puis plonge vers le dé dans le ralenti
      const closeUp = remaining < 26 ? 1 - remaining / 26 : 0;
      desiredLook.set(f.p.x * 0.7, 0.4, f.p.z * 0.5);
      desiredPos.set(f.p.x * 0.45, THREE.MathUtils.lerp(6.6, 3.6, closeUp), THREE.MathUtils.lerp(8.4, 3.9, closeUp) + f.p.z * 0.3);
      if (roll.i >= roll.frames.length - 1) finishRoll();
    } else if (landed) {
      landed.t += dt;
      ghosts.forEach((gm) => { gm.visible = false; });
      const at = landed.at;
      desiredLook.set(at.x, 0.7, at.z);
      desiredPos.set(at.x + Math.sin(landed.t * 0.25) * 0.6, 3.5, at.z + 3.7);
      const pop = elastic(Math.min(1, landed.t / 0.9));
      numberSprite.position.set(at.x, 2.05 + Math.sin(landed.t * 3) * 0.06, at.z);
      numberSprite.scale.setScalar(1.1 * pop);
      const toCam = new THREE.Vector3().subVectors(camera.position, at).normalize();
      burst.position.copy(at).addScaledVector(toCam, -1.6).add(new THREE.Vector3(0, 0.5, 0));
      burst.scale.setScalar(2.8 * Math.min(1, landed.t * 4) * (1 + Math.sin(landed.t * 6) * 0.04));
      burst.material.rotation = landed.t * 0.5;
    } else {
      // Attente : le dé flotte et tourne doucement au-dessus du tapis
      const t = now / 1000;
      die.position.set(0, 1.4 + (reducedMotion ? 0 : Math.sin(t * 1.6) * 0.18), 0);
      if (!reducedMotion) die.rotation.set(t * 0.5, t * 0.7, t * 0.2);
      desiredLook.set(0, 1.25, 0);
      desiredPos.set(0, 2.9, 3.6);
    }

    shadow.position.x = die.position.x;
    shadow.position.z = die.position.z;
    const sh = Math.max(0.35, 1 - (die.position.y - 0.5) / 4);
    shadow.scale.setScalar(sh);
    shadow.material.opacity = sh;

    // Écran étroit (téléphone) : on recule pour garder le tapis entier dans le cadre
    const far = roll || landed ? Math.min(1.5, Math.max(1, 1.2 / camera.aspect)) : 1;
    if (far > 1) desiredPos.sub(desiredLook).multiplyScalar(far).add(desiredLook);
    const k = 1 - Math.exp(-dt * (roll ? 5 : 3));
    camPos.lerp(desiredPos, k);
    camLook.lerp(desiredLook, 1 - Math.exp(-dt * 7));
    camera.position.copy(camPos);
    if (shake > 0.001) {
      camera.position.x += (Math.random() - 0.5) * shake;
      camera.position.y += (Math.random() - 0.5) * shake;
      shake *= Math.pow(0.02, dt);
    }
    camera.lookAt(camLook);

    for (let i = effects.length - 1; i >= 0; i -= 1) {
      const e = effects[i];
      e.life += dt;
      const t = Math.min(1, e.life / e.max);
      e.update(e, t, dt);
      if (t >= 1) {
        scene.remove(e.obj);
        e.obj.geometry?.dispose?.();
        e.obj.material?.dispose?.();
        effects.splice(i, 1);
      }
    }
    updateConfetti(dt);
    renderer.render(scene, camera);
  }

  resize();
  rafId = window.requestAnimationFrame(frame);

  return {
    roll: rollDie,
    resize,
    destroy() {
      destroyed = true;
      window.cancelAnimationFrame(rafId);
      renderer.dispose();
    }
  };
}
