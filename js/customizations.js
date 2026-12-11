const root = document.documentElement;
// Le thème spatial sombre est l'apparence par défaut; le thème rose reste sélectionnable.
const THEME_KEY = 'orbital_theme_v3';

function setupNavigationFallback() {
  const tabs = [...document.querySelectorAll('.nav-tab[data-tab]')];
  const panels = [...document.querySelectorAll('.view-panel[data-view]')];
  const navigate = (name) => {
    if (!panels.some((panel) => panel.dataset.view === name)) return;
    tabs.forEach((tab) => {
      const active = tab.dataset.tab === name;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
    });
    panels.forEach((panel) => {
      const active = panel.dataset.view === name;
      panel.classList.toggle('is-active', active);
      panel.hidden = !active;
    });
    if (name === 'lancer') requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
    if (name !== 'univers') window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  tabs.forEach((tab) => tab.addEventListener('click', () => navigate(tab.dataset.tab)));
  document.querySelectorAll('[data-jump-view], [data-nav-target]').forEach((el) => el.addEventListener('click', (event) => {
    event.preventDefault(); navigate(el.dataset.jumpView || el.dataset.navTarget);
  }));
}

function setupTheme() {
  const button = document.getElementById('btn-theme-toggle');
  const label = document.getElementById('theme-label');
  if (!button) return;
  const saved = localStorage.getItem(THEME_KEY);
  const theme = saved === 'rose' ? 'rose' : 'space';
  root.dataset.theme = theme;
  const sync = () => {
    const rose = root.dataset.theme === 'rose';
    button.setAttribute('aria-pressed', String(rose));
    button.setAttribute('aria-label', rose ? 'Passer au thème spatial sombre' : 'Passer au thème rose');
    if (label) label.textContent = rose ? 'Rose : On' : 'Rose : Off';
  };
  sync();
  button.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'rose' ? 'space' : 'rose';
    localStorage.setItem(THEME_KEY, root.dataset.theme);
    sync();
  });
}

const LANGUAGES = new Set(['javascript','typescript','python','c#','c++','c','java','kotlin','swift','rust','go','golang','php','ruby','html','css','sql','lua','gdscript','bash','shell','dart','markdown']);
const SYSTEMS = new Set(['windows','linux','macos','mac os','ubuntu','debian','fedora','android','ios','web','browser','playstation','xbox','switch']);
const IDES = new Set(['vscode','vs code','visual studio','intellij','pycharm','webstorm','rider','eclipse','xcode','android studio','unity','unreal engine','godot','neovim','vim']);
const split = (value) => String(value || '').split(/[,;|]/).map((x) => x.trim()).filter(Boolean);
const norm = (value) => value.trim().toLowerCase();

function valuesFor(card, key) {
  const attrNames = key === 'language' ? ['data-languages','data-language'] : key === 'system' ? ['data-systems','data-system','data-platform'] : ['data-ides','data-ide','data-tools'];
  const explicit = attrNames.flatMap((attr) => split(card.getAttribute(attr)));
  const tags = [...card.querySelectorAll('.game-card__tag')].map((el) => el.textContent.trim()).filter(Boolean);
  if (explicit.length) return [...new Set(explicit)];
  return [...new Set(tags.filter((tag) => {
    const value = norm(tag);
    return key === 'language' ? LANGUAGES.has(value) : key === 'system' ? SYSTEMS.has(value) : IDES.has(value);
  }))];
}

function setupFilterToggle() {
  const button = document.getElementById('toggle-project-filters');
  const content = document.getElementById('project-filter-content');
  const label = document.getElementById('filter-toggle-label');
  if (!button || !content) return;
  button.addEventListener('click', () => {
    const expanded = button.getAttribute('aria-expanded') !== 'true';
    button.setAttribute('aria-expanded', String(expanded));
    button.setAttribute('aria-label', expanded ? 'Masquer les filtres' : 'Afficher les filtres');
    content.hidden = !expanded;
    if (label) label.textContent = expanded ? 'Masquer' : 'Afficher';
  });
}

