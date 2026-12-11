// js/ui/vault-view.js
// Coffre du studio : déverrouillage, générateur d'idées à partir de notes,
// création de projets, dé D6 d'inspiration et liste des projets créés.
import { createEl, clearElement, safeJsonParse } from '../core/security.js';
import { readConsentedItem, writeConsentedItem } from '../core/privacy.js';
import { playUiTick } from '../core/audio.js';
import { STATUSES } from './showcase-view.js';
import { PROJECT_KINDS, KIND_BY_ID, kindOfGenre, stacksFor } from '../data/project-kinds.js';
import { getKind, PERIODS, normalizeMonth, getJournal } from '../data/project-meta.js';

const STORAGE_KEY = 'orbital_user_projects';
const STORAGE_CATEGORY = 'storage';
const OVERRIDES_KEY = 'orbital_project_overrides';
const DRAFTS_KEY = 'orbital_project_drafts';
const FAVORITES_KEY = 'orbital_idea_favorites';
// Thèmes piochés pour « l'idée du jour » (même idée pour tout le monde, une nouvelle chaque jour).
const DAILY_THEMES = [
  'astronaute cuisine entraide', 'musique pluie robots', 'jardin planètes amitié', 'chats pirates trésor',
  'école volcans énigmes', 'sport météo défis', 'dragons recyclage village', 'fusée livraison pizza',
  'fantômes bibliothèque secrets', 'océan lumière exploration', 'temps horloge voyage', 'dessin couleurs souvenirs',
  'train montagne aventure', 'sommeil rêves étoiles', 'insectes ville construction', 'cinéma monstres rires'
];
const CATEGORIES = [['prototype', 'Prototype'], ['production', 'Production'], ['archive', 'Archive']];
const ORBIT_COLORS = ['#38BDF8', '#8B5CF6', '#EC4899', '#EF4444', '#4ADE80', '#FACC15'];

const GENRES = PROJECT_KINDS.flatMap((k) => k.genres);
const ALL_KINDS = 'all';
const D6_FACES = [
  { face: 1, title: 'Contrainte', text: 'Tout le projet tient sur un seul écran ou un seul bouton.' },
  { face: 2, title: 'Ambiance', text: 'Rétro-spatial années 50, avec fanfare de cuivres.' },
  { face: 3, title: 'Personnage', text: 'Le projet a une mascotte : une petite fusée très susceptible.' },
  { face: 4, title: 'Gag', text: 'Un détail absurde caché quelque part, qui ne sert à rien.' },
  { face: 5, title: 'Défi', text: 'Une première version utilisable en un week-end, pas plus.' },
  { face: 6, title: 'Jackpot', text: 'Mélangez deux types de projets que tout oppose (ex. un bot + un jeu).' }
];
const STOPWORDS = new Set((
  'alors aussi autre avec avoir cela cette comme dans donc elle elles encore entre être faire fait leur leurs mais même ' +
  'nous notre pour plus puis sans selon sont sous tout tous très vers vous votre avoir peut doit veux voudrais idée jeu ' +
  'jeux projet projets site application appli quelque quelques chose choses des les une aux par sur qui que quoi dont où the and with for'
).split(' '));

// ---------- utilitaires ----------
function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

function capitalize(word) {
  return word ? word.charAt(0).toUpperCase() + word.slice(1) : word;
}

function slugify(text) {
  return String(text).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'projet';
}

