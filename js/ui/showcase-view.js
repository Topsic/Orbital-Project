// js/ui/showcase-view.js
import { GAMES_CATALOG } from '../data/games.js';
import { createEl, clearElement } from '../core/security.js';
import { playUiTick } from '../core/audio.js';

const FILTERS = [
  { key: 'all', label: 'Tous' },
  { key: 'production', label: 'Productions' },
  { key: 'prototype', label: 'Prototypes' },
  { key: 'archive', label: 'Archives' }
];

export const STATUSES = ['Disponible', 'En préparation', 'En pause', 'Archivé'];
const STATUS_BADGE = { 'Disponible': 'badge--green', 'En préparation': 'badge--pink', 'En pause': 'badge--violet', 'Archivé': 'badge--yellow' };
const EDITABLE = ['title', 'status', 'filterKey', 'genre', 'stack', 'tagline', 'repoUrl', 'acts'];

function buildFiche(game) {
  const acts = Array.isArray(game.acts) ? game.acts : [];
  const fiche = createEl('div', { className: 'game-card__fiche', attrs: { hidden: true } });
  if (acts.length === 0) {
    fiche.appendChild(createEl('p', { text: 'Fiche détaillée à venir.' }));
    return fiche;
  }
  const tabs = createEl('div', { className: 'fiche__tabs', attrs: { role: 'tablist' } });
  const body = createEl('div', { className: 'fiche__body' });
  const tabBtns = [];

  function showAct(i) {
    const act = acts[i];
    tabBtns.forEach((b, k) => {
      b.classList.toggle('is-active', k === i);
      b.setAttribute('aria-selected', String(k === i));
    });
    clearElement(body);
    body.appendChild(createEl('h4', { className: 'fiche__heading', text: act.heading || `Acte ${i + 1}` }));
    body.appendChild(createEl('p', { text: act.copy || '' }));
    const metrics = Array.isArray(act.metrics) ? act.metrics : [];
    if (metrics.length) {
      body.appendChild(createEl('ul', { className: 'fiche__metrics', children: metrics.map((m) =>
        createEl('li', { className: 'metric', children: [
          createEl('span', { className: 'metric__label', text: m.label }),
          createEl('span', { className: 'metric__value', text: m.value })
        ] })) }));
    }
  }

  acts.forEach((act, i) => {
    const b = createEl('button', { className: 'act-tab', text: `Acte ${['I', 'II', 'III', 'IV'][i] || i + 1}`, attrs: { type: 'button', role: 'tab' } });
    b.addEventListener('click', () => { playUiTick(); showAct(i); });
    tabBtns.push(b);
    tabs.appendChild(b);
  });
  fiche.append(tabs, body);
  showAct(0);
  if (/^https:\/\//i.test(game.repoUrl || '')) {
    fiche.appendChild(createEl('a', { className: 'fiche__repo', text: 'Voir le dépôt', attrs: { href: game.repoUrl, target: '_blank', rel: 'noopener noreferrer' } }));
  }
  return fiche;
}

function buildCard(game, handlers) {
  const accent = /^#[0-9a-f]{3,8}$/i.test(game.orbitColor || '') ? game.orbitColor : '#FACC15';
  const card = createEl('article', {
    className: 'game-card',
    dataset: { gameId: game.id, filterKey: game.filterKey || '' },
    attrs: { tabindex: '-1' }
  });
  card.style.setProperty('--accent', accent);

  const tags = [
    game.stack && createEl('li', { className: 'game-card__tag game-card__tag--stack', text: game.stack }),
    game.filterKey && createEl('li', { className: 'game-card__tag game-card__tag--cat', text: game.filterKey })
  ];

  const inspect = createEl('button', {
    className: 'btn btn--primary btn--sm',
    text: 'Inspecter',
    attrs: { type: 'button', 'aria-label': `Inspecter la fiche de ${game.title}` }
  });
  const fiche = buildFiche(game);
  inspect.setAttribute('aria-expanded', 'false');
  function setOpen(open) {
    fiche.hidden = !open;
    card.classList.toggle('game-card--open', open);
    inspect.setAttribute('aria-expanded', String(open));
    inspect.textContent = open ? 'Refermer' : 'Inspecter';
  }
  inspect.addEventListener('click', () => { playUiTick(); setOpen(fiche.hidden); });
  card.__setOpen = setOpen;

  const planet = createEl('button', {
    className: 'btn btn--secondary btn--sm',
    text: 'Voir en 3D',
    attrs: { type: 'button', 'aria-label': `Voir ${game.title} dans l'Univers 3D` }
  });
  planet.addEventListener('click', () => { playUiTick(); handlers.onFocusPlanet3D?.(game); });

  card.append(
    createEl('div', { className: 'game-card__top', children: [
      createEl('span', { className: 'game-card__code', text: game.code || 'PRJ-??' }),
      createEl('span', { className: `badge ${STATUS_BADGE[game.status] || ''}`.trim(), text: game.status || 'Projet' })
    ] }),
    createEl('div', { className: 'game-card__head', children: [
      createEl('span', { className: 'game-card__planet', attrs: { 'aria-hidden': 'true' } }),
      createEl('div', { children: [
        createEl('h3', { className: 'game-card__title', text: game.title }),
        createEl('p', { className: 'game-card__genre', text: game.genre || '' })
      ] })
    ] }),
    createEl('p', { className: 'game-card__summary', text: game.tagline || '' }),
    createEl('ul', { className: 'game-card__tags', children: tags }),
    createEl('div', { className: 'game-card__actions', children: [inspect, planet] }),
    fiche
  );
  return card;
}