function setupProjectFilters() {
  const grid = document.getElementById('vitrine-grid');
  if (!grid) return;
  const groups = {
    language: document.getElementById('language-filter-options'),
    system: document.getElementById('system-filter-options'),
    ide: document.getElementById('ide-filter-options')
  };
  const selected = { language: new Set(), system: new Set(), ide: new Set() };
  const count = document.getElementById('filter-result-count');
  let signature = '';

  function cards() { return [...grid.querySelectorAll('.game-card')]; }
  function apply() {
    const all = cards();
    let shown = 0;
    all.forEach((card) => {
      const match = Object.entries(selected).every(([key, set]) => !set.size || [...set].some((value) => valuesFor(card, key).some((v) => norm(v) === norm(value))));
      card.hidden = !match;
      if (match) shown++;
    });
    if (count) count.textContent = all.length ? `${shown} projet${shown > 1 ? 's' : ''} affiché${shown > 1 ? 's' : ''} sur ${all.length}` : 'Les projets publiés apparaîtront ici.';
  }

  function rebuildOptions() {
    const all = cards();
    const nextSig = all.map((card) => [card.textContent, ...['data-languages','data-language','data-systems','data-system','data-platform','data-ides','data-ide','data-tools'].map((a) => card.getAttribute(a) || '')].join('|')).join('||');
    if (nextSig === signature) { apply(); return; }
    signature = nextSig;
    for (const [key, container] of Object.entries(groups)) {
      if (!container) continue;
      const opts = [...new Set(all.flatMap((card) => valuesFor(card, key)))].sort((a,b) => a.localeCompare(b, 'fr'));
      container.replaceChildren();
      if (!opts.length) {
        const empty = document.createElement('p'); empty.className = 'filter-empty';
        empty.textContent = all.length ? 'Ajoute ces métadonnées au projet pour filtrer.' : 'Les informations des projets apparaîtront ici.';
        container.append(empty); continue;
      }
      opts.forEach((value) => {
        const label = document.createElement('label'); label.className = 'filter-option';
        const input = document.createElement('input'); input.type = 'checkbox'; input.value = value; input.checked = selected[key].has(value);
        input.addEventListener('change', () => { input.checked ? selected[key].add(value) : selected[key].delete(value); apply(); });
        const text = document.createElement('span'); text.textContent = value;
        label.append(input, text); container.append(label);
      });
    }
    apply();
  }

  document.getElementById('clear-project-filters')?.addEventListener('click', () => {
    Object.values(selected).forEach((set) => set.clear());
    grid.querySelectorAll('.filter-option input').forEach((input) => { input.checked = false; });
    apply();
  });
  new MutationObserver(rebuildOptions).observe(grid, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['data-languages','data-language','data-systems','data-system','data-platform','data-ides','data-ide','data-tools'] });
  rebuildOptions();
}

