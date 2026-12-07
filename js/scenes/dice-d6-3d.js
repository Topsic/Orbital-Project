// atelier-orbital/js/scenes/dice-d6-3d.js
import {
  vec3,
  rotateEuler,
  projectPerspective,
  computeDirectionalShade
} from '../core/math3d.js';
import { playDieBounce } from '../core/audio.js';

const CUBE_VERTICES = [
  vec3(-1, -1, -1),
  vec3(1, -1, -1),
  vec3(1, 1, -1),
  vec3(-1, 1, -1),
  vec3(-1, -1, 1),
  vec3(1, -1, 1),
  vec3(1, 1, 1),
  vec3(-1, 1, 1)
];

const FACES = [
  { value: 1, indices: [4, 5, 6, 7], normal: vec3(0, 0, 1), uAxis: vec3(1, 0, 0), vAxis: vec3(0, 1, 0), pips: [[0, 0]] },
  { value: 6, indices: [1, 0, 3, 2], normal: vec3(0, 0, -1), uAxis: vec3(-1, 0, 0), vAxis: vec3(0, 1, 0), pips: [[-0.48, -0.5], [0.48, -0.5], [-0.48, 0], [0.48, 0], [-0.48, 0.5], [0.48, 0.5]] },
  { value: 2, indices: [5, 1, 2, 6], normal: vec3(1, 0, 0), uAxis: vec3(0, 0, -1), vAxis: vec3(0, 1, 0), pips: [[-0.45, -0.45], [0.45, 0.45]] },
  { value: 5, indices: [0, 4, 7, 3], normal: vec3(-1, 0, 0), uAxis: vec3(0, 0, 1), vAxis: vec3(0, 1, 0), pips: [[-0.46, -0.46], [0.46, -0.46], [0, 0], [-0.46, 0.46], [0.46, 0.46]] },
  { value: 3, indices: [3, 7, 6, 2], normal: vec3(0, 1, 0), uAxis: vec3(1, 0, 0), vAxis: vec3(0, 0, -1), pips: [[-0.46, -0.46], [0, 0], [0.46, 0.46]] },
  { value: 4, indices: [0, 1, 5, 4], normal: vec3(0, -1, 0), uAxis: vec3(1, 0, 0), vAxis: vec3(0, 0, 1), pips: [[-0.46, -0.46], [0.46, -0.46], [-0.46, 0.46], [0.46, 0.46]] }
];

const TARGET_ROTATIONS = {
  1: { rx: 0.18, ry: -0.22, rz: 0.08 },
  2: { rx: 0.18, ry: Math.PI * 0.5 - 0.2, rz: 0.06 },
  3: { rx: Math.PI * 0.5 - 0.18, ry: -0.2, rz: 0.12 },
  4: { rx: -Math.PI * 0.5 + 0.18, ry: -0.2, rz: -0.1 },
  5: { rx: 0.18, ry: -Math.PI * 0.5 + 0.2, rz: -0.06 },
  6: { rx: Math.PI - 0.18, ry: 0.22, rz: 0.08 }
};

