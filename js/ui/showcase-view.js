// js/ui/showcase-view.js
import { GAMES_CATALOG } from '../data/games.js';
import { createEl, clearElement } from '../core/security.js';
import { playUiTick } from '../core/audio.js';
import { ROADMAP_PHASES, getProgress, getDoneList, buildTutorial } from '../data/roadmap.js';

const FILTERS = [
  { key: 'all', label: 'Tous' },
  { key: 'Disponible', label: 'Disponible' },
  { key: 'En préparation', label: 'En préparation' },
  { key: 'En pause', label: 'En pause' }
];

export const STATUSES = ['Disponible', 'En préparation', 'En pause', 'Indisponible'];
const STATUS_BADGE = { 'Disponible': 'badge--green', 'En préparation': 'badge--pink', 'En pause': 'badge--violet', 'Indisponible': 'badge--yellow', 'Archivé': 'badge--yellow' };

function progressBar(pct, label) {
  const bar = createEl('div', { className: 'progress', attrs: { role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(pct), 'aria-label': label || 'Avancement' } });
  const fill = createEl('div', { className: 'progress__fill' });
  fill.style.width = `${pct}%`;
  bar.appendChild(fill);
  return bar;
}

function copyText(text, btn) {
  const done = () => { const old = btn.textContent; btn.textContent = 'Copié !'; setTimeout(() => { btn.textContent = old; }, 1400); };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(done, () => {});
  } else {
    const ta = createEl('textarea', { attrs: { 'aria-hidden': 'true' } });
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); done(); } catch { /* copie impossible */ }
    ta.remove();
  }
}

function codeBlock(text, label) {
  const btn = createEl('button', { className: 'btn btn--utility btn--sm', text: 'Copier', attrs: { type: 'button', 'aria-label': `Copier : ${label}` } });
  btn.addEventListener('click', () => { playUiTick(); copyText(text, btn); });
  return createEl('div', { className: 'codeblock', children: [
    createEl('pre', { className: 'codeblock__pre', text }),
    btn
  ] });
}

function renderRoadmap(body, game, handlers) {
  const pct = getProgress(game);
  const done = new Set(getDoneList(game));
  const unlocked = handlers.isUnlocked();
  body.appendChild(createEl('h4', { className: 'fiche__heading', text: unlocked ? `Feuille de route · ${pct} %` : 'Feuille de route' }));
  if (unlocked) body.appendChild(progressBar(pct, `Avancement de ${game.title}`));
  body.appendChild(createEl('p', { className: 'roadmap__hint', text: unlocked
    ? 'Cochez une phase terminée : le pourcentage se met à jour partout (carte, planète, Univers 3D).'
    : 'Consultez les étapes prévues pour ce projet. Connectez-vous au Coffre pour gérer son avancement et ouvrir le tutoriel.' }));
  const list = createEl('ol', { className: 'roadmap' });
  ROADMAP_PHASES.forEach((ph, i) => {
    const isDone = unlocked && done.has(i);
    const cb = createEl('input', { attrs: { type: 'checkbox', id: `rm-${game.id}-${i}`, disabled: !unlocked, checked: isDone } });
    cb.checked = isDone;
    cb.addEventListener('change', () => { playUiTick(); handlers.onToggleStep(game, i, cb.checked); });
    list.appendChild(createEl('li', { className: `roadmap__item${isDone ? ' is-done' : ''}`, children: [
      cb,
      createEl('label', { attrs: { for: `rm-${game.id}-${i}` }, children: [
        createEl('strong', { text: `${i + 1}. ${ph.title}` }),
        createEl('span', { text: ph.goal })
      ] })
    ] }));
  });
  body.appendChild(list);
}

