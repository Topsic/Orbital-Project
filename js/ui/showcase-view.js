// atelier-orbital/js/ui/showcase-view.js
import { createEl, clearElement, isValidHttpsUrl } from '../core/security.js';
import { playUiTick } from '../core/audio.js';
import { GAMES_CATALOG } from '../data/games.js';
import { createProjectThumbnail } from '../scenes/thumbnails.js';

export function initShowcaseView({ onOpenFourActs, onFocusPlanet3D } = {}) {
  const sectionEl = document.getElementById('view-vitrine');
  const gridEl = document.getElementById('vitrine-grid');
  if (!sectionEl || !gridEl) {
    return { addPublishedGame() {}, refresh() {} };
  }

  const containerEl = sectionEl.querySelector('.container') || sectionEl;
  const existingFilterBar = sectionEl.querySelector('.filter-bar');
  if (existingFilterBar) {
    existingFilterBar.remove();
  }

  const gamesList = [...GAMES_CATALOG];
  let searchQuery = '';
  let engineFilter = 'all';
  let onlyWip = false;

  const featuredBanner = createEl('article', {
    className: 'vault-card',
    attrs: { 'aria-label': 'Projet à la une' }
  });
  featuredBanner.style.marginBottom = '1.5rem';
  featuredBanner.style.borderColor = 'var(--border-vermillon)';

  const searchInput = createEl('input', {
    className: 'form-input',
    attrs: {
      type: 'search',
      placeholder: 'Rechercher un titre, un genre ou une pile technique...',
      'aria-label': 'Rechercher un jeu dans la vitrine'
    }
  });

  const engineButtonsWrap = createEl('div', {
    className: 'filter-bar',
    attrs: { role: 'group', 'aria-label': 'Filtrer par moteur ou statut' }
  });

  const engineFilters = [
    { key: 'all', label: 'Tous moteurs' },
    { key: 'unreal', label: 'Unreal Engine' },
    { key: 'luau', label: 'Roblox Luau' },
    { key: 'cpp', label: 'C++ / Qt' },
    { key: 'arcade', label: 'Arcade C99' },
    { key: 'webgl', label: 'Three.js WebGL' }
  ];

  const engineBtnMap = new Map();
  for (const item of engineFilters) {
    const btn = createEl('button', {
      className: item.key === 'all' ? 'btn btn--filter is-active' : 'btn btn--filter',
      text: item.label,
      attrs: { type: 'button' },
      dataset: { engine: item.key }
    });
    btn.addEventListener('click', () => {
      playUiTick();
      engineFilter = item.key;
      for (const [k, b] of engineBtnMap.entries()) {
        b.classList.toggle('is-active', k === engineFilter);
      }
      renderCards();
    });
    engineBtnMap.set(item.key, btn);
    engineButtonsWrap.appendChild(btn);
  }

  const wipToggleBtn = createEl('button', {
    className: 'btn btn--filter',
    text: 'En préparation uniquement',
    attrs: { type: 'button', 'aria-pressed': 'false' }
  });
  wipToggleBtn.addEventListener('click', () => {
    playUiTick();
    onlyWip = !onlyWip;
    wipToggleBtn.classList.toggle('is-active', onlyWip);
    wipToggleBtn.setAttribute('aria-pressed', String(onlyWip));
    renderCards();
  });
  engineButtonsWrap.appendChild(wipToggleBtn);

  const controlsBox = createEl('div', {
    children: [searchInput, engineButtonsWrap]
  });
  controlsBox.style.display = 'flex';
  controlsBox.style.flexDirection = 'column';
  controlsBox.style.gap = '0.85rem';
  controlsBox.style.marginBottom = '1.5rem';

  containerEl.insertBefore(featuredBanner, gridEl);
  containerEl.insertBefore(controlsBox, gridEl);

  function matchesEngine(game, key) {
    if (key === 'all') return true;
    const stack = (game.stack || '').toLowerCase();
    if (key === 'unreal') return stack.includes('unreal');
    if (key === 'luau') return stack.includes('luau') || stack.includes('roblox');
    if (key === 'cpp') return stack.includes('c++') || stack.includes('qt');
    if (key === 'arcade') return stack.includes('arcade') || stack.includes('c99');
    if (key === 'webgl') return stack.includes('three') || stack.includes('webgl');
    return true;
  }

  function renderFeatured() {
    clearElement(featuredBanner);
    const heroGame = gamesList[0];
    if (!heroGame) return;

    const topRow = createEl('div', {
      className: 'project-card__top',
      children: [
        createEl('span', { className: 'badge badge--vermillon', text: `À LA UNE / ${heroGame.code}` }),
        createEl('span', { className: 'mono-caption', text: `${heroGame.stack} | ${heroGame.status}` })
      ]
    });

    const title = createEl('h3', { className: 'section-title', text: heroGame.title });
    title.style.marginBottom = '0.5rem';

    const copy = createEl('p', { className: 'lead-copy', text: heroGame.tagline });
    copy.style.marginBottom = '1rem';

    const btnActs = createEl('button', {
      className: 'btn btn--primary btn--sm',
      text: 'Inspecter les 4 Actes',
      attrs: { type: 'button' }
    });
    btnActs.addEventListener('click', () => {
      playUiTick();
      if (typeof onOpenFourActs === 'function') onOpenFourActs(heroGame);
    });

    const btnOrbit = createEl('button', {
      className: 'btn btn--secondary btn--sm',
      text: 'Rejoindre la planète 3D',
      attrs: { type: 'button' }
    });
    btnOrbit.addEventListener('click', () => {
      playUiTick();
      if (typeof onFocusPlanet3D === 'function') onFocusPlanet3D(heroGame);
    });

    const actions = createEl('div', {
      className: 'action-row',
      children: [btnActs, btnOrbit]
    });

    featuredBanner.appendChild(topRow);
    featuredBanner.appendChild(title);
    featuredBanner.appendChild(copy);
    featuredBanner.appendChild(actions);
  }

  function renderCards() {
    clearElement(gridEl);
    const q = searchQuery.trim().toLowerCase();

    const filtered = gamesList.filter((game) => {
      if (onlyWip && game.status !== 'En préparation') return false;
      if (!matchesEngine(game, engineFilter)) return false;
      if (!q) return true;
      const hay = `${game.title} ${game.tagline} ${game.stack} ${game.genre} ${game.code}`.toLowerCase();
      return hay.includes(q);
    });

    if (filtered.length === 0) {
      gridEl.appendChild(
        createEl('p', {
          className: 'mono-caption',
          text: 'Aucun projet ne correspond aux filtres actifs.'
        })
      );
      return;
    }

    for (const game of filtered) {
      const isWip = game.status === 'En préparation';
      const statusBadge = createEl('span', {
        className: isWip ? 'badge badge--vermillon' : 'badge',
        text: game.status
      });

      const header = createEl('div', {
        className: 'project-card__top',
        children: [
          createEl('span', { className: 'mono-caption', text: game.code }),
          statusBadge
        ]
      });

      const thumb = createProjectThumbnail(game);
      const title = createEl('h3', { className: 'project-card__title', text: game.title });
      const tagline = createEl('p', { className: 'project-card__tagline', text: game.tagline });

      const specs = createEl('div', {
        className: 'project-card__specs',
        children: [
          createEl('div', {
            children: [
              createEl('span', { text: 'PILE TECHNIQUE' }),
              createEl('strong', { text: game.stack })
            ]
          }),
          createEl('div', {
            children: [
              createEl('span', { text: 'GENRE' }),
              createEl('strong', { text: game.genre })
            ]
          })
        ]
      });

      const btnFourActs = createEl('button', {
        className: 'btn btn--primary btn--sm',
        text: '4 Actes',
        attrs: { type: 'button' }
      });
      btnFourActs.addEventListener('click', () => {
        playUiTick();
        if (typeof onOpenFourActs === 'function') onOpenFourActs(game);
      });

      const btnPlanet = createEl('button', {
        className: 'btn btn--secondary btn--sm',
        text: 'Planète 3D',
        attrs: { type: 'button' }
      });
      btnPlanet.addEventListener('click', () => {
        playUiTick();
        if (typeof onFocusPlanet3D === 'function') onFocusPlanet3D(game);
      });

      const actionChildren = [btnFourActs, btnPlanet];

      if (isValidHttpsUrl(game.repoUrl)) {
        const ghLink = createEl('a', {
          className: 'btn btn--utility btn--sm',
          text: 'GitHub',
          attrs: {
            href: game.repoUrl,
            target: '_blank',
            rel: 'noopener noreferrer'
          }
        });
        ghLink.style.textDecoration = 'none';
        actionChildren.push(ghLink);
      }

      const footerActions = createEl('div', {
        className: 'action-row',
        children: actionChildren
      });

      const topBlock = createEl('div', {
        children: [header, thumb, title, tagline, specs]
      });

      const card = createEl('article', {
        className: 'project-card',
        children: [topBlock, footerActions]
      });

      gridEl.appendChild(card);
    }
  }

  searchInput.addEventListener('input', (e) => {
    searchQuery = e.target.value || '';
    renderCards();
  });

  renderFeatured();
  renderCards();

  return {
    addPublishedGame(newGame) {
      if (!newGame || !newGame.title) return;
      const formatted = {
        id: newGame.id || `pub-${Date.now()}`,
        code: newGame.code || `PRJ-0${gamesList.length + 1}`,
        title: newGame.title,
        status: newGame.status || 'En préparation',
        filterKey: 'prototype',
        stack: newGame.stack || 'Prototype Atelier / Web',
        genre: newGame.pillar || 'Concept issu du Coffre',
        orbitColor: '#E6482E',
        orbitRadius: 420,
        orbitSpeed: 0.14,
        bodyRadius: 12,
        tagline: newGame.pitch || 'Nouveau chantier publié depuis le coffre interne.',
        repoUrl: 'https://github.com/orbital-project',
        acts: [
          {
            heading: 'Acte I : Genèse depuis le Coffre',
            copy: newGame.pitch || 'Concept validé lors d’une session de tirage interne.',
            metrics: [
              { label: 'Origine', value: 'Coffre Studio' },
              { label: 'Pilier', value: newGame.pillar || 'Systémique' },
              { label: 'Statut', value: 'En préparation' }
            ],
            wipCode: null
          },
          {
            heading: 'Acte II : Prototype mécanique',
            copy: 'Architecture initiale en cours de validation sur banc d’essai.',
            metrics: [
              { label: 'Cadence', value: '60 FPS' },
              { label: 'Itération', value: 'Sprint 01' },
              { label: 'Dépendances', value: 'Zéro externe' }
            ],
            wipCode: null
          },
          {
            heading: 'Acte III : Banc de code actif',
            copy: 'Développement en direct de la boucle principale du prototype.',
            metrics: [
              { label: 'Branche', value: 'wip/prototype-01' },
              { label: 'Tests', value: 'En cours' },
              { label: 'Cible', value: '2026' }
            ],
            wipCode: `// Prototype ${newGame.title}\nexport function tickConcept(dt) {\n  return Math.min(0.05, dt);\n}`
          },
          {
            heading: 'Acte IV : Feuille de route',
            copy: 'Préparation de la première version jouable interne.',
            metrics: [
              { label: 'Jalon', value: 'Vertical Slice' },
              { label: 'Licence', value: 'Propriétaire' },
              { label: 'Visibilité', value: 'Vitrine publique' }
            ],
            wipCode: null
          }
        ]
      };
      gamesList.unshift(formatted);
      renderFeatured();
      renderCards();
    },
    refresh() {
      renderFeatured();
      renderCards();
    }
  };
}