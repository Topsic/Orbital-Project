// js/scenes/hero-hand-3d.js
import * as THREE from '../../vendor/three/three.module.js';
import { createEl, clearElement } from '../core/security.js';

const EDITORIAL_CHAPTERS = [
  {
    index: '01 / 05',
    title: 'Bienvenue à bord d’Orbital Project.',
    copy: 'Ici, je range tous mes projets : jeux, sites, applis, bots et outils. Chacun est une planète qui grandit à mesure que j’avance.'
  },
  {
    index: '02 / 05',
    title: 'D’une idée griffonnée à un monde habité.',
    copy: 'Un projet commence en nuage de poussière. Chaque étape franchie le transforme : astéroïde, jeune planète, atmosphère, anneaux… jusqu’au monde terminé.'
  },
  {
    index: '03 / 05',
    title: 'Passé, présent, futur.',
    copy: 'Les projets finis, ceux en chantier et les idées qui attendent leur tour : le Parcours raconte toute l’histoire, mois par mois.'
  },
  {
    index: '04 / 05',
    title: 'Fait main, de la première ligne au lancement.',
    copy: 'Chaque projet a son journal de bord : ce qui a été fait, ce qui coince, ce qui arrive. Rien n’est caché, tout avance.'
  },
  {
    index: '05 / 05',
    title: 'Prêt pour le décollage ?',
    copy: 'Montez dans la fusée pour visiter la galaxie et vous poser sur les planètes, ou parcourez la vitrine des projets.',
    actions: true
  }
];

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

// Segment dodu de gant cartoon avec contour noir encré (le doigt s'étend vers +Y local)
function createToonFingerSegment(rBottom, rTop, length, gloveMat, outlineMat) {
  const group = new THREE.Group();

  const cylGeo = new THREE.CylinderGeometry(rTop, rBottom, length, 24, 1);
  cylGeo.translate(0, length * 0.5, 0);
  const mesh = new THREE.Mesh(cylGeo, gloveMat);
  group.add(mesh);

  const outline = new THREE.Mesh(cylGeo, outlineMat);
  outline.scale.set(1.14, 1.04, 1.14);
  group.add(outline);

  const knuckleGeo = new THREE.SphereGeometry(rBottom * 1.03, 20, 16);
  const knuckle = new THREE.Mesh(knuckleGeo, gloveMat);
  group.add(knuckle);

  const knuckleOut = new THREE.Mesh(knuckleGeo, outlineMat);
  knuckleOut.scale.setScalar(1.14);
  group.add(knuckleOut);

  const tipGeo = new THREE.SphereGeometry(rTop * 1.04, 20, 16);
  tipGeo.translate(0, length, 0);
  const tip = new THREE.Mesh(tipGeo, gloveMat);
  group.add(tip);

  const tipOut = new THREE.Mesh(tipGeo, outlineMat);
  tipOut.scale.setScalar(1.14);
  group.add(tipOut);

  return group;
}

