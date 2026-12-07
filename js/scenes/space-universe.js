// js/scenes/space-universe.js
import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';
import { createEl } from '../core/security.js';
import { playThrusterPulse, playUiTick } from '../core/audio.js';
import { GAMES_CATALOG } from '../data/games.js';
import { getProgress, getDoneList, ROADMAP_PHASES } from '../data/roadmap.js';

export function initSpaceUniverse({ canvasEl, onInspectGame } = {}) {
  const canvas = canvasEl || document.getElementById('orbital-canvas');
  if (!canvas) {
    return { destroy() {}, resetCamera() {}, togglePause() {}, toggleCameraLock() {}, getSelectedGame() { return null; } };
  }

  const sectorEl = document.getElementById('hud-sector-name');
  const reticleEl = document.getElementById('hud-reticle');
  const lockBtn = document.getElementById('btn-cam-lock');
  const hudControlsEl = canvas.parentElement ? canvas.parentElement.querySelector('.hud-controls') : null;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance'
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x07091a);
  scene.fog = new THREE.FogExp2(0x07091a, 0.00055);

  const camera = new THREE.PerspectiveCamera(62, 16 / 9, 0.1, 2600);

  // Cel-shading cartoon 3 niveaux
  const gradientData = new Uint8Array([115, 198, 255]);
  const gradientMap = new THREE.DataTexture(gradientData, 3, 1, THREE.LuminanceFormat);
  gradientMap.minFilter = THREE.NearestFilter;
  gradientMap.magFilter = THREE.NearestFilter;
  gradientMap.needsUpdate = true;

  const outlineMat = new THREE.MeshBasicMaterial({
    color: 0x04050a,
    side: THREE.BackSide
  });

  function addToonMesh(parent, geometry, colorHex, outlineScale = 1.07) {
    const mat = new THREE.MeshToonMaterial({ color: colorHex, gradientMap });
    const mesh = new THREE.Mesh(geometry, mat);
    parent.add(mesh);

    const out = new THREE.Mesh(geometry, outlineMat);
    out.scale.setScalar(outlineScale);
    mesh.add(out);
    return mesh;
  }

  const ambient = new THREE.AmbientLight(0xdbeafe, 1.45);
  scene.add(ambient);

  const keySun = new THREE.DirectionalLight(0xffffff, 2.3);
  keySun.position.set(160, 280, -140);
  scene.add(keySun);

  const violetLight = new THREE.PointLight(0x8b5cf6, 1800, 1500, 1.2);
  violetLight.position.set(0, 0, 0);
  scene.add(violetLight);

  // Étoiles cartoon multicolores
  const starCount = 1400;
  const starPositions = new Float32Array(starCount * 3);
  const starColors = new Float32Array(starCount * 3);
  const starPalette = [
    new THREE.Color(0xffffff),
    new THREE.Color(0x38bdf8),
    new THREE.Color(0xa855f7),
    new THREE.Color(0xfacc15)
  ];

  for (let i = 0; i < starCount; i += 1) {
    const r = 550 + Math.random() * 1450;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPositions[i * 3 + 1] = r * Math.cos(phi);
    starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

    const c = starPalette[i % starPalette.length];
    starColors[i * 3] = c.r;
    starColors[i * 3 + 1] = c.g;
    starColors[i * 3 + 2] = c.b;
  }

  const starsGeo = new THREE.BufferGeometry();
  starsGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  starsGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
  scene.add(
    new THREE.Points(starsGeo, new THREE.PointsMaterial({ size: 4.0, vertexColors: true }))
  );

  // Station centrale cartoon (Station-Mère)
  const stationGroup = new THREE.Group();
  scene.add(stationGroup);

  const stationCore = addToonMesh(stationGroup, new THREE.IcosahedronGeometry(26, 1), 0x8b5cf6, 1.08);
  const stationRing1 = addToonMesh(stationGroup, new THREE.TorusGeometry(46, 2.2, 12, 48), 0x38bdf8, 1.05);
  stationRing1.rotation.x = Math.PI * 0.42;

  const stationRing2 = addToonMesh(stationGroup, new THREE.TorusGeometry(60, 1.8, 12, 48), 0xfacc15, 1.05);
  stationRing2.rotation.y = Math.PI * 0.35;

  // Planètes cartoon détaillées (avec anneau, lune et cratères)
  const planetColors = [0x8b5cf6, 0x38bdf8, 0xec4899, 0x6366f1, 0x10b981];
  const clickablePlanets = [];
  const planets = GAMES_CATALOG.map((game, idx) => {
    const orbitRadius = 150 + idx * 66;
    const bodyRadius = 15 + (idx % 3) * 3;

    const orbitGeo = new THREE.RingGeometry(orbitRadius - 0.8, orbitRadius + 0.8, 72);
    orbitGeo.rotateX(-Math.PI * 0.5);
    const orbitMesh = new THREE.Mesh(
      orbitGeo,
      new THREE.MeshBasicMaterial({ color: 0x6366f1, side: THREE.DoubleSide, transparent: true, opacity: 0.32 })
    );
    scene.add(orbitMesh);

    const mesh = addToonMesh(scene, new THREE.SphereGeometry(bodyRadius, 24, 20), planetColors[idx % planetColors.length], 1.08);
    mesh.userData.game = game;
    clickablePlanets.push(mesh);

    // Cratères cartoon sur la planète
    const craterMat = new THREE.MeshToonMaterial({ color: 0x0f172a, gradientMap });
    const c1 = new THREE.Mesh(new THREE.SphereGeometry(bodyRadius * 0.24, 12, 10), craterMat);
    c1.scale.set(1, 0.25, 1);
    c1.position.set(bodyRadius * 0.45, bodyRadius * 0.72, bodyRadius * 0.35);
    mesh.add(c1);

    const c2 = new THREE.Mesh(new THREE.SphereGeometry(bodyRadius * 0.18, 12, 10), craterMat);
    c2.scale.set(1, 0.25, 1);
    c2.position.set(-bodyRadius * 0.55, bodyRadius * 0.58, -bodyRadius * 0.25);
    mesh.add(c2);

    // Anneau cartoon autour des planètes paires
    if (idx % 2 === 0) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(bodyRadius * 1.65, 1.4, 10, 40),
        new THREE.MeshBasicMaterial({ color: 0xfacc15 })
      );
      ring.rotation.x = Math.PI * 0.42;
      ring.rotation.y = 0.25;
      mesh.add(ring);
    }

    // Petite lune qui orbite autour de la planète
    const moonPivot = new THREE.Group();
    mesh.add(moonPivot);
    const moon = addToonMesh(moonPivot, new THREE.SphereGeometry(bodyRadius * 0.28, 14, 12), 0xfacc15, 1.1);
    moon.position.set(bodyRadius * 2.1, 4, 0);

    return {
      game,
      mesh,
      moonPivot,
      orbitRadius,
      bodyRadius,
      angle: 0.55 + idx * 1.1,
      speed: 0.24 - idx * 0.03
    };
  });

  // Astéroïdes cartoon
  const asteroidCount = 90;
  const astGeo = new THREE.DodecahedronGeometry(3.4, 0);
  const astMat = new THREE.MeshToonMaterial({ color: 0x475569, gradientMap });
  const asteroidInstanced = new THREE.InstancedMesh(astGeo, astMat, asteroidCount);
  const asteroidData = Array.from({ length: asteroidCount }, (_, i) => ({
    angle: (i / asteroidCount) * Math.PI * 2,
    radius: 250 + (i % 7) * 28,
    y: ((i % 9) - 4) * 10,
    speed: 0.03 + (i % 4) * 0.01,
    rotSpeed: 0.5 + (i % 5) * 0.2
  }));
  scene.add(asteroidInstanced);

  // Passerelle du vaisseau amiral en 1re personne (tableau de bord cartoon complet avec jauges, manettes, radar et bouton rouge)
  const bridgeGroup = new THREE.Group();
  bridgeGroup.position.set(0, 95, -430);
  scene.add(bridgeGroup);

  const desk = addToonMesh(bridgeGroup, new THREE.BoxGeometry(17.5, 2.4, 5.2), 0x1e1b4b, 1.03);
  desk.position.set(0, -3.5, 5.2);
  desk.rotation.x = 0.24;

  // Bande lumineuse cyan sur le rebord du tableau de bord
  const deskTrim = new THREE.Mesh(
    new THREE.BoxGeometry(17.0, 0.08, 0.12),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  );
  deskTrim.position.set(0, -2.28, 2.75);
  bridgeGroup.add(deskTrim);

  // Cadrans circulaires cartoon (jauges gauche & droite)
  [-6.2, -4.4, 4.4, 6.2].forEach((gx, i) => {
    const dial = addToonMesh(bridgeGroup, new THREE.CylinderGeometry(0.62, 0.62, 0.2, 20), i % 2 === 0 ? 0x38bdf8 : 0xfacc15, 1.1);
    dial.rotation.x = Math.PI * 0.5 + 0.24;
    dial.position.set(gx, -2.15, 3.6);
  });

  // Radar circulaire central cartoon
  const radarBase = addToonMesh(bridgeGroup, new THREE.CylinderGeometry(1.35, 1.45, 0.25, 28), 0x0f172a, 1.08);
  radarBase.rotation.x = Math.PI * 0.5 + 0.24;
  radarBase.position.set(-1.9, -2.05, 3.8);

  const radarSweep = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 0.06, 0.14),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  );
  radarSweep.position.set(-1.9, -1.92, 3.85);
  bridgeGroup.add(radarSweep);

  // Manettes de poussée cartoon
  [-2.6, 2.6].forEach((tx, idx) => {
    const leverBase = addToonMesh(bridgeGroup, new THREE.BoxGeometry(0.5, 0.25, 0.9), 0x334155, 1.08);
    leverBase.position.set(tx, -2.25, 3.5);

    const leverStick = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 0.85, 10),
      new THREE.MeshBasicMaterial({ color: 0xf8fafc })
    );
    leverStick.position.set(tx, -1.85, 3.5);
    leverStick.rotation.x = 0.25;
    bridgeGroup.add(leverStick);

    const leverKnob = addToonMesh(bridgeGroup, new THREE.SphereGeometry(0.24, 14, 12), idx === 0 ? 0x38bdf8 : 0xa855f7, 1.12);
    leverKnob.position.set(tx, -1.45, 3.6);
  });

  // Gros bouton rouge cartoon d'embarquement sur la console
  const launchButtonMesh = addToonMesh(bridgeGroup, new THREE.CylinderGeometry(0.75, 0.82, 0.5, 22), 0xef4444, 1.1);
  launchButtonMesh.position.set(0.3, -1.98, 4.0);

  // Montants de la verrière panoramique
  [-7.8, 7.8].forEach((px) => {
    const pillar = addToonMesh(bridgeGroup, new THREE.BoxGeometry(0.65, 11.5, 0.85), 0x0f172a, 1.04);
    pillar.position.set(px, 1.2, 6.5);
    pillar.rotation.z = px < 0 ? 0.16 : -0.16;
  });

  const topBeam = addToonMesh(bridgeGroup, new THREE.BoxGeometry(17.5, 0.9, 1.1), 0x0f172a, 1.04);
  topBeam.position.set(0, 5.5, 6.5);

  // ---------------------------------------------------------------
  // Grand vaisseau amiral : cabine panoramique (intérieur) + coque géante (extérieur)
  // Repère local : x droite, y haut, z vers l'avant ; origine = bridgeGroup (0, 95, -430)
  // ---------------------------------------------------------------
  const shipGroup = new THREE.Group();
  shipGroup.position.copy(bridgeGroup.position);
  scene.add(shipGroup);
  const shipAnim = { blink: [], flames: [], robot: null, antenna: [] };

  function solid(parent, w, h, d, x, y, z, color, { outline = 0, basic = false, double = false } = {}) {
    const geo = new THREE.BoxGeometry(w, h, d);
    let mesh;
    if (outline) {
      mesh = addToonMesh(parent, geo, color, outline);
    } else {
      const mat = basic
        ? new THREE.MeshBasicMaterial({ color })
        : new THREE.MeshToonMaterial({ color, gradientMap, side: double ? THREE.DoubleSide : THREE.FrontSide });
      mesh = new THREE.Mesh(geo, mat);
      parent.add(mesh);
    }
    mesh.position.set(x, y, z);
    return mesh;
  }

  // --- Intérieur de la cabine (visible seulement depuis le pont) ---
  const WALL = 0x312e81;
  const WALL_LIGHT = 0x4338ca;
  solid(bridgeGroup, 26, 0.6, 24, 0, -6.8, -5.1, 0x1e1b4b, { double: true });
  solid(bridgeGroup, 5, 0.1, 22, 0, -6.45, -5.1, 0x38bdf8, { basic: true });
  solid(bridgeGroup, 26, 0.6, 24, 0, 8.7, -5.1, 0x3730a3, { double: true });
  [-6, 6].forEach((lx) => solid(bridgeGroup, 1.2, 0.12, 18, lx, 8.3, -6, 0xe0f2fe, { basic: true }));

  // Cloison avant (autour de la verrière) et montants latéraux
  solid(bridgeGroup, 5.4, 16, 0.8, -10.3, 1, 6.9, WALL, { double: true });
  solid(bridgeGroup, 5.4, 16, 0.8, 10.3, 1, 6.9, WALL, { double: true });
  solid(bridgeGroup, 15.2, 2.4, 0.8, 0, 7.6, 6.9, WALL, { double: true });
  solid(bridgeGroup, 15.2, 2.2, 0.8, 0, -5.6, 6.9, WALL_LIGHT, { double: true });

  // Parois latérales avec grandes baies vitrées
  [-1, 1].forEach((s) => {
    solid(bridgeGroup, 0.6, 2.6, 24, s * 13, -5.5, -5.1, WALL, { double: true });
    solid(bridgeGroup, 0.6, 2.2, 24, s * 13, 7.6, -5.1, WALL, { double: true });
    [-13, -5, 3].forEach((pz) => solid(bridgeGroup, 0.9, 11, 0.9, s * 13, 1.4, pz, 0x0f172a, { outline: 1.05 }));
    // Pupitre latéral et petits voyants
    solid(bridgeGroup, 2.6, 1.8, 18, s * 11.5, -5.6, -6, 0x1e1b4b, { outline: 1.04 });
    for (let i = 0; i < 6; i += 1) {
      const led = solid(bridgeGroup, 0.5, 0.18, 0.5, s * 11.5, -4.6, -13 + i * 2.6, i % 2 ? 0xec4899 : 0x38bdf8, { basic: true });
      shipAnim.blink.push({ mesh: led, phase: i * 0.9 + (s > 0 ? 1.3 : 0) });
    }
  });

  // Cloison arrière : porte, bandeau et écrans
  solid(bridgeGroup, 26, 16, 0.6, 0, 1, -17.3, WALL, { double: true });
  solid(bridgeGroup, 8, 12, 0.2, 0, -0.8, -16.9, 0x38bdf8, { basic: true });
  solid(bridgeGroup, 7, 11, 0.3, 0, -1.2, -16.7, 0x0f172a, { outline: 1.02 });
  solid(bridgeGroup, 0.5, 0.5, 0.3, 2.2, -1.2, -16.4, 0xef4444, { outline: 1.2 });
  const bannerCanvas = document.createElement('canvas');
  bannerCanvas.width = 1024;
  bannerCanvas.height = 200;
  const bctx = bannerCanvas.getContext('2d');
  bctx.fillStyle = '#0f172a';
  bctx.fillRect(0, 0, 1024, 200);
  bctx.lineWidth = 12;
  bctx.strokeStyle = '#38bdf8';
  bctx.strokeRect(10, 10, 1004, 180);
  bctx.font = '900 118px Bangers, Impact, sans-serif';
  bctx.textAlign = 'center';
  bctx.textBaseline = 'middle';
  bctx.lineWidth = 14;
  bctx.strokeStyle = '#8b5cf6';
  bctx.strokeText('ORBITAL PROJECT', 512, 108);
  bctx.fillStyle = '#7dd3fc';
  bctx.fillText('ORBITAL PROJECT', 512, 108);
  const bannerTex = new THREE.CanvasTexture(bannerCanvas);
  const banner = new THREE.Mesh(new THREE.PlaneGeometry(14, 2.7), new THREE.MeshBasicMaterial({ map: bannerTex }));
  banner.position.set(0, 6.1, -16.9);
  bridgeGroup.add(banner);
  [-9, 9].forEach((sx, i) => {
    solid(bridgeGroup, 4.2, 3.4, 0.3, sx, 2.4, -16.9, 0x0f172a, { outline: 1.04 });
    const scr = solid(bridgeGroup, 3.6, 2.8, 0.1, sx, 2.4, -16.7, i ? 0xec4899 : 0x38bdf8, { basic: true });
    shipAnim.blink.push({ mesh: scr, phase: i * 1.7, soft: true });
  });

  // Sièges d'équipage
  [-6.5, 6.5].forEach((sx) => {
    solid(bridgeGroup, 3.2, 1, 3.2, sx, -4.6, -9.5, 0xec4899, { outline: 1.06 });
    solid(bridgeGroup, 3.2, 4, 0.9, sx, -2.2, -11.2, 0xec4899, { outline: 1.06 });
    solid(bridgeGroup, 0.6, 3.6, 0.6, sx, -6.2, -9.5, 0x0f172a, { outline: 1.1 });
  });

  // Robot de bord (mascotte) qui se dandine entre les sièges
  const robot = new THREE.Group();
  robot.position.set(0, -4.6, -12.2);
  bridgeGroup.add(robot);
  const rBody = addToonMesh(robot, new THREE.CylinderGeometry(1.5, 1.8, 3.2, 20), 0xffffff, 1.07);
  rBody.position.y = 1.6;
  const rBelly = new THREE.Mesh(new THREE.CircleGeometry(0.7, 18), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
  rBelly.position.set(0, 1.6, 1.62);
  robot.add(rBelly);
  const rHead = addToonMesh(robot, new THREE.SphereGeometry(1.5, 20, 16), 0x38bdf8, 1.07);
  rHead.position.y = 4.4;
  [-0.55, 0.55].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    eye.position.set(ex, 4.7, 1.2);
    robot.add(eye);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), new THREE.MeshBasicMaterial({ color: 0x04050a }));
    pupil.position.set(ex, 4.7, 1.58);
    robot.add(pupil);
  });
  const rAnt = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.2, 8), new THREE.MeshBasicMaterial({ color: 0xf8fafc }));
  rAnt.position.y = 6.3;
  robot.add(rAnt);
  const rBall = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
  rBall.position.y = 7;
  robot.add(rBall);
  shipAnim.robot = robot;
  shipAnim.blink.push({ mesh: rBall, phase: 0 });

  // --- Coque extérieure géante (toujours visible, y compris depuis le chasseur) ---
  const HULL_Y = -38;
  // Tour de la passerelle (faces avant uniquement : invisible depuis l'intérieur)
  solid(shipGroup, 27, 17, 25, 0, 1.2, -4.6, 0x4338ca, { outline: 0 });
  solid(shipGroup, 26, 2, 24, 0, 10.6, -4.6, 0x8b5cf6, { outline: 0 });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(15.5, 10), new THREE.MeshBasicMaterial({ color: 0x7dd3fc }));
  glass.position.set(0, 1, 7.95);
  shipGroup.add(glass);
  solid(shipGroup, 14, 12, 18, 0, -19, -2, 0x1e1b4b, { outline: 1.03 });
  // Antennes sur le toit de la tour
  [[-8, 'r'], [8, 'b']].forEach(([ax, c]) => {
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 9, 8), new THREE.MeshBasicMaterial({ color: 0xf8fafc }));
    mast.position.set(ax, 16.1, -6);
    shipGroup.add(mast);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.8, 12, 10), new THREE.MeshBasicMaterial({ color: c === 'r' ? 0xef4444 : 0x38bdf8 }));
    bulb.position.set(ax, 20.9, -6);
    shipGroup.add(bulb);
    shipAnim.blink.push({ mesh: bulb, phase: ax });
  });

  // Fuselage principal
  const hull = addToonMesh(shipGroup, new THREE.BoxGeometry(66, 16, 170), 0xf8fafc, 1.025);
  hull.position.set(0, HULL_Y, -12);
  solid(shipGroup, 68, 3.2, 172, 0, HULL_Y - 1, -12, 0x8b5cf6, { outline: 0 });
  solid(shipGroup, 66.4, 1.6, 150, 0, HULL_Y + 3.6, -12, 0xef4444, { outline: 0 });
  solid(shipGroup, 60, 0.4, 150, 0, HULL_Y + 8.1, -12, 0x38bdf8, { outline: 0 });
  // Hublots lumineux sur les flancs
  [-1, 1].forEach((s) => {
    for (let i = 0; i < 12; i += 1) {
      const w = new THREE.Mesh(new THREE.CircleGeometry(1.4, 14), new THREE.MeshBasicMaterial({ color: i % 3 === 0 ? 0xfacc15 : 0x7dd3fc, side: THREE.DoubleSide }));
      w.rotation.y = Math.PI / 2;
      w.position.set(s * 33.2, HULL_Y + 5.5, -80 + i * 12.5);
      shipGroup.add(w);
      shipAnim.blink.push({ mesh: w, phase: i * 0.7 + s, soft: true });
    }
  });
  // Nez arrondi
  const nose = addToonMesh(shipGroup, new THREE.SphereGeometry(33, 24, 16), 0xf8fafc, 1.03);
  nose.scale.set(1, 0.24, 1.25);
  nose.position.set(0, HULL_Y, 72);
  const noseCap = addToonMesh(shipGroup, new THREE.SphereGeometry(10, 16, 12), 0xef4444, 1.08);
  noseCap.scale.set(1, 0.4, 1);
  noseCap.position.set(0, HULL_Y, 111);
  // Deux bras avant avec canons (le chasseur décolle entre les deux)
  [-1, 1].forEach((s) => {
    const arm = addToonMesh(shipGroup, new THREE.BoxGeometry(12, 9, 118), 0x38bdf8, 1.04);
    arm.position.set(s * 25, -20, 70);
    solid(shipGroup, 12.4, 1.6, 100, s * 25, -15.4, 66, 0xf8fafc, { outline: 0 });
    solid(shipGroup, 10, 9, 14, s * 25, -29, 28, 0x1e1b4b, { outline: 1.05 });
    const barrel = addToonMesh(shipGroup, new THREE.CylinderGeometry(2.1, 2.5, 34, 16), 0x0f172a, 1.1);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(s * 25, -20, 146);
    const muzzle = addToonMesh(shipGroup, new THREE.CylinderGeometry(2.8, 2.8, 3, 16), 0xef4444, 1.1);
    muzzle.rotation.x = Math.PI / 2;
    muzzle.position.set(s * 25, -20, 164);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(1.1, 10, 8), new THREE.MeshBasicMaterial({ color: s < 0 ? 0xef4444 : 0x4ade80 }));
    tip.position.set(s * 25, -14, 126);
    shipGroup.add(tip);
    shipAnim.blink.push({ mesh: tip, phase: s * 2 });
    // Tourelles sur le fuselage
    [-40, 15].forEach((tz) => {
      const dome = addToonMesh(shipGroup, new THREE.SphereGeometry(4.2, 16, 12), 0x8b5cf6, 1.1);
      dome.scale.set(1, 0.8, 1);
      dome.position.set(s * 20, HULL_Y + 8.4, tz);
      const gun = addToonMesh(shipGroup, new THREE.CylinderGeometry(0.7, 0.7, 8, 10), 0xfacc15, 1.12);
      gun.rotation.x = Math.PI / 2;
      gun.position.set(s * 20, HULL_Y + 9.6, tz + 6);
    });
  });
  // Ailes en flèche, nacelles et feux de position
  [-1, 1].forEach((s) => {
    const wing = addToonMesh(shipGroup, new THREE.BoxGeometry(96, 2.6, 54), s < 0 ? 0xec4899 : 0x8b5cf6, 1.03);
    wing.position.set(s * 76, HULL_Y + 5.4, -42);
    wing.rotation.y = s * 0.5;
    const stripeW = solid(shipGroup, 90, 0.3, 10, s * 78, HULL_Y + 6.9, -46, 0xfacc15, { basic: true });
    stripeW.rotation.y = s * 0.5;
    const fin = addToonMesh(shipGroup, new THREE.BoxGeometry(2, 20, 22), 0x38bdf8, 1.06);
    fin.position.set(s * 116, HULL_Y + 15, -72);
    fin.rotation.z = s * -0.2;
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(2.2, 14, 12), new THREE.MeshBasicMaterial({ color: s < 0 ? 0xef4444 : 0x4ade80 }));
    lamp.position.set(s * 121, HULL_Y + 5.4, -66);
    shipGroup.add(lamp);
    shipAnim.blink.push({ mesh: lamp, phase: s });
    const pod = addToonMesh(shipGroup, new THREE.CylinderGeometry(5, 5.8, 34, 18), 0xf8fafc, 1.07);
    pod.rotation.x = Math.PI / 2;
    pod.position.set(s * 70, HULL_Y + 1, -60);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(4.4, 18, 14), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    flame.rotation.x = -Math.PI / 2;
    flame.position.set(s * 70, HULL_Y + 1, -86);
    shipGroup.add(flame);
    shipAnim.flames.push(flame);
  });
  // Moteurs principaux à l'arrière
  [-18, 0, 18].forEach((ex) => {
    const eng = addToonMesh(shipGroup, new THREE.CylinderGeometry(7, 8.2, 14, 20), 0x1e1b4b, 1.07);
    eng.rotation.x = Math.PI / 2;
    eng.position.set(ex, HULL_Y, -102);
    const fl = new THREE.Mesh(new THREE.ConeGeometry(6.4, 30, 16), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
    fl.rotation.x = -Math.PI / 2;
    fl.position.set(ex, HULL_Y, -124);
    shipGroup.add(fl);
    shipAnim.flames.push(fl);
  });

  function animateShip(t) {
    shipAnim.blink.forEach((b) => {
      if (!b.base) b.base = b.mesh.material.color.clone();
      if (b.soft) {
        b.mesh.material.color.copy(b.base).multiplyScalar(0.6 + 0.4 * Math.sin(t * 2.2 + b.phase));
      } else {
        const on = Math.sin(t * 4 + b.phase) > 0.2;
        b.mesh.scale.setScalar(on ? 1.15 : 0.75);
      }
    });
    shipAnim.flames.forEach((f, i) => {
      f.scale.set(1, 0.85 + 0.25 * Math.sin(t * 13 + i), 1);
    });
    if (shipAnim.robot) {
      shipAnim.robot.rotation.z = Math.sin(t * 2.4) * 0.12;
      shipAnim.robot.position.y = -4.6 + Math.abs(Math.sin(t * 2.4)) * 0.5;
    }
  }

  // Mini-vaisseau cartoon détaillé (fusée rétro Looney Tunes avec ailes, hublot, nez violet et flamme)
  const fighterGroup = new THREE.Group();
  fighterGroup.visible = false;
  scene.add(fighterGroup);

  const rocketBody = addToonMesh(fighterGroup, new THREE.CylinderGeometry(1.85, 2.35, 10, 22), 0xffffff, 1.08);
  rocketBody.rotation.x = Math.PI * 0.5;
  rocketBody.position.set(0, 0, -0.5);

  // Bande violette sur le fuselage
  const stripe = addToonMesh(fighterGroup, new THREE.CylinderGeometry(2.12, 2.22, 1.8, 22), 0x8b5cf6, 1.05);
  stripe.rotation.x = Math.PI * 0.5;
  stripe.position.set(0, 0, -2.6);

  const rocketNose = addToonMesh(fighterGroup, new THREE.ConeGeometry(1.85, 4.8, 22), 0x8b5cf6, 1.09);
  rocketNose.rotation.x = Math.PI * 0.5;
  rocketNose.position.set(0, 0, 6.8);

  // Hublot jaune et cyan bien visible en vue du dessus
  const portholeRing = addToonMesh(fighterGroup, new THREE.TorusGeometry(1.15, 0.24, 12, 24), 0xfacc15, 1.12);
  portholeRing.rotation.x = Math.PI * 0.5;
  portholeRing.position.set(0, 1.75, 1.4);

  const portholeGlass = new THREE.Mesh(
    new THREE.SphereGeometry(1.05, 16, 12),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  );
  portholeGlass.scale.set(1, 0.45, 1);
  portholeGlass.position.set(0, 1.7, 1.4);
  fighterGroup.add(portholeGlass);

  // Ailes latérales jaune/cyan et dérive dorsale
  [-1, 1].forEach((side) => {
    const wing = addToonMesh(fighterGroup, new THREE.BoxGeometry(6.2, 0.35, 4.2), side < 0 ? 0x38bdf8 : 0xfacc15, 1.08);
    wing.position.set(side * 4.4, -0.1, -2.2);
    wing.rotation.y = -side * 0.25;
  });

  const dorsalFin = addToonMesh(fighterGroup, new THREE.BoxGeometry(0.35, 2.8, 3.4), 0x38bdf8, 1.08);
  dorsalFin.position.set(0, 2.2, -3.5);
  dorsalFin.rotation.x = -0.3;

  // Flamme arrière cartoon
  const flameMesh = new THREE.Mesh(
    new THREE.ConeGeometry(1.6, 5.2, 16),
    new THREE.MeshBasicMaterial({ color: 0xfacc15 })
  );
  flameMesh.rotation.x = -Math.PI * 0.5;
  flameMesh.position.set(0, 0, -7.6);
  fighterGroup.add(flameMesh);

  let immersionMode = 'bridge'; // 'bridge' | 'launching' | 'fighter'
  let launchTimer = 0;
  let paused = false;
  let cameraLocked = false;

  const shipState = {
    pos: new THREE.Vector3(0, 82, -390),
    vel: new THREE.Vector3(0, 0, 0),
    yaw: 0,
    pitchVis: 0,
    bank: 0
  };

  // Vue de départ : le tableau de bord (jauges, radar, manettes, gros bouton rouge) est bien visible
  const BRIDGE_PITCH_DEFAULT = -0.66;
  const BRIDGE_CAM_Y = 98.6; // point de vue plus haut : on domine le tableau de bord
  const bridgeLook = { yaw: 0, pitch: BRIDGE_PITCH_DEFAULT };
  // Orientation de vol du chasseur : cap (yaw) et inclinaison du nez (pitch)
  const flight = { yaw: 0, pitch: 0 };
  // Cap visé par la souris / le clavier : le vaisseau le rejoint en douceur
  const aim = { yaw: 0, pitch: 0 };
  const camLook = new THREE.Vector3();
  let camLookReady = false;
  // Pilote automatique : { planet, phase: 'travel' | 'docked', offset }
  let autopilot = null;
  const fighterCamLook = { yawOffset: 0, pitchOffset: 0 };

  let selectedGame = GAMES_CATALOG[0] || null;
  let lastThrusterSound = 0;

  const keys = new Set();
  const touchInput = { vertical: 0 };

  let modeSwitchBtn = null;
  if (hudControlsEl && !document.getElementById('btn-immersion-mode')) {
    modeSwitchBtn = createEl('button', {
      className: 'btn btn--primary btn--sm',
      text: 'Embarquer',
      attrs: { type: 'button', id: 'btn-immersion-mode' }
    });
    modeSwitchBtn.addEventListener('click', () => {
      if (immersionMode === 'bridge') {
        startFighterLaunch();
      } else {
        returnToBridge();
      }
    });
    hudControlsEl.insertBefore(modeSwitchBtn, hudControlsEl.firstChild);

    const btnUp = createEl('button', {
      className: 'btn btn--utility btn--sm',
      text: 'Espace (Haut)',
      attrs: { type: 'button' }
    });
    const btnDown = createEl('button', {
      className: 'btn btn--utility btn--sm',
      text: 'Bas',
      attrs: { type: 'button' }
    });

    const bindVertical = (btn, dir) => {
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        touchInput.vertical = dir;
      });
      const release = () => {
        touchInput.vertical = 0;
      };
      btn.addEventListener('pointerup', release);
      btn.addEventListener('pointerleave', release);
      btn.addEventListener('pointercancel', release);
    };

    bindVertical(btnUp, 1);
    bindVertical(btnDown, -1);
    hudControlsEl.appendChild(btnUp);
    hudControlsEl.appendChild(btnDown);
  }

  function setCameraLock(nextLocked) {
    cameraLocked = Boolean(nextLocked);
    if (lockBtn) {
      lockBtn.textContent = cameraLocked ? 'Lock : ON (R)' : 'Lock (R)';
      lockBtn.classList.toggle('btn--primary', cameraLocked);
      lockBtn.classList.toggle('btn--secondary', !cameraLocked);
    }
    if (reticleEl) {
      reticleEl.classList.toggle('is-locked', cameraLocked);
    }
    if (cameraLocked && document.pointerLockElement !== canvas && canvas.requestPointerLock) {
      try {
        canvas.requestPointerLock();
      } catch {
        // Fallback souris
      }
    } else if (!cameraLocked && document.pointerLockElement === canvas && document.exitPointerLock) {
      try {
        document.exitPointerLock();
      } catch {
        // Ignorer
      }
    }
  }

  function toggleCameraLock() {
    playUiTick();
    setCameraLock(!cameraLocked);
  }


  // ---------- Interface : destinations, étiquettes de planètes, carte d'arrivée ----------
  const stageEl = canvas.parentElement;

  const destPanel = createEl('div', { className: 'hud-destinations', attrs: { role: 'group', 'aria-label': 'Destinations des projets' } });
  destPanel.appendChild(createEl('span', { className: 'hud-destinations__title', text: 'Destinations' }));

  const arrivalCard = createEl('div', { className: 'hud-arrival', attrs: { hidden: true, role: 'status' } });
  const arrivalTitle = createEl('h3', { className: 'hud-arrival__title' });
  const arrivalText = createEl('p', { className: 'hud-arrival__text' });
  const arrivalInspect = createEl('button', { className: 'btn btn--primary btn--sm', text: 'Voir la fiche', attrs: { type: 'button' } });
  const arrivalLeave = createEl('button', { className: 'btn btn--secondary btn--sm', text: 'Repartir', attrs: { type: 'button' } });
  const arrivalProgLabel = createEl('span', { className: 'hud-progress__label' });
  const arrivalProgFill = createEl('div', { className: 'progress__fill' });
  const arrivalProg = createEl('div', { className: 'hud-progress', children: [arrivalProgLabel, createEl('div', { className: 'progress', children: [arrivalProgFill] })] });
  arrivalCard.append(arrivalTitle, arrivalText, arrivalProg, createEl('div', { className: 'hud-arrival__actions', children: [arrivalInspect, arrivalLeave] }));

  // Fiche d'information de la planète visée (visible depuis le cockpit comme depuis le chasseur)
  const infoPanel = createEl('aside', { className: 'hud-info', attrs: { 'aria-live': 'polite' } });
  const infoHint = createEl('p', { className: 'hud-info__hint', text: 'Visez une planète avec le viseur pour lire la fiche de son projet.' });
  const infoCode = createEl('span', { className: 'planet-label__code' });
  const infoStatus = createEl('span', { className: 'badge' });
  const infoTitle = createEl('h3', { className: 'hud-info__title' });
  const infoGenre = createEl('p', { className: 'hud-info__genre' });
  const infoTagline = createEl('p', { className: 'hud-info__text' });
  const infoStack = createEl('p', { className: 'hud-info__stack' });
  const infoProgLabel = createEl('span', { className: 'hud-progress__label' });
  const infoProgFill = createEl('div', { className: 'progress__fill' });
  const infoGo = createEl('button', { className: 'btn btn--primary btn--sm', text: 'Y aller', attrs: { type: 'button' } });
  const infoBody = createEl('div', { className: 'hud-info__body', children: [
    createEl('div', { className: 'hud-info__top', children: [infoCode, infoStatus] }),
    infoTitle, infoGenre, infoTagline, infoStack,
    createEl('div', { className: 'hud-progress', children: [infoProgLabel, createEl('div', { className: 'progress', children: [infoProgFill] })] }),
    infoGo
  ] });
  infoPanel.append(infoHint, infoBody);
  let infoPlanet = null;
  let infoKey = '';
  infoGo.addEventListener('click', () => { if (infoPlanet) { playUiTick(); travelTo(infoPlanet); } });
  const STATUS_CLASS = { 'Disponible': 'badge--green', 'En préparation': 'badge--pink', 'En pause': 'badge--violet', 'Archivé': 'badge--yellow' };

  function progressText(game) {
    const n = getDoneList(game).length;
    return `Avancement ${getProgress(game)} % · ${n}/${ROADMAP_PHASES.length} phases`;
  }

  function showInfo(planet) {
    infoPlanet = planet;
    infoHint.hidden = Boolean(planet);
    infoBody.hidden = !planet;
    if (!planet) { infoKey = ''; return; }
    const g = planet.game;
    const key = [g.id, g.title, g.status, g.genre, g.tagline, g.stack, getProgress(g)].join('|');
    if (key === infoKey) return;
    infoKey = key;
    infoCode.textContent = g.code || '';
    infoStatus.textContent = g.status || 'Projet';
    infoStatus.className = `badge ${STATUS_CLASS[g.status] || ''}`.trim();
    infoTitle.textContent = g.title;
    infoGenre.textContent = g.genre || '';
    infoTagline.textContent = g.tagline || '';
    infoStack.textContent = g.stack || '';
    infoProgLabel.textContent = progressText(g);
    infoProgFill.style.width = `${getProgress(g)}%`;
  }
  showInfo(null);

  const helpEl = createEl('p', {
    className: 'hud-help',
    text: 'Lock (R) : visée libre, nez haut/bas inclus · Z/S avancer · Q/D tourner · Espace/C monter/descendre · clic sur une planète : pilote auto'
  });

  const labelLayer = createEl('div', { className: 'planet-labels', attrs: { 'aria-hidden': 'false' } });
  const destButtons = new Map();
  const labelEls = new Map();

  arrivalInspect.addEventListener('click', () => {
    playUiTick();
    if (autopilot && typeof onInspectGame === 'function') onInspectGame(autopilot.planet.game);
  });
  arrivalLeave.addEventListener('click', () => { playUiTick(); cancelAutopilot(); });

  function travelTo(planet) {
    if (!planet) return;
    playUiTick();
    selectedGame = planet.game;
    autopilot = { planet, phase: 'travel', offset: null };
    if (immersionMode === 'bridge') startFighterLaunch();
    refreshTravelUi();
  }

  function cancelAutopilot() {
    if (!autopilot) return;
    autopilot = null;
    refreshTravelUi();
  }

  function refreshTravelUi() {
    arrivalCard.hidden = !(autopilot && autopilot.phase === 'docked');
    if (!arrivalCard.hidden) {
      arrivalTitle.textContent = autopilot.planet.game.title;
      arrivalText.textContent = `${autopilot.planet.game.code} · ${autopilot.planet.game.tagline || ''}`;
      arrivalProgLabel.textContent = progressText(autopilot.planet.game);
      arrivalProgFill.style.width = `${getProgress(autopilot.planet.game)}%`;
    }
    destButtons.forEach((btn, game) => {
      const active = Boolean(autopilot && autopilot.planet.game === game);
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
    labelEls.forEach((el, game) => {
      el.classList.toggle('is-target', Boolean(autopilot && autopilot.planet.game === game));
    });
    syncHud();
  }

  planets.forEach((p) => {
    const btn = createEl('button', {
      className: 'hud-destinations__btn',
      attrs: { type: 'button', 'aria-label': `Aller vers ${p.game.title}` },
      children: [
        createEl('span', { className: 'hud-destinations__dot' }),
        createEl('span', { className: 'hud-destinations__name', text: p.game.title })
      ]
    });
    btn.firstChild.style.background = '#' + p.mesh.material.color.getHexString();
    btn.addEventListener('click', () => travelTo(p));
    destPanel.appendChild(btn);
    destButtons.set(p.game, btn);

    const label = createEl('button', {
      className: 'planet-label',
      attrs: { type: 'button', 'aria-label': `Aller vers ${p.game.title}` },
      children: [
        createEl('span', { className: 'planet-label__code', text: p.game.code || '' }),
        createEl('span', { className: 'planet-label__name', text: p.game.title }),
        createEl('span', { className: 'planet-label__pct', text: `${getProgress(p.game)} %` }),
        createEl('span', { className: 'planet-label__arrow', attrs: { 'aria-hidden': 'true' } })
      ]
    });
    p.arrowEl = label.querySelector('.planet-label__arrow');
    p.pctEl = label.querySelector('.planet-label__pct');
    label.style.setProperty('--planet', '#' + p.mesh.material.color.getHexString());
    label.addEventListener('click', () => travelTo(p));
    labelLayer.appendChild(label);
    labelEls.set(p.game, label);
    p.labelEl = label;
  });

  if (stageEl) stageEl.append(labelLayer, destPanel, infoPanel, arrivalCard, helpEl);

  const _labelVec = new THREE.Vector3();
  const _infoDir = new THREE.Vector3();
  const _camFwd = new THREE.Vector3();
  function updateLabels() {
    if (!stageEl) return;
    const w = stageEl.clientWidth;
    const h = stageEl.clientHeight;
    const marginX = 120;
    const topMargin = 110;
    const bottomMargin = 150;
    let bestPlanet = null;
    let bestFacing = 0.2;
    camera.getWorldDirection(_camFwd);
    for (const p of planets) {
      _labelVec.copy(p.mesh.position);
      _labelVec.y += p.bodyRadius * 1.9 + 6;
      const dist = camera.position.distanceTo(_labelVec);
      _labelVec.project(camera);
      let sx = ((_labelVec.x + 1) / 2) * w;
      let sy = ((1 - _labelVec.y) / 2) * h;
      const behind = _labelVec.z > 1;
      if (behind) { sx = w - sx; sy = h - sy; }
      const inside = !behind && sx > marginX && sx < w - marginX && sy > topMargin && sy < h - bottomMargin;
      let arrow = '';
      if (!inside) {
        if (sx <= marginX) arrow = '◀';
        else if (sx >= w - marginX) arrow = '▶';
        else if (sy <= topMargin) arrow = '▲';
        else arrow = '▼';
        sx = Math.max(marginX, Math.min(w - marginX, sx));
        sy = Math.max(topMargin, Math.min(h - bottomMargin, sy));
      }
      p.labelEl.classList.toggle('is-offscreen', !inside);
      _infoDir.copy(p.mesh.position).sub(camera.position).normalize();
      const facing = _infoDir.dot(_camFwd);
      if (facing > bestFacing) { bestFacing = facing; bestPlanet = p; }
      if (p.arrowEl) p.arrowEl.textContent = inside ? '' : arrow;
      const scale = inside ? Math.max(0.75, Math.min(1.1, 330 / dist + 0.4)) : 0.9;
      p.labelEl.style.zIndex = String(Math.max(1, 1000 - Math.round(dist)));
      p.labelEl.style.transform = `translate(-50%, ${inside ? '-100%' : '-50%'}) translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px) scale(${scale.toFixed(2)})`;
    }
    const docked = autopilot && autopilot.phase === 'docked';
    infoPanel.hidden = Boolean(docked);
    if (docked) {
      arrivalProgLabel.textContent = progressText(autopilot.planet.game);
      arrivalProgFill.style.width = `${getProgress(autopilot.planet.game)}%`;
    } else {
      const target = bestPlanet || (autopilot ? autopilot.planet : null);
      showInfo(target);
      planets.forEach((p) => { if (p.pctEl) p.pctEl.textContent = `${getProgress(p.game)} %`; });
    }
  }

  const _apTarget = new THREE.Vector3();
  const _apDir = new THREE.Vector3();
  function wrapAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  // Pilote automatique : voyage puis mise en orbite stable autour de la planète
  function updateAutopilot(dt) {
    const p = autopilot.planet;
    const stopDist = p.bodyRadius * 3.2 + 26;
    _apDir.subVectors(p.mesh.position, shipState.pos);
    const dist = _apDir.length();

    if (autopilot.phase === 'travel') {
      _apDir.normalize();
      const desiredYaw = Math.atan2(_apDir.x, _apDir.z);
      const desiredPitch = Math.asin(Math.max(-1, Math.min(1, _apDir.y)));
      flight.yaw += wrapAngle(desiredYaw - flight.yaw) * Math.min(1, 6 * dt);
      flight.pitch += (desiredPitch - flight.pitch) * Math.min(1, 6 * dt);
      const speed = Math.min(190, Math.max(20, (dist - stopDist) * 1.4));
      shipState.vel.lerp(_apDir.multiplyScalar(speed), Math.min(1, 3 * dt));
      if (dist <= stopDist + 6) {
        autopilot.phase = 'docked';
        autopilot.offset = new THREE.Vector3().subVectors(shipState.pos, p.mesh.position);
        autopilot.offset.setLength(stopDist);
        shipState.vel.set(0, 0, 0);
        refreshTravelUi();
      }
      return true;
    }

    // Orbite : on suit la planète en mouvement et on la garde face au nez
    _apTarget.copy(p.mesh.position).add(autopilot.offset);
    shipState.pos.lerp(_apTarget, Math.min(1, 4 * dt));
    shipState.vel.set(0, 0, 0);
    _apDir.subVectors(p.mesh.position, shipState.pos).normalize();
    flight.yaw += wrapAngle(Math.atan2(_apDir.x, _apDir.z) - flight.yaw) * Math.min(1, 5 * dt);
    flight.pitch += (Math.asin(Math.max(-1, Math.min(1, _apDir.y))) - flight.pitch) * Math.min(1, 5 * dt);
    return true;
  }

  function startFighterLaunch() {
    if (immersionMode !== 'bridge') return;
    immersionMode = 'launching';
    launchTimer = 0;
    bridgeGroup.visible = false;
    fighterGroup.visible = true;
    playThrusterPulse(0.6);
    if (modeSwitchBtn) {
      modeSwitchBtn.textContent = 'Décollage...';
      modeSwitchBtn.disabled = true;
    }
    syncHud();
  }

  function returnToBridge() {
    cancelAutopilot();
    flight.yaw = 0;
    flight.pitch = 0;
    aim.yaw = 0;
    aim.pitch = 0;
    camLookReady = false;
    immersionMode = 'bridge';
    bridgeGroup.visible = true;
    fighterGroup.visible = false;
    shipState.pos.set(0, 82, -390);
    shipState.vel.set(0, 0, 0);
    shipState.yaw = 0;
    fighterCamLook.yawOffset = 0;
    fighterCamLook.pitchOffset = 0;
    playUiTick();
    if (modeSwitchBtn) {
      modeSwitchBtn.textContent = 'Embarquer';
      modeSwitchBtn.disabled = false;
    }
    syncHud();
  }

  function syncHud() {
    if (sectorEl) {
      if (immersionMode === 'bridge') {
        sectorEl.textContent = 'PASSERELLE AMIRALE';
      } else if (immersionMode === 'launching') {
        sectorEl.textContent = 'DÉCOLLAGE';
      } else if (autopilot && autopilot.phase === 'docked') {
        sectorEl.textContent = `EN ORBITE : ${autopilot.planet.game.title.toUpperCase()}`;
      } else if (autopilot) {
        sectorEl.textContent = `PILOTE AUTO → ${autopilot.planet.game.title.toUpperCase()}`;
      } else {
        sectorEl.textContent = 'FUSÉE EN ORBITE';
      }
    }
  }

  function resize() {
    const parent = canvas.parentElement || canvas;
    const rect = parent.getBoundingClientRect();
    const w = Math.max(320, rect.width || window.innerWidth);
    const h = Math.max(320, rect.height || (window.innerHeight - 64));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  const resizeObserver = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
  if (resizeObserver && canvas.parentElement) {
    resizeObserver.observe(canvas.parentElement);
  }

  const dummyMatrix = new THREE.Matrix4();
  const dummyPos = new THREE.Vector3();
  const dummyQuat = new THREE.Quaternion();
  const dummyScale = new THREE.Vector3(1, 1, 1);
  const _camForward = new THREE.Vector3();
  const _camRight = new THREE.Vector3();
  const _moveDir = new THREE.Vector3();

  function updateSimulation(dt, timeSec) {
    stationCore.rotation.y += 0.45 * dt;
    stationRing1.rotation.z += 0.3 * dt;
    stationRing2.rotation.x -= 0.22 * dt;
    radarSweep.rotation.y += 2.6 * dt;
    animateShip(timeSec);

    for (let i = 0; i < asteroidCount; i += 1) {
      const a = asteroidData[i];
      if (!paused) a.angle += a.speed * dt;
      dummyPos.set(Math.cos(a.angle) * a.radius, a.y, Math.sin(a.angle) * a.radius);
      dummyQuat.setFromEuler(new THREE.Euler(timeSec * a.rotSpeed, a.angle, 0));
      dummyMatrix.compose(dummyPos, dummyQuat, dummyScale);
      asteroidInstanced.setMatrixAt(i, dummyMatrix);
    }
    asteroidInstanced.instanceMatrix.needsUpdate = true;

    for (const p of planets) {
      if (!paused) p.angle += p.speed * dt;
      p.mesh.position.set(
        Math.cos(p.angle) * p.orbitRadius,
        Math.sin(p.angle * 1.4) * 14,
        Math.sin(p.angle) * p.orbitRadius
      );
      p.mesh.rotation.y += 0.45 * dt;
      p.moonPivot.rotation.y += 1.4 * dt;
    }

    if (immersionMode === 'bridge') {
      camera.position.set(0, BRIDGE_CAM_Y, -431.4);
      const lookTarget = new THREE.Vector3(
        Math.sin(bridgeLook.yaw) * 40,
        BRIDGE_CAM_Y + Math.sin(bridgeLook.pitch) * 40,
        -431.4 + Math.cos(bridgeLook.yaw) * 40
      );
      camera.lookAt(lookTarget);
      syncHud();
      return;
    }

    if (immersionMode === 'launching') {
      launchTimer += dt;
      const t = Math.min(1, launchTimer / 0.9);
      shipState.pos.set(0, 88 - t * 18, -415 + t * 85);
      shipState.yaw = 0;
      fighterGroup.position.copy(shipState.pos);
      fighterGroup.rotation.set(0, shipState.yaw, 0);

      // Caméra en hauteur au-dessus et en arrière : la fusée apparaît dans la moitié basse de l'écran
      camera.position.set(shipState.pos.x, shipState.pos.y + 34, shipState.pos.z - 46);
      camera.lookAt(shipState.pos.x, shipState.pos.y - 6, shipState.pos.z + 36);
      camLook.set(shipState.pos.x, shipState.pos.y - 6, shipState.pos.z + 36);
      camLookReady = true;

      if (t >= 1) {
        immersionMode = 'fighter';
        shipState.vel.set(0, 0, autopilot ? 40 : 75);
        flight.yaw = 0;
        flight.pitch = 0;
        aim.yaw = 0;
        aim.pitch = 0;
        if (modeSwitchBtn) {
          modeSwitchBtn.textContent = 'Vaisseau amiral';
          modeSwitchBtn.disabled = false;
        }
      }
      syncHud();
      return;
    }

    // ---- Pilotage simplifié : le nez du vaisseau va là où l'on vise ----
    let forwardInput = 0;
    let turnInput = 0;
    let verticalInput = touchInput.vertical;

    if (keys.has('KeyW') || keys.has('ArrowUp')) forwardInput += 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) forwardInput -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) turnInput -= 1;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) turnInput += 1;
    if (keys.has('Space')) verticalInput += 1;
    if (keys.has('KeyC') || keys.has('ShiftLeft') || keys.has('ShiftRight')) verticalInput -= 1;

    const manual = forwardInput !== 0 || turnInput !== 0 || verticalInput !== 0;
    if (manual && autopilot) cancelAutopilot();

    let hasThrust = false;
    if (autopilot) {
      updateAutopilot(dt);
      hasThrust = autopilot.phase === 'travel';
      aim.yaw = flight.yaw;
      aim.pitch = flight.pitch;
    } else {
      aim.yaw += turnInput * 1.5 * dt;
      // Le vaisseau rejoint le cap visé avec une courbe douce (pas de coups secs)
      const follow = 1 - Math.exp(-dt * 6);
      flight.yaw += wrapAngle(aim.yaw - flight.yaw) * follow;
      flight.pitch += (aim.pitch - flight.pitch) * follow;
      const cp = Math.cos(flight.pitch);
      _camForward.set(Math.sin(flight.yaw) * cp, Math.sin(flight.pitch), Math.cos(flight.yaw) * cp);
      _moveDir.set(0, 0, 0);
      _moveDir.addScaledVector(_camForward, forwardInput);
      _moveDir.y += verticalInput;
      hasThrust = _moveDir.lengthSq() > 0.0001;
      if (hasThrust) {
        _moveDir.normalize();
        shipState.vel.addScaledVector(_moveDir, 300 * dt);
        const now = performance.now();
        if (now - lastThrusterSound > 340) {
          lastThrusterSound = now;
          playThrusterPulse(0.2);
        }
      }
      shipState.vel.multiplyScalar(Math.pow(0.1, dt));
      shipState.pos.addScaledVector(shipState.vel, dt);
    }
    if (autopilot && autopilot.phase === 'travel') shipState.pos.addScaledVector(shipState.vel, dt);

    shipState.bank += (turnInput * 0.4 - shipState.bank) * 0.14;
    shipState.pitchVis += (verticalInput * 0.2 - shipState.pitchVis) * 0.14;

    fighterGroup.position.copy(shipState.pos);
    fighterGroup.rotation.order = 'YXZ';
    fighterGroup.rotation.y = flight.yaw;
    fighterGroup.rotation.x = -(flight.pitch + shipState.pitchVis);
    fighterGroup.rotation.z = shipState.bank;
    shipState.yaw = flight.yaw;

    flameMesh.scale.set(1, hasThrust ? 1.4 + Math.sin(timeSec * 36) * 0.3 : 0.7, 1);

    // Caméra de poursuite fluide : position et point visé sont lissés séparément
    const cosP = Math.cos(flight.pitch);
    _camForward.set(Math.sin(flight.yaw) * cosP, Math.sin(flight.pitch), Math.cos(flight.yaw) * cosP);
    const desiredCamPos = new THREE.Vector3()
      .copy(shipState.pos)
      .addScaledVector(_camForward, -54)
      .add(new THREE.Vector3(0, 20, 0));
    camera.position.lerp(desiredCamPos, 1 - Math.exp(-dt * 4.5));
    const desiredLook = new THREE.Vector3(
      shipState.pos.x + _camForward.x * 40,
      shipState.pos.y + _camForward.y * 40 - 2,
      shipState.pos.z + _camForward.z * 40
    );
    if (!camLookReady) { camLook.copy(desiredLook); camLookReady = true; }
    camLook.lerp(desiredLook, 1 - Math.exp(-dt * 7));
    camera.lookAt(camLook);

    syncHud();
  }

  let pointerDragging = false;
  let pointerMoved = false;
  let lastPointer = { x: 0, y: 0 };
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();

  function onPointerDown(e) {
    pointerDragging = true;
    pointerMoved = false;
    lastPointer = { x: e.clientX, y: e.clientY };
  }

  function onPointerMove(e) {
    const useDelta = cameraLocked && document.pointerLockElement === canvas;
    if (!cameraLocked && !pointerDragging) return;

    // Les deltas du pointeur verrouillé peuvent contenir des pics : on les borne
    const clampDelta = (v) => Math.max(-45, Math.min(45, v || 0));
    const dx = clampDelta(useDelta ? e.movementX : e.clientX - lastPointer.x);
    const dy = clampDelta(useDelta ? e.movementY : e.clientY - lastPointer.y);
    if (Math.hypot(dx, dy) > 4) pointerMoved = true;
    lastPointer = { x: e.clientX, y: e.clientY };

    if (immersionMode === 'bridge') {
      bridgeLook.yaw = wrapAngle(bridgeLook.yaw - dx * 0.004);
      bridgeLook.pitch = Math.max(-1.1, Math.min(0.55, bridgeLook.pitch - dy * 0.004));
    } else if (immersionMode === 'fighter') {
      if (pointerMoved && autopilot) cancelAutopilot();
      aim.yaw -= dx * 0.0024;
      aim.pitch = Math.max(-0.95, Math.min(0.95, aim.pitch - dy * 0.0024));
    }
  }

  function onPointerUp(e) {
    pointerDragging = false;
    if (e.target !== canvas) return;
    if (!pointerMoved) {
      const rect = canvas.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);

      if (immersionMode === 'bridge') {
        const hitLaunch = raycaster.intersectObject(launchButtonMesh, true);
        if (hitLaunch.length > 0) {
          startFighterLaunch();
          return;
        }
      }

      const hits = raycaster.intersectObjects(clickablePlanets, true);
      if (hits.length > 0) {
        let obj = hits[0].object;
        while (obj && !obj.userData.game) {
          obj = obj.parent;
        }
        if (obj && obj.userData.game) {
          const target = planets.find((pl) => pl.game === obj.userData.game);
          if (target) travelTo(target);
        }
      }
    }
  }

  function onKeyDown(e) {
    if (e.code === 'KeyR' && canvas.offsetParent !== null) {
      toggleCameraLock();
      return;
    }
    if (e.code === 'Enter' && immersionMode === 'bridge' && canvas.offsetParent !== null) {
      startFighterLaunch();
      return;
    }
    const typing = e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
    if (!typing && canvas.offsetParent !== null && ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    if (!typing && canvas.offsetParent !== null && ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'KeyC', 'ShiftLeft', 'ShiftRight'].includes(e.code)) {
      keys.add(e.code);
    }
  }

  function onKeyUp(e) {
    keys.delete(e.code);
  }

  function onPointerLockChange() {
    if (document.pointerLockElement !== canvas && cameraLocked) {
      setCameraLock(false);
    }
  }

  resize();
  syncHud();
  window.addEventListener('resize', resize);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  document.addEventListener('pointerlockchange', onPointerLockChange);

  let rafId = 0;
  let destroyed = false;
  let lastTime = performance.now();
  function loop(now) {
    if (destroyed) return;
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    updateSimulation(dt, now * 0.001);
    renderer.render(scene, camera);
    updateLabels();
    rafId = window.requestAnimationFrame(loop);
  }
  rafId = window.requestAnimationFrame(loop);

  return {
    resetCamera() {
      bridgeLook.yaw = 0;
      bridgeLook.pitch = BRIDGE_PITCH_DEFAULT;
      flight.pitch = 0;
      aim.pitch = 0;
      fighterCamLook.yawOffset = 0;
      fighterCamLook.pitchOffset = 0;
      shipState.pitchVis = 0;
      shipState.bank = 0;
      syncHud();
    },
    togglePause() {
      paused = !paused;
      return paused;
    },
    toggleCameraLock,
    getSelectedGame() {
      return selectedGame;
    },
    destroy() {
      destroyed = true;
      if (resizeObserver) resizeObserver.disconnect();
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      document.removeEventListener('pointerlockchange', onPointerLockChange);
      renderer.dispose();
    }
  };
}