function setupProjectDie() {
  const canvas = document.getElementById('project-die');
  const rollButton = document.getElementById('btn-roll-project-die');
  const status = document.getElementById('dice-picker-status');
  const result = document.getElementById('dice-project-result');
  const title = document.getElementById('dice-project-title');
  const summary = document.getElementById('dice-project-summary');
  const placeholder = document.getElementById('dice-project-placeholder');
  const sceneWrap = canvas?.closest('.dice-scene');
  let diceScene = null;
  let scenePromise = null;
  let resolveRoll = null;
  let rolling = false;
  let resizeObserver = null;
  let resizeHandler = null;
  let chosen = null;
  let candidates = [];

  // Chaque face du dé correspond à un projet de la vitrine (6 au maximum, piochés au hasard).
  const legend = document.createElement('ol');
  legend.className = 'dice-legend';
  legend.setAttribute('aria-label', 'Projets associés aux faces du dé');
  rollButton?.before(legend);
  const PIP_CHARS = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
  function pickCandidates() {
    const cards = [...document.querySelectorAll('#vitrine-grid .game-card')].filter((card) => !card.hidden);
    for (let i = cards.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [cards[i], cards[j]] = [cards[j], cards[i]];
    }
    candidates = cards.slice(0, 6);
    legend.textContent = '';
    candidates.forEach((card, i) => {
      const li = document.createElement('li');
      li.className = 'dice-legend__item';
      const face = document.createElement('span');
      face.className = 'dice-legend__face';
      face.textContent = String(i + 1);
      face.setAttribute('aria-hidden', 'true');
      const name = document.createElement('span');
      name.className = 'dice-legend__name';
      name.textContent = card.querySelector('.game-card__title')?.textContent?.trim() || 'Projet';
      li.title = `${PIP_CHARS[i]} ${name.textContent}`;
      li.append(face, name);
      legend.append(li);
    });
    legend.hidden = !candidates.length;
  }
  pickCandidates();
  window.addEventListener('orbital:catalog-changed', () => { if (!rolling) pickCandidates(); });
  window.addEventListener('orbital:view', (e) => { if (e.detail?.view === 'lancer' && !rolling && !legend.querySelector('.is-winner')) pickCandidates(); });

  function getScene() {
    if (diceScene) return Promise.resolve(diceScene);
    if (scenePromise) return scenePromise;
    scenePromise = import('./scenes/dice-d6-3d.js').then(({ createDiceD6Scene }) => {
      if (!canvas) throw new Error('Canvas indisponible pour le dé.');
      diceScene = createDiceD6Scene(canvas, {
        onRollComplete(value) {
          if (!resolveRoll) return;
          const done = resolveRoll;
          resolveRoll = null;
          done(value);
        }
      });
      resizeHandler = () => diceScene?.resize();
      window.addEventListener('resize', resizeHandler);
      if ('ResizeObserver' in window) {
        resizeObserver = new ResizeObserver(resizeHandler);
        resizeObserver.observe(canvas);
      }
      return diceScene;
    }).catch((error) => {
      scenePromise = null;
      throw error;
    });
    return scenePromise;
  }

  rollButton?.addEventListener('click', async () => {
    if (rolling) return;
    rolling = true;
    rollButton.disabled = true;
    result.hidden = true;
    if (placeholder) placeholder.hidden = true;
    if (status) status.textContent = 'Le dé est lancé…';
    sceneWrap?.classList.add('is-rolling');

    try {
      const scene = await getScene();
      if (!candidates.length || legend.querySelector('.is-winner')) pickCandidates();
      legend.querySelectorAll('.is-winner').forEach((li) => li.classList.remove('is-winner'));
      const available = candidates;
      const face = Math.floor(Math.random() * Math.max(1, Math.min(6, available.length))) + 1;
      const landedFace = await new Promise((resolve, reject) => {
        const timeout = window.setTimeout(() => {
          resolveRoll = null;
          reject(new Error('Le lancer 3D n’a pas terminé à temps.'));
        }, 10000);
        resolveRoll = (value) => {
          window.clearTimeout(timeout);
          resolve(value);
        };
        try { scene.roll(face); }
        catch (error) { window.clearTimeout(timeout); resolveRoll = null; reject(error); }
      });

      if (!available.length) {
        if (status) status.textContent = `Le dé affiche ${landedFace}, mais aucun projet n’est disponible dans la vitrine.`;
        if (placeholder) placeholder.hidden = false;
        return;
      }
      chosen = available[landedFace - 1] || available[0];
      legend.children[landedFace - 1]?.classList.add('is-winner');
      const name = chosen.querySelector('.game-card__title')?.textContent?.trim() || 'Projet sans titre';
      const detail = chosen.querySelector('.game-card__summary')?.textContent?.trim() || chosen.querySelector('.game-card__genre')?.textContent?.trim() || 'Projet sélectionné dans la vitrine.';
      if (title) title.textContent = name;
      if (summary) summary.textContent = detail;
      result.hidden = false;
      if (status) status.textContent = `Le dé tombe sur ${landedFace} : ${name} !`;
    } catch (error) {
      console.error('Lancer du dé 3D impossible :', error);
      if (status) status.textContent = 'Le dé 3D n’a pas pu se charger. Vérifie que js/scenes/dice-d6-3d.js est présent et servi par le site.';
      if (placeholder) placeholder.hidden = false;
    } finally {
      sceneWrap?.classList.remove('is-rolling');
      rolling = false;
      rollButton.disabled = false;
    }
  });

  // Initialise le dé dès le chargement : il est déjà visible et flotte doucement à l'ouverture de l'onglet.
  getScene().catch((error) => {
    console.error('Initialisation du dé 3D impossible :', error);
    if (status) status.textContent = 'Le dé 3D ne peut pas être dessiné. Vérifie le canvas et le module de scène.';
  });

  document.getElementById('dice-open-showcase')?.addEventListener('click', () => {
    if (!chosen) return;
    document.querySelector('.nav-tab[data-tab="vitrine"]')?.click();
    chosen.scrollIntoView({ behavior: 'smooth', block: 'center' });
    chosen.querySelector('.game-card__actions button, .game-card__actions a, button')?.click();
  });
}

function setupShiftBoost() {
  let active = false;
  const setBoost = (next) => {
    if (active === next) return;
    active = next;
    const scene = window.orbitalSpaceScene;
    if (scene) {
      if (typeof scene.setBoost === 'function') scene.setBoost(next);
      if (typeof scene.setSpeedMultiplier === 'function') scene.setSpeedMultiplier(next ? 1.8 : 1);
      if (typeof scene.setFlightSpeed === 'function') scene.setFlightSpeed(next ? 1.8 : 1);
    }
    window.dispatchEvent(new CustomEvent('orbital:boost', { detail: { active: next, multiplier: next ? 1.8 : 1 } }));
    document.documentElement.classList.toggle('is-boosting', next);
  };
  window.addEventListener('keydown', (event) => { if (event.key === 'Shift' && !event.repeat) setBoost(true); });
  window.addEventListener('keyup', (event) => { if (event.key === 'Shift') setBoost(false); });
  window.addEventListener('blur', () => setBoost(false));
}

setupNavigationFallback();
setupTheme();
setupFilterToggle();
setupProjectFilters();
setupProjectDie();
setupShiftBoost();