export function initShowcaseView({ onOpenFourActs, onFocusPlanet3D } = {}) {
  const grid = document.getElementById('vitrine-grid');
  const games = [...GAMES_CATALOG];
  let activeFilter = 'all';
  const handlers = { onOpenFourActs, onFocusPlanet3D };

  let filterBar = null;
  if (grid && grid.parentElement) {
    filterBar = createEl('div', { className: 'showcase-filters', attrs: { role: 'group', 'aria-label': 'Filtrer les projets' } });
    grid.parentElement.insertBefore(filterBar, grid);
  }

  function renderFilters() {
    if (!filterBar) return;
    clearElement(filterBar);
    FILTERS.forEach((f) => {
      const btn = createEl('button', {
        className: `filter-chip${f.key === activeFilter ? ' is-active' : ''}`,
        text: f.label,
        attrs: { type: 'button', 'aria-pressed': f.key === activeFilter },
        dataset: { filter: f.key }
      });
      btn.setAttribute('aria-pressed', String(f.key === activeFilter));
      btn.addEventListener('click', () => { playUiTick(); activeFilter = f.key; render(); });
      filterBar.appendChild(btn);
    });
  }

  function render() {
    renderFilters();
    if (!grid) return;
    clearElement(grid);
    games
      .filter((g) => activeFilter === 'all' || g.filterKey === activeFilter)
      .forEach((g, i) => {
        const card = buildCard(g, handlers);
        card.style.animationDelay = `${Math.min(i * 60, 480)}ms`;
        grid.appendChild(card);
      });
  }

  function removePublishedGame(concept) {
    const id = concept && concept.id;
    const i = games.findIndex((g) => g.id === id);
    if (i >= 0) games.splice(i, 1);
    const j = GAMES_CATALOG.findIndex((g) => g.id === id);
    if (j >= 0) GAMES_CATALOG.splice(j, 1);
    render();
  }

  function addPublishedGame(concept) {
    if (!concept || typeof concept !== 'object') return;
    const id = String(concept.id || `concept-${Date.now()}`);
    if (games.some((g) => g.id === id)) return;
    const created = {
      acts: [],
      orbitColor: '#EC4899',
      orbitRadius: 240,
      orbitSpeed: 0.2,
      bodyRadius: 12,
      status: 'En préparation',
      filterKey: 'prototype',
      ...concept,
      id,
      code: concept.code || `PRJ-${String(games.length + 1).padStart(2, '0')}`,
      title: String(concept.title || 'Concept sans titre')
    };
    games.push(created);
    // Le catalogue partagé alimente aussi l'Univers 3D (planète au prochain chargement de la scène)
    if (!GAMES_CATALOG.some((g) => g.id === id)) GAMES_CATALOG.push(created);
    render();
  }

  function updateGame(id, patch) {
    const g = games.find((x) => x.id === id);
    if (!g || !patch || typeof patch !== 'object') return;
    EDITABLE.forEach((k) => {
      if (!(k in patch) || patch[k] === undefined || patch[k] === null) return;
      if (k === 'acts') {
        if (Array.isArray(patch.acts)) g.acts = JSON.parse(JSON.stringify(patch.acts));
      } else {
        g[k] = String(patch[k]);
      }
    });
    render();
  }

  function getGames() { return games; }

  function openGame(game) {
    if (!game) return;
    activeFilter = 'all';
    render();
    const card = grid && grid.querySelector(`[data-game-id="${CSS.escape(String(game.id))}"]`);
    if (card) {
      card.__setOpen?.(true);
      card.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  render();
  return { addPublishedGame, removePublishedGame, updateGame, getGames, render, openGame };
}
