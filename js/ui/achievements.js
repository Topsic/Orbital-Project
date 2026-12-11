// js/ui/achievements.js
// Petits succès à débloquer en explorant le site, plus un secret (code Konami).
// Gardés en mémoire ; enregistrés dans le navigateur seulement si la « mémoire du navigateur » est acceptée.
import { createEl, clearElement, safeJsonParse } from '../core/security.js';
import { readConsentedItem, writeConsentedItem } from '../core/privacy.js';
import { playUiTick } from '../core/audio.js';

const KEY = 'orbital_achievements';
const ACHIEVEMENTS = [
  { id: 'explorateur', icon: '🧭', title: 'Explorateur', text: 'Visiter les six onglets du site.' },
  { id: 'historien', icon: '📜', title: 'Historien', text: 'Parcourir la frise passé / présent / futur.' },
  { id: 'pilote', icon: '🚀', title: 'Pilote', text: 'Monter à bord du vaisseau de l’Univers 3D.' },
  { id: 'curieux', icon: '🔍', title: 'Curieux', text: 'Ouvrir la fiche de trois projets différents.' },
  { id: 'chanceux', icon: '🎲', title: 'Chanceux', text: 'Lancer le dé pour choisir un projet.' },
  { id: 'partageur', icon: '🔗', title: 'Partageur', text: 'Copier le lien d’un projet.' },
  { id: 'astronaute', icon: '👩‍🚀', title: 'Astronaute', text: 'Se poser sur la surface d’une planète.' },
  { id: 'chasseur', icon: '⭐', title: 'Chasseur d’étoiles', text: 'Ramasser les 5 étoiles de la mission du jour.' },
  { id: 'guide', icon: '🗺️', title: 'Touriste', text: 'Suivre la visite guidée jusqu’au bout.' },
  { id: 'secret', icon: '🛸', title: '???', text: 'Un code venu des vieux jeux vidéo…', secretTitle: 'Code Konami', secretText: '↑ ↑ ↓ ↓ ← → ← → B A' }
];
const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];

