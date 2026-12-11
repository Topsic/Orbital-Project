// js/scenes/space-universe.js
import * as THREE from '../../vendor/three/three.module.js';
import { createEl } from '../core/security.js';
import { playThrusterPulse, playUiTick } from '../core/audio.js';
import { GAMES_CATALOG } from '../data/games.js';
import { getProgress, getDoneList, ROADMAP_PHASES } from '../data/roadmap.js';
import { getKind, getStage, getPeriod, formatMonth, normalizeMonth } from '../data/project-meta.js';

const isProjectPublic = (game) => game?.status !== 'Indisponible' && game?.status !== 'Archivé';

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
  scene.fog = new THREE.FogExp2(0x07091a, 0.00024);

  const camera = new THREE.PerspectiveCamera(72, 16 / 9, 0.1, 6500);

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

  // Trou noir central : horizon sombre, disque d'accrétion turbulent et halo de lentille gravitationnelle.
  const stationGroup = new THREE.Group();
  scene.add(stationGroup);

  const stationCore = new THREE.Mesh(
    new THREE.SphereGeometry(68, 64, 48),
    new THREE.MeshBasicMaterial({ color: 0x010103 })
  );
  stationGroup.add(stationCore);

  const diskUniforms = { uTime: { value: 0 } };
  const diskMaterial = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: diskUniforms,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      precision highp float;
      varying vec2 vUv;
      uniform float uTime;
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        float a = atan(p.y, p.x);
        float edge = smoothstep(0.31, 0.43, r) * (1.0 - smoothstep(0.91, 1.0, r));
        float innerDelta = (r - 0.58) * 7.0;
        float outerDelta = (r - 0.76) * 5.0;
        float innerBand = exp(-innerDelta * innerDelta);
        float outerBand = exp(-outerDelta * outerDelta);
        float turbulence = 0.5 + 0.5 * sin(a * 13.0 - r * 42.0 + uTime * 1.15 + sin(a * 5.0 + uTime * 0.32) * 1.7);
        float streaks = 0.5 + 0.5 * sin(a * 31.0 - r * 76.0 + uTime * 0.72);
        float brightness = clamp(0.26 + innerBand * (0.65 + turbulence * 0.65) + outerBand * (0.22 + streaks * 0.38), 0.0, 1.0);
        vec3 hot = mix(vec3(0.42, 0.57, 0.78), vec3(1.0, 0.88, 0.68), clamp(innerBand * 1.35 + turbulence * 0.22, 0.0, 1.0));
        vec3 color = mix(hot, vec3(0.68, 0.76, 0.88), outerBand * 0.58);
        float alpha = edge * brightness * (0.28 + turbulence * 0.52);
        gl_FragColor = vec4(color * (0.72 + brightness * 1.25), alpha);
      }
    `
  });
  const stationRing1 = new THREE.Mesh(new THREE.PlaneGeometry(250, 250, 1, 1), diskMaterial);
  stationRing1.rotation.x = -Math.PI * 0.5;
  stationGroup.add(stationRing1);

  // Anneaux fins dans le plan vertical : ils évoquent la lumière déformée autour de l'horizon.
  const stationRing2 = new THREE.Mesh(
    new THREE.TorusGeometry(76, 2.2, 16, 144),
    new THREE.MeshBasicMaterial({ color: 0xe5f3ff, transparent: true, opacity: 0.74, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
  );
  stationRing2.rotation.x = 0.08;
  stationGroup.add(stationRing2);
  const stationRing3 = new THREE.Mesh(
    new THREE.TorusGeometry(85, 1.15, 12, 144),
    new THREE.MeshBasicMaterial({ color: 0xffd8a6, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
  );
  stationRing3.rotation.x = -0.12;
  stationRing3.rotation.y = 0.1;
  stationGroup.add(stationRing3);

  // Planètes cartoon : chaque projet est une planète qui GRANDIT avec son avancement
  // (nuage de poussière → astéroïde → jeune planète → atmosphère → anneaux → monde habité).
  // Sa couleur suit le type de projet ; la couleur choisie dans le Coffre teinte l'atmosphère et les anneaux.
  // Les projets d'un même type forment une CONSTELLATION (même secteur de la galaxie, reliés en pointillés)
  // et les idées du « futur » flottent en NÉBULEUSES colorées en bordure de galaxie.
  const STAGE_SIZE = { poussiere: 7, asteroide: 9, jeune: 12, atmosphere: 15, anneaux: 17, monde: 19 };
  const toHex = (css, fallback) => (/^#[0-9a-f]{6}$/i.test(css || '') ? parseInt(css.slice(1), 16) : fallback);
  const clickablePlanets = [];

  // Texture douce et ronde pour les nébuleuses (dessinée une fois).
  const puffTexture = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(32, 32, 2, 32, 32, 32);
    grd.addColorStop(0, 'rgba(255,255,255,1)');
    grd.addColorStop(0.5, 'rgba(255,255,255,.45)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  })();

  function buildPlanetMesh(game, stage, bodyRadius, isNebula) {
    const kindColor = toHex(getKind(game).color, 0x8b5cf6);
    const accent = toHex(game.orbitColor, 0xfacc15);
    const rockMat = new THREE.MeshToonMaterial({ color: 0x64748b, gradientMap });
    let mesh;
    if (stage.key === 'poussiere') {
      mesh = addToonMesh(scene, new THREE.IcosahedronGeometry(bodyRadius * 0.55, 0), 0x94a3b8, 1.12);
      for (let i = 0; i < 7; i += 1) {
        const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.2 + (i % 3) * 0.6, 0), rockMat);
        const a2 = (i / 7) * Math.PI * 2;
        rock.position.set(Math.cos(a2) * bodyRadius * 1.3, ((i % 3) - 1) * 2.5, Math.sin(a2) * bodyRadius * 1.3);
        mesh.add(rock);
      }
    } else if (stage.key === 'asteroide') {
      mesh = addToonMesh(scene, new THREE.DodecahedronGeometry(bodyRadius, 1), 0x8b7d6b, 1.08);
      mesh.scale.set(1.15, 0.85, 1);
    } else {
      mesh = addToonMesh(scene, new THREE.SphereGeometry(bodyRadius, 24, 20), kindColor, 1.08);
    }
    mesh.userData.baseScale = mesh.scale.clone();

    if (isNebula) {
      // Nébuleuse : nuages colorés aux teintes du type, qui respirent doucement.
      const nebula = new THREE.Group();
      const tints = [kindColor, accent, 0xec4899, 0x38bdf8];
      for (let i = 0; i < 14; i += 1) {
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTexture, color: tints[i % tints.length], transparent: true, opacity: 0.32, depthWrite: false, blending: THREE.AdditiveBlending }));
        const r = 14 + (i % 4) * 7;
        const th = (i / 14) * Math.PI * 2;
        sp.position.set(Math.cos(th) * r, ((i % 5) - 2) * 4, Math.sin(th) * r * 0.7);
        sp.scale.setScalar(26 + (i % 3) * 12);
        nebula.add(sp);
      }
      mesh.add(nebula);
      mesh.userData.nebula = nebula;
    }

    if (stage.index >= 1) {
      const craterMat = new THREE.MeshToonMaterial({ color: 0x0f172a, gradientMap });
      const c1 = new THREE.Mesh(new THREE.SphereGeometry(bodyRadius * 0.24, 12, 10), craterMat);
      c1.scale.set(1, 0.25, 1);
      c1.position.set(bodyRadius * 0.45, bodyRadius * 0.72, bodyRadius * 0.35);
      mesh.add(c1);
      const c2 = new THREE.Mesh(new THREE.SphereGeometry(bodyRadius * 0.18, 12, 10), craterMat);
      c2.scale.set(1, 0.25, 1);
      c2.position.set(-bodyRadius * 0.55, bodyRadius * 0.58, -bodyRadius * 0.25);
      mesh.add(c2);
    }
    if (stage.index >= 3) {
      mesh.add(new THREE.Mesh(
        new THREE.SphereGeometry(bodyRadius * 1.22, 24, 20),
        new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.18, depthWrite: false })
      ));
    }
    if (stage.index >= 4) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(bodyRadius * 1.65, 1.4, 10, 48), new THREE.MeshBasicMaterial({ color: accent }));
      ring.rotation.x = Math.PI * 0.42;
      ring.rotation.y = 0.25;
      mesh.add(ring);
    }
    const moonPivot = new THREE.Group();
    mesh.add(moonPivot);
    if (stage.index >= 3) {
      const moon = addToonMesh(moonPivot, new THREE.SphereGeometry(bodyRadius * 0.28, 14, 12), 0xfacc15, 1.1);
      moon.position.set(bodyRadius * 2.1, 4, 0);
    }
    if (stage.index >= 5) {
      const moon2 = addToonMesh(moonPivot, new THREE.SphereGeometry(bodyRadius * 0.2, 12, 10), 0xf4f1ea, 1.1);
      moon2.position.set(-bodyRadius * 2.4, -3, bodyRadius * 0.6);
      const lightMat = new THREE.MeshBasicMaterial({ color: 0xfde68a });
      for (let i = 0; i < 9; i += 1) {
        const dot = new THREE.Mesh(new THREE.SphereGeometry(0.7, 6, 6), lightMat);
        const th = (i / 9) * Math.PI * 2;
        const ph = 0.6 + (i % 3) * 0.55;
        dot.position.set(Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th)).multiplyScalar(bodyRadius * 1.01);
        mesh.add(dot);
      }
    }
    mesh.userData.game = game;
    mesh.userData.stage = stage.key;
    return { mesh, moonPivot };
  }

  // --- Disposition en constellations : un secteur angulaire par type de projet ---
  const kindOrder = [];
  GAMES_CATALOG.forEach((g) => { const k = getKind(g).id; if (!kindOrder.includes(k)) kindOrder.push(k); });
  const kindSlots = new Map(kindOrder.map((k) => [k, 0]));
  const SECTOR = (Math.PI * 2) / Math.max(1, kindOrder.length);

  const planets = GAMES_CATALOG.map((game, idx) => {
    const isPublic = isProjectPublic(game);
    const kind = getKind(game);
    const slot = kindSlots.get(kind.id);
    kindSlots.set(kind.id, slot + 1);
    const isNebula = getPeriod(game) === 'futur';
    const orbitRadius = (isNebula ? 620 : 190) + slot * 78 + (kindOrder.indexOf(kind.id) % 2) * 30;
    const stage = getStage(game);
    const bodyRadius = STAGE_SIZE[stage.key] + (idx % 2);
    const kindColor = toHex(kind.color, 0x8b5cf6);

    const orbitGeo = new THREE.RingGeometry(orbitRadius - 0.8, orbitRadius + 0.8, 96);
    orbitGeo.rotateX(-Math.PI * 0.5);
    const orbitMesh = new THREE.Mesh(orbitGeo, new THREE.MeshBasicMaterial({ color: kindColor, side: THREE.DoubleSide, transparent: true, opacity: isNebula ? 0.12 : 0.26 }));
    scene.add(orbitMesh);
    orbitMesh.visible = isPublic;

    const { mesh, moonPivot } = buildPlanetMesh(game, stage, bodyRadius, isNebula);
    mesh.visible = isPublic;
    clickablePlanets.push(mesh);

    return {
      game,
      kindId: kind.id,
      kindLabel: `${kind.icon} ${kind.label}`,
      kindColor,
      mesh,
      orbitMesh,
      moonPivot,
      orbitRadius,
      bodyRadius,
      stage,
      isNebula,
      // Même secteur et même vitesse pour tout un type : la constellation reste groupée.
      angle: kindOrder.indexOf(kind.id) * SECTOR + slot * 0.32 + (isNebula ? 0.15 : 0),
      speed: isNebula ? 0.012 : 0.035,
      growFx: null,
      timeScale: 1
    };
  });

  // Lignes pointillées entre les planètes d'une même constellation
  const constellationLines = kindOrder.map((kindId) => {
    const members = planets.filter((p) => p.kindId === kindId && !p.isNebula);
    if (members.length < 2) return null;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(members.length * 3), 3));
    const line = new THREE.Line(geo, new THREE.LineDashedMaterial({ color: members[0].kindColor, dashSize: 10, gapSize: 8, transparent: true, opacity: 0.75 }));
    scene.add(line);
    return { line, members };
  }).filter(Boolean);

  // Étincelles cartoon (croissance d'une planète, étoile ramassée…)
  const sparkBursts = [];
  const sparkGeo = new THREE.OctahedronGeometry(1.4, 0);
  function sparkBurst(position, color = 0xfacc15, count = 18) {
    const group = new THREE.Group();
    group.position.copy(position);
    const parts = [];
    for (let i = 0; i < count; i += 1) {
      const m = new THREE.Mesh(sparkGeo, new THREE.MeshBasicMaterial({ color: i % 3 === 0 ? 0xffffff : color, transparent: true }));
      const dir = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.3, Math.random() - 0.5).normalize();
      parts.push({ m, vel: dir.multiplyScalar(30 + Math.random() * 40) });
      group.add(m);
    }
    scene.add(group);
    sparkBursts.push({ group, parts, life: 0 });
  }
  function updateSparks(dt) {
    for (let i = sparkBursts.length - 1; i >= 0; i -= 1) {
      const b = sparkBursts[i];
      b.life += dt;
      b.parts.forEach(({ m, vel }) => {
        m.position.addScaledVector(vel, dt);
        vel.multiplyScalar(0.92);
        m.rotation.x += dt * 6;
        m.material.opacity = Math.max(0, 1 - b.life / 1.2);
      });
      if (b.life > 1.2) { scene.remove(b.group); sparkBursts.splice(i, 1); }
    }
  }

  // Effet « boing » : rebond élastique quand une planète change de stade.
  function elastic(t) {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    return Math.pow(2, -10 * t) * Math.sin((t - 0.075) * (2 * Math.PI) / 0.3) + 1;
  }
  function regrowPlanet(p) {
    const newStage = getStage(p.game);
    if (newStage.key === p.stage.key) return false;
    const grew = newStage.index > p.stage.index;
    const old = p.mesh;
    const idxInList = planets.indexOf(p);
    p.stage = newStage;
    p.bodyRadius = STAGE_SIZE[newStage.key] + (idxInList % 2);
    const built = buildPlanetMesh(p.game, newStage, p.bodyRadius, p.isNebula);
    built.mesh.position.copy(old.position);
    built.mesh.visible = old.visible;
    scene.remove(old);
    const ci = clickablePlanets.indexOf(old);
    if (ci >= 0) clickablePlanets[ci] = built.mesh;
    p.mesh = built.mesh;
    p.moonPivot = built.moonPivot;
    p.growFx = { t: 0, from: grew ? 0.45 : 1.4 };
    sparkBurst(p.mesh.position, p.kindColor, grew ? 26 : 10);
    if (p.labelEl) p.labelEl.style.setProperty('--planet', '#' + (p.mesh.material.color?.getHexString?.() || 'ffffff'));
    playThrusterPulse(0.35);
    return true;
  }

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

  // Le vaisseau amiral est ancré en périphérie du système, loin des orbites.
  const FLAGSHIP_ORIGIN = new THREE.Vector3(0, 95, -2450);

  // Passerelle du vaisseau amiral : intérieur agrandi pour laisser respirer le cockpit.
  const bridgeGroup = new THREE.Group();
  bridgeGroup.position.copy(FLAGSHIP_ORIGIN);
  bridgeGroup.scale.setScalar(1.6);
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
  [-8.4, -6.4, 6.4, 8.4].forEach((gx, i) => {
    const dial = addToonMesh(bridgeGroup, new THREE.CylinderGeometry(0.88, 0.95, 0.32, 28), i % 2 === 0 ? 0x38bdf8 : 0xfacc15, 1.1);
    dial.rotation.x = Math.PI * 0.5 + 0.24;
    dial.position.set(gx, -2.15, 3.6);
    const bezel = addToonMesh(bridgeGroup, new THREE.TorusGeometry(1.02, 0.12, 10, 28), 0xf8fafc, 1.04);
    bezel.rotation.x = Math.PI * 0.5 + 0.24;
    bezel.position.set(gx, -2.15, 3.82);
  });

  // Radar circulaire central cartoon
  const radarBase = addToonMesh(bridgeGroup, new THREE.CylinderGeometry(1.55, 1.65, 0.32, 36), 0x0f172a, 1.08);
  radarBase.rotation.x = Math.PI * 0.5 + 0.24;
  radarBase.position.set(-3.2, -2.05, 3.8);
  const radarBezel = addToonMesh(bridgeGroup, new THREE.TorusGeometry(1.78, 0.16, 12, 36), 0x38bdf8, 1.04);
  radarBezel.rotation.x = Math.PI * 0.5 + 0.24;
  radarBezel.position.set(-3.2, -2.05, 4.02);

  const radarSweep = new THREE.Mesh(
    new THREE.BoxGeometry(1.35, 0.08, 0.18),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  );
  radarSweep.position.set(-3.2, -1.92, 3.85);
  bridgeGroup.add(radarSweep);

  // Manettes de poussée cartoon
  [-2.6, 2.6].forEach((tx, idx) => {
    const leverBase = addToonMesh(bridgeGroup, new THREE.BoxGeometry(0.65, 0.3, 1.05), 0x334155, 1.08);
    leverBase.position.set(tx * 0.58, -2.25, 2.5);

    const leverStick = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 0.85, 10),
      new THREE.MeshBasicMaterial({ color: 0xf8fafc })
    );
    leverStick.position.set(tx * 0.58, -1.85, 2.5);
    leverStick.rotation.x = 0.25;
    bridgeGroup.add(leverStick);

    const leverKnob = addToonMesh(bridgeGroup, new THREE.SphereGeometry(0.24, 14, 12), idx === 0 ? 0x38bdf8 : 0xa855f7, 1.12);
    leverKnob.scale.setScalar(1.8);
    leverKnob.position.set(tx * 0.58, -1.45, 2.6);
  });

  // Commande de lancement facettée, tournée vers le pilote et cerclée d'un anneau lumineux.
  const launchButtonMesh = addToonMesh(bridgeGroup, new THREE.CylinderGeometry(1.05, 1.25, 0.55, 32), 0xef4444, 1.1);
  launchButtonMesh.rotation.x = -Math.PI * 0.5;
  launchButtonMesh.position.set(3.2, -1.9, 4.0);
  const launchButtonBezel = new THREE.Mesh(
    new THREE.TorusGeometry(1.38, 0.18, 14, 36),
    new THREE.MeshToonMaterial({ color: 0xfacc15, gradientMap, side: THREE.DoubleSide })
  );
  launchButtonBezel.position.set(3.2, -1.9, 4.34);
  bridgeGroup.add(launchButtonBezel);
  [-9.5, 9.5].forEach((x, i) => {
    const button = addToonMesh(bridgeGroup, new THREE.CylinderGeometry(0.5, 0.62, 0.35, 24), i ? 0x22c55e : 0x38bdf8, 1.08);
    button.rotation.x = -Math.PI * 0.5;
    button.position.set(x, -4.1, 4.05);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.1, 10, 24), new THREE.MeshToonMaterial({ color: 0xf8fafc, gradientMap, side: THREE.DoubleSide }));
    ring.position.set(x, -4.1, 4.27);
    bridgeGroup.add(ring);
  });

  // Montants de la verrière panoramique
  [-11.2, 11.2].forEach((px) => {
    const pillar = addToonMesh(bridgeGroup, new THREE.BoxGeometry(0.45, 11.5, 0.85), 0x0f172a, 1.04);
    pillar.position.set(px, 1.2, 6.5);
    pillar.rotation.z = px < 0 ? 0.16 : -0.16;
  });

  const topBeam = addToonMesh(bridgeGroup, new THREE.BoxGeometry(22, 0.65, 1.1), 0x0f172a, 1.04);
  topBeam.position.set(0, 5.5, 6.5);

  // ---------------------------------------------------------------
  // Grand vaisseau amiral : cabine panoramique (intérieur) + coque géante (extérieur)
  // Repère local : x droite, y haut, z vers l'avant ; origine = FLAGSHIP_ORIGIN
  // ---------------------------------------------------------------
  const shipGroup = new THREE.Group();
  shipGroup.position.copy(bridgeGroup.position);
  shipGroup.scale.setScalar(2.0);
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
  solid(bridgeGroup, 3.2, 16, 0.8, -11.2, 1, 6.9, WALL, { double: true });
  solid(bridgeGroup, 3.2, 16, 0.8, 11.2, 1, 6.9, WALL, { double: true });
  solid(bridgeGroup, 22, 2.4, 0.8, 0, 7.6, 6.9, WALL, { double: true });
  solid(bridgeGroup, 22, 2.2, 0.8, 0, -5.6, 6.9, WALL_LIGHT, { double: true });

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

  // --- Nouveau vaisseau amiral : croiseur long-courrier, ailes delta et moteurs en grappe ---
  const HULL_Y = -38;

  // Passerelle extérieure séparée du cockpit intérieur : on la masque depuis la vue du pilote.
  const bridgeExterior = new THREE.Group();
  bridgeExterior.visible = false;
  shipGroup.add(bridgeExterior);

  // Passerelle bombée au lieu de l'ancienne tour cubique.
  const bridgeDome = addToonMesh(bridgeExterior, new THREE.SphereGeometry(1, 32, 24), 0x3730a3, 1.035);
  bridgeDome.scale.set(21, 13.5, 24);
  bridgeDome.position.set(0, 1.2, -4.5);
  const bridgeRoof = addToonMesh(bridgeExterior, new THREE.SphereGeometry(1, 24, 16), 0x8b5cf6, 1.04);
  bridgeRoof.scale.set(15, 3.2, 15);
  bridgeRoof.position.set(0, 11.3, -4.5);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(19, 10.5), new THREE.MeshBasicMaterial({ color: 0x7dd3fc, side: THREE.DoubleSide }));
  glass.position.set(0, 1.4, 18.7);
  bridgeExterior.add(glass);
  // Cadre lumineux et bandeau de navigation autour du cockpit.
  solid(bridgeExterior, 21, 1.5, 1.5, 0, 7.2, 19, 0xfacc15);
  solid(bridgeExterior, 21, 1.2, 1.5, 0, -4.4, 19, 0xec4899);
  [-10, 10].forEach((x, i) => solid(bridgeExterior, 1.3, 12, 1.5, x, 1.4, 19, i ? 0x38bdf8 : 0x8b5cf6));
  solid(bridgeExterior, 26, 1.3, 17, 0, 13.9, -7, 0x0f172a);
  // Deux antennes souples et feux de position visibles à grande distance.
  [-12, 12].forEach((x, i) => {
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.55, 14, 10), new THREE.MeshToonMaterial({ color: 0xf8fafc, gradientMap }));
    mast.position.set(x, 20, -11);
    bridgeExterior.add(mast);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(1.7, 14, 12), new THREE.MeshBasicMaterial({ color: i ? 0x38bdf8 : 0xef4444 }));
    bulb.position.set(x, 27, -11);
    bridgeExterior.add(bulb);
    shipAnim.blink.push({ mesh: bulb, phase: i * 2.1 });
  });

  // Fuselage arrondi, en deux couches, avec une longue ligne de coque claire.
  const belly = addToonMesh(shipGroup, new THREE.CapsuleGeometry(36, 190, 8, 24), 0x312e81, 1.015);
  belly.rotation.x = Math.PI * 0.5;
  belly.scale.set(1.72, 1.34, 0.92);
  belly.position.set(0, HULL_Y - 6, -12);
  const hull = addToonMesh(shipGroup, new THREE.CapsuleGeometry(30, 205, 8, 24), 0xe2e8f0, 1.035);
  hull.rotation.x = Math.PI * 0.5;
  hull.scale.set(1.52, 1.4, 1.02);
  hull.position.set(0, HULL_Y + 1, -12);

  // Proue carénée, longue et lumineuse — plus de gros nez sphérique ni de canons.
  const nose = addToonMesh(shipGroup, new THREE.ConeGeometry(25, 88, 24), 0xf8fafc, 1.045);
  nose.rotation.x = Math.PI * 0.5;
  nose.position.set(0, HULL_Y + 1, 188);
  const noseTip = addToonMesh(shipGroup, new THREE.SphereGeometry(8, 16, 12), 0x38bdf8, 1.12);
  noseTip.position.set(0, HULL_Y + 1, 231);
  const keel = addToonMesh(shipGroup, new THREE.BoxGeometry(13, 2.2, 270), 0xfacc15, 1.03);
  keel.position.set(0, HULL_Y + 33, -15);
  const trimL = solid(shipGroup, 2.4, 1.1, 210, -12, HULL_Y + 31.5, -16, 0x38bdf8);
  const trimR = solid(shipGroup, 2.4, 1.1, 210, 12, HULL_Y + 31.5, -16, 0xec4899);

  // Grandes ailes delta sculptées : une violette, une framboise, avec liseré contrasté.
  function buildWing(side, color) {
    const shape = new THREE.Shape();
    shape.moveTo(24, 72);
    shape.lineTo(132, 24);
    shape.lineTo(194, -82);
    shape.lineTo(126, -52);
    shape.lineTo(48, -14);
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 5, bevelEnabled: true, bevelSegments: 2, steps: 1, bevelSize: 1.7, bevelThickness: 1.4 });
    const mesh = new THREE.Mesh(geo, new THREE.MeshToonMaterial({ color, gradientMap, side: THREE.DoubleSide }));
    mesh.rotation.x = Math.PI * 0.5;
    mesh.scale.x = side;
    mesh.position.set(0, HULL_Y + 19, 0);
    shipGroup.add(mesh);
    const stripe = solid(shipGroup, 108, 1.2, 5, side * 99, HULL_Y + 20, -20, 0xfacc15);
    stripe.rotation.y = side * -0.22;
    const fin = addToonMesh(shipGroup, new THREE.BoxGeometry(5, 28, 30), side < 0 ? 0xec4899 : 0x38bdf8, 1.07);
    fin.position.set(side * 162, HULL_Y + 29, -52);
    fin.rotation.z = side * -0.16;
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(3.8, 16, 12), new THREE.MeshBasicMaterial({ color: side < 0 ? 0xef4444 : 0x4ade80 }));
    lamp.position.set(side * 186, HULL_Y + 21, -76);
    shipGroup.add(lamp);
    shipAnim.blink.push({ mesh: lamp, phase: side * 1.8 });
  }
  buildWing(-1, 0xec4899);
  buildWing(1, 0x8b5cf6);

  // Nacelles latérales carénées et quatre tuyères animées, pour une vraie silhouette de croiseur.
  [-1, 1].forEach((side) => {
    const pod = addToonMesh(shipGroup, new THREE.CapsuleGeometry(10, 148, 6, 18), 0x334155, 1.08);
    pod.rotation.x = Math.PI * 0.5;
    pod.scale.set(1.25, 1.1, 1.15);
    pod.position.set(side * 76, HULL_Y - 8, -43);
    const podStripe = solid(shipGroup, 2.4, 2.4, 116, side * 76, HULL_Y + 3.5, -36, side < 0 ? 0xec4899 : 0x38bdf8);
    podStripe.rotation.y = side * 0.08;
    for (let engine = 0; engine < 2; engine += 1) {
      const x = side * (68 + engine * 18);
      const rim = addToonMesh(shipGroup, new THREE.TorusGeometry(9, 2.3, 10, 22), engine ? 0xfacc15 : 0x7dd3fc, 1.04);
      rim.position.set(x, HULL_Y - 8, -126);
      rim.rotation.x = Math.PI * 0.5;
      const core = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 8.4, 5, 16), new THREE.MeshBasicMaterial({ color: 0x0f172a }));
      core.rotation.x = Math.PI * 0.5;
      core.position.set(x, HULL_Y - 8, -126);
      shipGroup.add(core);
      const flame = new THREE.Mesh(new THREE.ConeGeometry(7.2, 36, 16), new THREE.MeshBasicMaterial({ color: engine ? 0xfacc15 : 0x38bdf8 }));
      flame.rotation.x = -Math.PI * 0.5;
      flame.position.set(x, HULL_Y - 8, -149);
      shipGroup.add(flame);
      shipAnim.flames.push(flame);
    }
    // Rangée de hublots de service le long du flanc.
    for (let i = 0; i < 8; i += 1) {
      const porthole = new THREE.Mesh(new THREE.SphereGeometry(1.55, 12, 10), new THREE.MeshBasicMaterial({ color: i % 3 === 0 ? 0xfacc15 : 0x7dd3fc }));
      porthole.position.set(side * 49, HULL_Y + 7, -78 + i * 20);
      shipGroup.add(porthole);
      shipAnim.blink.push({ mesh: porthole, phase: i * 0.6 + side, soft: true });
    }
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
    pos: new THREE.Vector3(FLAGSHIP_ORIGIN.x, 82, FLAGSHIP_ORIGIN.z + 40),
    vel: new THREE.Vector3(0, 0, 0),
    yaw: 0,
    pitchVis: 0,
    bank: 0
  };

  // Vue de départ : le tableau de bord (jauges, radar, manettes, gros bouton rouge) est bien visible
  const BRIDGE_PITCH_DEFAULT = 0;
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

  let selectedGame = GAMES_CATALOG.find(isProjectPublic) || null;
  let lastThrusterSound = 0;

  const keys = new Set();
  const touchInput = { vertical: 0, forward: 0, turn: 0 };

  let modeSwitchBtn = null;
  const verticalControlButtons = [];
  if (hudControlsEl) {
    // Nettoie les anciens contrôles si l'univers est reconstruit à chaud.
    ['btn-immersion-mode', 'btn-ship-up', 'btn-ship-down'].forEach((id) => document.getElementById(id)?.remove());
    modeSwitchBtn = createEl('button', {
      className: 'btn btn--primary btn--sm',
      text: 'Embarquer',
      attrs: { type: 'button', id: 'btn-immersion-mode' }
    });
    modeSwitchBtn.addEventListener('click', () => {
      if (immersionMode === 'bridge') startFighterLaunch();
      else if (immersionMode === 'fighter') returnToBridge();
    });
    hudControlsEl.insertBefore(modeSwitchBtn, hudControlsEl.firstChild);

    const btnUp = createEl('button', {
      className: 'btn btn--utility btn--sm',
      text: '▲ Monter',
      attrs: { type: 'button', id: 'btn-ship-up', 'aria-label': 'Monter le mini-vaisseau' }
    });
    const btnDown = createEl('button', {
      className: 'btn btn--utility btn--sm',
      text: '▼ Descendre',
      attrs: { type: 'button', id: 'btn-ship-down', 'aria-label': 'Descendre le mini-vaisseau' }
    });

    const bindVertical = (btn, dir) => {
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        touchInput.vertical = dir;
      });
      const release = () => { touchInput.vertical = 0; };
      btn.addEventListener('pointerup', release);
      btn.addEventListener('pointerleave', release);
      btn.addEventListener('pointercancel', release);
    };
    bindVertical(btnUp, 1);
    bindVertical(btnDown, -1);
    hudControlsEl.append(btnUp, btnDown);
    verticalControlButtons.push(btnUp, btnDown);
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

  let destinationsOpen = false;
  const destinationToggle = createEl('button', {
    className: 'hud-destinations-toggle',
    text: '›',
    attrs: {
      type: 'button',
      'aria-label': 'Afficher les destinations',
      'aria-expanded': 'false',
      title: 'Afficher les destinations'
    }
  });
  const destPanel = createEl('div', { className: 'hud-destinations', attrs: { role: 'group', 'aria-label': 'Destinations des projets', hidden: true } });
  destPanel.appendChild(createEl('span', { className: 'hud-destinations__title', text: 'Destinations' }));
  destinationToggle.addEventListener('click', () => {
    destinationsOpen = !destinationsOpen;
    destPanel.hidden = !destinationsOpen;
    destinationToggle.textContent = destinationsOpen ? '‹' : '›';
    destinationToggle.setAttribute('aria-expanded', String(destinationsOpen));
    const label = destinationsOpen ? 'Masquer les destinations' : 'Afficher les destinations';
    destinationToggle.setAttribute('aria-label', label);
    destinationToggle.title = label;
  });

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
  const STATUS_CLASS = { 'Disponible': 'badge--green', 'En préparation': 'badge--pink', 'En pause': 'badge--violet', 'Indisponible': 'badge--yellow', 'Archivé': 'badge--yellow' };

  function progressText(game) {
    const n = getDoneList(game).length;
    return `${getStage(game).label} · ${getProgress(game)} % · ${n}/${ROADMAP_PHASES.length} phases`;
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
    text: 'E : embarquer / revenir au vaisseau amiral · Lock (R) : visée libre · Z/S avancer · Q/D tourner · Espace/C monter/descendre · Maj : turbo'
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
    if (!planet || !isProjectPublic(planet.game)) return;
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
    btn.hidden = !isProjectPublic(p.game);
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
    label.hidden = !isProjectPublic(p.game);
    p.arrowEl = label.querySelector('.planet-label__arrow');
    p.pctEl = label.querySelector('.planet-label__pct');
    label.style.setProperty('--planet', '#' + p.mesh.material.color.getHexString());
    label.addEventListener('click', () => travelTo(p));
    labelLayer.appendChild(label);
    labelEls.set(p.game, label);
    p.labelEl = label;
  });

  if (stageEl) stageEl.append(labelLayer, destinationToggle, destPanel, infoPanel, arrivalCard, helpEl);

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
      if (!isProjectPublic(p.game)) {
        if (p.labelEl) p.labelEl.hidden = true;
        continue;
      }
      if (p.labelEl) p.labelEl.hidden = false;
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
      // Les étiquettes hors champ se chevauchaient au bord supérieur de l’écran.
      // On ne les affiche que lorsque la planète est réellement dans la zone de jeu.
      p.labelEl.hidden = !inside;
      p.labelEl.classList.toggle('is-offscreen', false);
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
      const boost = keys.has('ShiftLeft') || keys.has('ShiftRight');
      const speed = Math.min(boost ? 380 : 190, Math.max(boost ? 40 : 20, (dist - stopDist) * (boost ? 2.8 : 1.4)));
      shipState.vel.lerp(_apDir.multiplyScalar(speed), Math.min(1, (boost ? 4.2 : 3) * dt));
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
    bridgeExterior.visible = false;
    fighterGroup.visible = true;
    playThrusterPulse(0.6);
    if (modeSwitchBtn) {
      modeSwitchBtn.textContent = 'Décollage…';
      modeSwitchBtn.setAttribute('aria-label', 'Décollage en cours vers le mini-vaisseau');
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
    bridgeExterior.visible = false;
    fighterGroup.visible = false;
    shipState.pos.set(FLAGSHIP_ORIGIN.x, 82, FLAGSHIP_ORIGIN.z + 40);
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
    if (landed) landed.surface.resize(w, h);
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
    stationRing1.material.uniforms.uTime.value = timeSec;
    stationRing2.rotation.y += 0.03 * dt;
    stationRing3.rotation.y -= 0.022 * dt;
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
        Math.sin(p.angle * 1.4) * 14 + (p.isNebula ? 40 : 0),
        Math.sin(p.angle) * p.orbitRadius
      );
      p.mesh.rotation.y += 0.45 * dt;
      p.moonPivot.rotation.y += 1.4 * dt;
      // Échelle = rebond de croissance × machine à remonter le temps
      let k = p.timeScale;
      if (p.growFx) {
        p.growFx.t += dt / 1.3;
        k *= p.growFx.from + (1 - p.growFx.from) * elastic(p.growFx.t);
        if (p.growFx.t >= 1) p.growFx = null;
      }
      const base = p.mesh.userData.baseScale;
      p.mesh.scale.set(base.x * k, base.y * k, base.z * k);
      if (p.mesh.userData.nebula) {
        p.mesh.userData.nebula.rotation.y -= 0.12 * dt;
        p.mesh.userData.nebula.scale.setScalar(1 + Math.sin(timeSec * 0.8 + p.angle) * 0.06);
      }
    }
    constellationLines.forEach(({ line, members }) => {
      const arr = line.geometry.attributes.position.array;
      members.forEach((m, i) => { arr[i * 3] = m.mesh.position.x; arr[i * 3 + 1] = m.mesh.position.y; arr[i * 3 + 2] = m.mesh.position.z; });
      line.geometry.attributes.position.needsUpdate = true;
      line.computeLineDistances();
      line.visible = members.some((m) => m.mesh.visible && m.timeScale > 0.01);
    });
    updateSparks(dt);
    if (typeof updateExtras === 'function') updateExtras(dt, timeSec);

    if (immersionMode === 'bridge') {
      camera.position.set(FLAGSHIP_ORIGIN.x, BRIDGE_CAM_Y, FLAGSHIP_ORIGIN.z - 1.4);
      const lookTarget = new THREE.Vector3(
        FLAGSHIP_ORIGIN.x + Math.sin(bridgeLook.yaw) * 40,
        BRIDGE_CAM_Y + Math.sin(bridgeLook.pitch) * 40,
        FLAGSHIP_ORIGIN.z - 1.4 + Math.cos(bridgeLook.yaw) * 40
      );
      camera.lookAt(lookTarget);
      syncHud();
      return;
    }

    if (immersionMode === 'launching') {
      launchTimer += dt;
      const t = Math.min(1, launchTimer / 1.4);
      // Le croiseur étant bien plus long, le chasseur franchit maintenant toute sa proue avant de passer en vol libre.
      shipState.pos.set(FLAGSHIP_ORIGIN.x, 88 - t * 18, FLAGSHIP_ORIGIN.z + 15 + t * 550);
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
        bridgeExterior.visible = true;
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
    if (keys.has('KeyC')) verticalInput -= 1;
    forwardInput += touchInput.forward;
    turnInput += touchInput.turn;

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
        const boost = keys.has('ShiftLeft') || keys.has('ShiftRight');
        shipState.vel.addScaledVector(_moveDir, (boost ? 660 : 300) * dt);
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

  // =====================================================================
  // EXTRAS : atterrissage, visite guidée, machine à remonter le temps,
  // mission étoiles du jour, joystick tactile.
  // =====================================================================
  const award = (id) => window.dispatchEvent(new CustomEvent('orbital:achievement', { detail: { id } }));
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- Atterrissage ----------
  let landed = null; // { planet, surface }
  let surfaceModulePromise = null;
  const landBtn = createEl('button', { className: 'btn btn--primary btn--sm', text: '🪂 Atterrir', attrs: { type: 'button' } });
  arrivalCard.querySelector('.hud-arrival__actions')?.prepend(landBtn);
  const surfaceHud = createEl('div', { className: 'hud-surface', attrs: { hidden: true, role: 'group', 'aria-label': 'Surface de la planète' } });
  const surfaceTitle = createEl('p', { className: 'hud-surface__title' });
  const surfaceInspect = createEl('button', { className: 'btn btn--primary btn--sm', text: 'Voir la fiche', attrs: { type: 'button' } });
  const surfaceLeave = createEl('button', { className: 'btn btn--secondary btn--sm', text: '🚀 Décoller', attrs: { type: 'button' } });
  surfaceHud.append(surfaceTitle, createEl('p', { className: 'hud-surface__hint', text: 'Glissez pour faire le tour du décor.' }), createEl('div', { className: 'hud-surface__actions', children: [surfaceInspect, surfaceLeave] }));
  if (stageEl) stageEl.append(surfaceHud);

  async function landOn(planet) {
    if (!planet || landed) return;
    playUiTick();
    stopTour(false);
    landBtn.disabled = true;
    try {
      surfaceModulePromise = surfaceModulePromise || import('./planet-surface.js');
      const { createPlanetSurface } = await surfaceModulePromise;
      const surface = createPlanetSurface({
        THREE,
        game: planet.game,
        kind: getKind(planet.game),
        stage: getStage(planet.game),
        pct: getProgress(planet.game),
        gradientMap
      });
      const size = renderer.getSize(new THREE.Vector2());
      surface.resize(size.x, size.y);
      landed = { planet, surface };
      surfaceTitle.textContent = `${getKind(planet.game).icon} ${planet.game.title}`;
      surfaceHud.hidden = false;
      stageEl?.classList.add('is-landed');
      if (sectorEl) sectorEl.textContent = `SURFACE : ${planet.game.title.toUpperCase()}`;
      playThrusterPulse(0.5);
      award('astronaute');
    } catch (err) {
      console.warn('Atterrissage impossible', err);
    } finally {
      landBtn.disabled = false;
    }
  }
  function takeOff() {
    if (!landed) return;
    playUiTick();
    landed.surface.dispose();
    landed = null;
    surfaceHud.hidden = true;
    stageEl?.classList.remove('is-landed');
    syncHud();
  }
  landBtn.addEventListener('click', () => { if (autopilot) landOn(autopilot.planet); });
  surfaceInspect.addEventListener('click', () => { playUiTick(); if (landed && typeof onInspectGame === 'function') onInspectGame(landed.planet.game); });
  surfaceLeave.addEventListener('click', takeOff);

  // ---------- Barre d'outils de l'univers ----------
  const toolbar = createEl('div', { className: 'hud-toolbar', attrs: { role: 'group', 'aria-label': 'Outils de l’univers' } });
  const tourBtn = createEl('button', { className: 'btn btn--secondary btn--sm', text: '🗺️ Visite guidée', attrs: { type: 'button', 'aria-pressed': 'false' } });
  const timeBtn = createEl('button', { className: 'btn btn--secondary btn--sm', text: '⏳ Remonter le temps', attrs: { type: 'button', 'aria-pressed': 'false' } });
  const missionBadge = createEl('span', { className: 'hud-mission', attrs: { role: 'status' } });
  toolbar.append(tourBtn, timeBtn, missionBadge);

  // ---------- Visite guidée ----------
  let tour = null; // { list, i, wait }
  const bubble = createEl('div', { className: 'hud-bubble', attrs: { hidden: true, role: 'status', 'aria-live': 'polite' } });
  const bubbleTitle = createEl('strong', { className: 'hud-bubble__title' });
  const bubbleText = createEl('p', { className: 'hud-bubble__text' });
  const bubbleStep = createEl('span', { className: 'hud-bubble__step' });
  const bubbleNext = createEl('button', { className: 'btn btn--primary btn--sm', text: 'Suivant ›', attrs: { type: 'button' } });
  const bubbleStop = createEl('button', { className: 'btn btn--secondary btn--sm', text: 'Arrêter', attrs: { type: 'button' } });
  bubble.append(bubbleStep, bubbleTitle, bubbleText, createEl('div', { className: 'hud-bubble__actions', children: [bubbleNext, bubbleStop] }));

  function tourGoTo(i) {
    if (!tour) return;
    if (i >= tour.list.length) { award('guide'); stopTour(true); return; }
    tour.i = i;
    tour.wait = 0;
    tour.shown = false;
    bubble.hidden = true;
    travelTo(tour.list[i]);
  }
  function startTour() {
    if (landed) takeOff();
    const list = planets.filter((p) => isProjectPublic(p.game) && p.timeScale > 0.01)
      .sort((a, b) => getProgress(b.game) - getProgress(a.game));
    if (!list.length) return;
    tour = { list, i: 0, wait: 0, shown: false };
    tourBtn.setAttribute('aria-pressed', 'true');
    tourBtn.textContent = '⏹ Fin de visite';
    tourGoTo(0);
  }
  function stopTour(finished) {
    if (!tour) return;
    tour = null;
    bubble.hidden = true;
    tourBtn.setAttribute('aria-pressed', 'false');
    tourBtn.textContent = '🗺️ Visite guidée';
    if (finished) {
      bubbleStep.textContent = '';
      bubbleTitle.textContent = 'Fin de la visite !';
      bubbleText.textContent = 'Vous avez fait le tour de la galaxie. Pilotez librement ou posez-vous sur une planète.';
      bubble.hidden = false;
      bubbleNext.hidden = true;
      setTimeout(() => { if (!tour) bubble.hidden = true; bubbleNext.hidden = false; }, 4500);
    }
  }
  tourBtn.addEventListener('click', () => { playUiTick(); if (tour) stopTour(false); else startTour(); });
  bubbleNext.addEventListener('click', () => { playUiTick(); if (tour) tourGoTo(tour.i + 1); });
  bubbleStop.addEventListener('click', () => { playUiTick(); stopTour(false); });

  function updateTour(dt) {
    if (!tour) return;
    if (!autopilot) { stopTour(false); return; } // le pilote a repris la main
    if (autopilot.phase !== 'docked') return;
    const p = tour.list[tour.i];
    if (!tour.shown) {
      tour.shown = true;
      const kind = getKind(p.game);
      bubbleStep.textContent = `Étape ${tour.i + 1} / ${tour.list.length} · ${kind.icon} ${kind.label}`;
      bubbleTitle.textContent = p.game.title;
      bubbleText.textContent = `${p.game.tagline || ''} — ${p.stage.label}, ${getProgress(p.game)} % terminé.`;
      bubbleNext.textContent = tour.i + 1 >= tour.list.length ? 'Terminer ✓' : 'Suivant ›';
      bubble.hidden = false;
    }
    tour.wait += dt;
    if (tour.wait > 9) tourGoTo(tour.i + 1);
  }

  // ---------- Machine à remonter le temps ----------
  const monthIndex = (m) => { const v = normalizeMonth(m); if (!v) return null; const [y, mo] = v.split('-').map(Number); return y * 12 + (mo - 1); };
  const nowIdx = (() => { const d = new Date(); return d.getFullYear() * 12 + d.getMonth(); })();
  const starts = planets.map((p) => monthIndex(p.game.startedAt)).filter((v) => v !== null);
  const timeMin = Math.min(nowIdx - 1, ...(starts.length ? starts : [nowIdx - 12]));
  const timeMax = Math.max(nowIdx, ...starts);
  const timePanel = createEl('div', { className: 'hud-timeline', attrs: { hidden: true } });
  const timeLabel = createEl('span', { className: 'hud-timeline__label' });
  const timePlay = createEl('button', { className: 'btn btn--primary btn--sm', text: '▶', attrs: { type: 'button', 'aria-label': 'Lire l’histoire de l’univers' } });
  const timeRange = createEl('input', { attrs: { type: 'range', min: String(timeMin), max: String(timeMax), step: '1', value: String(timeMax), 'aria-label': 'Date affichée dans l’univers' } });
  timePanel.append(timePlay, timeRange, timeLabel);
  let timeOn = false;
  let timePlaying = false;
  let timeCursor = timeMax;
  const fmtIdx = (i) => formatMonth(`${Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, '0')}`);

  function applyTime(cursor) {
    timeCursor = cursor;
    timeRange.value = String(Math.round(cursor));
    timeLabel.textContent = fmtIdx(Math.round(cursor));
    planets.forEach((p) => {
      if (!timeOn) { p.timeScale = 1; return; }
      const start = monthIndex(p.game.startedAt) ?? timeMin;
      const end = monthIndex(p.game.endedAt) ?? (getPeriod(p.game) === 'futur' ? start + 6 : timeMax);
      const span = Math.max(1, end - start);
      // Apparition « pop », puis croissance jusqu'à sa taille du jour
      const t = (cursor - start) / span;
      p.timeScale = cursor < start ? 0.001 : Math.max(0.25, Math.min(1, 0.25 + t * 0.75));
      const visible = isProjectPublic(p.game) && cursor >= start;
      if (p.labelEl) p.labelEl.classList.toggle('is-future', !visible);
    });
  }
  function setTimeMode(on) {
    timeOn = on;
    timePanel.hidden = !on;
    timeBtn.setAttribute('aria-pressed', String(on));
    timeBtn.textContent = on ? '⏳ Retour au présent' : '⏳ Remonter le temps';
    timePlaying = false;
    timePlay.textContent = '▶';
    applyTime(on ? timeMin : timeMax);
    if (on) { timePlaying = true; timePlay.textContent = '⏸'; }
  }
  timeBtn.addEventListener('click', () => { playUiTick(); setTimeMode(!timeOn); });
  timePlay.addEventListener('click', () => {
    playUiTick();
    if (timeCursor >= timeMax) applyTime(timeMin);
    timePlaying = !timePlaying;
    timePlay.textContent = timePlaying ? '⏸' : '▶';
  });
  timeRange.addEventListener('input', () => { timePlaying = false; timePlay.textContent = '▶'; applyTime(Number(timeRange.value)); });

  function updateTime(dt) {
    if (!timeOn || !timePlaying) return;
    const months = Math.max(1, timeMax - timeMin);
    const next = Math.min(timeMax, timeCursor + dt * Math.max(1.5, months / 12));
    const before = new Set(planets.filter((p) => p.timeScale > 0.01).map((p) => p));
    applyTime(next);
    planets.forEach((p) => { if (p.timeScale > 0.01 && !before.has(p) && p.mesh.visible) sparkBurst(p.mesh.position, p.kindColor, 14); });
    if (next >= timeMax) { timePlaying = false; timePlay.textContent = '↺'; }
  }

  // ---------- Mission du jour : 5 étoiles autour de la planète la plus avancée ----------
  const missionStars = [];
  const STAR_COUNT = 5;
  let missionDone = false;
  const starShape = new THREE.Shape();
  for (let i = 0; i < 10; i += 1) {
    const r = i % 2 === 0 ? 4 : 1.8;
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    if (i === 0) starShape.moveTo(Math.cos(a) * r, Math.sin(a) * r); else starShape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const starGeo = new THREE.ExtrudeGeometry(starShape, { depth: 1.2, bevelEnabled: false });
  starGeo.center();
  const missionHost = planets.filter((p) => isProjectPublic(p.game) && !p.isNebula)
    .sort((a, b) => getProgress(b.game) - getProgress(a.game))[0] || null;
  if (missionHost) {
    const day = Math.floor(Date.now() / 86400000);
    for (let i = 0; i < STAR_COUNT; i += 1) {
      const star = addToonMesh(scene, starGeo, 0xfacc15, 1.12);
      star.userData.slot = { a: (i / STAR_COUNT) * Math.PI * 2 + (day % 7) * 0.4, r: missionHost.bodyRadius * 3 + 22 + (i % 2) * 14, y: ((i * 37 + day) % 5 - 2) * 9 };
      missionStars.push(star);
    }
  }
  function syncMission() {
    const got = STAR_COUNT - missionStars.filter((s) => s.visible).length;
    missionBadge.hidden = !missionHost;
    missionBadge.textContent = missionDone ? '⭐ Mission réussie !' : `⭐ ${got}/${STAR_COUNT} étoiles${missionHost ? ` · près de ${missionHost.game.title}` : ''}`;
    missionBadge.classList.toggle('is-done', missionDone);
  }
  syncMission();
  const _starWorld = new THREE.Vector3();
  function updateMission(dt, timeSec) {
    if (!missionHost) return;
    missionStars.forEach((s, i) => {
      if (!s.visible) return;
      const sl = s.userData.slot;
      _starWorld.set(Math.cos(sl.a + timeSec * 0.15) * sl.r, sl.y + Math.sin(timeSec * 2 + i) * 2, Math.sin(sl.a + timeSec * 0.15) * sl.r).add(missionHost.mesh.position);
      s.position.copy(_starWorld);
      s.rotation.y += dt * 2.5;
      if (immersionMode === 'fighter' && shipState.pos.distanceTo(s.position) < 16) {
        s.visible = false;
        sparkBurst(s.position, 0xfacc15, 20);
        playUiTick();
        if (missionStars.every((m) => !m.visible)) { missionDone = true; award('chasseur'); }
        syncMission();
      }
    });
  }

  // ---------- Joystick tactile (écrans tactiles) ----------
  const isTouch = window.matchMedia('(pointer: coarse)').matches;
  const joystick = createEl('div', { className: 'hud-joystick', attrs: { hidden: true, 'aria-hidden': 'true' } });
  const knob = createEl('div', { className: 'hud-joystick__knob' });
  joystick.append(knob);
  let joyId = null;
  function joyMove(e) {
    const r = joystick.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    let dx = (e.clientX - cx) / (r.width / 2);
    let dy = (e.clientY - cy) / (r.height / 2);
    const len = Math.hypot(dx, dy);
    if (len > 1) { dx /= len; dy /= len; }
    knob.style.transform = `translate(${dx * 34}px, ${dy * 34}px)`;
    touchInput.turn = Math.abs(dx) > 0.15 ? -dx : 0;
    touchInput.forward = Math.abs(dy) > 0.15 ? -dy : 0;
  }
  function joyEnd() {
    joyId = null;
    knob.style.transform = '';
    touchInput.turn = 0;
    touchInput.forward = 0;
  }
  joystick.addEventListener('pointerdown', (e) => { e.preventDefault(); joyId = e.pointerId; joystick.setPointerCapture(e.pointerId); joyMove(e); });
  joystick.addEventListener('pointermove', (e) => { if (e.pointerId === joyId) joyMove(e); });
  joystick.addEventListener('pointerup', joyEnd);
  joystick.addEventListener('pointercancel', joyEnd);

  if (stageEl) stageEl.append(toolbar, timePanel, bubble, joystick);

  function updateExtras(dt, timeSec) {
    updateTour(dt);
    updateTime(dt);
    updateMission(dt, timeSec);
    joystick.hidden = !(isTouch && immersionMode === 'fighter' && !landed);
    if (reducedMotion) return;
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

    if (landed) {
      landed.surface.onDrag(dx, dy);
      return;
    }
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
    if (!pointerMoved && !landed) {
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
      const visibleHit = hits.find((hit) => {
        let obj = hit.object;
        while (obj && !obj.userData.game) obj = obj.parent;
        return Boolean(obj && obj.userData.game && isProjectPublic(obj.userData.game));
      });
      if (visibleHit) {
        let obj = visibleHit.object;
        while (obj && !obj.userData.game) obj = obj.parent;
        const target = planets.find((pl) => pl.game === obj.userData.game);
        if (target) travelTo(target);
      }
    }
  }

  function onKeyDown(e) {
    const typing = e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
    if (typing || canvas.offsetParent === null) return;

    if (landed) {
      if (e.code === 'Escape' || e.code === 'KeyE') takeOff();
      return;
    }
    if (e.code === 'KeyR') {
      toggleCameraLock();
      return;
    }
    if (e.code === 'KeyE' && !e.repeat && immersionMode !== 'launching') {
      e.preventDefault();
      if (immersionMode === 'bridge') startFighterLaunch();
      else if (immersionMode === 'fighter') returnToBridge();
      return;
    }
    if (e.code === 'Enter' && immersionMode === 'bridge') {
      startFighterLaunch();
      return;
    }
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'KeyC', 'ShiftLeft', 'ShiftRight'].includes(e.code)) {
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
    // Pause automatique quand l'Univers n'est pas affiché (autre onglet du site ou du navigateur).
    if (document.hidden || !canvas.isConnected || canvas.offsetParent === null) {
      rafId = window.requestAnimationFrame(loop);
      return;
    }
    if (landed) {
      landed.surface.update(dt, now * 0.001);
      renderer.render(landed.surface.scene, landed.surface.camera);
    } else {
      updateSimulation(dt, now * 0.001);
      renderer.render(scene, camera);
      updateLabels();
    }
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
    syncProject(id, patch = {}) {
      const planet = planets.find((p) => String(p.game.id) === String(id));
      if (!planet) return false;
      if (Array.isArray(patch.done)) {
        planet.game.done = [...patch.done];
        regrowPlanet(planet);
        if (planet.pctEl) planet.pctEl.textContent = `${getProgress(planet.game)} %`;
      }
      if (patch.status === 'Archivé') planet.game.status = 'Indisponible';
      const isPublic = isProjectPublic(planet.game);
      planet.mesh.visible = isPublic;
      planet.orbitMesh.visible = isPublic;
      const destination = destButtons.get(planet.game);
      const label = labelEls.get(planet.game);
      if (destination) {
        destination.hidden = !isPublic;
        destination.setAttribute('aria-label', `Aller vers ${planet.game.title}`);
        const name = destination.querySelector('.hud-destinations__name');
        if (name) name.textContent = planet.game.title;
      }
      if (label) {
        label.hidden = !isPublic;
        label.setAttribute('aria-label', `Aller vers ${planet.game.title}`);
        const code = label.querySelector('.planet-label__code');
        const name = label.querySelector('.planet-label__name');
        if (code) code.textContent = planet.game.code || '';
        if (name) name.textContent = planet.game.title;
      }
      if (!isPublic && autopilot?.planet === planet) cancelAutopilot();
      if (!isPublic && infoPlanet === planet) showInfo(null);
      if (selectedGame?.id === id && !isPublic) selectedGame = GAMES_CATALOG.find(isProjectPublic) || null;
      refreshTravelUi();
      return true;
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
      labelLayer.remove();
      destinationToggle.remove();
      destPanel.remove();
      infoPanel.remove();
      arrivalCard.remove();
      helpEl.remove();
      modeSwitchBtn?.remove();
      verticalControlButtons.forEach((button) => button.remove());
      renderer.dispose();
    }
  };
}