// js/main.js
import { initPrivacy, readConsentedItem, writeConsentedItem } from './core/privacy.js';
import { toggleAudio, setAudioEnabled, playUiTick } from './core/audio.js';
import { initHeroHand3D } from './scenes/hero-hand-3d.js';
import { initSpaceUniverse } from './scenes/space-universe.js';
import { initShowcaseView } from './ui/showcase-view.js';
import { initFourActsModal } from './ui/four-acts-modal.js';
import { initVaultView } from './ui/vault-view.js';
import { initPrivacyModal } from './ui/privacy-modal.js';

const AUDIO_PREF_KEY = 'orbital_audio_enabled';

function handleProtocolBanner() {
  const warningEl = document.getElementById('file-protocol-warning');
  if (!warningEl) return;
  const isFileProtocol = window.location.protocol === 'file:';
  warningEl.hidden = !isFileProtocol;
}

function bootstrap() {
  handleProtocolBanner();
  initPrivacy();
  initPrivacyModal();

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

  const fourActsModal = initFourActsModal();

  let spaceScene = null;
  let activeView = 'manifeste';

  const tabButtons = Array.from(document.querySelectorAll('.nav-tab[data-tab]'));
  const viewPanels = Array.from(document.querySelectorAll('.view-panel[data-view]'));

  function switchView(targetView) {
    if (!targetView) return;
    activeView = targetView;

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

    if (targetView === 'univers' && !spaceScene) {
      spaceScene = initSpaceUniverse({
        onInspectGame(game) {
          fourActsModal.open(game, 0);
        }
      });
    }

    if (targetView !== 'univers') {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }

  const showcaseController = initShowcaseView({
    onOpenFourActs(game) {
      fourActsModal.open(game, 0);
    },
    onFocusPlanet3D(game) {
      switchView('univers');
      if (spaceScene && game) {
        fourActsModal.open(game, 0);
      }
    }
  });

  initVaultView({
    onPublishConcept(concept) {
      showcaseController.addPublishedGame(concept);
    }
  });

  initHeroHand3D();

  tabButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      playUiTick();
      switchView(btn.dataset.tab);
    });
  });

  document.querySelectorAll('[data-jump-view], [data-nav-target]').forEach((trigger) => {
    trigger.addEventListener('click', (e) => {
      e.preventDefault();
      playUiTick();
      const target = trigger.dataset.jumpView || trigger.dataset.navTarget;
      switchView(target);
    });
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

  switchView(activeView);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}