export function initHeroHand3D({ trackEl, stickyEl, stageEl, progressBarEl, indicatorEl } = {}) {
  const track = trackEl || document.getElementById('manifeste-track');
  const sticky = stickyEl || document.querySelector('.manifeste-sticky');
  const stage = stageEl || document.getElementById('manifeste-stage');
  const progressBar = progressBarEl || document.getElementById('manifeste-progress-bar');
  const indicator = indicatorEl || document.getElementById('manifeste-step-indicator');

  if (!track || !sticky) {
    return { destroy() {} };
  }

  let canvas = sticky.querySelector('.hero-hand-canvas');
  if (!canvas) {
    canvas = createEl('canvas', {
      className: 'hero-hand-canvas',
      attrs: { 'aria-label': 'Gant blanc cartoon 3D interactif style Looney Tunes' }
    });
    sticky.insertBefore(canvas, sticky.firstChild);
  }

  const gridEl = sticky.querySelector('.manifeste-grid');
  if (gridEl) {
    gridEl.classList.add('manifeste-grid--overlay');
  }

  if (stage) {
    clearElement(stage);
    EDITORIAL_CHAPTERS.forEach((chap, idx) => {
      const article = createEl('article', {
        className: idx === 0 ? 'manifeste-chapter is-visible' : 'manifeste-chapter',
        dataset: { step: String(idx) },
        children: [
          createEl(idx === 0 ? 'h1' : 'h2', { className: 'display-title', text: chap.title }),
          createEl('p', { className: 'lead-copy', text: chap.copy }),
          ...(chap.actions ? [createEl('div', { className: 'action-row', children: [
            createEl('button', { className: 'btn btn--primary', text: 'Monter dans la fusée', attrs: { type: 'button' }, dataset: { jumpView: 'univers' } }),
            createEl('button', { className: 'btn btn--secondary', text: 'Voir les projets', attrs: { type: 'button' }, dataset: { jumpView: 'vitrine' } })
          ] })] : [])
        ]
      });
      stage.appendChild(article);
    });
  }

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance'
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
  camera.position.set(0, 0.25, 9.2);

  // Éclairage toon contrasté bleu/violet/blanc
  const ambientLight = new THREE.AmbientLight(0xdbeafe, 1.45);
  scene.add(ambientLight);

  const keyLight = new THREE.DirectionalLight(0xffffff, 2.3);
  keyLight.position.set(-3.5, 5.5, 7);
  scene.add(keyLight);

  const violetRim = new THREE.PointLight(0x8b5cf6, 18, 22);
  violetRim.position.set(4.2, 2.2, -2.5);
  scene.add(violetRim);

  const cyanFill = new THREE.PointLight(0x38bdf8, 12, 20);
  cyanFill.position.set(-4.2, -2.5, 3.5);
  scene.add(cyanFill);

  const gradientData = new Uint8Array([150, 215, 255]);
  const gradientMap = new THREE.DataTexture(gradientData, 3, 1, THREE.LuminanceFormat);
  gradientMap.minFilter = THREE.NearestFilter;
  gradientMap.magFilter = THREE.NearestFilter;
  gradientMap.needsUpdate = true;

  const gloveMat = new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap });
  const cuffVioletMat = new THREE.MeshToonMaterial({ color: 0x8b5cf6, gradientMap });
  const cuffCyanMat = new THREE.MeshToonMaterial({ color: 0x38bdf8, gradientMap });
  const inkMat = new THREE.MeshToonMaterial({ color: 0x05060c, gradientMap });
  const outlineMat = new THREE.MeshBasicMaterial({ color: 0x04050a, side: THREE.BackSide });

  const handRoot = new THREE.Group();
  scene.add(handRoot);

  // Manchette bouffante du gant cartoon en bas (-Y)
  const cuffGeo = new THREE.TorusGeometry(0.92, 0.34, 18, 36);
  cuffGeo.rotateX(Math.PI * 0.5);
  const cuffMesh = new THREE.Mesh(cuffGeo, gloveMat);
  cuffMesh.position.set(0, -1.65, 0);
  handRoot.add(cuffMesh);

  const cuffOutline = new THREE.Mesh(cuffGeo, outlineMat);
  cuffOutline.position.copy(cuffMesh.position);
  cuffOutline.scale.set(1.09, 1.16, 1.09);
  handRoot.add(cuffOutline);

  const cuffBand = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.12, 14, 36), cuffVioletMat);
  cuffBand.rotation.x = Math.PI * 0.5;
  cuffBand.position.set(0, -1.32, 0);
  handRoot.add(cuffBand);

  // Paume dodue cartoon
  const palmGeo = new THREE.SphereGeometry(1.32, 28, 24);
  palmGeo.scale(1.06, 1.04, 0.56);
  const palmMesh = new THREE.Mesh(palmGeo, gloveMat);
  palmMesh.position.set(0, -0.18, 0);
  handRoot.add(palmMesh);

  const palmOutline = new THREE.Mesh(palmGeo, outlineMat);
  palmOutline.position.copy(palmMesh.position);
  palmOutline.scale.set(1.07, 1.07, 1.15);
  handRoot.add(palmOutline);

  // Les 3 nervures noires cartoon sur le dos de la main (-Z)
  [-0.36, 0, 0.36].forEach((rx, idx) => {
    const ribGeo = new THREE.CapsuleGeometry(0.036, 0.54 - Math.abs(idx - 1) * 0.08, 6, 12);
    const rib = new THREE.Mesh(ribGeo, inkMat);
    rib.position.set(rx, -0.15, -0.74);
    rib.rotation.z = -rx * 0.22;
    handRoot.add(rib);
  });

  // Note : avec un vecteur étendu vers +Y, une rotation autour de X POSITIF (+rotX) rabat le haut du doigt vers +Z (vers la caméra / paume)
  // Vérification : pour un vecteur (0, L, 0) tourné de +theta autour de X :
  // y' = L * cos(theta), z' = L * sin(theta) > 0 (vers l'avant / intérieur de la paume) !
  const fingerSpecs = [
    { x: -0.76, y: 0.92, z: 0.04, splayZ: 0.14, lengths: [0.76, 0.54, 0.42], radii: [0.28, 0.25, 0.23] },
    { x: 0.0, y: 1.04, z: 0.06, splayZ: 0.0, lengths: [0.88, 0.62, 0.46], radii: [0.30, 0.27, 0.24] },
    { x: 0.74, y: 0.88, z: 0.02, splayZ: -0.16, lengths: [0.72, 0.50, 0.40], radii: [0.27, 0.24, 0.22] }
  ];

  const fingerRigs = fingerSpecs.map((spec) => {
    const rootPivot = new THREE.Group();
    rootPivot.position.set(spec.x, spec.y, spec.z);
    rootPivot.rotation.z = spec.splayZ;
    handRoot.add(rootPivot);

    const p1 = createToonFingerSegment(spec.radii[0], spec.radii[1], spec.lengths[0], gloveMat, outlineMat);
    rootPivot.add(p1);

    const midPivot = new THREE.Group();
    midPivot.position.set(0, spec.lengths[0], 0);
    p1.add(midPivot);

    const p2 = createToonFingerSegment(spec.radii[1], spec.radii[2], spec.lengths[1], gloveMat, outlineMat);
    midPivot.add(p2);

    const tipPivot = new THREE.Group();
    tipPivot.position.set(0, spec.lengths[1], 0);
    p2.add(tipPivot);

    const p3 = createToonFingerSegment(spec.radii[2], spec.radii[2] * 0.92, spec.lengths[2], gloveMat, outlineMat);
    tipPivot.add(p3);

    return { rootPivot, midPivot, tipPivot, splayZ: spec.splayZ };
  });

  // Pouce cartoon : placé sur le côté gauche (-X, -Y), orienté vers le haut-gauche en main ouverte,
  // et qui pivote vers l'intérieur/avant (+Z, +X) pour se rabattre DEVANT les doigts fermés
  const thumbRoot = new THREE.Group();
  thumbRoot.position.set(-1.05, -0.52, 0.22);
  thumbRoot.rotation.set(0.15, 0.2, 0.78);
  handRoot.add(thumbRoot);

  const thumbP1 = createToonFingerSegment(0.32, 0.28, 0.66, gloveMat, outlineMat);
  thumbRoot.add(thumbP1);

  const thumbMid = new THREE.Group();
  thumbMid.position.set(0, 0.66, 0);
  thumbP1.add(thumbMid);

  const thumbP2 = createToonFingerSegment(0.28, 0.25, 0.52, gloveMat, outlineMat);
  thumbMid.add(thumbP2);

  // Mini-planètes cartoon qui gravitent autour de la main (sphère + contour + anneau + reflet)
  const PLANET_COLORS = [0x38bdf8, 0x8b5cf6, 0xec4899, 0xef4444, 0x4ade80, 0xfacc15];
  const planetGeo = new THREE.SphereGeometry(1, 20, 16);
  const planetRingGeo = new THREE.TorusGeometry(1.55, 0.09, 8, 36);
  const planetShineGeo = new THREE.SphereGeometry(0.22, 10, 8);
  const floatingStars = Array.from({ length: 10 }, (_, i) => {
    const size = 0.17 + (i % 3) * 0.06;
    const color = PLANET_COLORS[i % PLANET_COLORS.length];
    const group = new THREE.Group();
    const body = new THREE.Mesh(planetGeo, new THREE.MeshBasicMaterial({ color }));
    const edge = new THREE.Mesh(planetGeo, outlineMat);
    edge.scale.setScalar(1.14);
    const shine = new THREE.Mesh(planetShineGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }));
    shine.position.set(-0.4, 0.42, 0.78);
    group.add(body, edge, shine);
    if (i % 2 === 0) {
      const ring = new THREE.Mesh(planetRingGeo, new THREE.MeshBasicMaterial({ color: PLANET_COLORS[(i + 3) % PLANET_COLORS.length] }));
      ring.rotation.x = Math.PI * 0.42;
      ring.rotation.y = 0.3;
      group.add(ring);
    }
    group.scale.setScalar(size);
    const angle = (i / 10) * Math.PI * 2;
    const rad = 2.45 + (i % 3) * 0.45;
    group.position.set(Math.cos(angle) * rad, ((i % 5) - 2) * 0.75, Math.sin(angle) * rad);
    handRoot.add(group);
    return { mesh: group, angle, rad, speed: 0.65 + (i % 3) * 0.2 };
  });

  // Petit anneau cyan discret autour du poignet
  const wristAccent = new THREE.Mesh(new THREE.TorusGeometry(0.94, 0.06, 12, 32), cuffCyanMat);
  wristAccent.rotation.x = Math.PI * 0.5;
  wristAccent.position.set(0, -1.86, 0);
  handRoot.add(wristAccent);

  let width = 0;
  let height = 0;
  let rafId = 0;
  let destroyed = false;

  let scrollProgress = 0;
  let smoothProgress = 0;
  let activeChapter = 0;

  let rotX = 0.14;
  let rotY = -0.22;
  let targetRotX = 0.14;
  let targetRotY = -0.22;
  let dragging = false;
  let lastPointerX = 0;
  let lastPointerY = 0;

  function resize() {
    const rect = sticky.getBoundingClientRect();
    width = Math.max(300, rect.width || window.innerWidth);
    height = Math.max(300, rect.height || window.innerHeight);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    // Main centrée dans la moitié droite de l'écran (le texte reste à gauche)
    const halfVisibleWidth = Math.tan((camera.fov * Math.PI) / 360) * camera.position.z * camera.aspect;
    handRoot.position.x = width > 920 ? halfVisibleWidth * 0.56 : 0;
  }

  function updateScroll() {
    const rect = track.getBoundingClientRect();
    const scrollable = Math.max(1, rect.height - window.innerHeight);
    const scrolled = clamp(-rect.top, 0, scrollable);
    scrollProgress = scrolled / scrollable;

    if (progressBar) {
      progressBar.style.width = `${Math.round(scrollProgress * 100)}%`;
    }

    const nextChapter = Math.min(
      EDITORIAL_CHAPTERS.length - 1,
      Math.floor(scrollProgress * EDITORIAL_CHAPTERS.length * 0.999)
    );

    if (nextChapter !== activeChapter) {
      activeChapter = nextChapter;
      if (indicator) {
        indicator.textContent = `SÉQUENCE ${EDITORIAL_CHAPTERS[activeChapter].index}`;
      }
      if (stage) {
        const nodes = stage.querySelectorAll('.manifeste-chapter');
        nodes.forEach((node, idx) => {
          node.classList.toggle('is-visible', idx === activeChapter);
        });
      }
    }
  }

  function onPointerDown(e) {
    dragging = true;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
  }

  function onPointerMove(e) {
    if (!dragging) {
      const nx = (e.clientX / Math.max(1, width) - 0.5) * 0.45;
      const ny = (e.clientY / Math.max(1, height) - 0.5) * 0.32;
      targetRotY = -0.22 + nx;
      targetRotX = 0.14 + ny;
      return;
    }
    const dx = e.clientX - lastPointerX;
    const dy = e.clientY - lastPointerY;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
    targetRotY += dx * 0.008;
    targetRotX = clamp(targetRotX + dy * 0.008, -1.0, 1.0);
  }

  function onPointerUp() {
    dragging = false;
  }

  function animate(nowMs) {
    if (destroyed) return;
    // Économie de batterie : rien à dessiner si l'onglet est caché ou si on n'est pas sur l'accueil.
    const cv = renderer.domElement;
    if (document.hidden || cv.classList.contains('is-offscreen')) {
      rafId = window.requestAnimationFrame(animate);
      return;
    }
    const t = nowMs * 0.001;

    smoothProgress += (scrollProgress - smoothProgress) * 0.14;
    rotX += (targetRotX - rotX) * 0.12;
    rotY += (targetRotY - rotY) * 0.12;

    handRoot.position.y = Math.sin(t * 2.4) * 0.14;
    handRoot.rotation.x = rotX + Math.sin(t * 1.4) * 0.03;
    handRoot.rotation.y = rotY + Math.cos(t * 1.1) * 0.07 + smoothProgress * 0.28;

    // Fermeture des doigts vers l'avant (+Z, côté paume) grâce à une rotation positive autour de X
    fingerRigs.forEach((rig, idx) => {
      const stagger = smoothstep(idx * 0.05, 0.72 + idx * 0.04, smoothProgress);
      rig.rootPivot.rotation.x = 0.12 + stagger * 1.42;
      rig.midPivot.rotation.x = 0.14 + stagger * 1.48;
      rig.tipPivot.rotation.x = 0.10 + stagger * 1.15;
      rig.rootPivot.rotation.z = rig.splayZ * (1 - stagger * 0.85);
    });

    // Le pouce part de la gauche (z=+0.78) et se rabat vers l'intérieur/avant (-Z en rotation Z et +X) devant les doigts
    const thumbCurl = smoothstep(0.28, 0.96, smoothProgress);
    thumbRoot.rotation.x = 0.15 + thumbCurl * 0.78;
    thumbRoot.rotation.y = 0.20 + thumbCurl * 0.65;
    thumbRoot.rotation.z = 0.78 - thumbCurl * 1.42;
    thumbMid.rotation.x = 0.14 + thumbCurl * 0.75;

    floatingStars.forEach((st) => {
      const a = st.angle + t * st.speed;
      st.mesh.position.x = Math.cos(a) * st.rad;
      st.mesh.position.z = Math.sin(a) * st.rad;
      st.mesh.rotation.y = t * 1.2;
      st.mesh.rotation.x = Math.sin(t + st.angle) * 0.3;
    });

    renderer.render(scene, camera);
    rafId = window.requestAnimationFrame(animate);
  }

  resize();
  updateScroll();
  window.addEventListener('resize', resize);
  window.addEventListener('scroll', updateScroll, { passive: true });
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);

  rafId = window.requestAnimationFrame(animate);

  return {
    destroy() {
      destroyed = true;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('scroll', updateScroll);
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.dispose();
    }
  };
}