function extractKeywords(notes) {
  const counts = new Map();
  const words = notes.toLowerCase().split(/[^a-zàâäçéèêëîïôöùûüÿœ'-]+/i);
  for (const raw of words) {
    const w = raw.replace(/^[-']+|[-']+$/g, '');
    if (w.length < 4 || STOPWORDS.has(w)) continue;
    counts.set(w, (counts.get(w) || 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || b[0].length - a[0].length).map(([w]) => w).slice(0, 8);
}

function generateIdeas(notes, round, kindId = ALL_KINDS) {
  const keywords = extractKeywords(notes);
  if (keywords.length === 0) return [];
  const rng = mulberry32(hashString(notes + kindId) + round * 7919);
  const ideas = [];
  const usedTitles = new Set();
  const usedKinds = new Set();
  for (let i = 0; i < 3; i += 1) {
    let kind = KIND_BY_ID.get(kindId);
    if (!kind) {
      // Mode « tous types » : trois types de projets différents à chaque tirage.
      kind = pick(rng, PROJECT_KINDS);
      let tries = 0;
      while (usedKinds.has(kind.id) && tries < 12) { kind = pick(rng, PROJECT_KINDS); tries += 1; }
      usedKinds.add(kind.id);
    }
    const k1 = capitalize(pick(rng, keywords));
    const k2 = pick(rng, keywords);
    let title = pick(rng, kind.titles)(k1);
    let guard = 0;
    while (usedTitles.has(title) && guard < 8) { title = pick(rng, kind.titles)(k1); guard += 1; }
    usedTitles.add(title);
    const genre = pick(rng, kind.genres);
    const feature = pick(rng, kind.features);
    const extra = pick(rng, kind.extras);
    const twist = pick(rng, kind.twists);
    const pitch = `${kind.article} de type « ${genre} » avec « ${k2} » comme fil rouge : ${feature}.`;
    const detail = `Petit plus : ${extra}. Idée originale : ${twist}.`;
    ideas.push({
      title,
      kind: kind.id,
      kindLabel: kind.label,
      genre,
      stack: pick(rng, stacksFor(kind, genre)),
      pitch,
      detail,
      idea: `${pitch} ${detail} (Notes de départ : ${keywords.slice(0, 5).join(', ')}.)`
    });
  }
  return ideas;
}

function buildConcept(values, existingCount) {
  const title = values.title.trim().slice(0, 60);
  const idea = values.idea.trim().slice(0, 600);
  const sentences = idea.split(/(?<=[.!?])\s+/).filter(Boolean);
  const tagline = (sentences[0] || idea).slice(0, 140);
  const keywords = extractKeywords(`${title} ${idea}`).slice(0, 3);
  const kind = KIND_BY_ID.get(values.kind) || kindOfGenre(values.genre);
  const rng = mulberry32(hashString(title + idea));
  const mechanic = pick(rng, kind.features);
  const gag = pick(rng, kind.extras);
  const code = `PRJ-${String(existingCount + 1).padStart(2, '0')}`;
  return {
    id: `${slugify(title)}-${Date.now().toString(36)}`,
    code,
    title,
    status: 'En préparation',
    filterKey: values.filterKey,
    stack: values.stack.trim().slice(0, 60) || 'À définir',
    genre: values.genre,
    kind: kind.id,
    period: 'futur',
    startedAt: new Date().toISOString().slice(0, 7),
    journal: [],
    orbitColor: ORBIT_COLORS[existingCount % ORBIT_COLORS.length],
    orbitRadius: 150 + existingCount * 66,
    orbitSpeed: 0.2,
    bodyRadius: 15,
    tagline,
    repoUrl: '',
    isUserCreated: true,
    acts: [
      {
        heading: 'Acte I : Genèse de l’idée',
        copy: idea,
        metrics: [
          { label: 'Type', value: kind.label },
          { label: 'Genre', value: values.genre },
          { label: 'Mots-clés', value: keywords.join(', ') || 'à définir' },
          { label: 'Code', value: code }
        ],
        wipCode: null
      },
      {
        heading: `Acte II : ${kind.build.systems}`,
        copy: `Piste à tester en premier : ${mechanic}.`,
        metrics: [
          { label: 'Technologie', value: values.stack.trim() || 'À définir' },
          { label: 'Prototype', value: kind.build.prototype },
          { label: 'Premier test', value: kind.build.firstTest }
        ],
        wipCode: null
      },
      {
        heading: 'Acte III : Esthétique',
        copy: `Ambiance dessin animé rétro-spatial : contours épais, couleurs franches, mouvements élastiques. Touche signature : ${gag}.`,
        metrics: [
          { label: 'Palette', value: 'Bleu, violet, corail' },
          { label: 'Contours', value: 'Encre noire épaisse' },
          { label: 'Animation', value: 'Squash & stretch' }
        ],
        wipCode: null
      },
      {
        heading: 'Acte IV : Télémétrie & Feuille de route',
        copy: `Projet en préparation. Étapes : ${kind.build.roadmap}.`,
        metrics: [
          { label: 'Statut', value: 'En préparation' },
          { label: 'Prochaine étape', value: kind.build.next },
          { label: 'Catégorie', value: values.filterKey }
        ],
        wipCode: null
      }
    ]
  };
}

function field(labelText, control, id) {
  return createEl('div', { className: 'vault-field', children: [
    createEl('label', { className: 'form-label', text: labelText, attrs: { for: id } }),
    control
  ] });
}

function loadSavedProjects() {
  const raw = readConsentedItem(STORAGE_CATEGORY, STORAGE_KEY, null);
  const parsed = typeof raw === 'string' ? safeJsonParse(raw, []) : raw;
  return Array.isArray(parsed) ? parsed.filter((p) => p && typeof p.title === 'string' && typeof p.id === 'string') : [];
}

function loadOverrides() {
  const raw = readConsentedItem(STORAGE_CATEGORY, OVERRIDES_KEY, null);
  const parsed = typeof raw === 'string' ? safeJsonParse(raw, {}) : raw;
  return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? { ...parsed } : {};
}

function loadFavorites() {
  const raw = readConsentedItem(STORAGE_CATEGORY, FAVORITES_KEY, null);
  const parsed = typeof raw === 'string' ? safeJsonParse(raw, []) : raw;
  return Array.isArray(parsed) ? parsed.filter((i) => i && typeof i.title === 'string' && typeof i.idea === 'string').slice(0, 30) : [];
}

function ideaOfTheDay(date = new Date()) {
  const dayNumber = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
  const theme = DAILY_THEMES[dayNumber % DAILY_THEMES.length];
  return generateIdeas(theme, dayNumber)[0] || null;
}

function loadProjectDrafts() {
  const raw = readConsentedItem(STORAGE_CATEGORY, DRAFTS_KEY, null);
  const parsed = typeof raw === 'string' ? safeJsonParse(raw, {}) : raw;
  return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? { ...parsed } : {};
}

const clone = (v) => JSON.parse(JSON.stringify(v));

export function initVaultView({ onPublishConcept, onDeleteConcept, onUpdateConcept, onCatalogLoaded, onMoveProject, onReorderProjects, onPreviewConcept, onUploadProjectMedia, getGames, onUnlockChange, remoteEnabled = false, authSignIn, authSignOut } = {}) {
  const lockScreen = document.getElementById('vault-lock-screen');
  const unlockedScreen = document.getElementById('vault-unlocked-screen');
  const form = document.getElementById('vault-unlock-form');
  const input = document.getElementById('vault-passcode');
  const emailInput = document.getElementById('vault-email');
  const emailField = document.getElementById('vault-email-field');
  const credentialLabel = document.getElementById('vault-credential-label');
  const authDescription = document.getElementById('vault-auth-description');
  const submitBtn = document.getElementById('vault-submit');
  const usesRemoteAuth = Boolean(remoteEnabled && typeof authSignIn === 'function');
  const feedback = document.getElementById('vault-feedback');
  const badge = document.getElementById('vault-status-badge');
  if (!lockScreen || !unlockedScreen || !form || !input) return { lock() {} };
  if (emailField) emailField.hidden = !usesRemoteAuth;
  if (!usesRemoteAuth) {
    // Sans Supabase, pas de connexion possible : aucun mot de passe n'est stocké dans le code du site.
    if (authDescription) authDescription.textContent = 'Le Coffre est indisponible : la base de données Supabase n’est pas configurée.';
    [input, emailInput, submitBtn].forEach((el) => { if (el) el.disabled = true; });
  } else {
    if (credentialLabel) credentialLabel.textContent = 'Mot de passe du compte administrateur';
    if (authDescription) authDescription.textContent = 'Connectez-vous avec le compte administrateur Supabase pour gérer et synchroniser les projets.';
    if (submitBtn) submitBtn.textContent = 'Se connecter';
    input.autocomplete = 'current-password';
    input.placeholder = 'Mot de passe';
  }

  // Copie des projets d'origine (avant toute modification) pour pouvoir les rétablir
  const originals = new Map();
  (typeof getGames === 'function' ? getGames() : []).forEach((g) => {
    originals.set(g.id, clone({ ...g, languages: g.languages || [], systems: g.systems || [], tools: g.tools || [], coverUrl: g.coverUrl || null, screenshots: Array.isArray(g.screenshots) ? g.screenshots : [] }));
  });
  let overrides = loadOverrides();
  Object.entries(overrides).forEach(([id, patch]) => { if (originals.has(id) && typeof onUpdateConcept === 'function') onUpdateConcept(id, patch, { localOnly: true }); });

  let projects = loadSavedProjects();
  let projectDrafts = loadProjectDrafts();
  let pendingDraft = null;
  let ideaRound = 0;
  let built = false;
  let storageNote = null;
  let projectListEl = null;
  let refreshEditor = () => {};

  function setSyncStatus(message, isError = false) {
    const status = document.getElementById('vault-sync-status');
    if (!status) return;
    status.textContent = message;
    status.classList.toggle('is-error', isError);
  }

  async function runRemote(callback, ...args) {
    if (remoteEnabled && typeof navigator !== 'undefined' && !navigator.onLine) {
      setSyncStatus('Hors ligne · à synchroniser', true);
      return false;
    }
    if (typeof callback !== 'function') return true;
    try {
      await callback(...args);
      if (remoteEnabled) {
        const time = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }).format(new Date());
        setSyncStatus(`Synchronisé à ${time}`);
      } else setSyncStatus('Enregistré localement · Supabase non configuré');
      return true;
    } catch (error) {
      const message = error?.message || 'erreur réseau ou droits RLS';
      setSyncStatus(`Échec à ${new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit' }).format(new Date())} · ${message}`, true);
      return false;
    }
  }

  // Projets sauvegardés : republiés dans la Vitrine (et l'Univers 3D) dès le démarrage
  projects.forEach((p) => { if (typeof onPublishConcept === 'function') onPublishConcept(p, { localOnly: true }); });

  function persist() {
    const serialized = JSON.stringify(projects);
    writeConsentedItem(STORAGE_CATEGORY, STORAGE_KEY, serialized);
    const back = readConsentedItem(STORAGE_CATEGORY, STORAGE_KEY, null);
    const saved = back !== null && back !== undefined;
    if (storageNote) {
      storageNote.textContent = saved
        ? 'Sauvegarde locale active : vos projets reviennent à la prochaine visite.'
        : 'Sauvegarde locale désactivée : activez « Stockage local » dans RGPD pour conserver vos projets.';
    }
  }

  function persistOverrides() {
    writeConsentedItem(STORAGE_CATEGORY, OVERRIDES_KEY, JSON.stringify(overrides));
  }

  function persistDrafts() {
    writeConsentedItem(STORAGE_CATEGORY, DRAFTS_KEY, JSON.stringify(projectDrafts));
  }

  // Applique une modification à un projet de la Vitrine (projet d'origine ou projet créé ici)
  async function applyPatch(id, patch) {
    const mine = projects.find((p) => String(p.id) === String(id));
    if (mine) {
      Object.assign(mine, patch);
      persist();
    } else {
      overrides[id] = { ...(overrides[id] || {}), ...patch };
      persistOverrides();
    }
    return runRemote(onUpdateConcept, id, patch);
  }

  function renderProjectList() {
    if (!projectListEl) return;
    clearElement(projectListEl);
    if (projects.length === 0) {
      projectListEl.appendChild(createEl('p', { className: 'vault-empty', text: 'Aucun projet créé pour le moment. Lancez-vous avec le formulaire ci-dessus.' }));
      return;
    }
    projects.forEach((p) => {
      const del = createEl('button', { className: 'btn btn--utility btn--sm', text: 'Supprimer', attrs: { type: 'button', 'aria-label': `Supprimer ${p.title}` } });
      del.addEventListener('click', async () => {
        playUiTick();
        const synced = await runRemote(onDeleteConcept, p);
        if (!synced) return;
        projects = projects.filter((x) => x.id !== p.id);
        delete projectDrafts[String(p.id)];
        persist();
        persistDrafts();
        renderProjectList();
        refreshEditor();
      });
      projectListEl.appendChild(createEl('li', { className: 'vault-project', children: [
        createEl('span', { className: 'game-card__code', text: p.code || 'PRJ' }),
        createEl('div', { className: 'vault-project__text', children: [
          createEl('strong', { text: p.title }),
          createEl('span', { text: projectDrafts[String(p.id)] ? 'Brouillon privé · non publié' : (p.tagline || '') })
        ] }),
        del
      ] }));
    });
  }

  function buildUnlocked() {
    clearElement(unlockedScreen);

    // --- 1. Générateur d'idées à partir de notes ---
    const notesInput = createEl('textarea', {
      className: 'form-input vault-textarea',
      attrs: { id: 'vault-notes', rows: 4, maxlength: 800, placeholder: 'Ex. : chat astronaute, recettes, musique, entraide, course contre la montre…' }
    });
    const kindOptions = () => PROJECT_KINDS.map((k) => createEl('option', { text: k.label, attrs: { value: k.id } }));
    const ideaKindSelect = createEl('select', { className: 'form-input', attrs: { id: 'vault-idea-kind' }, children: [
      createEl('option', { text: 'Surprise : tous types de projets', attrs: { value: ALL_KINDS } }),
      ...kindOptions()
    ] });
    const ideasOut = createEl('div', { className: 'vault-ideas', attrs: { 'aria-live': 'polite' } });
    const ideasBtn = createEl('button', { className: 'btn btn--primary', text: 'Générer des idées', attrs: { type: 'button' } });

    // --- 2. Création de projet ---
    const titleInput = createEl('input', { className: 'form-input', attrs: { id: 'vault-title', type: 'text', maxlength: 60, placeholder: 'Nom du projet', autocomplete: 'off' } });
    const ideaInput = createEl('textarea', { className: 'form-input vault-textarea', attrs: { id: 'vault-idea', rows: 4, maxlength: 600, placeholder: 'Décrivez votre idée avec vos mots : à quoi ça sert, pour qui, ce qui la rend unique…' } });
    const kindSelect = createEl('select', { className: 'form-input', attrs: { id: 'vault-kind' }, children: kindOptions() });
    const genreSelect = createEl('select', { className: 'form-input', attrs: { id: 'vault-genre' } });
    const stackInput = createEl('input', { className: 'form-input', attrs: { id: 'vault-stack', type: 'text', maxlength: 60, list: 'vault-stack-list', placeholder: 'Technologie' } });
    const stackList = createEl('datalist', { attrs: { id: 'vault-stack-list' } });
    // Les genres et technologies proposés suivent le type de projet choisi.
    function syncKindOptions() {
      const kind = KIND_BY_ID.get(kindSelect.value) || PROJECT_KINDS[0];
      clearElement(genreSelect);
      kind.genres.forEach((g) => genreSelect.appendChild(createEl('option', { text: g, attrs: { value: g } })));
      clearElement(stackList);
      kind.stacks.forEach((st) => stackList.appendChild(createEl('option', { attrs: { value: st } })));
      stackInput.placeholder = `Ex. : ${kind.stacks[0]}`;
    }
    kindSelect.addEventListener('change', syncKindOptions);
    syncKindOptions();
    const catSelect = createEl('select', { className: 'form-input', attrs: { id: 'vault-category' }, children: [
      createEl('option', { text: 'Prototype', attrs: { value: 'prototype' } }),
      createEl('option', { text: 'Production', attrs: { value: 'production' } }),
      createEl('option', { text: 'Archive', attrs: { value: 'archive' } })
    ] });
    const createFeedback = createEl('p', { className: 'form-feedback', attrs: { role: 'status', 'aria-live': 'polite' } });
    const createBtn = createEl('button', { className: 'btn btn--primary', text: 'Créer le projet', attrs: { type: 'submit' } });
    const createForm = createEl('form', { className: 'vault-form', attrs: { novalidate: true }, children: [
      field('Nom du projet', titleInput, 'vault-title'),
      field('Votre idée', ideaInput, 'vault-idea'),
      createEl('div', { className: 'vault-field-row', children: [field('Type de projet', kindSelect, 'vault-kind'), field('Genre', genreSelect, 'vault-genre')] }),
      createEl('div', { className: 'vault-field-row', children: [field('Technologie / langage', stackInput, 'vault-stack'), field('Étape', catSelect, 'vault-category')] }),
      stackList,
      createEl('div', { className: 'action-row', children: [createBtn] }),
      createFeedback
    ] });

    function useIdea(idea) {
      titleInput.value = idea.title;
      ideaInput.value = idea.idea;
      if (KIND_BY_ID.has(idea.kind)) { kindSelect.value = idea.kind; syncKindOptions(); }
      if (GENRES.includes(idea.genre)) genreSelect.value = idea.genre;
      stackInput.value = idea.stack;
      createFeedback.textContent = 'Idée reprise dans le formulaire : modifiez-la puis créez le projet.';
      createFeedback.classList.remove('is-error');
      createForm.scrollIntoView({ behavior: 'smooth', block: 'center' });
      titleInput.focus();
    }

    let favorites = loadFavorites();
    const favoritesOut = createEl('ul', { className: 'vault-favorites', attrs: { 'aria-live': 'polite' } });
    function persistFavorites() { writeConsentedItem(STORAGE_CATEGORY, FAVORITES_KEY, JSON.stringify(favorites)); }
    function isFavorite(idea) { return favorites.some((f) => f.title === idea.title && f.idea === idea.idea); }
    function toggleFavorite(idea) {
      if (isFavorite(idea)) favorites = favorites.filter((f) => !(f.title === idea.title && f.idea === idea.idea));
      else favorites = [{ ...idea, savedAt: new Date().toISOString().slice(0, 10) }, ...favorites].slice(0, 30);
      persistFavorites();
      renderFavorites();
    }
    function renderFavorites() {
      clearElement(favoritesOut);
      if (!favorites.length) {
        favoritesOut.appendChild(createEl('li', { className: 'vault-note', text: 'Cliquez sur « ☆ Garder » sous une idée pour la retrouver ici. (Elles restent dans ce navigateur si la « mémoire du navigateur » est acceptée.)' }));
        return;
      }
      favorites.forEach((fav) => {
        const use = createEl('button', { className: 'btn btn--secondary btn--sm', text: 'Utiliser', attrs: { type: 'button' } });
        use.addEventListener('click', () => { playUiTick(); useIdea(fav); });
        const del = createEl('button', { className: 'btn btn--utility btn--sm', text: 'Retirer', attrs: { type: 'button', 'aria-label': `Retirer ${fav.title} des favoris` } });
        del.addEventListener('click', () => { playUiTick(); toggleFavorite(fav); renderIdeas(); });
        favoritesOut.appendChild(createEl('li', { className: 'vault-project', children: [
          createEl('div', { className: 'vault-project__text', children: [createEl('strong', { text: fav.title }), createEl('span', { text: `${fav.kindLabel || ''} · ${fav.genre || ''}` })] }),
          use, del
        ] }));
      });
    }

    function ideaCard(idea, extraClass = '') {
      const use = createEl('button', { className: 'btn btn--secondary btn--sm', text: 'Utiliser cette idée', attrs: { type: 'button' } });
      use.addEventListener('click', () => { playUiTick(); useIdea(idea); });
      const fav = createEl('button', { className: 'btn btn--utility btn--sm', text: isFavorite(idea) ? '★ Gardée' : '☆ Garder', attrs: { type: 'button', 'aria-pressed': String(isFavorite(idea)) } });
      fav.addEventListener('click', () => {
        playUiTick();
        toggleFavorite(idea);
        fav.textContent = isFavorite(idea) ? '★ Gardée' : '☆ Garder';
        fav.setAttribute('aria-pressed', String(isFavorite(idea)));
      });
      return createEl('article', { className: `idea-card ${extraClass}`.trim(), children: [
        createEl('span', { className: 'badge badge--violet', text: `${idea.kindLabel} · ${idea.genre}` }),
        createEl('h4', { className: 'idea-card__title', text: idea.title }),
        createEl('p', { text: idea.pitch }),
        createEl('p', { className: 'idea-card__detail', text: idea.detail }),
        createEl('div', { className: 'action-row', children: [use, fav] })
      ] });
    }

    const dailyOut = createEl('div', { className: 'vault-ideas' });
    const daily = ideaOfTheDay();
    if (daily) dailyOut.appendChild(ideaCard(daily, 'idea-card--daily'));
    renderFavorites();

    function renderIdeas() {
      clearElement(ideasOut);
      const notes = notesInput.value.trim();
      const ideas = generateIdeas(notes, ideaRound, ideaKindSelect.value);
      if (ideas.length === 0) {
        ideasOut.appendChild(createEl('p', { className: 'form-feedback is-error', text: 'Écrivez quelques notes (au moins un ou deux mots-clés de 4 lettres ou plus) pour lancer le générateur.' }));
        return;
      }
      ideas.forEach((idea) => ideasOut.appendChild(ideaCard(idea)));
    }

    ideasBtn.addEventListener('click', () => {
      playUiTick();
      ideaRound += 1;
      renderIdeas();
      ideasBtn.textContent = 'Générer d’autres idées';
    });

    createForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      createFeedback.classList.add('is-error');
      if (titleInput.value.trim().length < 3) { createFeedback.textContent = 'Donnez un nom d’au moins 3 caractères à votre projet.'; titleInput.focus(); return; }
      if (ideaInput.value.trim().length < 15) { createFeedback.textContent = 'Décrivez votre idée en une ou deux phrases (15 caractères minimum).'; ideaInput.focus(); return; }
      playUiTick();
      const concept = buildConcept({
        title: titleInput.value, idea: ideaInput.value, genre: genreSelect.value, kind: kindSelect.value,
        stack: stackInput.value, filterKey: catSelect.value
      }, projects.length + 5);
      const privateDraft = { ...concept, status: 'Indisponible' };
      projects.push(privateDraft);
      projectDrafts[String(concept.id)] = clone(concept);
      persist();
      persistDrafts();
      setSyncStatus(`${Object.keys(projectDrafts).length} brouillon(s) non publié(s)`);
      if (typeof onPublishConcept === 'function') onPublishConcept(privateDraft, { localOnly: true });
      renderProjectList();
      refreshEditor(concept.id);
      createFeedback.classList.remove('is-error');
      createFeedback.textContent = `« ${concept.title} » est créé comme brouillon privé. Vérifiez l’aperçu puis publiez-le depuis « Gérer la Vitrine ».`;
      titleInput.value = '';
      ideaInput.value = '';
    });


    // --- 3. Gérer les projets de la Vitrine (statut, informations, actes) ---
    const allGames = () => (typeof getGames === 'function' ? getGames() : []);
    const quickList = createEl('ul', { className: 'vault-projects vault-quick' });
    const pickSelect = createEl('select', { className: 'form-input', attrs: { id: 'vault-edit-pick' } });
    const eTitle = createEl('input', { className: 'form-input', attrs: { id: 'vault-edit-title', type: 'text', maxlength: 60 } });
    const eCode = createEl('input', { className: 'form-input', attrs: { id: 'vault-edit-code', type: 'text', maxlength: 24 } });
    const eLanguages = createEl('input', { className: 'form-input', attrs: { id: 'vault-edit-languages', type: 'text', placeholder: 'Ex. C++, Python' } });
    const eSystems = createEl('input', { className: 'form-input', attrs: { id: 'vault-edit-systems', type: 'text', placeholder: 'Ex. Windows, Linux' } });
    const eTools = createEl('input', { className: 'form-input', attrs: { id: 'vault-edit-tools', type: 'text', placeholder: 'Ex. Godot, VS Code' } });
    const eOrbitColor = createEl('input', { className: 'form-input vault-color-input', attrs: { id: 'vault-edit-orbit-color', type: 'color' } });
    const eOrbitRadius = createEl('input', { className: 'form-input', attrs: { id: 'vault-edit-orbit-radius', type: 'number', min: 40, max: 1600, step: 1 } });
    const eOrbitSpeed = createEl('input', { className: 'form-input', attrs: { id: 'vault-edit-orbit-speed', type: 'number', min: 0.01, max: 3, step: 0.01 } });
    const eBodyRadius = createEl('input', { className: 'form-input', attrs: { id: 'vault-edit-body-radius', type: 'number', min: 2, max: 100, step: 1 } });
    const eCoverUrl = createEl('input', { className: 'form-input', attrs: { id: 'vault-edit-cover-url', type: 'url', placeholder: 'https://…' } });
    const eScreenshots = createEl('textarea', { className: 'form-input vault-textarea', attrs: { id: 'vault-edit-screenshots', rows: 3, placeholder: 'Une URL d’image par ligne' } });
    const coverFile = createEl('input', { className: 'form-input', attrs: { id: 'vault-cover-file', type: 'file', accept: 'image/png,image/jpeg,image/webp' } });
    const screenshotsFile = createEl('input', { className: 'form-input', attrs: { id: 'vault-screenshots-files', type: 'file', accept: 'image/png,image/jpeg,image/webp', multiple: true } });
    const mediaFeedback = createEl('p', { className: 'form-feedback', attrs: { role: 'status', 'aria-live': 'polite' } });
    const eStatus = createEl('select', { className: 'form-input', attrs: { id: 'vault-edit-status' }, children: STATUSES.map((st) => createEl('option', { text: st, attrs: { value: st } })) });
    const eCat = createEl('select', { className: 'form-input', attrs: { id: 'vault-edit-cat' }, children: CATEGORIES.map(([v, l]) => createEl('option', { text: l, attrs: { value: v } })) });
    const eGenre = createEl('input', { className: 'form-input', attrs: { id: 'vault-edit-genre', type: 'text', maxlength: 80 } });
    const eStack = createEl('input', { className: 'form-input', attrs: { id: 'vault-edit-stack', type: 'text', maxlength: 80 } });
    const eRepo = createEl('input', { className: 'form-input', attrs: { id: 'vault-edit-repo', type: 'url', maxlength: 200, placeholder: 'https://github.com/…' } });
    const eSite = createEl('input', { className: 'form-input', attrs: { id: 'vault-edit-site', type: 'url', maxlength: 300, placeholder: 'https://… (site, démo, page de téléchargement)' } });
    const eTagline = createEl('textarea', { className: 'form-input vault-textarea', attrs: { id: 'vault-edit-tagline', rows: 3, maxlength: 300 } });
    const eKind = createEl('select', { className: 'form-input', attrs: { id: 'vault-edit-kind' }, children: PROJECT_KINDS.map((k) => createEl('option', { text: `${k.icon} ${k.label}`, attrs: { value: k.id } })) });
    const ePeriod = createEl('select', { className: 'form-input', attrs: { id: 'vault-edit-period' }, children: [
      createEl('option', { text: 'Automatique (selon statut et avancement)', attrs: { value: '' } }),
      ...PERIODS.map((p) => createEl('option', { text: `${p.label} : ${p.hint.toLowerCase()}`, attrs: { value: p.key } }))
    ] });
    const eStarted = createEl('input', { className: 'form-input', attrs: { id: 'vault-edit-started', type: 'month' } });
    const eEnded = createEl('input', { className: 'form-input', attrs: { id: 'vault-edit-ended', type: 'month' } });
    const eJournalDate = createEl('input', { className: 'form-input', attrs: { id: 'vault-journal-date', type: 'date' } });
    const eJournalText = createEl('textarea', { className: 'form-input vault-textarea', attrs: { id: 'vault-journal-text', rows: 2, maxlength: 500, placeholder: 'Ex. : j’ai ajouté le mode multijoueur.' } });
    const eJournalAdd = createEl('button', { className: 'btn btn--secondary btn--sm', text: 'Ajouter la note', attrs: { type: 'button' } });
    const journalList = createEl('ul', { className: 'vault-journal' });
    let draftJournal = [];
    function renderJournalList() {
      clearElement(journalList);
      if (!draftJournal.length) { journalList.appendChild(createEl('li', { className: 'vault-note', text: 'Aucune note pour l’instant.' })); return; }
      getJournal({ journal: draftJournal }).forEach((entry) => {
        const del = createEl('button', { className: 'btn btn--utility btn--sm', text: 'Retirer', attrs: { type: 'button', 'aria-label': `Retirer la note du ${entry.date || 'sans date'}` } });
        del.addEventListener('click', () => {
          playUiTick();
          const i = draftJournal.findIndex((x) => x.date === entry.date && String(x.text).trim() === entry.text);
          if (i >= 0) draftJournal.splice(i, 1);
          renderJournalList();
        });
        journalList.appendChild(createEl('li', { className: 'vault-journal__item', children: [
          createEl('strong', { text: entry.date || 'Sans date' }), createEl('span', { text: entry.text }), del
        ] }));
      });
    }
    eJournalAdd.addEventListener('click', () => {
      const text = eJournalText.value.trim();
      if (text.length < 3) { eJournalText.focus(); return; }
      playUiTick();
      draftJournal.push({ date: eJournalDate.value || new Date().toISOString().slice(0, 10), text: text.slice(0, 500) });
      eJournalText.value = '';
      renderJournalList();
      eFeedback.classList.remove('is-error');
      eFeedback.textContent = 'Note ajoutée au brouillon : préparez l’aperçu puis publiez pour l’enregistrer.';
    });
    const eActPick = createEl('select', { className: 'form-input', attrs: { id: 'vault-edit-act' } });
    const eActHead = createEl('input', { className: 'form-input', attrs: { id: 'vault-edit-act-head', type: 'text', maxlength: 100 } });
    const eActCopy = createEl('textarea', { className: 'form-input vault-textarea', attrs: { id: 'vault-edit-act-copy', rows: 4, maxlength: 700 } });
    const metricRows = Array.from({ length: 4 }, (_, i) => ({
      label: createEl('input', { className: 'form-input', attrs: { type: 'text', maxlength: 60, placeholder: `Mesure ${i + 1}` } }),
      value: createEl('input', { className: 'form-input', attrs: { type: 'text', maxlength: 100, placeholder: 'Valeur' } })
    }));
    const eWipCode = createEl('textarea', { className: 'form-input vault-textarea', attrs: { id: 'vault-edit-wip-code', rows: 5, placeholder: 'Extrait de code facultatif' } });
    const eFeedback = createEl('p', { className: 'form-feedback', attrs: { role: 'status', 'aria-live': 'polite' } });
    const saveBtn = createEl('button', { className: 'btn btn--primary', text: 'Préparer l’aperçu', attrs: { type: 'submit' } });
    const saveDraftBtn = createEl('button', { className: 'btn btn--secondary', text: 'Enregistrer le brouillon', attrs: { type: 'button' } });
    const publishBtn = createEl('button', { className: 'btn btn--primary', text: 'Publier les changements', attrs: { type: 'button', disabled: true } });
    const previewHost = createEl('div', { className: 'vault-project-preview', attrs: { 'aria-live': 'polite' } });
    const resetBtn = createEl('button', { className: 'btn btn--utility', text: 'Rétablir l’original', attrs: { type: 'button' } });
    let draftActs = [];
    let actIndex = 0;

    function currentGame() { return allGames().find((g) => g.id === pickSelect.value) || null; }

    function stashAct() {
      if (!draftActs[actIndex]) return;
      draftActs[actIndex].heading = eActHead.value.trim();
      draftActs[actIndex].copy = eActCopy.value.trim();
      draftActs[actIndex].metrics = metricRows.map((row) => ({ label: row.label.value.trim(), value: row.value.value.trim() })).filter((item) => item.label || item.value);
      draftActs[actIndex].wipCode = eWipCode.value.trim() || null;
    }

    function showAct(i) {
      actIndex = i;
      const act = draftActs[i] || { heading: '', copy: '', metrics: [] };
      eActHead.value = act.heading || '';
      eActCopy.value = act.copy || '';
      const metrics = Array.isArray(act.metrics) ? act.metrics : [];
      metricRows.forEach((row, n) => { row.label.value = metrics[n]?.label || ''; row.value.value = metrics[n]?.value || ''; });
      eWipCode.value = act.wipCode || '';
      eActPick.value = String(i);
    }

    function loadEditor() {
      const g = currentGame();
      const source = g ? (projectDrafts[String(g.id)] || g) : null;
      const has = !!g;
      [eTitle, eCode, eStatus, eCat, eGenre, eStack, eRepo, eSite, eTagline, eKind, ePeriod, eStarted, eEnded, eJournalDate, eJournalText, eJournalAdd, eLanguages, eSystems, eTools, eOrbitColor, eOrbitRadius, eOrbitSpeed, eBodyRadius, eCoverUrl, eScreenshots, coverFile, screenshotsFile, eActPick, eActHead, eActCopy, eWipCode, saveBtn, saveDraftBtn, publishBtn, ...metricRows.flatMap((r) => [r.label, r.value])].forEach((c) => { c.disabled = !has; });
      resetBtn.disabled = !has || !originals.has(g.id);
      if (!g) { pendingDraft = null; publishBtn.disabled = true; clearElement(previewHost); return; }
      eTitle.value = source.title || '';
      eCode.value = source.code || '';
      eStatus.value = STATUSES.includes(source.status) ? source.status : STATUSES[1];
      eCat.value = ['prototype', 'production', 'archive'].includes(source.filterKey) ? source.filterKey : 'prototype';
      eGenre.value = source.genre || '';
      eStack.value = source.stack || '';
      eRepo.value = source.repoUrl || '';
      eSite.value = source.siteUrl || '';
      eTagline.value = source.tagline || '';
      eKind.value = getKind(source).id;
      ePeriod.value = ['passe', 'present', 'futur'].includes(source.period) ? source.period : '';
      eStarted.value = normalizeMonth(source.startedAt);
      eEnded.value = normalizeMonth(source.endedAt);
      draftJournal = clone(Array.isArray(source.journal) ? source.journal : []);
      eJournalDate.value = new Date().toISOString().slice(0, 10);
      renderJournalList();
      eLanguages.value = (Array.isArray(source.languages) ? source.languages : []).join(', ');
      eSystems.value = (Array.isArray(source.systems) ? source.systems : []).join(', ');
      eTools.value = (Array.isArray(source.tools) ? source.tools : []).join(', ');
      eOrbitColor.value = /^#[0-9a-f]{6}$/i.test(source.orbitColor || '') ? source.orbitColor : '#38bdf8';
      eOrbitRadius.value = Number(source.orbitRadius) || 240;
      eOrbitSpeed.value = Number(source.orbitSpeed) || 0.2;
      eBodyRadius.value = Number(source.bodyRadius) || 12;
      eCoverUrl.value = source.coverUrl || '';
      eScreenshots.value = (Array.isArray(source.screenshots) ? source.screenshots : []).join('\n');
      mediaFeedback.textContent = '';
      coverFile.value = '';
      screenshotsFile.value = '';
      draftActs = clone(Array.isArray(source.acts) ? source.acts : []);
      while (draftActs.length < 4) draftActs.push({ heading: `Acte ${['I', 'II', 'III', 'IV'][draftActs.length]}`, copy: '', metrics: [], wipCode: null });
      clearElement(eActPick);
      draftActs.forEach((a, i) => eActPick.appendChild(createEl('option', { text: `Acte ${['I', 'II', 'III', 'IV'][i] || i + 1}`, attrs: { value: i } })));
      showAct(0);
      pendingDraft = projectDrafts[String(g.id)] ? clone(projectDrafts[String(g.id)]) : null;
      publishBtn.disabled = !pendingDraft;
      clearElement(previewHost);
      if (pendingDraft && typeof onPreviewConcept === 'function') previewHost.appendChild(onPreviewConcept(pendingDraft));
    }

    function renderEditorLists(keepId) {
      const games = allGames();
      const prev = keepId || pickSelect.value;
      clearElement(pickSelect);
      games.forEach((g) => pickSelect.appendChild(createEl('option', { text: `${g.code || 'PRJ'} · ${g.title}`, attrs: { value: g.id } })));
      if (games.some((g) => g.id === prev)) pickSelect.value = prev;
      clearElement(quickList);
      games.forEach((g) => {
        const st = createEl('select', { className: 'form-input vault-quick__select', attrs: { 'aria-label': `Statut de ${g.title}` }, children: STATUSES.map((v) => createEl('option', { text: v, attrs: { value: v } })) });
        st.value = STATUSES.includes(g.status) ? g.status : STATUSES[1];
        st.disabled = Boolean(projectDrafts[String(g.id)]);
        st.addEventListener('change', async () => {
          playUiTick();
          if (st.value === 'Disponible' && !String(g.repoUrl || '').trim()) {
            st.value = STATUSES.includes(g.status) ? g.status : 'En préparation';
            eFeedback.classList.add('is-error');
            eFeedback.textContent = `Ajoutez d’abord un lien Git HTTPS à « ${g.title} » avant de le marquer Disponible.`;
            if (pickSelect.value === g.id) { eStatus.value = st.value; eRepo.focus(); }
            return;
          }
          const synced = await applyPatch(g.id, { status: st.value });
          eFeedback.classList.toggle('is-error', !synced);
          eFeedback.textContent = `« ${g.title} » est maintenant « ${st.value} »${synced ? ' et synchronisé.' : ', mais la synchronisation a échoué.'}`;
          if (pickSelect.value === g.id) eStatus.value = st.value;
        });
        const order = games.findIndex((item) => String(item.id) === String(g.id));
        const moveUp = createEl('button', { className: 'btn btn--utility btn--sm vault-order-btn', text: '↑', attrs: { type: 'button', 'aria-label': `Monter ${g.title}`, disabled: order <= 0 } });
        const moveDown = createEl('button', { className: 'btn btn--utility btn--sm vault-order-btn', text: '↓', attrs: { type: 'button', 'aria-label': `Descendre ${g.title}`, disabled: order < 0 || order >= games.length - 1 } });
        const move = async (direction) => {
          if (typeof onMoveProject !== 'function') return;
          const ordered = onMoveProject(g.id, direction);
          const synced = await runRemote(onReorderProjects, ordered);
          if (!synced) eFeedback.classList.add('is-error');
          renderEditorLists(g.id);
        };
        moveUp.addEventListener('click', () => move(-1));
        moveDown.addEventListener('click', () => move(1));
        quickList.appendChild(createEl('li', { className: 'vault-project', children: [
          createEl('span', { className: 'game-card__code', text: g.code || 'PRJ' }),
          createEl('div', { className: 'vault-project__text', children: [createEl('strong', { text: g.title }), createEl('span', { text: g.genre || '' })] }),
          moveUp, moveDown, st
        ] }));
      });
      loadEditor();
    }

    pickSelect.addEventListener('change', () => { playUiTick(); eFeedback.textContent = ''; loadEditor(); });
    eActPick.addEventListener('change', () => { stashAct(); showAct(Number(eActPick.value) || 0); });

    const editForm = createEl('form', { className: 'vault-form', attrs: { novalidate: true }, children: [
      createEl('h4', { className: 'vault-subtitle', text: 'Changer le statut en un clic' }),
      createEl('p', { className: 'vault-note', text: 'Disponible : dépôt Git prêt et projet presque terminé. En préparation : développement en cours. En pause : projet temporairement suspendu. Indisponible : masqué de la Vitrine et des planètes, mais conservé dans le Coffre.' }),
      quickList,
      createEl('h4', { className: 'vault-subtitle', text: 'Modifier un projet en détail' }),
      field('Projet à modifier', pickSelect, 'vault-edit-pick'),
      createEl('div', { className: 'vault-field-row', children: [field('Nom', eTitle, 'vault-edit-title'), field('Code projet', eCode, 'vault-edit-code'), field('Statut', eStatus, 'vault-edit-status'), field('Catégorie', eCat, 'vault-edit-cat')] }),
      createEl('div', { className: 'vault-field-row', children: [field('Genre', eGenre, 'vault-edit-genre'), field('Technologie principale', eStack, 'vault-edit-stack'), field('Lien du dépôt HTTPS', eRepo, 'vault-edit-repo')] }),
      createEl('div', { className: 'vault-field-row', children: [field('Lien du site ou de la démo (aperçu automatique)', eSite, 'vault-edit-site')] }),
      field('Résumé affiché sur la carte', eTagline, 'vault-edit-tagline'),
      createEl('h4', { className: 'vault-subtitle', text: 'Type et place dans le Parcours' }),
      createEl('div', { className: 'vault-field-row', children: [field('Type de projet', eKind, 'vault-edit-kind'), field('Période (frise)', ePeriod, 'vault-edit-period')] }),
      createEl('div', { className: 'vault-field-row', children: [field('Commencé en', eStarted, 'vault-edit-started'), field('Terminé en (facultatif)', eEnded, 'vault-edit-ended')] }),
      createEl('h4', { className: 'vault-subtitle', text: 'Journal de bord' }),
      createEl('p', { className: 'vault-note', text: 'De courtes notes datées, visibles par tous dans la fiche du projet. Elles montrent que le projet avance.' }),
      createEl('div', { className: 'vault-field-row', children: [field('Date', eJournalDate, 'vault-journal-date'), field('Note', eJournalText, 'vault-journal-text')] }),
      createEl('div', { className: 'action-row', children: [eJournalAdd] }),
      journalList,
      createEl('div', { className: 'vault-field-row', children: [field('Langages (séparés par des virgules)', eLanguages, 'vault-edit-languages'), field('Systèmes / plateformes', eSystems, 'vault-edit-systems'), field('IDE / outils', eTools, 'vault-edit-tools')] }),
      createEl('h4', { className: 'vault-subtitle', text: 'Apparence de la planète' }),
      createEl('div', { className: 'vault-field-row vault-orbit-fields', children: [field('Couleur', eOrbitColor, 'vault-edit-orbit-color'), field('Rayon orbital', eOrbitRadius, 'vault-edit-orbit-radius'), field('Vitesse orbitale', eOrbitSpeed, 'vault-edit-orbit-speed'), field('Taille de la planète', eBodyRadius, 'vault-edit-body-radius')] }),
      createEl('h4', { className: 'vault-subtitle', text: 'Images du projet' }),
      createEl('div', { className: 'vault-field-row', children: [field('URL de couverture', eCoverUrl, 'vault-edit-cover-url'), field('Importer une couverture', coverFile, 'vault-cover-file')] }),
      field('Captures (une URL par ligne)', eScreenshots, 'vault-edit-screenshots'),
      field('Importer plusieurs captures', screenshotsFile, 'vault-screenshots-files'),
      mediaFeedback,
      createEl('h4', { className: 'vault-subtitle', text: 'Fiche en quatre actes' }),
      createEl('div', { className: 'vault-field-row', children: [field('Acte à modifier', eActPick, 'vault-edit-act'), field('Titre de l’acte', eActHead, 'vault-edit-act-head')] }),
      field('Texte de l’acte', eActCopy, 'vault-edit-act-copy'),
      createEl('p', { className: 'vault-note', text: 'Métriques affichées dans cet acte (jusqu’à quatre paires nom / valeur).' }),
      createEl('div', { className: 'vault-metric-grid', children: metricRows.map((row, i) => createEl('div', { className: 'vault-field-row', children: [field(`Métrique ${i + 1}`, row.label, `vault-metric-label-${i}`), field('Valeur', row.value, `vault-metric-value-${i}`)] })) }),
      field('Extrait de code facultatif', eWipCode, 'vault-edit-wip-code'),
      createEl('div', { className: 'action-row', children: [saveBtn, saveDraftBtn, publishBtn, resetBtn] }),
      eFeedback,
      createEl('h4', { className: 'vault-subtitle', text: 'Aperçu de la fiche' }),
      previewHost
    ] });

    function collectDraft() {
      const g = currentGame();
      if (!g) throw new Error('Choisissez un projet à modifier.');
      stashAct();
      const repo = eRepo.value.trim();
      const site = eSite.value.trim();
      if (site && !/^https:\/\/[^\s]+$/i.test(site)) throw new Error('Le lien du site doit commencer par https://');
      if (eTitle.value.trim().length < 3) throw new Error('Le nom doit contenir au moins 3 caractères.');
      if (!STATUSES.includes(eStatus.value)) throw new Error('Choisissez un statut valide.');
      if (!['prototype', 'production', 'archive'].includes(eCat.value)) throw new Error('Choisissez une catégorie valide.');
      if (repo && !repo.toLowerCase().startsWith('https://')) throw new Error('Le lien du dépôt doit commencer par https://');
      if (eStatus.value === 'Disponible' && !repo) throw new Error('Ajoutez un lien Git HTTPS avant de marquer le projet Disponible.');
      const coverUrl = eCoverUrl.value.trim();
      if (coverUrl && !coverUrl.toLowerCase().startsWith('https://')) throw new Error('L’URL de couverture doit commencer par https://');
      const screenshots = eScreenshots.value.split(/\r?\n/).map((url) => url.trim()).filter(Boolean);
      if (screenshots.some((url) => !url.toLowerCase().startsWith('https://'))) throw new Error('Chaque URL de capture doit commencer par https://');
      const startedAt = normalizeMonth(eStarted.value);
      const endedAt = normalizeMonth(eEnded.value);
      if (startedAt && endedAt && endedAt < startedAt) throw new Error('La date de fin doit venir après la date de début.');
      const orbitRadius = Number(eOrbitRadius.value);
      const orbitSpeed = Number(eOrbitSpeed.value);
      const bodyRadius = Number(eBodyRadius.value);
      if (!Number.isFinite(orbitRadius) || orbitRadius < 40 || orbitRadius > 1600 || !Number.isFinite(orbitSpeed) || orbitSpeed <= 0 || orbitSpeed > 3 || !Number.isFinite(bodyRadius) || bodyRadius <= 0 || bodyRadius > 100) throw new Error('Vérifiez le rayon et la vitesse orbitale ainsi que la taille de la planète.');
      return {
        ...g,
        title: eTitle.value.trim(), code: eCode.value.trim() || g.code || 'PRJ',
        status: eStatus.value, filterKey: eCat.value, genre: eGenre.value.trim(), stack: eStack.value.trim(),
        repoUrl: repo, siteUrl: site, tagline: eTagline.value.trim(),
        languages: eLanguages.value.split(/[,;|]/).map((v) => v.trim()).filter(Boolean),
        systems: eSystems.value.split(/[,;|]/).map((v) => v.trim()).filter(Boolean),
        tools: eTools.value.split(/[,;|]/).map((v) => v.trim()).filter(Boolean),
        orbitColor: eOrbitColor.value, orbitRadius, orbitSpeed, bodyRadius,
        coverUrl: coverUrl || null, screenshots, acts: clone(draftActs),
        kind: KIND_BY_ID.has(eKind.value) ? eKind.value : getKind(g).id,
        period: ['passe', 'present', 'futur'].includes(ePeriod.value) ? ePeriod.value : '',
        startedAt, endedAt,
        journal: getJournal({ journal: draftJournal })
      };
    }

    function displayPreview(draft) {
      pendingDraft = clone(draft);
      setSyncStatus('Aperçu prêt · changements non publiés');
      clearElement(previewHost);
      if (typeof onPreviewConcept === 'function') previewHost.appendChild(onPreviewConcept(pendingDraft));
      publishBtn.disabled = false;
      eFeedback.classList.remove('is-error');
      eFeedback.textContent = 'Aperçu prêt. Enregistrez un brouillon ou publiez quand la fiche vous convient.';
      previewHost.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    editForm.addEventListener('submit', (e) => {
      e.preventDefault();
      try { displayPreview(collectDraft()); }
      catch (error) { eFeedback.classList.add('is-error'); eFeedback.textContent = error.message; }
    });

    saveDraftBtn.addEventListener('click', () => {
      try {
        const draft = collectDraft();
        displayPreview(draft);
        projectDrafts[String(draft.id)] = clone(draft);
        persistDrafts();
        const draftCount = Object.keys(projectDrafts).length;
        setSyncStatus(`${draftCount} brouillon${draftCount > 1 ? 's' : ''} non publié${draftCount > 1 ? 's' : ''}`);
        eFeedback.textContent = 'Brouillon enregistré sur cet appareil. Il n’est pas encore visible dans la Vitrine publique.';
      } catch (error) { eFeedback.classList.add('is-error'); eFeedback.textContent = error.message; }
    });

    publishBtn.addEventListener('click', async () => {
      if (!pendingDraft) return;
      publishBtn.disabled = true;
      const draft = clone(pendingDraft);
      const synced = await applyPatch(draft.id, draft);
      if (!synced) { publishBtn.disabled = false; eFeedback.classList.add('is-error'); eFeedback.textContent = 'Publication locale effectuée, mais la synchronisation a échoué. Le brouillon est conservé.'; return; }
      delete projectDrafts[String(draft.id)];
      persistDrafts();
      pendingDraft = null;
      eFeedback.classList.remove('is-error');
      eFeedback.textContent = 'Publié : la fiche est mise à jour dans la Vitrine.';
      renderEditorLists(draft.id);
      renderProjectList();
    });

    async function uploadImage(file, target) {
      if (!file) return;
      if (!remoteEnabled || typeof onUploadProjectMedia !== 'function') {
        mediaFeedback.classList.add('is-error');
        mediaFeedback.textContent = 'Configurez Supabase Storage et connectez-vous pour importer des images.';
        return;
      }
      if (!String(file.type || '').startsWith('image/') || file.size > 8 * 1024 * 1024) {
        mediaFeedback.classList.add('is-error');
        mediaFeedback.textContent = 'Image refusée : sélectionnez JPG, PNG ou WebP de 8 Mo maximum.';
        return;
      }
      const g = currentGame();
      if (!g) return;
      mediaFeedback.classList.remove('is-error');
      mediaFeedback.textContent = 'Import de l’image en cours…';
      try {
        const uploaded = await onUploadProjectMedia(g.id, file);
        const syncedAt = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }).format(new Date());
        setSyncStatus(`Image synchronisée à ${syncedAt}`);
        if (target === 'cover') eCoverUrl.value = uploaded.url;
        else {
          const current = eScreenshots.value.split(/\r?\n/).map((url) => url.trim()).filter(Boolean);
          current.push(uploaded.url);
          eScreenshots.value = [...new Set(current)].join('\n');
        }
        mediaFeedback.textContent = 'Image chargée dans Supabase. Préparez l’aperçu puis publiez la fiche pour l’afficher.';
      } catch (error) {
        setSyncStatus('Échec d’import Storage', true);
        mediaFeedback.classList.add('is-error');
        mediaFeedback.textContent = `Import impossible : ${error.message || 'vérifiez les droits Storage.'}`;
      }
    }
    coverFile.addEventListener('change', () => uploadImage(coverFile.files?.[0], 'cover'));
    screenshotsFile.addEventListener('change', async () => {
      for (const file of Array.from(screenshotsFile.files || []).slice(0, 8)) await uploadImage(file, 'screenshot');
      screenshotsFile.value = '';
    });

    resetBtn.addEventListener('click', () => {
      const g = currentGame();
      if (!g || !originals.has(g.id)) return;
      playUiTick();
      projectDrafts[String(g.id)] = clone(originals.get(g.id));
      persistDrafts();
      renderEditorLists(g.id);
      eFeedback.classList.remove('is-error');
      eFeedback.textContent = 'Version d’origine chargée en brouillon. Vérifiez l’aperçu puis publiez pour l’appliquer.';
    });

    refreshEditor = renderEditorLists;

    // --- 4. Dé D6 ---
    const diceFace = createEl('div', { className: 'dice', text: '?', attrs: { 'aria-hidden': 'true' } });
    const diceText = createEl('p', { className: 'dice-result', attrs: { 'aria-live': 'polite' }, text: 'Lancez le dé pour obtenir une contrainte créative.' });
    const diceBtn = createEl('button', { className: 'btn btn--secondary', text: 'Lancer le D6', attrs: { type: 'button' } });
    diceBtn.addEventListener('click', () => {
      playUiTick();
      const roll = D6_FACES[Math.floor(Math.random() * 6)];
      diceFace.textContent = String(roll.face);
      diceFace.classList.remove('is-rolling');
      void diceFace.offsetWidth;
      diceFace.classList.add('is-rolling');
      diceText.textContent = `${roll.title} : ${roll.text}`;
    });

    // --- 5. Mes projets ---
    projectListEl = createEl('ul', { className: 'vault-projects' });
    storageNote = createEl('p', { className: 'vault-note' });

    const lockBtn = createEl('button', { className: 'btn btn--secondary btn--sm', text: 'Se déconnecter', attrs: { type: 'button', id: 'btn-vault-logout', 'aria-label': 'Se déconnecter et verrouiller le Coffre' } });
    lockBtn.addEventListener('click', async () => {
      playUiTick();
      if (usesRemoteAuth && typeof authSignOut === 'function') {
        const { error } = await authSignOut();
        if (error) {
          const syncStatus = document.getElementById('vault-sync-status');
          if (syncStatus) syncStatus.textContent = `Déconnexion Supabase impossible : ${error.message || 'erreur réseau'}`;
          return;
        }
      }
      lock();
    });
    const sessionBar = createEl('div', { className: 'vault-sessionbar', children: [
      createEl('div', { className: 'vault-sessionbar__identity', children: [
        createEl('span', { className: 'status-led is-on', attrs: { 'aria-hidden': 'true' } }),
        createEl('div', { children: [
          createEl('strong', { text: 'Session du Coffre active' }),
          createEl('span', { text: remoteEnabled ? 'Compte administrateur · base Supabase' : 'Mode local · configurez Supabase pour partager les mises à jour.' })
        ] })
      ] }),
      createEl('span', { className: 'vault-sessionbar__sync', attrs: { id: 'vault-sync-status', role: 'status', 'aria-live': 'polite' }, text: remoteEnabled ? (navigator.onLine ? 'Connecté · en attente de synchronisation' : 'Hors ligne · à synchroniser') : 'Mode local · aucune base distante' }),
      lockBtn
    ] });

    const wide = (el) => { el.classList.add('vault-panel--wide'); return el; };
    const panel = (title, intro, children) => createEl('section', { className: 'vault-card vault-panel', children: [
      createEl('h3', { className: 'vault-card__title', text: title }),
      intro ? createEl('p', { className: 'vault-card__text', text: intro }) : null,
      ...children
    ] });

    const vaultGrid = createEl('div', { className: 'vault-grid', children: [
      panel('Générateur d’idées', 'Tapez quelques notes en vrac : mots-clés, envies, personnages. Choisissez un type (site, appli, jeu Roblox, bot, outil…) ou laissez « Surprise » : le générateur en tire trois concepts avec titre, technologie et idée originale.', [
        field('Type de projet à générer', ideaKindSelect, 'vault-idea-kind'),
        field('Vos notes', notesInput, 'vault-notes'), createEl('div', { className: 'action-row', children: [ideasBtn] }), ideasOut,
        createEl('h4', { className: 'vault-subtitle', text: 'Idée du jour' }), dailyOut,
        createEl('h4', { className: 'vault-subtitle', text: 'Idées favorites' }), favoritesOut
      ]),
      panel('Créer un projet', 'Écrivez votre idée avec vos mots : elle est enregistrée comme brouillon privé. Prévisualisez la fiche dans « Gérer la Vitrine », puis publiez-la quand elle est prête.', [createForm]),
      wide(panel('Gérer la Vitrine', 'Modifiez les champs du projet, préparez un aperçu, gardez un brouillon privé puis publiez les changements vers la Vitrine et Supabase.', [editForm])), 
      panel('Dé D6 d’inspiration', 'Une contrainte au hasard pour débloquer une idée.', [
        createEl('div', { className: 'dice-row', children: [diceFace, diceText] }), createEl('div', { className: 'action-row', children: [diceBtn] })
      ]),
      panel('Mes projets', null, [projectListEl, storageNote])
    ] });
    unlockedScreen.append(sessionBar, vaultGrid);
    window.addEventListener('offline', () => setSyncStatus('Hors ligne · changements à synchroniser', true));
    window.addEventListener('online', () => setSyncStatus('En ligne · prêt à synchroniser'));
    if (Object.keys(projectDrafts).length) setSyncStatus(`${Object.keys(projectDrafts).length} brouillon(s) non publié(s)`);

    renderProjectList();
    refreshEditor();
    persist();
    built = true;
  }

  function unlock() {
    lockScreen.hidden = true;
    unlockedScreen.hidden = false;
    if (badge) { badge.textContent = 'Déverrouillé'; badge.classList.add('badge--green'); }
    if (!built) buildUnlocked();
    if (typeof onUnlockChange === 'function') onUnlockChange(true);
  }

  function lock() {
    lockScreen.hidden = false;
    unlockedScreen.hidden = true;
    input.value = '';
    if (emailInput) emailInput.value = '';
    if (feedback) feedback.textContent = '';
    if (badge) { badge.textContent = 'Verrouillé'; badge.classList.remove('badge--green'); }
    if (typeof onUnlockChange === 'function') onUnlockChange(false);
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (usesRemoteAuth) {
      const email = String(emailInput?.value || '').trim();
      if (!email || !input.value) {
        if (feedback) { feedback.classList.add('is-error'); feedback.textContent = 'Saisissez l’adresse e-mail et le mot de passe administrateur.'; }
        return;
      }
      if (submitBtn) submitBtn.disabled = true;
      let result;
      try { result = await authSignIn(email, input.value); }
      catch (error) { result = { error }; }
      if (submitBtn) submitBtn.disabled = false;
      if (result?.error) {
        if (feedback) { feedback.classList.add('is-error'); feedback.textContent = `Connexion refusée : ${result.error.message || 'vérifiez vos identifiants et les droits administrateur.'}`; }
        input.select();
        return;
      }
      const remoteProjects = Array.isArray(result?.projects) ? result.projects : (typeof getGames === 'function' ? getGames() : []);
      if (typeof onCatalogLoaded === 'function') onCatalogLoaded(remoteProjects);
      const remoteIds = new Set(remoteProjects.map((game) => String(game.id)));
      const localProjects = projects.filter((game) => !remoteIds.has(String(game.id)));
      projects = [...remoteProjects.filter((game) => game.isUserCreated), ...localProjects];
      persist();
      // Les créations locales préexistantes sont importées une seule fois; les projets du catalogue ne sont pas réécrits en bloc.
      for (const project of localProjects) await runRemote(onPublishConcept, project);
      // Les personnalisations effectuées hors ligne sont appliquées à la version distante après connexion.
      for (const [id, patch] of Object.entries(overrides)) {
        if (remoteIds.has(String(id))) await runRemote(onUpdateConcept, id, patch);
      }
      if (feedback) { feedback.classList.remove('is-error'); feedback.textContent = 'Connexion Supabase réussie. Les projets sont synchronisés.'; }
      playUiTick();
      unlock();
      return;
    }

    if (feedback) {
      feedback.classList.add('is-error');
      feedback.textContent = 'Connexion impossible : la base de données Supabase n’est pas configurée.';
    }
  });

  return { lock, unlock, setRoadmap(id, done) { applyPatch(id, { done }); } };
}
