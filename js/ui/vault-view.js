// js/ui/vault-view.js
// Coffre du studio : déverrouillage, générateur d'idées à partir de notes,
// création de projets, dé D6 d'inspiration et liste des projets créés.
import { createEl, clearElement, safeJsonParse } from '../core/security.js';
import { readConsentedItem, writeConsentedItem } from '../core/privacy.js';
import { playUiTick } from '../core/audio.js';
import { STATUSES } from './showcase-view.js';

const PASSCODE = 'ORBITAL-2026';
const STORAGE_KEY = 'orbital_user_projects';
const STORAGE_CATEGORY = 'storage';
const OVERRIDES_KEY = 'orbital_project_overrides';
const CATEGORIES = [['prototype', 'Prototype'], ['production', 'Production'], ['archive', 'Archive']];
const ORBIT_COLORS = ['#38BDF8', '#8B5CF6', '#EC4899', '#EF4444', '#4ADE80', '#FACC15'];

const GENRES = [
  'Course antigravité', 'Plateforme à rebonds', 'Puzzle de gravité', 'Survie orbitale',
  'Coopération chaotique', 'Aventure narrative', 'Tour de défense spatiale', 'Rogue-lite de fusée'
];
const STACKS = ['Three.js / WebGL', 'Godot 4 / GDScript', 'Unity / C#', 'Unreal Engine 5 / C++', 'Roblox Studio / Luau', 'Canvas 2D / JavaScript'];
const TITLE_PATTERNS = [
  (k) => `Opération ${k}`, (k) => `${k} Express`, (k) => `La Cavale du ${k}`, (k) => `${k} Zéro-G`,
  (k) => `Panique sur ${k}`, (k) => `${k} Rodéo`, (k) => `Mission ${k}`, (k) => `Le Grand ${k} Fiasco`
];
const MECHANICS = [
  'chaque rebond change la gravité de la zone', 'une fusée rafistolée dont les pièces se détachent en plein vol',
  'un grappin élastique qui s’étire comme un élastique de dessin animé', 'un compte à rebours que l’on peut mettre en pause en faisant des grimaces au robot de bord',
  'des portails à traverser dans l’ordre inverse de leur apparition', 'un chargement fragile dont le contenu réagit à chaque virage',
  'des planètes minuscules qu’on fait rouler comme des balles', 'un rival qui pose des pièges absurdes à chaque niveau'
];
const GAGS = [
  'un trou noir en forme de trou de souris', 'un panneau « Danger » qui s’excuse quand on le percute',
  'une enclume qui tombe toujours du même côté, sauf quand on l’attend', 'un astéroïde qui joue la comédie pour éviter de payer le péage',
  'un robot de bord qui commente tout avec un accent exagéré', 'un « BOUM ! » en lettres géantes à chaque erreur'
];
const TWISTS = [
  'les niveaux se rejouent à l’envers au deuxième passage', 'le joueur partage sa cabine avec une mascotte envahissante',
  'une seule vie, mais elle se recharge quand on fait rire l’équipage', 'les ennemis deviennent alliés si on arrive à les faire rire',
  'chaque victoire modifie la carte de l’univers', 'le décor réagit à la musique du moment'
];
const D6_FACES = [
  { face: 1, title: 'Contrainte', text: 'Tout le jeu tient sur un seul bouton.' },
  { face: 2, title: 'Ambiance', text: 'Rétro-spatial années 50, avec fanfare de cuivres.' },
  { face: 3, title: 'Personnage', text: 'Le héros est une petite fusée très susceptible.' },
  { face: 4, title: 'Gag', text: 'Un objet absurde apparaît à chaque niveau et ne sert à rien.' },
  { face: 5, title: 'Défi', text: 'Un chrono de 60 secondes par niveau, sans exception.' },
  { face: 6, title: 'Jackpot', text: 'Mélangez deux genres que tout oppose.' }
];
const STOPWORDS = new Set((
  'alors aussi autre avec avoir cela cette comme dans donc elle elles encore entre être faire fait leur leurs mais même ' +
  'nous notre pour plus puis sans selon sont sous tout tous très vers vous votre avoir peut doit veux voudrais idée jeu ' +
  'jeux projet quelque quelques chose choses des les une aux par sur qui que quoi dont où the and with for'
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

function generateIdeas(notes, round) {
  const keywords = extractKeywords(notes);
  if (keywords.length === 0) return [];
  const rng = mulberry32(hashString(notes) + round * 7919);
  const ideas = [];
  const usedTitles = new Set();
  for (let i = 0; i < 3; i += 1) {
    const k1 = capitalize(pick(rng, keywords));
    const k2 = pick(rng, keywords);
    let title = pick(rng, TITLE_PATTERNS)(k1);
    let guard = 0;
    while (usedTitles.has(title) && guard < 8) { title = pick(rng, TITLE_PATTERNS)(k1); guard += 1; }
    usedTitles.add(title);
    const genre = pick(rng, GENRES);
    const mechanic = pick(rng, MECHANICS);
    const gag = pick(rng, GAGS);
    const twist = pick(rng, TWISTS);
    ideas.push({
      title,
      genre,
      stack: pick(rng, STACKS),
      pitch: `Un jeu de type « ${genre.toLowerCase()} » avec « ${k2} » comme fil rouge : ${mechanic}.`,
      detail: `Côté humour : ${gag}. Rebondissement : ${twist}.`,
      idea: `Un jeu de type « ${genre.toLowerCase()} » avec « ${k2} » comme fil rouge : ${mechanic}. Côté humour : ${gag}. Rebondissement : ${twist}. (Notes de départ : ${keywords.slice(0, 5).join(', ')}.)`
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
  const rng = mulberry32(hashString(title + idea));
  const mechanic = pick(rng, MECHANICS);
  const gag = pick(rng, GAGS);
  const code = `PRJ-${String(existingCount + 1).padStart(2, '0')}`;
  return {
    id: `${slugify(title)}-${Date.now().toString(36)}`,
    code,
    title,
    status: 'En préparation',
    filterKey: values.filterKey,
    stack: values.stack.trim().slice(0, 60) || 'À définir',
    genre: values.genre,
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
          { label: 'Genre', value: values.genre },
          { label: 'Mots-clés', value: keywords.join(', ') || 'à définir' },
          { label: 'Code', value: code }
        ],
        wipCode: null
      },
      {
        heading: 'Acte II : Systèmes de jeu',
        copy: `Piste de mécanique à tester en premier : ${mechanic}.`,
        metrics: [
          { label: 'Technologie', value: values.stack.trim() || 'À définir' },
          { label: 'Prototype', value: 'Boucle de 60 secondes' },
          { label: 'Premier test', value: 'Contrôles à un doigt' }
        ],
        wipCode: null
      },
      {
        heading: 'Acte III : Esthétique',
        copy: `Ambiance dessin animé rétro-spatial : contours épais, couleurs franches, mouvements élastiques. Gag signature : ${gag}.`,
        metrics: [
          { label: 'Palette', value: 'Bleu, violet, corail' },
          { label: 'Contours', value: 'Encre noire épaisse' },
          { label: 'Animation', value: 'Squash & stretch' }
        ],
        wipCode: null
      },
      {
        heading: 'Acte IV : Télémétrie & Feuille de route',
        copy: 'Projet en préparation. Étapes : prototype jouable, test avec 5 joueurs, polish des effets, publication.',
        metrics: [
          { label: 'Statut', value: 'En préparation' },
          { label: 'Prochaine étape', value: 'Prototype jouable' },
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

const clone = (v) => JSON.parse(JSON.stringify(v));

export function initVaultView({ onPublishConcept, onDeleteConcept, onUpdateConcept, onCatalogLoaded, getGames, onUnlockChange, remoteEnabled = false, authSignIn, authSignOut } = {}) {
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
  if (usesRemoteAuth) {
    if (credentialLabel) credentialLabel.textContent = 'Mot de passe du compte administrateur';
    if (authDescription) authDescription.textContent = 'Connectez-vous avec le compte administrateur Supabase pour gérer et synchroniser les projets.';
    if (submitBtn) submitBtn.textContent = 'Se connecter';
    input.autocomplete = 'current-password';
    input.placeholder = 'Mot de passe';
  }

  // Copie des projets d'origine (avant toute modification) pour pouvoir les rétablir
  const originals = new Map();
  (typeof getGames === 'function' ? getGames() : []).forEach((g) => {
    originals.set(g.id, clone({ title: g.title, status: g.status, filterKey: g.filterKey, genre: g.genre, stack: g.stack, tagline: g.tagline, repoUrl: g.repoUrl || '', acts: g.acts || [], done: g.done || [] }));
  });
  let overrides = loadOverrides();
  Object.entries(overrides).forEach(([id, patch]) => { if (originals.has(id) && typeof onUpdateConcept === 'function') onUpdateConcept(id, patch, { localOnly: true }); });

  let projects = loadSavedProjects();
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
    if (typeof callback !== 'function') return true;
    try {
      await callback(...args);
      if (remoteEnabled) setSyncStatus('Synchronisé');
      return true;
    } catch (error) {
      const message = error?.message || 'erreur réseau ou droits RLS';
      setSyncStatus(`Échec de synchronisation : ${message}`, true);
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
        persist();
        renderProjectList();
        refreshEditor();
      });
      projectListEl.appendChild(createEl('li', { className: 'vault-project', children: [
        createEl('span', { className: 'game-card__code', text: p.code || 'PRJ' }),
        createEl('div', { className: 'vault-project__text', children: [
          createEl('strong', { text: p.title }),
          createEl('span', { text: p.tagline || '' })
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
      attrs: { id: 'vault-notes', rows: 4, maxlength: 800, placeholder: 'Ex. : chat astronaute, fromage, gravité, course contre la montre…' }
    });
    const ideasOut = createEl('div', { className: 'vault-ideas', attrs: { 'aria-live': 'polite' } });
    const ideasBtn = createEl('button', { className: 'btn btn--primary', text: 'Générer des idées', attrs: { type: 'button' } });

    // --- 2. Création de projet ---
    const titleInput = createEl('input', { className: 'form-input', attrs: { id: 'vault-title', type: 'text', maxlength: 60, placeholder: 'Nom du projet', autocomplete: 'off' } });
    const ideaInput = createEl('textarea', { className: 'form-input vault-textarea', attrs: { id: 'vault-idea', rows: 4, maxlength: 600, placeholder: 'Décrivez votre idée avec vos mots : le héros, ce qu’on fait, ce qui est drôle…' } });
    const genreSelect = createEl('select', { className: 'form-input', attrs: { id: 'vault-genre' }, children: GENRES.map((g) => createEl('option', { text: g, attrs: { value: g } })) });
    const stackInput = createEl('input', { className: 'form-input', attrs: { id: 'vault-stack', type: 'text', maxlength: 60, list: 'vault-stack-list', placeholder: 'Technologie' } });
    const stackList = createEl('datalist', { attrs: { id: 'vault-stack-list' }, children: STACKS.map((s) => createEl('option', { attrs: { value: s } })) });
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
      createEl('div', { className: 'vault-field-row', children: [field('Genre', genreSelect, 'vault-genre'), field('Technologie', stackInput, 'vault-stack'), field('Type de projet', catSelect, 'vault-category')] }),
      stackList,
      createEl('div', { className: 'action-row', children: [createBtn] }),
      createFeedback
    ] });

    function useIdea(idea) {
      titleInput.value = idea.title;
      ideaInput.value = idea.idea;
      if (GENRES.includes(idea.genre)) genreSelect.value = idea.genre;
      stackInput.value = idea.stack;
      createFeedback.textContent = 'Idée reprise dans le formulaire : modifiez-la puis créez le projet.';
      createFeedback.classList.remove('is-error');
      createForm.scrollIntoView({ behavior: 'smooth', block: 'center' });
      titleInput.focus();
    }

    function renderIdeas() {
      clearElement(ideasOut);
      const notes = notesInput.value.trim();
      const ideas = generateIdeas(notes, ideaRound);
      if (ideas.length === 0) {
        ideasOut.appendChild(createEl('p', { className: 'form-feedback is-error', text: 'Écrivez quelques notes (au moins un ou deux mots-clés de 4 lettres ou plus) pour lancer le générateur.' }));
        return;
      }
      ideas.forEach((idea) => {
        const use = createEl('button', { className: 'btn btn--secondary btn--sm', text: 'Utiliser cette idée', attrs: { type: 'button' } });
        use.addEventListener('click', () => { playUiTick(); useIdea(idea); });
        ideasOut.appendChild(createEl('article', { className: 'idea-card', children: [
          createEl('span', { className: 'badge badge--violet', text: idea.genre }),
          createEl('h4', { className: 'idea-card__title', text: idea.title }),
          createEl('p', { text: idea.pitch }),
          createEl('p', { className: 'idea-card__detail', text: idea.detail }),
          use
        ] }));
      });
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
        title: titleInput.value, idea: ideaInput.value, genre: genreSelect.value,
        stack: stackInput.value, filterKey: catSelect.value
      }, projects.length + 5);
      projects.push(concept);
      persist();
      const synced = await runRemote(onPublishConcept, concept);
      renderProjectList();
      refreshEditor();
      createFeedback.classList.remove('is-error');
      createFeedback.textContent = `« ${concept.title} » est créé : ${synced ? 'retrouvez-le dans la Vitrine et dans la base.' : 'visible localement, mais la synchronisation a échoué.'}`;
      titleInput.value = '';
      ideaInput.value = '';
    });


    // --- 3. Gérer les projets de la Vitrine (statut, informations, actes) ---
    const allGames = () => (typeof getGames === 'function' ? getGames() : []);
    const quickList = createEl('ul', { className: 'vault-projects vault-quick' });
    const pickSelect = createEl('select', { className: 'form-input', attrs: { id: 'vault-edit-pick' } });
    const eTitle = createEl('input', { className: 'form-input', attrs: { id: 'vault-edit-title', type: 'text', maxlength: 60 } });
    const eStatus = createEl('select', { className: 'form-input', attrs: { id: 'vault-edit-status' }, children: STATUSES.map((st) => createEl('option', { text: st, attrs: { value: st } })) });
    const eCat = createEl('select', { className: 'form-input', attrs: { id: 'vault-edit-cat' }, children: CATEGORIES.map(([v, l]) => createEl('option', { text: l, attrs: { value: v } })) });
    const eGenre = createEl('input', { className: 'form-input', attrs: { id: 'vault-edit-genre', type: 'text', maxlength: 80 } });
    const eStack = createEl('input', { className: 'form-input', attrs: { id: 'vault-edit-stack', type: 'text', maxlength: 80 } });
    const eRepo = createEl('input', { className: 'form-input', attrs: { id: 'vault-edit-repo', type: 'url', maxlength: 200, placeholder: 'https://github.com/…' } });
    const eTagline = createEl('textarea', { className: 'form-input vault-textarea', attrs: { id: 'vault-edit-tagline', rows: 3, maxlength: 300 } });
    const eActPick = createEl('select', { className: 'form-input', attrs: { id: 'vault-edit-act' } });
    const eActHead = createEl('input', { className: 'form-input', attrs: { id: 'vault-edit-act-head', type: 'text', maxlength: 100 } });
    const eActCopy = createEl('textarea', { className: 'form-input vault-textarea', attrs: { id: 'vault-edit-act-copy', rows: 4, maxlength: 700 } });
    const eFeedback = createEl('p', { className: 'form-feedback', attrs: { role: 'status', 'aria-live': 'polite' } });
    const fullRecordInput = createEl('textarea', { className: 'form-input vault-textarea vault-json-editor', attrs: { id: 'vault-edit-full-record', rows: 14, spellcheck: 'false', 'aria-describedby': 'vault-json-help' } });
    const fullRecordSave = createEl('button', { className: 'btn btn--secondary', text: 'Enregistrer la fiche complète', attrs: { type: 'button' } });
    const fullRecordFeedback = createEl('p', { className: 'form-feedback', attrs: { role: 'status', 'aria-live': 'polite' } });
    const saveBtn = createEl('button', { className: 'btn btn--primary', text: 'Enregistrer les modifications', attrs: { type: 'submit' } });
    const resetBtn = createEl('button', { className: 'btn btn--utility', text: 'Rétablir l’original', attrs: { type: 'button' } });
    let draftActs = [];
    let actIndex = 0;

    function currentGame() { return allGames().find((g) => g.id === pickSelect.value) || null; }

    function stashAct() {
      if (!draftActs[actIndex]) return;
      draftActs[actIndex].heading = eActHead.value.trim();
      draftActs[actIndex].copy = eActCopy.value.trim();
    }

    function showAct(i) {
      actIndex = i;
      const act = draftActs[i] || { heading: '', copy: '' };
      eActHead.value = act.heading || '';
      eActCopy.value = act.copy || '';
      eActPick.value = String(i);
    }

    function loadEditor() {
      const g = currentGame();
      const has = !!g;
      [eTitle, eStatus, eCat, eGenre, eStack, eRepo, eTagline, eActPick, eActHead, eActCopy, saveBtn, fullRecordInput, fullRecordSave].forEach((c) => { c.disabled = !has; });
      resetBtn.disabled = !has || !originals.has(g.id);
      if (!g) return;
      eTitle.value = g.title || '';
      eStatus.value = STATUSES.includes(g.status) ? g.status : STATUSES[1];
      eCat.value = ['prototype', 'production', 'archive'].includes(g.filterKey) ? g.filterKey : 'prototype';
      eGenre.value = g.genre || '';
      eStack.value = g.stack || '';
      eRepo.value = g.repoUrl || '';
      eTagline.value = g.tagline || '';
      fullRecordInput.value = JSON.stringify(g, null, 2);
      fullRecordFeedback.textContent = '';
      draftActs = clone(Array.isArray(g.acts) ? g.acts : []);
      while (draftActs.length < 4) draftActs.push({ heading: `Acte ${['I', 'II', 'III', 'IV'][draftActs.length]}`, copy: '', metrics: [], wipCode: null });
      clearElement(eActPick);
      draftActs.forEach((a, i) => eActPick.appendChild(createEl('option', { text: `Acte ${['I', 'II', 'III', 'IV'][i] || i + 1}`, attrs: { value: i } })));
      showAct(0);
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
        quickList.appendChild(createEl('li', { className: 'vault-project', children: [
          createEl('span', { className: 'game-card__code', text: g.code || 'PRJ' }),
          createEl('div', { className: 'vault-project__text', children: [createEl('strong', { text: g.title }), createEl('span', { text: g.genre || '' })] }),
          st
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
      createEl('div', { className: 'vault-field-row', children: [field('Nom', eTitle, 'vault-edit-title'), field('Statut', eStatus, 'vault-edit-status'), field('Type de projet', eCat, 'vault-edit-cat')] }),
      createEl('div', { className: 'vault-field-row', children: [field('Genre', eGenre, 'vault-edit-genre'), field('Technologie', eStack, 'vault-edit-stack'), field('Lien du dépôt (https)', eRepo, 'vault-edit-repo')] }),
      field('Résumé affiché sur la carte', eTagline, 'vault-edit-tagline'),
      createEl('div', { className: 'vault-field-row', children: [field('Acte à modifier', eActPick, 'vault-edit-act'), field('Titre de l’acte', eActHead, 'vault-edit-act-head')] }),
      field('Texte de l’acte', eActCopy, 'vault-edit-act-copy'),
      createEl('div', { className: 'action-row', children: [saveBtn, resetBtn] }),
      eFeedback,
      createEl('details', { className: 'vault-advanced-editor', children: [
        createEl('summary', { text: 'Édition complète : toutes les données du projet' }),
        createEl('p', { className: 'vault-note', attrs: { id: 'vault-json-help' }, text: 'Pour modifier aussi les plateformes, langages, outils, couleur/orbite, métriques et toute autre propriété, éditez la fiche JSON ci-dessous. Ne modifiez pas id ni isUserCreated.' }),
        field('Fiche complète (JSON)', fullRecordInput, 'vault-edit-full-record'),
        createEl('div', { className: 'action-row', children: [fullRecordSave] }),
        fullRecordFeedback
      ] })
    ] });

    fullRecordSave.addEventListener('click', async () => {
      const g = currentGame();
      if (!g) return;
      try {
        const parsed = JSON.parse(fullRecordInput.value);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('La fiche doit être un objet JSON.');
        const updated = { ...parsed, id: String(g.id), isUserCreated: Boolean(g.isUserCreated) };
        if (typeof updated.title !== 'string' || updated.title.trim().length < 3) throw new Error('Le titre doit contenir au moins 3 caractères.');
        if (!STATUSES.includes(updated.status)) throw new Error('Le statut doit être Disponible, En préparation, En pause ou Indisponible.');
        if (!['prototype', 'production', 'archive'].includes(updated.filterKey)) throw new Error('La catégorie doit être prototype, production ou archive.');
        if (updated.status === 'Disponible' && !String(updated.repoUrl || '').trim().toLowerCase().startsWith('https://')) throw new Error('Un lien de dépôt HTTPS est requis pour un projet Disponible.');
        const synced = await applyPatch(g.id, updated);
        fullRecordFeedback.classList.toggle('is-error', !synced);
        fullRecordFeedback.textContent = synced ? 'Fiche complète enregistrée et synchronisée.' : 'Enregistrée localement, mais la synchronisation distante a échoué.';
        renderEditorLists(g.id);
        renderProjectList();
      } catch (error) {
        fullRecordFeedback.classList.add('is-error');
        fullRecordFeedback.textContent = error instanceof SyntaxError ? 'JSON invalide : vérifiez les virgules, guillemets et accolades.' : (error.message || 'Fiche invalide.');
      }
    });

    editForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const g = currentGame();
      if (!g) return;
      eFeedback.classList.add('is-error');
      if (eTitle.value.trim().length < 3) { eFeedback.textContent = 'Le nom doit contenir au moins 3 caractères.'; eTitle.focus(); return; }
      const repo = eRepo.value.trim();
      if (repo && !/^https:\/\/[^\s]+$/i.test(repo)) { eFeedback.textContent = 'Le lien du dépôt doit commencer par https://'; eRepo.focus(); return; }
      if (eStatus.value === 'Disponible' && !repo) { eFeedback.textContent = 'Ajoutez un lien Git HTTPS avant de marquer le projet Disponible.'; eRepo.focus(); return; }
      stashAct();
      playUiTick();
      const synced = await applyPatch(g.id, {
        title: eTitle.value.trim(), status: eStatus.value, filterKey: eCat.value, genre: eGenre.value.trim(),
        stack: eStack.value.trim(), repoUrl: repo, tagline: eTagline.value.trim(), acts: clone(draftActs)
      });
      eFeedback.classList.toggle('is-error', !synced);
      eFeedback.textContent = `« ${eTitle.value.trim()} » est mis à jour${synced ? ' et synchronisé dans la Vitrine.' : ' localement, mais la synchronisation a échoué.'}`;
      renderEditorLists(g.id);
      renderProjectList();
    });

    resetBtn.addEventListener('click', async () => {
      const g = currentGame();
      if (!g || !originals.has(g.id)) return;
      playUiTick();
      delete overrides[g.id];
      persistOverrides();
      const synced = await runRemote(onUpdateConcept, g.id, clone(originals.get(g.id)));
      eFeedback.classList.toggle('is-error', !synced);
      eFeedback.textContent = synced ? 'Projet rétabli et synchronisé.' : 'Projet rétabli localement, mais la synchronisation a échoué.';
      renderEditorLists(g.id);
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
      createEl('span', { className: 'vault-sessionbar__sync', attrs: { id: 'vault-sync-status', role: 'status', 'aria-live': 'polite' }, text: remoteEnabled ? 'Connecté à la base' : 'Stockage local' }),
      lockBtn
    ] });

    const wide = (el) => { el.classList.add('vault-panel--wide'); return el; };
    const panel = (title, intro, children) => createEl('section', { className: 'vault-card vault-panel', children: [
      createEl('h3', { className: 'vault-card__title', text: title }),
      intro ? createEl('p', { className: 'vault-card__text', text: intro }) : null,
      ...children
    ] });

    const vaultGrid = createEl('div', { className: 'vault-grid', children: [
      panel('Générateur d’idées', 'Tapez quelques notes en vrac : mots-clés, envies, personnages. Le générateur en tire trois concepts de jeu avec titre, mécanique et gag.', [
        field('Vos notes', notesInput, 'vault-notes'), createEl('div', { className: 'action-row', children: [ideasBtn] }), ideasOut
      ]),
      panel('Créer un projet', 'Écrivez votre idée avec vos mots : le projet apparaît tout de suite dans la Vitrine, avec sa fiche en 4 actes.', [createForm]),
      wide(panel('Gérer la Vitrine', 'Changez le statut d’un projet, ses informations et le texte de ses actes. Les modifications apparaissent tout de suite dans la Vitrine et sont conservées.', [editForm])),
      panel('Dé D6 d’inspiration', 'Une contrainte au hasard pour débloquer une idée.', [
        createEl('div', { className: 'dice-row', children: [diceFace, diceText] }), createEl('div', { className: 'action-row', children: [diceBtn] })
      ]),
      panel('Mes projets', null, [projectListEl, storageNote])
    ] });
    unlockedScreen.append(sessionBar, vaultGrid);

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

    if (input.value.trim() === PASSCODE) {
      if (feedback) { feedback.classList.remove('is-error'); feedback.textContent = 'Accès accordé.'; }
      playUiTick();
      unlock();
    } else if (feedback) {
      feedback.classList.add('is-error');
      feedback.textContent = 'Clé incorrecte. Indice : ORBITAL suivi de l’année.';
      input.select();
    }
  });

  return { lock, unlock, setRoadmap(id, done) { applyPatch(id, { done }); } };
}
