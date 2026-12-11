// js/ui/showcase-view.js
import { GAMES_CATALOG } from '../data/games.js';
import { createEl, clearElement } from '../core/security.js';
import { playUiTick } from '../core/audio.js';
import { ROADMAP_PHASES, getProgress, getDoneList, buildTutorial } from '../data/roadmap.js';
import { PROJECT_KINDS } from '../data/project-kinds.js';
import { getKind, getStage, getJournal, formatMonth } from '../data/project-meta.js';

// ---------- Réactions des visiteurs (branchées sur Supabase par main.js) ----------
const REACTION_EMOJIS = ['🚀', '❤️', '⭐', '😂'];
let reactionsBackend = null;
let reactionsCache = null;
const reactedThisVisit = new Set();
export function setReactionsBackend(backend) {
  reactionsBackend = backend;
  reactionsCache = null;
}
function reactionsRow(game) {
  if (!reactionsBackend) return null;
  const row = createEl('div', { className: 'reactions', attrs: { role: 'group', 'aria-label': `Réagir à ${game.title}` } });
  const buttons = REACTION_EMOJIS.map((emoji) => {
    const count = createEl('span', { className: 'reactions__count', text: '0' });
    const btn = createEl('button', { className: 'reactions__btn', attrs: { type: 'button', 'aria-label': `Réagir ${emoji}` }, children: [createEl('span', { text: emoji, attrs: { 'aria-hidden': 'true' } }), count] });
    btn.addEventListener('click', async () => {
      const key = `${game.id}|${emoji}`;
      if (reactedThisVisit.has(key)) return;
      reactedThisVisit.add(key);
      btn.classList.add('is-done');
      btn.disabled = true;
      count.textContent = String(Number(count.textContent) + 1);
      try {
        const n = await reactionsBackend.add(game.id, emoji);
        if (n) count.textContent = String(n);
      } catch { /* le compteur local suffit */ }
    });
    return { emoji, btn, count };
  });
  row.append(createEl('span', { className: 'reactions__label', text: 'Votre avis :' }), ...buttons.map((b) => b.btn));
  (reactionsCache = reactionsCache || reactionsBackend.read()).then((map) => {
    if (!map) { row.remove(); return; } // table pas encore créée : on cache les réactions
    const counts = map.get(String(game.id)) || {};
    buttons.forEach((b) => { if (!b.btn.disabled) b.count.textContent = String(counts[b.emoji] || 0); });
  }).catch(() => row.remove());
  return row;
}

/** Aperçu automatique : capture du site (lien « site / démo ») ou image de partage du dépôt GitHub. */
export function previewUrl(game) {
  if (/^https:\/\//i.test(String(game?.coverUrl || ''))) return game.coverUrl;
  const site = String(game?.siteUrl || '').trim();
  if (/^https:\/\/[^\s]+$/i.test(site)) return `https://image.thum.io/get/width/960/crop/600/noanimate/${site}`;
  const m = /^https:\/\/github\.com\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+?)(?:\.git)?\/?$/i.exec(String(game?.repoUrl || '').trim());
  if (m) return `https://opengraph.githubassets.com/orbital/${m[1]}/${m[2]}`;
  return '';
}