function renderTuto(body, game) {
  const t = buildTutorial(game);
  const sec = (title) => body.appendChild(createEl('h5', { className: 'tuto__title', text: title }));
  body.appendChild(createEl('h4', { className: 'fiche__heading', text: `Tutoriel Claude Code : ${game.title}` }));
  body.appendChild(createEl('p', { text: `${t.intro} Profil technique détecté : ${t.label}.` }));

  sec('1. Préparer l’ordinateur');
  body.appendChild(createEl('ul', { className: 'tuto__list', children: t.prerequisites.map((x) => createEl('li', { text: x })) }));

  sec('2. Créer le dossier et lancer Claude Code');
  body.appendChild(codeBlock(t.setup.join('\n'), 'commandes de démarrage'));

  sec('3. Plugins, serveurs MCP et outils à ajouter');
  body.appendChild(createEl('ul', { className: 'tuto__list', children: t.tools.map((x) => createEl('li', { children: [
    createEl('strong', { text: x.name }),
    createEl('span', { text: ` : ${x.why}` }),
    codeBlock(x.command, x.name)
  ] })) }));
  body.appendChild(createEl('p', { className: 'roadmap__hint', text: 'Dans Claude Code, tapez /plugin pour parcourir les plugins et /mcp pour vérifier les serveurs connectés.' }));

  sec('4. Fichier CLAUDE.md (à enregistrer à la racine du projet)');
  body.appendChild(codeBlock(t.claudeMd, 'fichier CLAUDE.md'));

  sec('5. Prompt de démarrage (mode plan)');
  body.appendChild(codeBlock(t.kickoff, 'prompt de démarrage'));

  sec('6. Les 7 étapes, un prompt chacune');
  t.steps.forEach((st) => {
    const det = createEl('details', { className: 'tuto__step' });
    det.appendChild(createEl('summary', { text: `Étape ${st.index + 1} : ${st.title}` }));
    det.appendChild(createEl('p', { text: st.goal }));
    det.appendChild(codeBlock(st.prompt, `prompt de l’étape ${st.index + 1}`));
    det.appendChild(createEl('p', { className: 'tuto__check', text: `Vous avez fini quand : ${st.check}` }));
    body.appendChild(det);
  });

  sec('7. Conseils');
  body.appendChild(createEl('ul', { className: 'tuto__list', children: t.tips.map((x) => createEl('li', { text: x })) }));
}

