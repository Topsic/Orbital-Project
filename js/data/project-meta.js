// js/data/project-meta.js
// Informations dérivées d'un projet : son type, sa période (passé / présent / futur),
// son stade de croissance (la planète grandit avec l'avancement) et ses dates.
import { PROJECT_KINDS, KIND_BY_ID, kindOfGenre } from './project-kinds.js';
import { getProgress } from './roadmap.js';

// Devine le type d'un ancien projet (créé avant l'ajout des types) à partir de sa techno.
const KIND_HINTS = [
  [/roblox|luau/i, 'roblox'],
  [/discord|twitch|telegram|bot\b/i, 'bot'],
  [/webextension|extension|plasmo|wxt/i, 'extension'],
  [/fabric|forge|spigot|paper|bepinex|\bmod\b|plugin/i, 'mod'],
  [/flutter|react native|expo|kotlin|swift|android|ios/i, 'mobile'],
  [/electron|tauri|wpf|qt|pyqt|javafx|maui|desktop|logiciel/i, 'desktop'],
  [/fastapi|express|spring|asp\.net|axum|fiber|graphql|api\b|backend|serveur/i, 'backend'],
  [/pytorch|scikit|pandas|jupyter|\bia\b|\bai\b|machine learning|claude/i, 'ai'],
  [/next\.js|astro|nuxt|svelte|wordpress|laravel|django|site web|portfolio|landing/i, 'website'],
  [/cli\b|bash|powershell|script|ligne de commande/i, 'tool'],
  [/unreal|unity|godot|three\.js|webgl|canvas|sdl|raylib|bevy|pygame|löve|love2d|libgdx|gamemaker|jeu/i, 'game']
];

export function getKind(game) {
  if (game && KIND_BY_ID.has(game.kind)) return KIND_BY_ID.get(game.kind);
  const byGenre = PROJECT_KINDS.find((k) => k.genres.includes(game?.genre));
  if (byGenre) return byGenre;
  const text = [game?.stack, game?.genre, ...(Array.isArray(game?.tools) ? game.tools : []), ...(Array.isArray(game?.systems) ? game.systems : [])].join(' ');
  const hit = KIND_HINTS.find(([re]) => re.test(text));
  return hit ? KIND_BY_ID.get(hit[1]) : kindOfGenre('');
}

export const PERIODS = [
  { key: 'passe', label: 'Passé', hint: 'Projets terminés ou abandonnés' },
  { key: 'present', label: 'Présent', hint: 'Projets en cours' },
  { key: 'futur', label: 'Futur', hint: 'Idées et projets à venir' }
];
const PERIOD_KEYS = new Set(PERIODS.map((p) => p.key));

/** Période explicite (choisie dans le Coffre) ou déduite du statut et de l'avancement. */
export function getPeriod(game) {
  if (PERIOD_KEYS.has(game?.period)) return game.period;
  // Sans choix explicite : publié, archivé ou terminé → passé ; tout le reste a déjà démarré → présent.
  // Les nouvelles idées (générateur du Coffre, ajouts SQL) sont marquées « futur » explicitement.
  const pct = getProgress(game);
  if (game?.endedAt || pct >= 100 || game?.filterKey === 'archive' || game?.status === 'Disponible') return 'passe';
  return 'present';
}

// Stades de la planète : plus le projet avance, plus elle se développe.
export const PLANET_STAGES = [
  { min: 0, key: 'poussiere', label: 'Nuage de poussière', text: 'Une idée qui commence à se rassembler.' },
  { min: 1, key: 'asteroide', label: 'Astéroïde', text: 'Les premières briques sont posées.' },
  { min: 29, key: 'jeune', label: 'Jeune planète', text: 'Le projet prend forme.' },
  { min: 57, key: 'atmosphere', label: 'Planète avec atmosphère', text: 'Le cœur du projet fonctionne.' },
  { min: 86, key: 'anneaux', label: 'Planète à anneaux', text: 'Presque prête à être publiée.' },
  { min: 100, key: 'monde', label: 'Monde habité', text: 'Projet terminé et publié !' }
];

// Tant qu'aucune phase n'est cochée, le stade est estimé d'après le statut
// (un projet publié n'est pas un nuage de poussière !).
const STATUS_ESTIMATE = { 'Disponible': 100, 'En préparation': 14, 'En pause': 14 };
export function getStageProgress(game) {
  const pct = getProgress(game);
  if (pct > 0 || !game) return pct;
  return STATUS_ESTIMATE[game.status] ?? 0;
}

export function getStage(game) {
  const pct = getStageProgress(game);
  let stage = PLANET_STAGES[0];
  for (const s of PLANET_STAGES) if (pct >= s.min) stage = s;
  return { ...stage, index: PLANET_STAGES.indexOf(PLANET_STAGES.find((s) => s.key === stage.key)), pct };
}

const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;
export function normalizeMonth(value) {
  const v = String(value || '').trim();
  return MONTH_RE.test(v) ? v : '';
}

export function formatMonth(value) {
  const v = normalizeMonth(value);
  if (!v) return '';
  const [y, m] = v.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
}

/** Entrées du journal de bord, les plus récentes d'abord. */
export function getJournal(game) {
  const raw = Array.isArray(game?.journal) ? game.journal : [];
  return raw
    .filter((e) => e && typeof e.text === 'string' && e.text.trim())
    .map((e) => ({ date: /^\d{4}-\d{2}-\d{2}$/.test(e.date || '') ? e.date : '', text: e.text.trim().slice(0, 500) }))
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
}

export function isPublicProject(game) {
  return game && game.status !== 'Indisponible' && game.status !== 'Archivé';
}