export function createDiceD6Scene(canvas, { onRollComplete } = {}) {
  const ctx = canvas.getContext('2d');
  let width = 180;
  let height = 180;
  let dpr = 1;
  let rafId = 0;
  let destroyed = false;

  let currentValue = 1;
  let rx = TARGET_ROTATIONS[1].rx;
  let ry = TARGET_ROTATIONS[1].ry;
  let rz = TARGET_ROTATIONS[1].rz;

  let rolling = false;
  let rollStart = 0;
  const rollDuration = 1150;
  let startRot = { rx, ry, rz };
  let endRot = { rx, ry, rz };
  let lastBounceIndex = -1;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    width = Math.max(120, rect.width || 180);
    height = Math.max(120, rect.height || 180);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
  }

  function roll(forcedValue = null) {
    const nextVal = forcedValue && forcedValue >= 1 && forcedValue <= 6
      ? forcedValue
      : Math.floor(Math.random() * 6) + 1;

    currentValue = nextVal;
    rolling = true;
    rollStart = performance.now();
    lastBounceIndex = -1;
    startRot = { rx, ry, rz };

    const target = TARGET_ROTATIONS[nextVal];
    endRot = {
      rx: target.rx + Math.PI * 4,
      ry: target.ry + Math.PI * 6,
      rz: target.rz + Math.PI * 2
    };
    playDieBounce(1);
    return nextVal;
  }

  function computeBounceHeight(t) {
    if (t >= 1) return 0;
    const bounce1 = t < 0.45 ? Math.sin((t / 0.45) * Math.PI) * 56 : 0;
    const bounce2 = t >= 0.45 && t < 0.78 ? Math.sin(((t - 0.45) / 0.33) * Math.PI) * 24 : 0;
    const bounce3 = t >= 0.78 ? Math.sin(((t - 0.78) / 0.22) * Math.PI) * 8 : 0;
    return bounce1 + bounce2 + bounce3;
  }

  function render(now) {
    if (destroyed) return;

    let bounceY = 0;
    if (rolling) {
      const elapsed = now - rollStart;
      const t = Math.min(1, elapsed / rollDuration);
      const ease = 1 - Math.pow(1 - t, 3);

      rx = startRot.rx + (endRot.rx - startRot.rx) * ease;
      ry = startRot.ry + (endRot.ry - startRot.ry) * ease;
      rz = startRot.rz + (endRot.rz - startRot.rz) * ease;
      bounceY = computeBounceHeight(t);

      if (t >= 0.45 && lastBounceIndex < 1) {
        lastBounceIndex = 1;
        playDieBounce(0.55);
      } else if (t >= 0.78 && lastBounceIndex < 2) {
        lastBounceIndex = 2;
        playDieBounce(0.28);
      }

      if (t >= 1) {
        rolling = false;
        const clean = TARGET_ROTATIONS[currentValue];
        rx = clean.rx;
        ry = clean.ry;
        rz = clean.rz;
        if (typeof onRollComplete === 'function') {
          onRollComplete(currentValue);
        }
      }
    } else {
      ry += 0.004;
    }

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, width, height);

    const shadowScale = Math.max(0.45, 1 - bounceY / 95);
    const shadowGrad = ctx.createRadialGradient(
      width * 0.5,
      height * 0.82,
      4,
      width * 0.5,
      height * 0.82,
      46 * shadowScale
    );
    shadowGrad.addColorStop(0, 'rgba(0, 0, 0, 0.55)');
    shadowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = shadowGrad;
    ctx.beginPath();
    ctx.ellipse(width * 0.5, height * 0.82, 46 * shadowScale, 14 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    const halfSize = Math.min(width, height) * 0.24;
    const centerOffset = vec3(0, -bounceY * 0.65, 0);
    const lightDir = vec3(-0.45, -0.7, 0.85);

    const worldVerts = CUBE_VERTICES.map((v) => {
      const scaled = vec3(v.x * halfSize, v.y * halfSize, v.z * halfSize);
      const rotated = rotateEuler(scaled, rx, ry, rz);
      return vec3(rotated.x + centerOffset.x, rotated.y + centerOffset.y, rotated.z + centerOffset.z);
    });

    const visibleFaces = [];

    for (const face of FACES) {
      const normalRot = rotateEuler(face.normal, rx, ry, rz);
      const faceCenter = vec3(
        normalRot.x * halfSize + centerOffset.x,
        normalRot.y * halfSize + centerOffset.y,
        normalRot.z * halfSize + centerOffset.z
      );
      const viewDir = vec3(-faceCenter.x, -faceCenter.y, -420 - faceCenter.z);
      const facing = normalRot.x * viewDir.x + normalRot.y * viewDir.y + normalRot.z * viewDir.z;
      if (facing <= 0) continue;

      const pts = face.indices.map((idx) => projectPerspective(worldVerts[idx], width, height, 420, 420));
      const avgDepth = pts.reduce((acc, p) => acc + p.depth, 0) / pts.length;
      const shade = computeDirectionalShade(normalRot, lightDir, 0.34);

      visibleFaces.push({ face, pts, avgDepth, shade });
    }

    visibleFaces.sort((a, b) => b.avgDepth - a.avgDepth);

    for (const item of visibleFaces) {
      const { face, pts, shade } = item;
      const r = Math.round(188 + shade * 56);
      const g = Math.round(183 + shade * 58);
      const b = Math.round(174 + shade * 60);

      ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
      ctx.strokeStyle = '#111215';
      ctx.lineWidth = 2;
      ctx.lineJoin = 'round';

      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i += 1) {
        ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      const uRot = rotateEuler(face.uAxis, rx, ry, rz);
      const vRot = rotateEuler(face.vAxis, rx, ry, rz);
      const nRot = rotateEuler(face.normal, rx, ry, rz);

      for (const [pu, pv] of face.pips) {
        const pipWorld = vec3(
          (nRot.x + uRot.x * pu + vRot.x * pv) * halfSize + centerOffset.x,
          (nRot.y + uRot.y * pu + vRot.y * pv) * halfSize + centerOffset.y,
          (nRot.z + uRot.z * pu + vRot.z * pv) * halfSize + centerOffset.z
        );
        const pipProj = projectPerspective(pipWorld, width, height, 420, 420);
        const pipRadius = Math.max(2.6, halfSize * 0.135 * pipProj.scale);

        ctx.fillStyle = face.value === 1 ? '#E6482E' : '#111215';
        ctx.beginPath();
        ctx.arc(pipProj.x, pipProj.y, pipRadius, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
    rafId = window.requestAnimationFrame(render);
  }

  resize();
  rafId = window.requestAnimationFrame(render);

  return {
    roll,
    resize,
    getValue() {
      return currentValue;
    },
    destroy() {
      destroyed = true;
      window.cancelAnimationFrame(rafId);
    }
  };
}