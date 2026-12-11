// js/scenes/planet-surface.js
// Surface d'une planète-projet après atterrissage : un petit décor cartoon qui dépend du type
// de projet (mini-niveau pour un jeu, ville-écran pour un site, antenne pour un bot…),
// une borne qui présente le projet et la fusée posée à côté.

function hex(css, fallback) {
  return /^#[0-9a-f]{6}$/i.test(css || '') ? parseInt(css.slice(1), 16) : fallback;
}

function wrapText(ctx, text, maxWidth) {
  const words = String(text || '').split(/\s+/);
  const lines = [];
  let line = '';
  words.forEach((w) => {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) { lines.push(line); line = w; } else line = test;
  });
  if (line) lines.push(line);
  return lines;
}

export function createPlanetSurface({ THREE, game, kind, stage, pct, gradientMap }) {
  const scene = new THREE.Scene();
  const kindColor = hex(kind.color, 0x8b5cf6);
  const accent = hex(game.orbitColor, 0xfacc15);
  const sky = new THREE.Color(kindColor).lerp(new THREE.Color(0x07091a), 0.72);
  scene.background = sky;
  scene.fog = new THREE.Fog(sky, 140, 420);
  scene.add(new THREE.AmbientLight(0xffffff, 1.3));
  const sun = new THREE.DirectionalLight(0xffffff, 1.4);
  sun.position.set(60, 120, 40);
  scene.add(sun);

  const camera = new THREE.PerspectiveCamera(55, 16 / 9, 0.1, 1200);
  const outlineMat = new THREE.MeshBasicMaterial({ color: 0x04050a, side: THREE.BackSide });
  const disposables = [];
  function toon(geometry, color, outline = 1.06) {
    const mat = new THREE.MeshToonMaterial({ color, gradientMap });
    const mesh = new THREE.Mesh(geometry, mat);
    const out = new THREE.Mesh(geometry, outlineMat);
    out.scale.setScalar(outline);
    mesh.add(out);
    disposables.push(geometry, mat);
    return mesh;
  }
  const at = (mesh, x, y, z) => { mesh.position.set(x, y, z); return mesh; };
  const box = (w, h, d, c) => toon(new THREE.BoxGeometry(w, h, d), c, 1.05);
  const cyl = (r1, r2, h, c, seg = 14) => toon(new THREE.CylinderGeometry(r1, r2, h, seg), c, 1.06);
  const ball = (r, c) => toon(new THREE.SphereGeometry(r, 18, 14), c, 1.07);

  // Sol arrondi : on voit la courbure de la petite planète
  const groundColor = new THREE.Color(kindColor).lerp(new THREE.Color(0xffffff), 0.25).getHex();
  const ground = toon(new THREE.SphereGeometry(520, 64, 40), groundColor, 1.002);
  ground.position.y = -520;
  scene.add(ground);
  // Cratères
  for (let i = 0; i < 10; i += 1) {
    const r = 3 + (i % 4) * 2;
    const c = toon(new THREE.CylinderGeometry(r, r * 1.15, 1.2, 18), new THREE.Color(groundColor).multiplyScalar(0.8).getHex(), 1.03);
    const a = (i / 10) * Math.PI * 2 + 0.4;
    const d = 70 + (i % 3) * 30;
    c.position.set(Math.cos(a) * d, -0.2, Math.sin(a) * d);
    scene.add(c);
  }

  // Étoiles du ciel
  const starGeo = new THREE.BufferGeometry();
  const starPos = new Float32Array(600 * 3);
  for (let i = 0; i < 600; i += 1) {
    const th = Math.random() * Math.PI * 2;
    const ph = Math.random() * Math.PI * 0.45;
    const r = 500;
    starPos.set([Math.cos(th) * Math.sin(ph) * r, Math.cos(ph) * r * 0.8 + 20, Math.sin(th) * Math.sin(ph) * r], i * 3);
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false });
  scene.add(new THREE.Points(starGeo, starMat));
  disposables.push(starGeo, starMat);

  const animated = [];
  const props = new THREE.Group();
  scene.add(props);

  // ---------- Décor selon le type de projet ----------
  const K = kind.id;
  if (K === 'game' || K === 'roblox') {
    // Mini-niveau : plateformes en escalier, pièces qui tournent, drapeau d'arrivée
    const colors = K === 'roblox' ? [0xef4444, 0x3b82f6, 0x22c55e, 0xfacc15] : [kindColor, 0x38bdf8, 0xec4899, 0xfacc15];
    for (let i = 0; i < 6; i += 1) {
      const pl = at(box(12, 3, 12, colors[i % colors.length]), -40 + i * 14, 4 + i * 5, -20 + (i % 2) * 10);
      props.add(pl);
      if (K === 'roblox') for (let s2 = 0; s2 < 4; s2 += 1) pl.add(at(cyl(1.2, 1.2, 1, colors[i % colors.length], 10), -3 + (s2 % 2) * 6, 2, -3 + Math.floor(s2 / 2) * 6));
      const coin = at(cyl(2.4, 2.4, 0.8, 0xfacc15, 18), pl.position.x, pl.position.y + 7, pl.position.z);
      coin.rotation.x = Math.PI / 2;
      props.add(coin);
      animated.push((dt, t) => { coin.rotation.z += dt * 3; coin.position.y = pl.position.y + 7 + Math.sin(t * 2 + i) * 1.2; });
    }
    const pole = at(cyl(0.6, 0.6, 22, 0xe2e8f0), 46, 41, -10);
    const flag = at(box(10, 6, 0.6, 0xef4444), 51, 48, -10);
    props.add(pole, flag);
    animated.push((dt, t) => { flag.rotation.y = Math.sin(t * 3) * 0.25; });
  } else if (K === 'website' || K === 'extension') {
    // Ville-écran : des immeubles en forme de fenêtres de navigateur
    for (let i = 0; i < 7; i += 1) {
      const h = 18 + (i % 4) * 9;
      const b = at(box(12, h, 10, i % 2 ? 0xf8fafc : 0xe0f2fe), -45 + i * 15, h / 2, -25 - (i % 3) * 8);
      b.add(at(box(12.2, 2.6, 10.2, kindColor), 0, h / 2 - 1.3, 0));
      [0xef4444, 0xfacc15, 0x22c55e].forEach((c, j) => b.add(at(ball(0.6, c), -4.5 + j * 1.6, h / 2 - 1.3, 5.3)));
      for (let r = 0; r < Math.floor(h / 7); r += 1) b.add(at(box(8, 1.6, 0.3, 0x94a3b8), 0, h / 2 - 6 - r * 5, 5.2));
      props.add(b);
      if (K === 'extension' && i % 2 === 0) {
        const piece = at(box(6, 6, 6, accent), b.position.x, h + 6, b.position.z);
        props.add(piece);
        animated.push((dt, t) => { piece.rotation.y += dt; piece.position.y = h + 6 + Math.sin(t * 2 + i) * 1.5; });
      }
    }
  } else if (K === 'mobile') {
    const phone = at(box(22, 40, 3, 0x1e293b), 0, 22, -20);
    phone.add(at(box(19, 34, 0.4, 0xe0f2fe), 0, 1, 1.6));
    for (let i = 0; i < 9; i += 1) {
      const icon = at(box(4, 4, 0.8, [kindColor, 0xec4899, 0xfacc15, 0x38bdf8][i % 4]), -6 + (i % 3) * 6, 11 - Math.floor(i / 3) * 6, 2.2);
      phone.add(icon);
      animated.push((dt, t) => { icon.position.z = 2.2 + Math.max(0, Math.sin(t * 2 + i)) * 0.8; });
    }
    props.add(phone);
  } else if (K === 'desktop' || K === 'tool') {
    const screen = at(box(44, 26, 3, 0x1e293b), 0, 26, -22);
    screen.add(at(box(40, 22, 0.4, K === 'tool' ? 0x0b1020 : 0xe0f2fe), 0, 0, 1.6));
    if (K === 'tool') for (let r = 0; r < 5; r += 1) screen.add(at(box(6 + (r * 7) % 24, 1.4, 0.3, 0x4ade80), -14 + ((6 + (r * 7) % 24) / 2), 8 - r * 3.8, 2));
    const cursor = at(box(2, 2.6, 0.3, K === 'tool' ? 0x4ade80 : kindColor), -10, -8, 2);
    screen.add(cursor);
    animated.push((dt, t) => { cursor.visible = Math.floor(t * 2) % 2 === 0; });
    props.add(screen, at(cyl(2, 3, 12, 0x475569), 0, 7, -22), at(box(30, 2, 10, 0x334155), 0, 1.5, -4));
  } else if (K === 'bot') {
    const tower = at(cyl(1.5, 4, 40, 0x94a3b8, 8), 0, 20, -20);
    const dish = at(ball(5, kindColor), 0, 43, -20);
    const blink = at(ball(1.6, 0xef4444), 0, 49, -20);
    props.add(tower, dish, blink);
    animated.push((dt, t) => { blink.material.color.setHex(Math.floor(t * 2) % 2 ? 0xef4444 : 0xfde68a); dish.rotation.y += dt; });
    const bubble = at(box(22, 10, 2, 0xffffff), 20, 52, -20);
    [0, 1, 2].forEach((j) => bubble.add(at(ball(1.3, 0x04050a), -5 + j * 5, 0, 1.2)));
    props.add(bubble);
    animated.push((dt, t) => { bubble.position.y = 52 + Math.sin(t * 1.5) * 1.5; });
  } else if (K === 'backend') {
    for (let i = 0; i < 4; i += 1) {
      const rack = at(box(10, 28, 10, 0x334155), -24 + i * 16, 14, -22);
      for (let r = 0; r < 5; r += 1) {
        const led = at(ball(0.8, 0x4ade80), 3.5, 10 - r * 5, 5.2);
        rack.add(at(box(8, 3, 0.3, 0x1e293b), -1, 10 - r * 5, 5.1), led);
        animated.push((dt, t) => { led.material.color.setHex(Math.sin(t * 5 + i * 3 + r) > 0.3 ? 0x4ade80 : 0x14532d); });
      }
      props.add(rack);
    }
  } else if (K === 'ai') {
    const brain = new THREE.Group();
    brain.position.set(0, 26, -20);
    for (let i = 0; i < 12; i += 1) {
      const b = ball(4 + (i % 3), i % 2 ? kindColor : 0xf9a8d4);
      b.position.set(Math.cos(i * 1.7) * 7, Math.sin(i * 2.3) * 5, Math.sin(i * 1.7) * 6);
      brain.add(b);
    }
    const dots = [];
    for (let i = 0; i < 6; i += 1) { const d = ball(1.2, 0xfacc15); brain.add(d); dots.push(d); }
    animated.push((dt, t) => {
      brain.rotation.y += dt * 0.4;
      dots.forEach((d, i) => d.position.set(Math.cos(t * 1.5 + i) * 16, Math.sin(t * 2 + i) * 6, Math.sin(t * 1.5 + i) * 16));
    });
    props.add(brain);
  } else {
    // Mods / plugins : établi et blocs à fabriquer
    const bench = at(box(16, 10, 12, 0x92400e), 0, 5, -20);
    bench.add(at(box(16, 1.5, 12, 0x78350f), 0, 5.6, 0));
    props.add(bench);
    for (let i = 0; i < 5; i += 1) {
      const cube = at(box(6, 6, 6, [kindColor, 0x22c55e, 0x38bdf8, 0xfacc15, 0xec4899][i]), -26 + i * 13, 16 + (i % 2) * 6, -30);
      props.add(cube);
      animated.push((dt, t) => { cube.rotation.y += dt * (0.5 + i * 0.1); cube.position.y = 16 + (i % 2) * 6 + Math.sin(t + i) * 2; });
    }
  }

  // Taille du décor selon le stade : un monde habité est plus fourni qu'un astéroïde
  props.scale.setScalar(0.9 + stage.index * 0.08);

  // ---------- Borne du projet (panneau illustré) ----------
  const cv = document.createElement('canvas');
  cv.width = 768;
  cv.height = 512;
  const g = cv.getContext('2d');
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, 768, 512);
  g.fillStyle = kind.color || '#8B5CF6';
  g.fillRect(0, 0, 768, 70);
  g.lineWidth = 14;
  g.strokeStyle = '#04050a';
  g.strokeRect(7, 7, 754, 498);
  g.fillStyle = '#04050a';
  g.font = '700 30px "JetBrains Mono", monospace';
  g.fillText(`${game.code || ''}  ·  ${kind.label}`.toUpperCase(), 30, 48);
  g.font = '64px Bangers, "Comic Sans MS", sans-serif';
  wrapText(g, String(game.title || '').toUpperCase(), 700).slice(0, 2).forEach((l, i) => g.fillText(l, 30, 140 + i * 64));
  g.font = '600 28px Fredoka, sans-serif';
  g.fillStyle = '#1b1f45';
  wrapText(g, game.tagline || '', 700).slice(0, 4).forEach((l, i) => g.fillText(l, 30, 280 + i * 36));
  g.fillStyle = '#e9ecff';
  g.fillRect(30, 440, 560, 34);
  g.fillStyle = '#8B5CF6';
  g.fillRect(30, 440, 560 * Math.max(0, Math.min(1, pct / 100)), 34);
  g.lineWidth = 5;
  g.strokeRect(30, 440, 560, 34);
  g.fillStyle = '#04050a';
  g.font = '700 30px "JetBrains Mono", monospace';
  g.fillText(`${pct} %`, 610, 468);
  g.font = '600 24px Fredoka, sans-serif';
  g.fillText(stage.label, 30, 425);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const signMat = new THREE.MeshBasicMaterial({ map: tex });
  const signGeo = new THREE.PlaneGeometry(36, 24);
  const sign = new THREE.Mesh(signGeo, signMat);
  const signFrame = box(38, 26, 1.5, 0x04050a);
  signFrame.position.set(0, 0, -0.9);
  sign.add(signFrame);
  const kiosk = new THREE.Group();
  kiosk.add(at(cyl(1.2, 1.6, 20, 0x475569), 0, 10, 0));
  sign.position.set(0, 30, 0);
  kiosk.add(sign);
  kiosk.scale.setScalar(1.25);
  kiosk.position.set(-30, 0, 16);
  kiosk.rotation.y = 0.5;
  scene.add(kiosk);
  disposables.push(tex, signMat, signGeo);

  // ---------- La fusée posée ----------
  const rocket = new THREE.Group();
  rocket.add(at(cyl(3, 3.6, 16, 0xf8fafc), 0, 10, 0));
  rocket.add(at(toon(new THREE.ConeGeometry(3, 7, 14), 0xef4444), 0, 21.5, 0));
  rocket.add(at(ball(1.6, 0x38bdf8), 0, 13, 3));
  [0, 1, 2].forEach((i) => {
    const fin = at(box(0.8, 6, 4, 0xef4444), Math.cos(i * 2.1) * 3.6, 4, Math.sin(i * 2.1) * 3.6);
    fin.rotation.y = -i * 2.1;
    rocket.add(fin);
  });
  rocket.position.set(30, 0, 24);
  scene.add(rocket);

  // ---------- Caméra : tourne doucement, se fait glisser à la souris / au doigt ----------
  const view = { yaw: 0.6, pitch: 0.28, dist: 82, auto: true };
  function onDrag(dx, dy) {
    view.auto = false;
    view.yaw -= dx * 0.005;
    view.pitch = Math.max(0.08, Math.min(0.9, view.pitch + dy * 0.004));
  }
  let intro = 0;
  function update(dt, t) {
    intro = Math.min(1, intro + dt / 1.6);
    if (view.auto) view.yaw += dt * 0.12;
    const d = view.dist + (1 - intro) * 160;
    camera.position.set(Math.sin(view.yaw) * Math.cos(view.pitch) * d, 8 + Math.sin(view.pitch) * d, Math.cos(view.yaw) * Math.cos(view.pitch) * d);
    camera.lookAt(0, 20, 0);
    kiosk.rotation.y = Math.atan2(camera.position.x - kiosk.position.x, camera.position.z - kiosk.position.z);
    animated.forEach((fn) => fn(dt, t));
  }
  function resize(w, h) {
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  function dispose() {
    disposables.forEach((d) => d.dispose?.());
    outlineMat.dispose();
  }
  return { scene, camera, update, resize, onDrag, dispose };
}