export function initAchievements() {
  const saved = readConsentedItem('storage', KEY, null);
  const parsed = typeof saved === 'string' ? safeJsonParse(saved, []) : saved;
  const unlocked = new Set(Array.isArray(parsed) ? parsed.filter((id) => ACHIEVEMENTS.some((a) => a.id === id)) : []);
  const viewsSeen = new Set();
  const projectsSeen = new Set();
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const toastHost = createEl('div', { className: 'toast-host', attrs: { role: 'status', 'aria-live': 'polite' } });
  document.body.appendChild(toastHost);

  // Compteur dans le pied de page
  const counter = createEl('button', { className: 'site-footer__link', attrs: { type: 'button', id: 'btn-achievements' } });
  const links = document.querySelector('.site-footer__links');
  if (links) links.prepend(counter);
  const dialog = createEl('dialog', { className: 'modal-acts modal-achievements', attrs: { 'aria-labelledby': 'achievements-title' } });
  document.body.appendChild(dialog);

  function syncCounter() { counter.textContent = `🏆 Succès ${unlocked.size}/${ACHIEVEMENTS.length}`; }

  function save() { writeConsentedItem('storage', KEY, JSON.stringify([...unlocked])); }

  function toast(a) {
    const el = createEl('div', { className: 'toast', children: [
      createEl('span', { className: 'toast__icon', text: a.icon, attrs: { 'aria-hidden': 'true' } }),
      createEl('div', { children: [createEl('strong', { text: `Succès débloqué : ${a.secretTitle || a.title}` }), createEl('span', { text: a.secretText || a.text })] })
    ] });
    toastHost.appendChild(el);
    setTimeout(() => { el.classList.add('is-leaving'); setTimeout(() => el.remove(), 400); }, 4200);
  }

  function unlock(id) {
    if (unlocked.has(id)) return;
    const a = ACHIEVEMENTS.find((x) => x.id === id);
    if (!a) return;
    unlocked.add(id);
    save();
    syncCounter();
    toast(a);
    playUiTick();
  }

  function openDialog() {
    clearElement(dialog);
    const close = createEl('button', { className: 'btn btn--utility btn--sm', text: 'Fermer', attrs: { type: 'button' } });
    close.addEventListener('click', () => dialog.close());
    dialog.appendChild(createEl('div', { className: 'modal-acts__frame', children: [
      createEl('header', { className: 'modal-acts__header', children: [
        createEl('h2', { className: 'modal-acts__title', text: `Succès · ${unlocked.size}/${ACHIEVEMENTS.length}`, attrs: { id: 'achievements-title' } }),
        close
      ] }),
      createEl('div', { className: 'modal-acts__body', children: [
        createEl('ul', { className: 'achievement-list', children: ACHIEVEMENTS.map((a) => {
          const got = unlocked.has(a.id);
          return createEl('li', { className: `achievement${got ? ' is-unlocked' : ''}`, children: [
            createEl('span', { className: 'achievement__icon', text: got ? a.icon : '🔒', attrs: { 'aria-hidden': 'true' } }),
            createEl('div', { children: [
              createEl('strong', { text: got ? (a.secretTitle || a.title) : a.title }),
              createEl('span', { text: got ? (a.secretText || a.text) : a.text })
            ] }),
            createEl('span', { className: 'visually-hidden', text: got ? 'débloqué' : 'verrouillé' })
          ] });
        }) })
      ] })
    ] }));
    dialog.showModal();
  }
  counter.addEventListener('click', () => { playUiTick(); openDialog(); });

  // Déclencheurs
  window.addEventListener('orbital:view', (e) => {
    const v = e.detail?.view;
    if (!v) return;
    viewsSeen.add(v);
    if (v === 'parcours') unlock('historien');
    if (v === 'univers') unlock('pilote');
    if (viewsSeen.size >= 6) unlock('explorateur');
  });
  window.addEventListener('orbital:achievement', (e) => { if (e.detail?.id) unlock(e.detail.id); });
  window.addEventListener('orbital:project-opened', (e) => {
    if (e.detail?.id) projectsSeen.add(String(e.detail.id));
    if (projectsSeen.size >= 3) unlock('curieux');
  });
  document.getElementById('btn-roll-project-die')?.addEventListener('click', () => unlock('chanceux'));
  document.addEventListener('click', (e) => {
    const btn = e.target.closest?.('button[aria-label^="Copier le lien"]');
    if (btn) unlock('partageur');
  });

  // Le secret : code Konami → une pluie d'étoiles et une soucoupe qui traverse l'écran.
  let pos = 0;
  window.addEventListener('keydown', (e) => {
    if (e.target.closest?.('input, textarea, select, [contenteditable]')) return;
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    pos = key === KONAMI[pos] ? pos + 1 : (key === KONAMI[0] ? 1 : 0);
    if (pos === KONAMI.length) {
      pos = 0;
      unlock('secret');
      if (!reducedMotion) celebrate();
    }
  });

  function celebrate() {
    const layer = createEl('div', { className: 'party-layer', attrs: { 'aria-hidden': 'true' } });
    const ufo = createEl('span', { className: 'party-ufo', text: '🛸' });
    layer.appendChild(ufo);
    for (let i = 0; i < 40; i += 1) {
      const star = createEl('span', { className: 'party-star', text: ['✦', '★', '✧', '•'][i % 4] });
      star.style.left = `${Math.random() * 100}%`;
      star.style.animationDelay = `${Math.random() * 0.8}s`;
      star.style.color = ['#FACC15', '#EC4899', '#38BDF8', '#8B5CF6', '#4ADE80'][i % 5];
      layer.appendChild(star);
    }
    document.body.appendChild(layer);
    setTimeout(() => layer.remove(), 3600);
  }

  syncCounter();
  return { unlock };
}