// Infos publiques des dépôts GitHub (dernier push, étoiles, langage), gardées en mémoire seulement.
const githubCache = new Map();
function parseGithubRepo(url) {
  const m = /^https:\/\/github\.com\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+?)(?:\.git)?\/?$/i.exec(String(url || '').trim());
  return m ? `${m[1]}/${m[2]}` : null;
}
function fetchGithubInfo(repo) {
  if (!githubCache.has(repo)) {
    githubCache.set(repo, fetch(`https://api.github.com/repos/${repo}`, { headers: { Accept: 'application/vnd.github+json' } })
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null));
  }
  return githubCache.get(repo);
}
function relativeDate(iso) {
  const days = Math.round((Date.now() - new Date(iso).getTime()) / 86400000);
  if (!Number.isFinite(days)) return '';
  if (days <= 0) return 'aujourd’hui';
  if (days === 1) return 'hier';
  if (days < 31) return `il y a ${days} jours`;
  if (days < 365) return `il y a ${Math.round(days / 30)} mois`;
  return `il y a ${Math.round(days / 365)} an(s)`;
}
function githubPanel(game) {
  const repo = parseGithubRepo(game.repoUrl);
  if (!repo) return null;
  const box = createEl('div', { className: 'github-info', attrs: { 'aria-live': 'polite' }, children: [
    createEl('span', { className: 'github-info__label', text: 'GitHub' }),
    createEl('span', { className: 'github-info__text', text: 'Chargement des infos du dépôt…' })
  ] });
  fetchGithubInfo(repo).then((info) => {
    const text = box.querySelector('.github-info__text');
    if (!info) { box.remove(); return; }
    const bits = [
      info.pushed_at && `Dernière activité ${relativeDate(info.pushed_at)}`,
      info.language && `Langage principal : ${info.language}`,
      `★ ${Number(info.stargazers_count) || 0}`
    ].filter(Boolean);
    text.textContent = bits.join(' · ');
  });
  return box;
}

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
  const journal = getJournal(game);
  if (journal.length) views.push({ label: 'Journal de bord', render() {
    body.appendChild(createEl('h4', { className: 'fiche__heading', text: `Journal de bord · ${journal.length} note(s)` }));
    body.appendChild(createEl('ol', { className: 'journal', children: journal.map((e) => createEl('li', { className: 'journal__item', children: [
      createEl('time', { className: 'journal__date', text: e.date ? new Date(`${e.date}T12:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : 'Sans date', attrs: e.date ? { datetime: e.date } : {} }),
      createEl('p', { text: e.text })
    ] })) }));
  } });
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
  const dates = [game.startedAt && `Commencé en ${formatMonth(game.startedAt)}`, game.endedAt && `terminé en ${formatMonth(game.endedAt)}`].filter((d) => d && !d.endsWith(' '));
  if (dates.length) fiche.appendChild(createEl('p', { className: 'fiche__dates', text: dates.join(', ') + '.' }));
  const gh = githubPanel(game);
  if (gh) fiche.appendChild(gh);
  const reactions = reactionsRow(game);
  if (reactions) fiche.appendChild(reactions);
  if (/^https:\/\//i.test(game.siteUrl || '')) {
    fiche.appendChild(createEl('a', { className: 'fiche__repo', text: 'Ouvrir le site / la démo', attrs: { href: game.siteUrl, target: '_blank', rel: 'noopener noreferrer' } }));
  }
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

  const kind = getKind(game);
  const stage = getStage(game);
  card.dataset.kind = kind.id;
  card.style.setProperty('--kind-color', kind.color);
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
  inspect.addEventListener('click', () => {
    playUiTick();
    const opening = fiche.hidden;
    setOpen(opening);
    if (opening) {
      handlers.onOpenProject?.(game.id);
      window.dispatchEvent(new CustomEvent('orbital:project-opened', { detail: { id: game.id } }));
    }
  });
  card.__setOpen = setOpen;

  const planet = createEl('button', {
    className: 'btn btn--secondary btn--sm',
    text: 'Voir en 3D',
    attrs: { type: 'button', 'aria-label': `Voir ${game.title} dans l'Univers 3D` }
  });
  planet.addEventListener('click', () => { playUiTick(); handlers.onFocusPlanet3D?.(game); });

  const share = createEl('button', {
    className: 'btn btn--utility btn--sm',
    text: 'Partager',
    attrs: { type: 'button', 'aria-label': `Copier le lien de ${game.title}` }
  });
  share.addEventListener('click', async () => {
    playUiTick();
    const url = typeof window.orbitalProjectLink === 'function' ? window.orbitalProjectLink(game.id) : window.location.href;
    if (navigator.share && matchMedia('(pointer: coarse)').matches) {
      try { await navigator.share({ title: game.title, text: game.tagline || '', url }); return; } catch { /* annulé : on copie */ }
    }
    copyText(url, share);
  });

  const cardContent = [
    createEl('div', { className: 'game-card__top', children: [
      createEl('span', { className: 'game-card__code', text: game.code || 'PRJ-??' }),
      createEl('span', { className: 'kind-badge', text: `${kind.icon} ${kind.label}` }),
      createEl('span', { className: `badge ${STATUS_BADGE[game.status] || ''}`.trim(), text: game.status || 'Projet' })
    ] }),
    createEl('div', { className: 'game-card__head', children: [
      createEl('span', { className: `game-card__planet game-card__planet--${stage.key}`, attrs: { 'aria-hidden': 'true' } }),
      createEl('div', { children: [
        createEl('h3', { className: 'game-card__title', text: game.title }),
        createEl('p', { className: 'game-card__genre', text: game.genre || '' }),
        createEl('p', { className: 'game-card__stage', text: `${stage.label} · ${stage.text}` })
      ] })
    ] }),
    createEl('p', { className: 'game-card__summary', text: game.tagline || '' })
  ];
  const preview = previewUrl(game);
  if (preview) {
    const img = createEl('img', { className: 'game-card__cover', attrs: { src: preview, alt: `Aperçu de ${game.title}`, loading: 'lazy', referrerpolicy: 'no-referrer' } });
    img.addEventListener('error', () => img.remove(), { once: true });
    cardContent.unshift(img);
  }
  if (handlers.isUnlocked()) {
    cardContent.push(createEl('div', { className: 'game-card__progress', children: [
      createEl('span', { className: 'game-card__progress-label', text: `Avancement ${getProgress(game)} %` }),
      progressBar(getProgress(game), `Avancement de ${game.title}`)
    ] }));
  }
  cardContent.push(
    createEl('ul', { className: 'game-card__tags', children: tags }),
    createEl('div', { className: 'game-card__actions', children: [inspect, planet, share] }),
    fiche
  );
  card.append(...cardContent);
  return card;
}

export function initShowcaseView({ onOpenFourActs, onFocusPlanet3D, onRoadmapChange, onOpenProject } = {}) {
  const grid = document.getElementById('vitrine-grid');
  const root = document.documentElement;
  root.classList.add('vault-locked');
  const games = [...GAMES_CATALOG];
  // Migration de l'ancien statut : « Archivé » devient désormais « Indisponible ».
  games.forEach((game) => {
    if (game.status === 'Archivé') game.status = 'Indisponible';
  });
  let activeFilter = 'all';
  let activeKind = 'all';
  let unlocked = false;
  const handlers = {
    onOpenProject,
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
  let kindChips = null;
  let searchQuery = '';
  if (grid && grid.parentElement) {
    filterBar = createEl('div', { className: 'showcase-filters', attrs: { role: 'group', 'aria-label': 'Filtrer les projets' } });
    const searchInput = createEl('input', { className: 'form-input showcase-search__input', attrs: { type: 'search', placeholder: 'Rechercher un projet, genre ou technologie…', 'aria-label': 'Rechercher dans la Vitrine' } });
    const searchWrap = createEl('label', { className: 'showcase-search', children: [
      createEl('span', { className: 'showcase-search__icon', text: '⌕', attrs: { 'aria-hidden': 'true' } }), searchInput
    ] });
    searchInput.addEventListener('input', () => { searchQuery = searchInput.value.trim().toLocaleLowerCase('fr'); render(); });
    filterChips = createEl('div', { className: 'showcase-filter-chips' });
    kindChips = createEl('div', { className: 'showcase-filter-chips showcase-kind-chips', attrs: { role: 'group', 'aria-label': 'Filtrer par type de projet' } });
    filterBar.append(searchWrap, filterChips, kindChips);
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
    if (!kindChips) return;
    clearElement(kindChips);
    const visible = games.filter((g) => g.status !== 'Indisponible' && g.status !== 'Archivé');
    const counts = new Map();
    visible.forEach((g) => { const k = getKind(g).id; counts.set(k, (counts.get(k) || 0) + 1); });
    const options = [{ id: 'all', label: 'Tous les types', icon: '✦', n: visible.length }, ...PROJECT_KINDS.filter((k) => counts.has(k.id)).map((k) => ({ ...k, n: counts.get(k.id) }))];
    if (activeKind !== 'all' && !counts.has(activeKind)) activeKind = 'all';
    options.forEach((k) => {
      const on = k.id === activeKind;
      const btn = createEl('button', { className: `filter-chip filter-chip--kind${on ? ' is-active' : ''}`, text: `${k.icon} ${k.label} (${k.n})`, attrs: { type: 'button' }, dataset: { kind: k.id } });
      btn.setAttribute('aria-pressed', String(on));
      btn.addEventListener('click', () => { playUiTick(); activeKind = k.id; render(); });
      kindChips.appendChild(btn);
    });
  }

  function render() {
    renderFilters();
    if (!grid) return;
    clearElement(grid);
    const visibleGames = games
      .filter((g) => g.status !== 'Indisponible' && g.status !== 'Archivé')
      .filter((g) => activeFilter === 'all' || g.status === activeFilter)
      .filter((g) => activeKind === 'all' || getKind(g).id === activeKind)
      .filter((g) => !searchQuery || JSON.stringify(g).toLocaleLowerCase('fr').includes(searchQuery));
    if (!visibleGames.length) grid.appendChild(createEl('p', { className: 'showcase-empty', text: searchQuery ? `Aucun projet ne correspond à « ${searchQuery} ».` : 'Aucun projet ne correspond à ce filtre.' }));
    visibleGames.forEach((g, i) => {
      const card = buildCard(g, handlers);
      card.style.animationDelay = `${Math.min(i * 60, 480)}ms`;
      grid.appendChild(card);
    });
    window.dispatchEvent(new CustomEvent('orbital:catalog-changed'));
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
    activeKind = 'all';
    render();
    const card = grid && grid.querySelector(`[data-game-id="${CSS.escape(String(game.id))}"]`);
    if (card) {
      card.__setOpen?.(true);
      card.scrollIntoView({ behavior: 'smooth', block: 'center' });
      window.dispatchEvent(new CustomEvent('orbital:project-opened', { detail: { id: game.id } }));
    }
  }

  render();
  return { addPublishedGame, removePublishedGame, updateGame, getGames, setGames, moveProject, createPreviewCard, setUnlocked, render, openGame };
}
