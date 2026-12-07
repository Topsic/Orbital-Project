// js/scenes/space-universe.js
import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';
import { createEl } from '../core/security.js';
import { playThrusterPulse, playUiTick } from '../core/audio.js';
import { GAMES_CATALOG } from '../data/games.js';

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
    new THREE.BoxGeometry(17.0, 0.22, 0.25),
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

  const bridgeLook = { yaw: 0, pitch: -0.05 };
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
      camera.position.set(0, 95.6, -429.2);
      const lookTarget = new THREE.Vector3(
        Math.sin(bridgeLook.yaw) * 40,
        95.6 + Math.sin(bridgeLook.pitch) * 40,
        -429.2 + Math.cos(bridgeLook.yaw) * 40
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

      if (t >= 1) {
        immersionMode = 'fighter';
        shipState.vel.set(0, 0, 75);
        if (modeSwitchBtn) {
          modeSwitchBtn.textContent = 'Vaisseau amiral';
          modeSwitchBtn.disabled = false;
        }
      }
      syncHud();
      return;
    }

    // Déplacements ZQSD dans la direction de la caméra + Espace pour monter (et C/Shift pour descendre)
    let forwardInput = 0;
    let strafeInput = 0;
    let verticalInput = touchInput.vertical;

    if (keys.has('KeyW') || keys.has('ArrowUp')) forwardInput += 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) forwardInput -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) strafeInput += 1;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) strafeInput -= 1;
    if (keys.has('Space')) verticalInput += 1;
    if (keys.has('KeyC') || keys.has('ShiftLeft') || keys.has('ShiftRight')) verticalInput -= 1;

    camera.getWorldDirection(_camForward);
    _camRight.crossVectors(_camForward, camera.up).normalize();

    _moveDir.set(0, 0, 0);
    _moveDir.addScaledVector(_camForward, forwardInput);
    _moveDir.addScaledVector(_camRight, strafeInput);
    _moveDir.y += verticalInput;

    const hasThrust = _moveDir.lengthSq() > 0.0001;
    if (hasThrust) {
      _moveDir.normalize();
      shipState.vel.addScaledVector(_moveDir, 275 * dt);

      // Oriente le nez du vaisseau vers la direction de déplacement horizontale
      const horizLen = Math.hypot(_moveDir.x, _moveDir.z);
      if (horizLen > 0.05) {
        const desiredYaw = Math.atan2(_moveDir.x, _moveDir.z);
        let diff = desiredYaw - shipState.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        shipState.yaw += diff * Math.min(1, 9 * dt);
      }

      const now = performance.now();
      if (now - lastThrusterSound > 340) {
        lastThrusterSound = now;
        playThrusterPulse(0.2);
      }
    }

    shipState.vel.multiplyScalar(Math.pow(0.14, dt));
    shipState.pos.addScaledVector(shipState.vel, dt);

    shipState.bank += (-strafeInput * 0.35 - shipState.bank) * 0.14;
    shipState.pitchVis += (verticalInput * 0.28 - shipState.pitchVis) * 0.14;

    fighterGroup.position.copy(shipState.pos);
    fighterGroup.rotation.order = 'YXZ';
    fighterGroup.rotation.y = shipState.yaw;
    fighterGroup.rotation.x = -shipState.pitchVis;
    fighterGroup.rotation.z = shipState.bank;

    flameMesh.scale.set(1, hasThrust ? 1.4 + Math.sin(timeSec * 36) * 0.3 : 0.7, 1);

    // Vue du dessus : caméra placée au-dessus et en retrait afin que la fusée soit en bas de l'écran
    const camYaw = shipState.yaw + fighterCamLook.yawOffset;
    const camDist = 52;
    const camHeight = 36 + fighterCamLook.pitchOffset * 18;
    const desiredCamPos = new THREE.Vector3(
      shipState.pos.x - Math.sin(camYaw) * camDist,
      shipState.pos.y + camHeight,
      shipState.pos.z - Math.cos(camYaw) * camDist
    );
    camera.position.lerp(desiredCamPos, 0.16);

    // Point visé légèrement en avant et plus bas que la fusée pour placer la fusée dans la moitié inférieure de l'écran
    const lookTarget = new THREE.Vector3(
      shipState.pos.x + Math.sin(camYaw) * 34,
      shipState.pos.y - 8,
      shipState.pos.z + Math.cos(camYaw) * 34
    );
    camera.lookAt(lookTarget);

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

    const dx = useDelta ? e.movementX : e.clientX - lastPointer.x;
    const dy = useDelta ? e.movementY : e.clientY - lastPointer.y;
    if (Math.hypot(dx, dy) > 4) pointerMoved = true;
    lastPointer = { x: e.clientX, y: e.clientY };

    if (immersionMode === 'bridge') {
      bridgeLook.yaw = Math.max(-0.75, Math.min(0.75, bridgeLook.yaw - dx * 0.004));
      bridgeLook.pitch = Math.max(-0.4, Math.min(0.35, bridgeLook.pitch - dy * 0.004));
    } else {
      fighterCamLook.yawOffset -= dx * 0.0045;
      fighterCamLook.pitchOffset = Math.max(-0.6, Math.min(0.8, fighterCamLook.pitchOffset + dy * 0.004));
    }
  }

  function onPointerUp(e) {
    pointerDragging = false;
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
          selectedGame = obj.userData.game;
          playUiTick();
          if (typeof onInspectGame === 'function') {
            onInspectGame(selectedGame);
          }
        }
      }
    }
  }

  function onKeyDown(e) {
    if (e.code === 'KeyR') {
      toggleCameraLock();
      return;
    }
    if (e.code === 'Enter' && immersionMode === 'bridge') {
      startFighterLaunch();
      return;
    }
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

  let lastTime = performance.now();
  function loop(now) {
    if (destroyed) return;
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    updateSimulation(dt, now * 0.001);
    renderer.render(scene, camera);
    rafId = window.requestAnimationFrame(loop);
  }
  rafId = window.requestAnimationFrame(loop);

  return {
    resetCamera() {
      bridgeLook.yaw = 0;
      bridgeLook.pitch = -0.05;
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