// atelier-orbital/js/ui/four-acts-modal.js
import { createEl, clearElement, isValidHttpsUrl } from '../core/security.js';
import { playUiTick } from '../core/audio.js';
import { mountWipKeyboardScene } from '../scenes/wip-keyboard.js';

export function initFourActsModal() {
  const dialog = document.getElementById('modal-four-acts');
  const codeEl = document.getElementById('modal-project-code');
  const titleEl = document.getElementById('modal-project-title');
  const bodyEl = document.getElementById('modal-act-body');
  const counterEl = document.getElementById('modal-act-counter');
  const closeBtn = document.getElementById('btn-modal-close');
  const prevBtn = document.getElementById('btn-act-prev');
  const nextBtn = document.getElementById('btn-act-next');
  const tabButtons = dialog ? Array.from(dialog.querySelectorAll('.act-tab')) : [];

  if (!dialog || !bodyEl) {
    return { open() {}, close() {} };
  }

  dialog.style.width = '100vw';
  dialog.style.maxWidth = '100vw';
  dialog.style.height = '100vh';
  dialog.style.maxHeight = '100vh';
  dialog.style.margin = '0';
  dialog.style.borderRadius = '0';

  const frameEl = dialog.querySelector('.modal-acts__frame');
  if (frameEl) {
    frameEl.style.height = '100vh';
    frameEl.style.maxHeight = '100vh';
    frameEl.style.maxWidth = '1040px';
    frameEl.style.marginInline = 'auto';
  }

  let currentGame = null;
  let currentActIndex = 0;
  let activeKeyboardScene = null;

  function cleanupKeyboard() {
    if (activeKeyboardScene && typeof activeKeyboardScene.destroy === 'function') {
      activeKeyboardScene.destroy();
    }
    activeKeyboardScene = null;
  }

  function findWipSnippet(game) {
    if (!game || !Array.isArray(game.acts)) return null;
    for (const act of game.acts) {
      if (act && typeof act.wipCode === 'string' && act.wipCode.trim().length > 0) {
        return act.wipCode;
      }
    }
    return `// Chantier actif : ${game.title}\nvoid update_system(float dt) {\n  simulate_step(dt);\n}`;
  }

  function renderAct() {
    cleanupKeyboard();
    clearElement(bodyEl);
    if (!currentGame) return;

    const acts = Array.isArray(currentGame.acts) ? currentGame.acts : [];
    const act = acts[currentActIndex] || {
      heading: `Acte ${currentActIndex + 1}`,
      copy: currentGame.tagline,
      metrics: [],
      wipCode: null
    };

    tabButtons.forEach((btn, idx) => {
      const selected = idx === currentActIndex;
      btn.classList.toggle('is-active', selected);
      btn.setAttribute('aria-selected', String(selected));
    });

    if (counterEl) {
      counterEl.textContent = `ACTE ${currentActIndex + 1} SUR 4`;
    }
    if (prevBtn) {
      prevBtn.disabled = currentActIndex === 0;
    }
    if (nextBtn) {
      nextBtn.textContent = currentActIndex === 3 ? 'Terminer' : 'Acte suivant';
    }

    bodyEl.appendChild(
      createEl('h3', { className: 'act-panel__heading', text: act.heading })
    );
    bodyEl.appendChild(
      createEl('p', { className: 'act-panel__copy', text: act.copy })
    );

    if (Array.isArray(act.metrics) && act.metrics.length > 0) {
      const metricsGrid = createEl('div', {
        className: 'act-metrics',
        children: act.metrics.map((m) =>
          createEl('div', {
            className: 'act-metric',
            children: [
              createEl('span', { className: 'act-metric__label', text: m.label }),
              createEl('span', { className: 'act-metric__val', text: m.value })
            ]
          })
        )
      });
      bodyEl.appendChild(metricsGrid);
    }

    const isWipProject = currentGame.status === 'En préparation';
    if (currentActIndex === 2 && isWipProject) {
      const workbenchTitle = createEl('p', {
        className: 'eyebrow',
        text: 'POSTE DE DÉVELOPPEMENT EN DIRECT (WIP)'
      });
      const workbenchHost = createEl('div', { className: 'wip-keyboard-host' });
      bodyEl.appendChild(workbenchTitle);
      bodyEl.appendChild(workbenchHost);
      activeKeyboardScene = mountWipKeyboardScene(workbenchHost, findWipSnippet(currentGame));
    }

    if (currentActIndex === 3 && isValidHttpsUrl(currentGame.repoUrl)) {
      const linkRow = createEl('div', {
        className: 'action-row',
        children: [
          createEl('a', {
            className: 'btn btn--secondary btn--sm',
            text: 'Consulter le dépôt GitHub HTTPS',
            attrs: {
              href: currentGame.repoUrl,
              target: '_blank',
              rel: 'noopener noreferrer'
            }
          })
        ]
      });
      bodyEl.appendChild(linkRow);
    }
  }

  function open(game, initialAct = 0) {
    if (!game) return;
    currentGame = game;
    currentActIndex = Math.max(0, Math.min(3, initialAct));
    if (codeEl) {
      codeEl.textContent = `${game.code} / ${game.status.toUpperCase()}`;
    }
    if (titleEl) {
      titleEl.textContent = game.title;
    }
    renderAct();
    if (typeof dialog.showModal === 'function') {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }
  }

  function close() {
    cleanupKeyboard();
    if (dialog.open && typeof dialog.close === 'function') {
      dialog.close();
    } else {
      dialog.removeAttribute('open');
    }
  }

  tabButtons.forEach((btn, idx) => {
    btn.addEventListener('click', () => {
      playUiTick();
      currentActIndex = idx;
      renderAct();
    });
  });

  if (prevBtn) {
    prevBtn.addEventListener('click', () => {
      if (currentActIndex > 0) {
        playUiTick();
        currentActIndex -= 1;
        renderAct();
      }
    });
  }

  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      playUiTick();
      if (currentActIndex < 3) {
        currentActIndex += 1;
        renderAct();
      } else {
        close();
      }
    });
  }

  if (closeBtn) {
    closeBtn.addEventListener('click', () => {
      playUiTick();
      close();
    });
  }

  dialog.addEventListener('close', cleanupKeyboard);

  return { open, close };
}