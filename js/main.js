// js/main.js
import { initPrivacy, readConsentedItem, writeConsentedItem } from './core/privacy.js';
import { toggleAudio, setAudioEnabled, playUiTick } from './core/audio.js';
import { initShowcaseView, setReactionsBackend } from './ui/showcase-view.js';
import { initProjectStore } from './data/project-store.js';

// Adresses partageables : #/vitrine, #/parcours, #/projet/<id>…
const VIEW_KEYS = ['accueil', 'vitrine', 'parcours', 'univers', 'lancer', 'coffre'];
function parseRoute(hash = window.location.hash) {
  const parts = String(hash || '').replace(/^#\/?/, '').split('/').filter(Boolean).map((p) => decodeURIComponent(p));
  if (parts[0] === 'projet' && parts[1]) return { view: 'vitrine', projectId: parts[1] };
  return { view: VIEW_KEYS.includes(parts[0]) ? parts[0] : 'accueil', projectId: null };
}
export function projectLink(id) {
  return `${window.location.origin}${window.location.pathname}#/projet/${encodeURIComponent(String(id))}`;
}
window.orbitalProjectLink = projectLink;

const AUDIO_PREF_KEY = 'orbital_audio_enabled';

function handleProtocolBanner() {
  const warningEl = document.getElementById('file-protocol-warning');
  if (!warningEl) return;
  warningEl.hidden = window.location.protocol !== 'file:';
}

/* Le canvas de la main (créé par hero-hand-3d.js) ne doit exister qu'à l'accueil :
   ailleurs il est masqué et ne capte plus les clics (cause du blocage de l'Univers 3D). */
function syncHeroCanvas(activeView) {
  document.querySelectorAll('canvas').forEach((c) => {
    // The hero hand canvas is hidden away from the home view, but the project-die canvas
    // belongs to its own tab and must stay visible when the dice view is active.
    if (c.id === 'orbital-canvas') return;
    if (c.id === 'project-die' || c.classList.contains('dice-canvas')) {
      c.classList.remove('hero-canvas-layer', 'is-offscreen');
      return;
    }
    const onHome = activeView === 'accueil';
    c.classList.add('hero-canvas-layer');
    c.classList.toggle('is-offscreen', !onHome);
  });
}

/* Modules optionnels : si un fichier est absent, le site continue de fonctionner. */
async function loadOptional(path, exportName) {
  try {
    const mod = await import(path);
    return typeof mod[exportName] === 'function' ? mod[exportName] : null;
  } catch (err) {
    console.warn(`Module optionnel introuvable : ${path}`, err);
    return null;
  }
}

/* Secours minimal du bandeau RGPD si privacy-modal.js est absent */
function fallbackPrivacyModal() {
  const banner = document.getElementById('rgpd-banner');
  const open = document.getElementById('btn-rgpd-open');
  if (!banner) return;
  if (open) open.addEventListener('click', () => { banner.hidden = !banner.hidden; });
  ['btn-rgpd-reject', 'btn-rgpd-save', 'btn-rgpd-accept'].forEach((id) => {
    const b = document.getElementById(id);
    if (b) b.addEventListener('click', () => { banner.hidden = true; });
  });
}

const BUILD = '6';

// Réglages de confort transmis au moteur audio spatial lorsqu'il les expose.
function applyShipAudioComfort() {
  const comfort = { gain: 0.28, lowPassHz: 3600, attack: 0.025, release: 0.16 };
  const audio = window.orbitalAudioEngine || window.audioEngine || window.orbitalAudio;
  if (audio && typeof audio.setShipAudioComfort === 'function') audio.setShipAudioComfort(comfort);
  else if (audio && typeof audio.setShipVolume === 'function') audio.setShipVolume(comfort.gain);
  window.dispatchEvent(new CustomEvent('orbital:audio-comfort', { detail: comfort }));
}

function showUniverseError(err) {
  const stage = document.querySelector('.universe-stage');
  if (!stage || stage.querySelector('.universe-error')) return;
  const box = document.createElement('div');
  box.className = 'universe-error';
  const t = document.createElement('strong');
  t.textContent = 'Univers 3D indisponible';
  const m = document.createElement('p');
  m.textContent = String((err && err.message) || err);
  box.append(t, m);
  stage.appendChild(box);
}

async function bootstrap() {
  if ('serviceWorker' in navigator && window.location.protocol === 'https:') {
    navigator.serviceWorker.register(new URL('../service-worker.js', import.meta.url)).catch((error) => console.warn('Installation de l’application hors ligne indisponible.', error));
  }
  const { initHeroHand3D } = await import(`./scenes/hero-hand-3d.js?v=${BUILD}`);
  const { initSpaceUniverse } = await import(`./scenes/space-universe.js?v=${BUILD}`).catch((err) => {
    console.error('space-universe.js : chargement impossible', err);
    return { initSpaceUniverse: () => { throw err; } };
  });

  handleProtocolBanner();
  initPrivacy();
  const initPrivacyModal = await loadOptional('./ui/privacy-modal.js', 'initPrivacyModal');
  if (initPrivacyModal) initPrivacyModal(); else fallbackPrivacyModal();
  const initVaultView = await loadOptional('./ui/vault-view.js', 'initVaultView');

  const audioBtn = document.getElementById('btn-audio-toggle');
  const audioLabel = document.getElementById('audio-label');

  function syncAudioButton(isOn) {
    if (audioBtn) audioBtn.setAttribute('aria-pressed', String(isOn));
    if (audioLabel) audioLabel.textContent = isOn ? 'Audio : On' : 'Audio : Off';
  }

  const savedAudio = readConsentedItem('audio', AUDIO_PREF_KEY, false);
  if (savedAudio === true) {
    setAudioEnabled(true);
    syncAudioButton(true);
  }

  if (audioBtn) {
    audioBtn.addEventListener('click', () => {
      const next = toggleAudio();
      syncAudioButton(next);
      writeConsentedItem('audio', AUDIO_PREF_KEY, next);
    });
  }

  let spaceScene = null;
  let spaceSceneDirty = false;
  let activeView = 'accueil';
  let showcaseController = null;

  const tabButtons = Array.from(document.querySelectorAll('.nav-tab[data-tab]'));
  const viewPanels = Array.from(document.querySelectorAll('.view-panel[data-view]'));

  function switchView(targetView, { updateHash = true } = {}) {
    if (!targetView || !VIEW_KEYS.includes(targetView)) return;
    activeView = targetView;
    if (updateHash && parseRoute().view !== targetView) history.pushState(null, '', `#/${targetView}`);
    document.title = `${{ accueil: 'Accueil', vitrine: 'Vitrine', parcours: 'Parcours', univers: 'Univers 3D', lancer: 'Lancer le dé', coffre: 'Coffre' }[targetView]} · Orbital Project`;
    window.dispatchEvent(new CustomEvent('orbital:view', { detail: { view: targetView } }));

    tabButtons.forEach((btn) => {
      const active = btn.dataset.tab === targetView;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });

    viewPanels.forEach((panel) => {
      const active = panel.dataset.view === targetView;
      panel.classList.toggle('is-active', active);
      panel.hidden = !active;
    });

    syncHeroCanvas(targetView);

    // Les projets créés/supprimés au Coffre sont réinjectés dans la scène à la prochaine ouverture.
    if (targetView === 'univers' && spaceScene && spaceSceneDirty) {
      spaceScene.destroy();
      spaceScene = null;
      spaceSceneDirty = false;
    }

    if (targetView === 'univers' && !spaceScene) {
      // On attend que le panneau soit affiché pour que le canvas ait une taille réelle.
      requestAnimationFrame(() => {
        if (spaceScene) return;
        try {
          spaceScene = initSpaceUniverse({
            onInspectGame(game) {
              // Plus de pop-up : la fiche s'ouvre dans la Vitrine.
              openProject(game.id);
            }
          });
          window.orbitalSpaceScene = spaceScene;
          applyShipAudioComfort();
        } catch (err) {
          console.error('Univers 3D : initialisation impossible', err);
          showUniverseError(err);
        }
        window.dispatchEvent(new Event('resize'));
      });
    } else if (targetView === 'univers') {
      requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
    }

    if (targetView !== 'univers') {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }

  // Charge le catalogue distant avant de construire la Vitrine; sans configuration/réseau,
  // l'adaptateur conserve automatiquement le catalogue local de secours.
  const projectStore = await initProjectStore();

  let vaultController = null;
  function openProject(id, { updateHash = true } = {}) {
    switchView('vitrine', { updateHash: false });
    const game = showcaseController && showcaseController.getGames().find((g) => String(g.id) === String(id));
    if (updateHash) history.pushState(null, '', `#/projet/${encodeURIComponent(String(id))}`);
    if (game) showcaseController.openGame(game);
  }
  window.orbitalOpenProject = (id) => openProject(id);

  showcaseController = initShowcaseView({
    onOpenProject(id) { if (parseRoute().projectId !== String(id)) history.replaceState(null, '', `#/projet/${encodeURIComponent(String(id))}`); },
    onFocusPlanet3D() {
      switchView('univers');
    },
    onRoadmapChange(id, done) {
      if (vaultController && vaultController.setRoadmap) vaultController.setRoadmap(id, done);
    }
  });

  if (initVaultView) {
    vaultController = initVaultView({
      remoteEnabled: projectStore.enabled,
      authSignIn: projectStore.signIn,
      authSignOut: projectStore.signOut,
      onUploadProjectMedia: projectStore.uploadProjectMedia,
      onCatalogLoaded(projects) {
        showcaseController.setGames(projects);
        if (spaceScene) spaceSceneDirty = true;
      },
      onMoveProject(id, direction) {
        const ordered = showcaseController.moveProject(id, direction);
        if (spaceScene) spaceSceneDirty = true;
        return ordered;
      },
      async onReorderProjects(orderedProjects) {
        if (projectStore.enabled) await Promise.all(orderedProjects.map((game, index) => projectStore.upsertProject({ ...game, sortOrder: index })));
      },
      onPreviewConcept(game) {
        return showcaseController.createPreviewCard(game);
      },
      async onPublishConcept(concept, { localOnly = false } = {}) {
        showcaseController.addPublishedGame(concept);
        if (spaceScene) spaceSceneDirty = true;
        if (projectStore.enabled && !localOnly) await projectStore.upsertProject(concept);
      },
      async onDeleteConcept(concept) {
        if (projectStore.enabled) await projectStore.deleteProject(concept.id);
        showcaseController.removePublishedGame(concept);
        if (spaceScene) spaceSceneDirty = true;
      },
      async onUpdateConcept(id, patch, { localOnly = false } = {}) {
        showcaseController.updateGame(id, patch);
        // Avancement / journal / dates : la planète grandit en direct (effet « boing »), sans reconstruire l'univers.
        const liveKeys = ['done', 'journal', 'startedAt', 'endedAt', 'status'];
        const liveOnly = Object.keys(patch || {}).every((k) => liveKeys.includes(k));
        const synced = spaceScene && typeof spaceScene.syncProject === 'function' && spaceScene.syncProject(id, patch);
        if (spaceScene && !(liveOnly && synced)) spaceSceneDirty = true;
        if (projectStore.enabled && !localOnly) {
          const game = showcaseController.getGames().find((item) => String(item.id) === String(id));
          if (game) await projectStore.upsertProject(game);
        }
      },
      getGames() {
        return showcaseController.getGames();
      }
    });
  }

  try {
    initHeroHand3D();
  } catch (err) {
    console.error('Main 3D : initialisation impossible', err);
  }
  syncHeroCanvas(activeView);

  tabButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      playUiTick();
      switchView(btn.dataset.tab);
    });
  });

  // Délégation : marche aussi pour les boutons créés plus tard (chapitres de l'accueil, etc.)
  document.addEventListener('click', (e) => {
    const trigger = e.target.closest?.('[data-jump-view], [data-nav-target]');
    if (!trigger) return;
    e.preventDefault();
    playUiTick();
    switchView(trigger.dataset.jumpView || trigger.dataset.navTarget);
  });

  const camResetBtn = document.getElementById('btn-cam-reset');
  const camPauseBtn = document.getElementById('btn-cam-pause');
  const camLockBtn = document.getElementById('btn-cam-lock');

  if (camResetBtn) {
    camResetBtn.addEventListener('click', () => {
      playUiTick();
      if (spaceScene) spaceScene.resetCamera();
    });
  }

  if (camPauseBtn) {
    camPauseBtn.addEventListener('click', () => {
      playUiTick();
      if (!spaceScene) return;
      const isPaused = spaceScene.togglePause();
      camPauseBtn.setAttribute('aria-pressed', String(isPaused));
      camPauseBtn.textContent = isPaused ? 'Reprendre orbite' : 'Pause orbite';
    });
  }

  if (camLockBtn) {
    camLockBtn.addEventListener('click', () => {
      playUiTick();
      if (spaceScene && typeof spaceScene.toggleCameraLock === 'function') {
        spaceScene.toggleCameraLock();
      }
    });
  }

  // Parcours : frise passé / présent / futur et statistiques (module facultatif).
  const initJourneyView = await loadOptional('./ui/journey-view.js', 'initJourneyView');
  if (initJourneyView) {
    const journey = initJourneyView({ getGames: () => showcaseController.getGames(), onOpenProject: (id) => openProject(id) });
    window.addEventListener('orbital:catalog-changed', () => journey.render());
  }
  // Mode présentation, fil des nouveautés et « À propos » (module facultatif).
  const initShowtime = await loadOptional('./ui/showtime.js', 'initShowtime');
  if (initShowtime) initShowtime({ getGames: () => showcaseController.getGames(), onOpenProject: (id) => openProject(id) });
  // Réactions des visiteurs, seulement si Supabase est branché.
  if (projectStore.enabled && typeof projectStore.readReactions === 'function') {
    setReactionsBackend({ read: () => projectStore.readReactions(), add: (id, emoji) => projectStore.addReaction(id, emoji) });
  }
  const initAchievements = await loadOptional('./ui/achievements.js', 'initAchievements');
  if (initAchievements) initAchievements();
  // Version anglaise de l'interface (bouton EN / FR dans l'en-tête).
  const initI18n = await loadOptional('./core/i18n.js', 'initI18n');
  if (initI18n) initI18n();

  function applyRoute({ updateHash = false } = {}) {
    const route = parseRoute();
    if (route.projectId) openProject(route.projectId, { updateHash });
    else switchView(route.view, { updateHash });
  }
  window.addEventListener('popstate', () => applyRoute());
  applyRoute();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}
