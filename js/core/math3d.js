// atelier-orbital/js/core/math3d.js
export function vec3(x = 0, y = 0, z = 0) {
  return { x, y, z };
}

export function addVec3(a, b) {
  return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z };
}

export function subVec3(a, b) {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

export function scaleVec3(v, s) {
  return { x: v.x * s, y: v.y * s, z: v.z * s };
}

export function dotVec3(a, b) {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

export function crossVec3(a, b) {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x
  };
}

export function lengthVec3(v) {
  return Math.hypot(v.x, v.y, v.z);
}

export function normalizeVec3(v) {
  const len = lengthVec3(v);
  if (len < 1e-8) return { x: 0, y: 0, z: 0 };
  return { x: v.x / len, y: v.y / len, z: v.z / len };
}

export function rotateX(v, angleRad) {
  const c = Math.cos(angleRad);
  const s = Math.sin(angleRad);
  return {
    x: v.x,
    y: v.y * c - v.z * s,
    z: v.y * s + v.z * c
  };
}

export function rotateY(v, angleRad) {
  const c = Math.cos(angleRad);
  const s = Math.sin(angleRad);
  return {
    x: v.x * c + v.z * s,
    y: v.y,
    z: -v.x * s + v.z * c
  };
}

export function rotateZ(v, angleRad) {
  const c = Math.cos(angleRad);
  const s = Math.sin(angleRad);
  return {
    x: v.x * c - v.y * s,
    y: v.x * s + v.y * c,
    z: v.z
  };
}

export function rotateEuler(v, rx, ry, rz) {
  return rotateZ(rotateY(rotateX(v, rx), ry), rz);
}

export function projectPerspective(point, viewportWidth, viewportHeight, fov = 560, cameraDistance = 600) {
  const depth = cameraDistance + point.z;
  if (depth <= 12) {
    return { x: viewportWidth * 0.5, y: viewportHeight * 0.5, scale: 0, visible: false, depth };
  }
  const scale = fov / depth;
  return {
    x: viewportWidth * 0.5 + point.x * scale,
    y: viewportHeight * 0.5 + point.y * scale,
    scale,
    visible: true,
    depth
  };
}

export function computeDirectionalShade(normal, lightDirection, ambient = 0.22) {
  const n = normalizeVec3(normal);
  const l = normalizeVec3(lightDirection);
  const diffuse = Math.max(0, dotVec3(n, l));
  return Math.min(1, ambient + (1 - ambient) * diffuse);
}