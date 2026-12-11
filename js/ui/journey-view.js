// js/ui/journey-view.js
// Onglet « Parcours » : frise passé / présent / futur et statistiques des projets.
import { createEl, clearElement } from '../core/security.js';
import { playUiTick } from '../core/audio.js';
import { getProgress } from '../data/roadmap.js';
import { PROJECT_KINDS } from '../data/project-kinds.js';
import { getKind, getPeriod, getStage, PERIODS, formatMonth, isPublicProject } from '../data/project-meta.js';

function statTile(value, label, hint) {
  return createEl('div', { className: 'stat-tile', children: [
    createEl('span', { className: 'stat-tile__value', text: String(value) }),
    createEl('span', { className: 'stat-tile__label', text: label }),
    hint ? createEl('span', { className: 'stat-tile__hint', text: hint }) : null
  ] });
}

/** Barres horizontales à une seule série : une couleur, valeur écrite au bout de chaque barre. */
function barChart(title, rows, unit = 'projet(s)') {
  const max = Math.max(1, ...rows.map((r) => r.value));
  const list = createEl('ul', { className: 'bar-chart__list' });
  rows.forEach((r) => {
    const fill = createEl('span', { className: 'bar-chart__fill' });
    fill.style.width = `${Math.max(2, (r.value / max) * 100)}%`;
    list.appendChild(createEl('li', { className: 'bar-chart__row', attrs: { title: `${r.label} : ${r.value} ${unit}` }, children: [
      createEl('span', { className: 'bar-chart__label', text: r.label }),
      createEl('span', { className: 'bar-chart__track', attrs: { 'aria-hidden': 'true' }, children: [fill] }),
      createEl('span', { className: 'bar-chart__value', text: String(r.value) })
    ] }));
  });
  return createEl('figure', { className: 'bar-chart', children: [
    createEl('figcaption', { className: 'bar-chart__title', text: title }),
    rows.length ? list : createEl('p', { className: 'bar-chart__empty', text: 'Pas encore de données.' })
  ] });
}

function sortForPeriod(period, list) {
  const byMonth = (k) => (a, b) => String(b[k] || '').localeCompare(String(a[k] || ''));
  if (period === 'passe') return [...list].sort(byMonth('endedAt'));
  if (period === 'present') return [...list].sort((a, b) => getProgress(b) - getProgress(a));
  return [...list].sort(byMonth('startedAt')).reverse();
}

export function initJourneyView({ getGames, onOpenProject } = {}) {
  const root = document.getElementById('journey-root');
  if (!root) return { render() {} };

  function projectItem(game) {
    const kind = getKind(game);
    const stage = getStage(game);
    const pct = getProgress(game);
    const dates = [game.startedAt && formatMonth(game.startedAt), game.endedAt && formatMonth(game.endedAt)].filter(Boolean).join(' → ');
    const btn = createEl('button', { className: 'journey-item', attrs: { type: 'button', 'aria-label': `Ouvrir la fiche de ${game.title}` }, children: [
      createEl('span', { className: `journey-item__planet game-card__planet--${stage.key}`, attrs: { 'aria-hidden': 'true' } }),
      createEl('span', { className: 'journey-item__body', children: [
        createEl('strong', { className: 'journey-item__title', text: game.title }),
        createEl('span', { className: 'journey-item__meta', text: `${kind.icon} ${kind.label} · ${stage.label}` }),
        dates ? createEl('span', { className: 'journey-item__dates', text: dates }) : null,
        createEl('span', { className: 'journey-item__bar', attrs: { role: 'img', 'aria-label': `Avancement ${pct} %` }, children: [
          Object.assign(createEl('span', { className: 'journey-item__fill' }), {})
        ] })
      ] }),
      createEl('span', { className: 'journey-item__pct', text: `${pct} %` })
    ] });
    btn.style.setProperty('--kind-color', kind.color);
    btn.querySelector('.journey-item__fill').style.width = `${pct}%`;
    btn.addEventListener('click', () => { playUiTick(); onOpenProject?.(game.id); });
    return createEl('li', { children: [btn] });
  }

  function render() {
    const games = (typeof getGames === 'function' ? getGames() : []).filter(isPublicProject);
    clearElement(root);

    // --- Frise ---
    const groups = Object.fromEntries(PERIODS.map((p) => [p.key, []]));
    games.forEach((g) => groups[getPeriod(g)].push(g));
    const timeline = createEl('div', { className: 'journey-timeline', attrs: { role: 'list', 'aria-label': 'Frise des projets' } });
    PERIODS.forEach((p) => {
      const list = sortForPeriod(p.key, groups[p.key]);
      timeline.appendChild(createEl('section', { className: `journey-col journey-col--${p.key}`, attrs: { role: 'listitem', 'aria-label': `${p.label} : ${list.length} projet(s)` }, children: [
        createEl('header', { className: 'journey-col__head', children: [
          createEl('h3', { className: 'journey-col__title', text: p.label }),
          createEl('span', { className: 'journey-col__count', text: String(list.length) }),
          createEl('p', { className: 'journey-col__hint', text: p.hint })
        ] }),
        p.key === 'present' ? createEl('span', { className: 'journey-now', text: 'Aujourd’hui' }) : null,
        list.length ? createEl('ul', { className: 'journey-list', children: list.map(projectItem) })
          : createEl('p', { className: 'journey-empty', text: p.key === 'futur' ? 'Aucune idée en attente : passez par le générateur du Coffre !' : 'Rien ici pour l’instant.' })
      ] }));
    });

    // --- Statistiques ---
    const total = games.length;
    const done = groups.passe.length;
    const avg = total ? Math.round(games.reduce((s, g) => s + getProgress(g), 0) / total) : 0;
    const kindCounts = PROJECT_KINDS.map((k) => ({ label: `${k.icon} ${k.label}`, value: games.filter((g) => getKind(g).id === k.id).length })).filter((r) => r.value).sort((a, b) => b.value - a.value);
    const langCounts = new Map();
    games.forEach((g) => (Array.isArray(g.languages) ? g.languages : []).forEach((l) => langCounts.set(l, (langCounts.get(l) || 0) + 1)));
    const langRows = [...langCounts.entries()].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value).slice(0, 8);
    const yearCounts = new Map();
    games.forEach((g) => { const y = String(g.startedAt || '').slice(0, 4); if (y) yearCounts.set(y, (yearCounts.get(y) || 0) + 1); });
    const yearRows = [...yearCounts.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([label, value]) => ({ label, value }));
    const best = yearRows.reduce((b, r) => (r.value > (b?.value || 0) ? r : b), null);

    const stats = createEl('section', { className: 'journey-stats', attrs: { 'aria-label': 'Statistiques' }, children: [
      createEl('h3', { className: 'journey-stats__title', text: 'En chiffres' }),
      createEl('div', { className: 'stat-row', children: [
        statTile(total, 'projets au total'),
        statTile(done, 'terminés'),
        statTile(groups.present.length, 'en cours'),
        statTile(groups.futur.length, 'idées à venir'),
        statTile(`${avg} %`, 'avancement moyen'),
        best ? statTile(best.label, 'année la plus productive', `${best.value} projet(s) lancés`) : null
      ] }),
      createEl('div', { className: 'chart-grid', children: [
        barChart('Projets par type', kindCounts),
        barChart('Langages les plus utilisés', langRows),
        yearRows.length ? barChart('Projets lancés par année', yearRows) : null
      ] })
    ] });

    root.append(timeline, stats);
  }

  render();
  window.addEventListener('orbital:view', (e) => { if (e.detail?.view === 'parcours') render(); });
  return { render };
}
