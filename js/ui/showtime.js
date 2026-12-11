// js/ui/showtime.js
// MODE PRÉSENTATION : une page plein écran par projet, à faire défiler comme des diapositives.
import { createEl, clearElement } from '../core/security.js';
import { playUiTick } from '../core/audio.js';
import { getProgress } from '../data/roadmap.js';
import { getKind, getStage, getJournal, isPublicProject } from '../data/project-meta.js';
import { previewUrl } from './showcase-view.js';

const fmtDay = (iso) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso || '')) return '';
  const d = new Date(`${iso}T12:00:00`);
  return d.toLocaleDateString(document.documentElement.lang === 'en' ? 'en-GB' : 'fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
};

export function initShowtime({ getGames, onOpenProject } = {}) {
  const games = () => (typeof getGames === 'function' ? getGames() : []).filter(isPublicProject);

  // ======================= MODE PRÉSENTATION =======================
  const dialog = createEl('dialog', { className: 'present', attrs: { 'aria-label': 'Mode présentation des projets' } });
  const slideHost = createEl('div', { className: 'present__slide', attrs: { 'aria-live': 'polite' } });
  const counter = createEl('span', { className: 'present__count' });
  const prev = createEl('button', { className: 'btn btn--secondary', text: '‹ Précédent', attrs: { type: 'button' } });
  const next = createEl('button', { className: 'btn btn--primary', text: 'Suivant ›', attrs: { type: 'button' } });
  const close = createEl('button', { className: 'present__close', text: '✕', attrs: { type: 'button', 'aria-label': 'Quitter la présentation' } });
  dialog.append(close, slideHost, createEl('div', { className: 'present__nav', children: [prev, counter, next] }));
  document.body.appendChild(dialog);

  let list = [];
  let index = 0;

  function renderSlide() {
    clearElement(slideHost);
    const game = list[index];
    if (!game) return;
    const kind = getKind(game);
    const stage = getStage(game);
    const pct = getProgress(game);
    const journal = getJournal(game)[0];
    const img = previewUrl(game);
    slideHost.style.setProperty('--kind', kind.color || '#8B5CF6');
    const planet = createEl('span', { className: `present__planet game-card__planet game-card__planet--${stage.key}`, attrs: { 'aria-hidden': 'true' } });
    planet.style.setProperty('--planet', kind.color || '#8B5CF6');
    const info = createEl('div', { className: 'present__info', children: [
      createEl('p', { className: 'present__kind', text: `${kind.icon} ${kind.label} · ${game.code || ''}` }),
      createEl('h2', { className: 'present__title', text: game.title }),
      createEl('p', { className: 'present__tagline', text: game.tagline || '' }),
      createEl('p', { className: 'present__stage', text: `${stage.label} — ${stage.text}` }),
      createEl('div', { className: 'present__progress', children: [
        createEl('div', { className: 'progress', children: [Object.assign(createEl('div', { className: 'progress__fill' }), {})] }),
        createEl('span', { text: `${pct} %` })
      ] }),
      game.stack ? createEl('p', { className: 'present__stack', text: game.stack }) : null,
      journal ? createEl('blockquote', { className: 'present__journal', children: [
        createEl('span', { className: 'present__journal-date', text: fmtDay(journal.date) || 'Journal de bord' }),
        createEl('p', { text: journal.text })
      ] }) : null,
      createEl('button', { className: 'btn btn--secondary btn--sm', text: 'Ouvrir la fiche complète', attrs: { type: 'button', 'data-open': game.id } })
    ] });
    info.querySelector('.progress__fill').style.width = `${pct}%`;
    const visual = createEl('div', { className: 'present__visual', children: [planet] });
    if (img) {
      const pic = createEl('img', { className: 'present__shot', attrs: { src: img, alt: `Aperçu de ${game.title}`, referrerpolicy: 'no-referrer' } });
      pic.addEventListener('error', () => pic.remove(), { once: true });
      visual.appendChild(pic);
    }
    slideHost.append(visual, info);
    counter.textContent = `${index + 1} / ${list.length}`;
    prev.disabled = index === 0;
    next.textContent = index === list.length - 1 ? 'Recommencer ↺' : 'Suivant ›';
  }

  function go(delta) {
    if (!list.length) return;
    playUiTick();
    index = (index + delta + list.length) % list.length;
    renderSlide();
  }
  function open(startId) {
    list = games().sort((a, b) => getProgress(b) - getProgress(a));
    if (!list.length) return;
    index = Math.max(0, list.findIndex((g) => String(g.id) === String(startId)));
    renderSlide();
    dialog.showModal();
    try { dialog.requestFullscreen?.().catch(() => {}); } catch { /* plein écran facultatif */ }
  }
  function exit() {
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    if (dialog.open) dialog.close();
  }
  prev.addEventListener('click', () => go(-1));
  next.addEventListener('click', () => go(1));
  close.addEventListener('click', exit);
  dialog.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); go(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
  });
  dialog.addEventListener('close', () => { if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {}); });
  slideHost.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-open]');
    if (!btn) return;
    exit();
    onOpenProject?.(btn.dataset.open);
  });
  // Balayage gauche / droite sur téléphone
  let touchX = null;
  dialog.addEventListener('touchstart', (e) => { touchX = e.touches[0].clientX; }, { passive: true });
  dialog.addEventListener('touchend', (e) => {
    if (touchX === null) return;
    const dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 60) go(dx < 0 ? 1 : -1);
    touchX = null;
  });

  const header = document.querySelector('#view-vitrine .section-header');
  if (header) {
    const btn = createEl('button', { className: 'btn btn--primary', text: '▶ Mode présentation', attrs: { type: 'button', id: 'btn-present' } });
    btn.addEventListener('click', () => { playUiTick(); open(); });
    header.appendChild(btn);
  }

  return { open };
}