function buildFiche(game, handlers) {
  const acts = Array.isArray(game.acts) ? game.acts : [];
  const fiche = createEl('div', { className: 'game-card__fiche', attrs: { hidden: true } });
  const tabs = createEl('div', { className: 'fiche__tabs', attrs: { role: 'tablist' } });
  const body = createEl('div', { className: 'fiche__body' });
  const views = [];
  const images = [game.coverUrl, ...(Array.isArray(game.screenshots) ? game.screenshots : [])].filter((url) => /^https:\/\//i.test(String(url || '')));
  if (images.length) views.push({ label: 'Visuels', render() {
    const gallery = createEl('div', { className: 'project-gallery' });
    images.forEach((url, i) => gallery.appendChild(createEl('img', { attrs: { src: url, alt: `${game.title} — visuel ${i + 1}`, loading: 'lazy' } })));
    body.appendChild(gallery);
  } });

  acts.forEach((act, i) => {
    views.push({ label: `Acte ${['I', 'II', 'III', 'IV'][i] || i + 1}`, render() {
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
    } });
  });
  views.push({ label: 'Feuille de route', render: () => renderRoadmap(body, game, handlers) });
  if (handlers.isUnlocked()) views.push({ label: 'Tuto Claude Code', render: () => renderTuto(body, game) });

  const btns = [];
  function show(i) {
    btns.forEach((b, k) => { b.classList.toggle('is-active', k === i); b.setAttribute('aria-selected', String(k === i)); });
    clearElement(body);
    views[i].render();
    fiche.dataset.view = String(i);
  }
  views.forEach((v, i) => {
    const b = createEl('button', { className: 'act-tab', text: v.label, attrs: { type: 'button', role: 'tab' } });
    b.addEventListener('click', () => { playUiTick(); show(i); });
    btns.push(b);
    tabs.appendChild(b);
  });
  fiche.append(tabs, body);
  show(0);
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
  if (Array.isArray(game.languages)) card.dataset.languages = game.languages.join(', ');
  if (Array.isArray(game.systems)) card.dataset.systems = game.systems.join(', ');
  if (Array.isArray(game.tools)) card.dataset.ides = game.tools.join(', ');

  const tags = [
    game.stack && createEl('li', { className: 'game-card__tag game-card__tag--stack', text: game.stack }),
    game.filterKey && createEl('li', { className: 'game-card__tag game-card__tag--cat', text: game.filterKey })
  ];

  const inspect = createEl('button', {
    className: 'btn btn--primary btn--sm',
    text: 'Inspecter',
    attrs: { type: 'button', 'aria-label': `Inspecter la fiche de ${game.title}` }
  });
  const fiche = buildFiche(game, handlers);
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

  const cardContent = [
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
    createEl('p', { className: 'game-card__summary', text: game.tagline || '' })
  ];
  if (/^https:\/\//i.test(String(game.coverUrl || ''))) {
    cardContent.unshift(createEl('img', { className: 'game-card__cover', attrs: { src: game.coverUrl, alt: `Illustration de ${game.title}`, loading: 'lazy' } }));
  }
  if (handlers.isUnlocked()) {
    cardContent.push(createEl('div', { className: 'game-card__progress', children: [
      createEl('span', { className: 'game-card__progress-label', text: `Avancement ${getProgress(game)} %` }),
      progressBar(getProgress(game), `Avancement de ${game.title}`)
    ] }));
  }
  cardContent.push(
    createEl('ul', { className: 'game-card__tags', children: tags }),
    createEl('div', { className: 'game-card__actions', children: [inspect, planet] }),
    fiche
  );
  card.append(...cardContent);
  return card;
}

export function initShowcaseView({ onOpenFourActs, onFocusPlanet3D, onRoadmapChange } = {}) {
  const grid = document.getElementById('vitrine-grid');
  const root = document.documentElement;
  root.classList.add('vault-locked');
  const games = [...GAMES_CATALOG];
  // Migration de l'ancien statut : « Archivé » devient désormais « Indisponible ».
  games.forEach((game) => {
    if (game.status === 'Archivé') game.status = 'Indisponible';
  });
  let activeFilter = 'all';
  let unlocked = false;
  const handlers = {
    onOpenFourActs,
    onFocusPlanet3D,
    isUnlocked: () => unlocked,
    onToggleStep(game, index, checked) {
      const set = new Set(getDoneList(game));
      if (checked) set.add(index); else set.delete(index);
      const done = [...set].sort((a, b) => a - b);
      const open = grid && grid.querySelector(`[data-game-id="${CSS.escape(String(game.id))}"]`);
      const wasOpen = open && open.classList.contains('game-card--open');
      const view = open && open.querySelector('.game-card__fiche')?.dataset.view;
      game.done = done;
      if (typeof onRoadmapChange === 'function') onRoadmapChange(game.id, done);
      render();
      const fresh = grid && grid.querySelector(`[data-game-id="${CSS.escape(String(game.id))}"]`);
      if (fresh && wasOpen) {
        fresh.__setOpen?.(true);
        const tabBtns = fresh.querySelectorAll('.act-tab');
        if (view && tabBtns[Number(view)]) tabBtns[Number(view)].click();
      }
    }
  };

  function setUnlocked(value) {
    unlocked = Boolean(value);
    root.classList.toggle('vault-locked', !unlocked);
    render();
  }

  let filterBar = null;
  let filterChips = null;
  let searchQuery = '';
  if (grid && grid.parentElement) {
    filterBar = createEl('div', { className: 'showcase-filters', attrs: { role: 'group', 'aria-label': 'Filtrer les projets' } });
    const searchInput = createEl('input', { className: 'form-input showcase-search__input', attrs: { type: 'search', placeholder: 'Rechercher un projet, genre ou technologie…', 'aria-label': 'Rechercher dans la Vitrine' } });
    const searchWrap = createEl('label', { className: 'showcase-search', children: [
      createEl('span', { className: 'showcase-search__icon', text: '⌕', attrs: { 'aria-hidden': 'true' } }), searchInput
    ] });
    searchInput.addEventListener('input', () => { searchQuery = searchInput.value.trim().toLocaleLowerCase('fr'); render(); });
    filterChips = createEl('div', { className: 'showcase-filter-chips' });
    filterBar.append(searchWrap, filterChips);
    grid.parentElement.insertBefore(filterBar, grid);
  }

  function renderFilters() {
    if (!filterChips) return;
    clearElement(filterChips);
    FILTERS.forEach((f) => {
      const btn = createEl('button', {
        className: `filter-chip${f.key === activeFilter ? ' is-active' : ''}`,
        text: f.label,
        attrs: { type: 'button', 'aria-pressed': f.key === activeFilter },
        dataset: { filter: f.key }
      });
      btn.setAttribute('aria-pressed', String(f.key === activeFilter));
      btn.addEventListener('click', () => { playUiTick(); activeFilter = f.key; render(); });
      filterChips.appendChild(btn);
    });
  }

  function render() {
    renderFilters();
    if (!grid) return;
    clearElement(grid);
    const visibleGames = games
      .filter((g) => g.status !== 'Indisponible' && g.status !== 'Archivé')
      .filter((g) => activeFilter === 'all' || g.status === activeFilter)
      .filter((g) => !searchQuery || JSON.stringify(g).toLocaleLowerCase('fr').includes(searchQuery));
    if (!visibleGames.length) grid.appendChild(createEl('p', { className: 'showcase-empty', text: searchQuery ? `Aucun projet ne correspond à « ${searchQuery} ».` : 'Aucun projet ne correspond à ce filtre.' }));
    visibleGames.forEach((g, i) => {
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
    if (created.status === 'Archivé') created.status = 'Indisponible';
    games.push(created);
    // Le catalogue partagé alimente aussi l'Univers 3D (planète au prochain chargement de la scène)
    if (!GAMES_CATALOG.some((g) => g.id === id)) GAMES_CATALOG.push(created);
    render();
  }

  function updateGame(id, patch) {
    const g = games.find((x) => String(x.id) === String(id));
    if (!g || !patch || typeof patch !== 'object' || Array.isArray(patch)) return;
    Object.entries(patch).forEach(([key, rawValue]) => {
      if (['id', 'isUserCreated', '__proto__', 'prototype', 'constructor'].includes(key) || rawValue === undefined) return;
      if (key === 'status' && rawValue === 'Archivé') { g.status = 'Indisponible'; return; }
      if (key === 'done') {
        if (Array.isArray(rawValue)) g.done = getDoneList({ done: rawValue });
        return;
      }
      try { g[key] = JSON.parse(JSON.stringify(rawValue)); }
      catch { g[key] = rawValue; }
    });
    const shared = GAMES_CATALOG.find((item) => String(item.id) === String(id));
    if (shared && shared !== g) {
      Object.entries(g).forEach(([key, value]) => {
        if (['id', 'isUserCreated', '__proto__', 'prototype', 'constructor'].includes(key)) return;
        try { shared[key] = JSON.parse(JSON.stringify(value)); }
        catch { shared[key] = value; }
      });
    }
    render();
  }

  function getGames() { return games; }

  function moveProject(id, direction) {
    const index = games.findIndex((game) => String(game.id) === String(id));
    const target = index + Number(direction);
    if (index < 0 || target < 0 || target >= games.length) return [...games];
    [games[index], games[target]] = [games[target], games[index]];
    GAMES_CATALOG.splice(0, GAMES_CATALOG.length, ...games);
    render();
    return [...games];
  }

  function createPreviewCard(game) { return buildCard({ ...game }, handlers); }

  function setGames(replacement) {
    if (!Array.isArray(replacement)) return;
    games.splice(0, games.length, ...replacement.map((game) => ({
      acts: [], orbitColor: '#EC4899', orbitRadius: 240, orbitSpeed: 0.2, bodyRadius: 12,
      status: 'En préparation', filterKey: 'prototype', ...game,
      id: String(game.id), title: String(game.title || 'Projet sans titre')
    })));
    GAMES_CATALOG.splice(0, GAMES_CATALOG.length, ...games);
    render();
  }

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
  return { addPublishedGame, removePublishedGame, updateGame, getGames, setGames, moveProject, createPreviewCard, setUnlocked, render, openGame };
}
