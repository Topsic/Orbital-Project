// atelier-orbital/js/scenes/dice-d6-3d.js
// The dice renderer owns its tiny math helpers so a mismatch in the shared
// projection convention cannot make the canvas silently render an empty frame.
const vec3 = (x, y, z) => ({ x, y, z });

function rotateEuler(v, rx, ry, rz) {
  const cx = Math.cos(rx), sx = Math.sin(rx);
  const cy = Math.cos(ry), sy = Math.sin(ry);
  const cz = Math.cos(rz), sz = Math.sin(rz);
  const y1 = v.y * cx - v.z * sx;
  const z1 = v.y * sx + v.z * cx;
  const x2 = v.x * cy + z1 * sy;
  const z2 = -v.x * sy + z1 * cy;
  return { x: x2 * cz - y1 * sz, y: x2 * sz + y1 * cz, z: z2 };
}

function projectPerspective(point, width, height, focalLength, cameraDistance) {
  const depth = Math.max(1, cameraDistance + point.z);
  const scale = focalLength / depth;
  return { x: width * 0.5 + point.x * scale, y: height * 0.5 - point.y * scale, depth, scale };
}

function computeDirectionalShade(normal, light, ambient = 0.34) {
  const nLength = Math.hypot(normal.x, normal.y, normal.z) || 1;
  const lLength = Math.hypot(light.x, light.y, light.z) || 1;
  const diffuse = Math.max(0, (normal.x * light.x + normal.y * light.y + normal.z * light.z) / (nLength * lLength));
  return ambient + (1 - ambient) * diffuse;
}

let playDieBounce = () => {};
import('../core/audio.js').then((audio) => {
  if (typeof audio.playDieBounce === 'function') playDieBounce = audio.playDieBounce;
}).catch(() => {});

// Audio is only an accent: an audio-context restriction must never cancel a roll.
function safePlayDieBounce(gain = 1) {
  try {
    const result = playDieBounce(gain);
    if (result && typeof result.catch === 'function') result.catch(() => {});
  } catch (_) {
    // Keep the visual dice animation working if audio is blocked or unavailable.
  }
}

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

// Pastel punchy palette façon cartoon : jaune beurre, ciel, corail, menthe et lilas.
const FACE_COLORS = {
  1: [255, 213, 68],
  2: [93, 207, 245],
  3: [255, 119, 153],
  4: [116, 224, 151],
  5: [255, 164, 75],
  6: [174, 143, 245]
};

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
  if (!ctx) throw new Error('Impossible de créer le contexte 2D du dé.');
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
  const rollDuration = 4400;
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
      rx: target.rx + Math.PI * 6,
      ry: target.ry + Math.PI * 8,
      rz: target.rz + Math.PI * 4
    };
    safePlayDieBounce(1);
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
      const ease = t < 0.5
        ? 4 * t * t * t
        : 1 - Math.pow(-2 * t + 2, 3) / 2;

      rx = startRot.rx + (endRot.rx - startRot.rx) * ease;
      ry = startRot.ry + (endRot.ry - startRot.ry) * ease;
      rz = startRot.rz + (endRot.rz - startRot.rz) * ease;
      bounceY = computeBounceHeight(t);

      if (t >= 0.45 && lastBounceIndex < 1) {
        lastBounceIndex = 1;
        safePlayDieBounce(0.55);
      } else if (t >= 0.78 && lastBounceIndex < 2) {
        lastBounceIndex = 2;
        safePlayDieBounce(0.28);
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
      // Idle douce : le dé reste vivant et légèrement flottant dès l'ouverture de l'onglet.
      ry += 0.005;
      bounceY = 3 + Math.sin(now * 0.0017) * 3;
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
      const base = FACE_COLORS[face.value];
      const brightness = 0.62 + 0.38 * shade;
      const rgb = base.map((channel) => Math.min(255, Math.round(channel * brightness + 255 * shade * 0.08)));

      ctx.fillStyle = `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`;
      ctx.strokeStyle = '#241b34';
      ctx.lineWidth = 3.2;
      ctx.lineJoin = 'round';
      ctx.shadowColor = 'rgba(41, 24, 54, 0.18)';
      ctx.shadowBlur = 3;

      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i += 1) {
        ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Petit reflet peint à la main sur l'arête supérieure, comme un cel cartoon.
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      ctx.lineTo(pts[1].x, pts[1].y);
      ctx.strokeStyle = 'rgba(255,255,255,0.76)';
      ctx.lineWidth = 1.7;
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

        ctx.fillStyle = face.value === 1 ? '#dd315b' : '#29213d';
        ctx.beginPath();
        ctx.arc(pipProj.x, pipProj.y, pipRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.76)';
        ctx.beginPath();
        ctx.arc(pipProj.x - pipRadius * 0.27, pipProj.y - pipRadius * 0.3, pipRadius * 0.24, 0, Math.PI * 2);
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