const root = document.documentElement;
// V2 ignore les anciens réglages « Rose : Off » afin que le rose soit bien le premier thème affiché.
const THEME_KEY = 'orbital_theme_v2';

function setupNavigationFallback() {
  const tabs = [...document.querySelectorAll('.nav-tab[data-tab]')];
  const panels = [...document.querySelectorAll('.view-panel[data-view]')];
  const navigate = (name) => {
    if (!panels.some((panel) => panel.dataset.view === name)) return;
    tabs.forEach((tab) => {
      const active = tab.dataset.tab === name;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
    });
    panels.forEach((panel) => {
      const active = panel.dataset.view === name;
      panel.classList.toggle('is-active', active);
      panel.hidden = !active;
    });
    if (name === 'lancer') requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
    if (name !== 'univers') window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  tabs.forEach((tab) => tab.addEventListener('click', () => navigate(tab.dataset.tab)));
  document.querySelectorAll('[data-jump-view], [data-nav-target]').forEach((el) => el.addEventListener('click', (event) => {
    event.preventDefault(); navigate(el.dataset.jumpView || el.dataset.navTarget);
  }));
}

function setupTheme() {
  const button = document.getElementById('btn-theme-toggle');
  const label = document.getElementById('theme-label');
  if (!button) return;
  const saved = localStorage.getItem(THEME_KEY);
  const theme = saved === 'space' ? 'space' : 'rose';
  root.dataset.theme = theme;
  const sync = () => {
    const rose = root.dataset.theme === 'rose';
    button.setAttribute('aria-pressed', String(rose));
    button.setAttribute('aria-label', rose ? 'Passer au thème spatial sombre' : 'Passer au thème rose');
    if (label) label.textContent = rose ? 'Rose : On' : 'Rose : Off';
  };
  sync();
  button.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'rose' ? 'space' : 'rose';
    localStorage.setItem(THEME_KEY, root.dataset.theme);
    sync();
  });
}

const LANGUAGES = new Set(['javascript','typescript','python','c#','c++','c','java','kotlin','swift','rust','go','golang','php','ruby','html','css','sql','lua','gdscript','bash','shell','dart','markdown']);
const SYSTEMS = new Set(['windows','linux','macos','mac os','ubuntu','debian','fedora','android','ios','web','browser','playstation','xbox','switch']);
const IDES = new Set(['vscode','vs code','visual studio','intellij','pycharm','webstorm','rider','eclipse','xcode','android studio','unity','unreal engine','godot','neovim','vim']);
const split = (value) => String(value || '').split(/[,;|]/).map((x) => x.trim()).filter(Boolean);
const norm = (value) => value.trim().toLowerCase();

const SEED_PROJECTS = [
  { title: 'Serveurs & Mods Minecraft', genre: 'Aventure multijoueur', summary: 'Hébergement et configuration de serveurs moddés, avec Cobblemon, Forge 1.20.1 et écrans web interactifs en jeu.', detail: 'Mise en place d’environnements stables, compatibilité des mods et équilibrage de l’expérience communautaire.', stack: ['Minecraft Forge 1.20.1','Cobblemon','WebDisplays','MCEF'], systems: ['Minecraft Java','Forge 1.20.1'], tools: ['Cobblemon','WebDisplays','MCEF'], color: '#f4a261' },
  { title: 'Bot Discord UID Genshin', genre: 'Bot communautaire', summary: 'Consultation rapide des profils et personnages Genshin Impact à partir d’un UID, directement dans Discord.', detail: 'Recherche d’UID et présentation lisible des informations de profil pour les sessions entre amis ou en communauté.', stack: ['Discord','API Genshin Impact','UID'], systems: ['Discord'], tools: ['Discord API'], color: '#8b7cf6' },
  { title: 'Catalogue Builds Genshin', genre: 'Site web', summary: 'Catalogue visuel des personnages, équipements recommandés et orientations de gameplay de Genshin Impact.', detail: 'Fiches modulaires, consultation rapide et comparaison des builds au fil des ajouts de personnages.', stack: ['HTML','CSS','JavaScript','Builds de personnages'], languages: ['HTML','CSS','JavaScript'], systems: ['Web'], color: '#39bde8' },
  { title: 'Velox', genre: 'Prototype FPS', summary: 'Prototype inspiré de la précision de Valorant et de la mobilité d’Overwatch 2, développé avec Unreal Engine 4.27.2.', detail: 'Prototypage des sensations de tir, des déplacements rapides et des capacités de mobilité aérienne.', stack: ['Unreal Engine 4.27.2','Blueprints','FPS'], systems: ['Unreal Engine 4.27.2'], tools: ['Unreal Engine 4.27.2','Blueprints'], color: '#f26b74' },
  { title: 'The Legends of Souls', genre: 'Action RPG 2D', summary: 'Action RPG en vue de dessus, en C++ et Qt Creator, avec menus, contrôles clavier et affrontements de boss.', detail: 'Architecture MVC, menu principal et pause, gestion audio et sprites de boss.', stack: ['C++','Qt Creator','MVC','Sprites 2D'], languages: ['C++'], systems: ['Desktop'], tools: ['Qt Creator'], color: '#bf78e6' },
  { title: 'Super-Héros & Parkour Roblox', genre: 'Action / parkour', summary: 'Jeu Roblox avec balancement, wall-running, arbre de compétences et plusieurs zones à explorer.', detail: 'Prototype construit avec Roblox Studio et workflow d’itération assisté par Claude Pro, Claude Code et MCP.', stack: ['Luau','Roblox Studio','Claude Code','MCP'], languages: ['Luau'], systems: ['Roblox'], tools: ['Roblox Studio','Claude Pro','Claude Code','MCP'], color: '#49c8a4' },
  { title: 'Yoko', genre: 'Assistant IA desktop', summary: 'Assistant IA local sur Windows et compagnon HUD flottant, avec mascotte renard personnalisable.', detail: 'C# WinForms, interface HTML/CSS, raccourci Ctrl+Space, système d’XP, capture d’écran et historique local unifié.', stack: ['C#','HTML','CSS','Windows','WinForms'], languages: ['C#','HTML','CSS'], systems: ['Windows'], tools: ['WinForms'], color: '#ed86b7' },
  { title: 'Modules Roblox modulaires', genre: 'Piste à explorer · outils créateurs', summary: 'Suite de modules Luau configurables : parkour, balancement, arbre de compétences, inventaire et effets cartoon.', detail: 'Piste de création de systèmes réutilisables et documentés pour les créateurs Roblox.', stack: ['Luau','Roblox Studio','Parkour','Inventaire'], languages: ['Luau'], systems: ['Roblox'], tools: ['Roblox Studio'], color: '#64c7a3', idea: true },
  { title: 'Companion desktop pour joueurs', genre: 'Piste à explorer · utilitaire', summary: 'Petit compagnon bureau ou HUD pour raccourcis, suivi de sessions, notes et fiches de jeu.', detail: 'Idée de MVP Windows à cadrer : overlay léger, raccourcis globaux et sauvegarde locale.', stack: ['Windows','HUD','Raccourcis clavier'], systems: ['Windows'], color: '#f2a2bd', idea: true },
  { title: 'Sites vitrines interactifs', genre: 'Piste à explorer · création web', summary: 'Sites vitrines animés et personnalisés pour studios indépendants, créateurs et projets créatifs.', detail: 'Animations au scroll, cartes filtrables, identité visuelle forte et univers interactif.', stack: ['HTML','CSS','JavaScript','WebGL'], languages: ['HTML','CSS','JavaScript'], systems: ['Web'], color: '#5bbfe7', idea: true },
  { title: 'Bot Discord gaming', genre: 'Piste à explorer · communauté', summary: 'Bot pratique pour rechercher profils, builds et informations de jeu, avec commandes rapides et rappels.', detail: 'Conception des commandes, affichage des réponses, gestion des erreurs, cache et limitation du débit.', stack: ['Discord','API','Communauté gaming'], systems: ['Discord'], tools: ['Discord API'], color: '#9a8be9', idea: true },
  { title: 'Mini-jeu web arcade', genre: 'Piste à explorer · jeu navigateur', summary: 'Jeu d’arcade court et rejouable, jouable dans le navigateur et intégrable à Orbital Project ou itch.io.', detail: 'Boucle de jeu en 30 secondes, score, écran de fin, bouton rejouer, particules et audio.', stack: ['HTML','CSS','JavaScript','Navigateur','itch.io'], languages: ['HTML','CSS','JavaScript'], systems: ['Web','itch.io'], color: '#f1bd55', idea: true }
];

function makeProjectCard(project) {
  const card = document.createElement('article');
  card.className = 'game-card';
  card.dataset.seedProject = 'true';
  if (project.languages) card.dataset.languages = project.languages.join(', ');
  if (project.systems) card.dataset.systems = project.systems.join(', ');
  if (project.tools) card.dataset.ides = project.tools.join(', ');
  card.style.setProperty('--accent', project.color);
  const top = document.createElement('div'); top.className = 'game-card__top';
  const code = document.createElement('span'); code.className = 'game-card__code'; code.textContent = project.idea ? 'PISTE' : 'ORBITAL';
  const badge = document.createElement('span'); badge.className = `badge${project.idea ? ' badge--pink' : ' badge--yellow'}`; badge.textContent = project.idea ? 'À explorer' : 'Projet';
  top.append(code, badge);
  const head = document.createElement('div'); head.className = 'game-card__head';
  const planet = document.createElement('span'); planet.className = 'game-card__planet'; planet.setAttribute('aria-hidden','true');
  const heading = document.createElement('div');
  const name = document.createElement('h3'); name.className = 'game-card__title'; name.textContent = project.title;
  const genre = document.createElement('p'); genre.className = 'game-card__genre'; genre.textContent = project.genre;
  heading.append(name, genre); head.append(planet, heading);
  const summary = document.createElement('p'); summary.className = 'game-card__summary'; summary.textContent = project.summary;
  const details = document.createElement('details'); details.className = 'project-card-details';
  const summaryEl = document.createElement('summary'); summaryEl.textContent = 'En savoir plus';
  const detailText = document.createElement('p'); detailText.textContent = project.detail;
  details.append(summaryEl, detailText);
  const tags = document.createElement('ul'); tags.className = 'game-card__tags';
  project.stack.forEach((item) => { const li = document.createElement('li'); li.className = 'game-card__tag game-card__tag--stack'; li.textContent = item; tags.append(li); });
  card.append(top, head, summary, details, tags);
  return card;
}

function ensureSeedProjects(grid) {
  const currentTitles = new Set([...grid.querySelectorAll('.game-card__title')].map((el) => el.textContent.trim().toLocaleLowerCase('fr')));
  const fragment = document.createDocumentFragment();
  SEED_PROJECTS.forEach((project) => {
    if (!currentTitles.has(project.title.toLocaleLowerCase('fr'))) fragment.append(makeProjectCard(project));
  });
  if (fragment.childNodes.length) grid.append(fragment);
}

function valuesFor(card, key) {
  const attrNames = key === 'language' ? ['data-languages','data-language'] : key === 'system' ? ['data-systems','data-system','data-platform'] : ['data-ides','data-ide','data-tools'];
  const explicit = attrNames.flatMap((attr) => split(card.getAttribute(attr)));
  const tags = [...card.querySelectorAll('.game-card__tag')].map((el) => el.textContent.trim()).filter(Boolean);
  if (explicit.length) return [...new Set(explicit)];
  return [...new Set(tags.filter((tag) => {
    const value = norm(tag);
    return key === 'language' ? LANGUAGES.has(value) : key === 'system' ? SYSTEMS.has(value) : IDES.has(value);
  }))];
}

function setupFilterToggle() {
  const button = document.getElementById('toggle-project-filters');
  const content = document.getElementById('project-filter-content');
  const label = document.getElementById('filter-toggle-label');
  if (!button || !content) return;
  button.addEventListener('click', () => {
    const expanded = button.getAttribute('aria-expanded') !== 'true';
    button.setAttribute('aria-expanded', String(expanded));
    button.setAttribute('aria-label', expanded ? 'Masquer les filtres' : 'Afficher les filtres');
    content.hidden = !expanded;
    if (label) label.textContent = expanded ? 'Masquer' : 'Afficher';
  });
}

function setupProjectFilters() {
  const grid = document.getElementById('vitrine-grid');
  if (!grid) return;
  const groups = {
    language: document.getElementById('language-filter-options'),
    system: document.getElementById('system-filter-options'),
    ide: document.getElementById('ide-filter-options')
  };
  const selected = { language: new Set(), system: new Set(), ide: new Set() };
  const count = document.getElementById('filter-result-count');
  let signature = '';

  function cards() { return [...grid.querySelectorAll('.game-card')]; }
  function apply() {
    const all = cards();
    let shown = 0;
    all.forEach((card) => {
      const match = Object.entries(selected).every(([key, set]) => !set.size || [...set].some((value) => valuesFor(card, key).some((v) => norm(v) === norm(value))));
      card.hidden = !match;
      if (match) shown++;
    });
    if (count) count.textContent = all.length ? `${shown} projet${shown > 1 ? 's' : ''} affiché${shown > 1 ? 's' : ''} sur ${all.length}` : 'Les projets publiés apparaîtront ici.';
  }

  function rebuildOptions() {
    const all = cards();
    const nextSig = all.map((card) => [card.textContent, ...['data-languages','data-language','data-systems','data-system','data-platform','data-ides','data-ide','data-tools'].map((a) => card.getAttribute(a) || '')].join('|')).join('||');
    if (nextSig === signature) { apply(); return; }
    signature = nextSig;
    for (const [key, container] of Object.entries(groups)) {
      if (!container) continue;
      const opts = [...new Set(all.flatMap((card) => valuesFor(card, key)))].sort((a,b) => a.localeCompare(b, 'fr'));
      container.replaceChildren();
      if (!opts.length) {
        const empty = document.createElement('p'); empty.className = 'filter-empty';
        empty.textContent = all.length ? 'Ajoute ces métadonnées au projet pour filtrer.' : 'Les informations des projets apparaîtront ici.';
        container.append(empty); continue;
      }
      opts.forEach((value) => {
        const label = document.createElement('label'); label.className = 'filter-option';
        const input = document.createElement('input'); input.type = 'checkbox'; input.value = value; input.checked = selected[key].has(value);
        input.addEventListener('change', () => { input.checked ? selected[key].add(value) : selected[key].delete(value); apply(); });
        const text = document.createElement('span'); text.textContent = value;
        label.append(input, text); container.append(label);
      });
    }
    apply();
  }

  document.getElementById('clear-project-filters')?.addEventListener('click', () => {
    Object.values(selected).forEach((set) => set.clear());
    grid.querySelectorAll('.filter-option input').forEach((input) => { input.checked = false; });
    apply();
  });
  new MutationObserver(() => { ensureSeedProjects(grid); rebuildOptions(); }).observe(grid, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['data-languages','data-language','data-systems','data-system','data-platform','data-ides','data-ide','data-tools'] });
  ensureSeedProjects(grid);
  rebuildOptions();
}

function setupProjectDie() {
  const canvas = document.getElementById('project-die');
  const rollButton = document.getElementById('btn-roll-project-die');
  const status = document.getElementById('dice-picker-status');
  const result = document.getElementById('dice-project-result');
  const title = document.getElementById('dice-project-title');
  const summary = document.getElementById('dice-project-summary');
  const placeholder = document.getElementById('dice-project-placeholder');
  const sceneWrap = canvas?.closest('.dice-scene');
  let diceScene = null;
  let scenePromise = null;
  let resolveRoll = null;
  let rolling = false;
  let resizeObserver = null;
  let resizeHandler = null;
  let chosen = null;

  function getScene() {
    if (diceScene) return Promise.resolve(diceScene);
    if (scenePromise) return scenePromise;
    scenePromise = import('./scenes/dice-d6-3d.js').then(({ createDiceD6Scene }) => {
      if (!canvas || !canvas.getContext('2d')) throw new Error('Canvas 2D indisponible pour le dé.');
      diceScene = createDiceD6Scene(canvas, {
        onRollComplete(value) {
          if (!resolveRoll) return;
          const done = resolveRoll;
          resolveRoll = null;
          done(value);
        }
      });
      resizeHandler = () => diceScene?.resize();
      window.addEventListener('resize', resizeHandler);
      if ('ResizeObserver' in window) {
        resizeObserver = new ResizeObserver(resizeHandler);
        resizeObserver.observe(canvas);
      }
      return diceScene;
    }).catch((error) => {
      scenePromise = null;
      throw error;
    });
    return scenePromise;
  }

  rollButton?.addEventListener('click', async () => {
    if (rolling) return;
    rolling = true;
    rollButton.disabled = true;
    result.hidden = true;
    if (placeholder) placeholder.hidden = true;
    if (status) status.textContent = 'Le dé 3D prend son élan…';
    sceneWrap?.classList.add('is-rolling');

    try {
      const scene = await getScene();
      const available = [...document.querySelectorAll('#vitrine-grid .game-card')].filter((card) => !card.hidden);
      const face = Math.floor(Math.random() * 6) + 1;
      const landedFace = await new Promise((resolve, reject) => {
        const timeout = window.setTimeout(() => {
          resolveRoll = null;
          reject(new Error('Le lancer 3D n’a pas terminé à temps.'));
        }, 7000);
        resolveRoll = (value) => {
          window.clearTimeout(timeout);
          resolve(value);
        };
        try { scene.roll(face); }
        catch (error) { window.clearTimeout(timeout); resolveRoll = null; reject(error); }
      });

      if (!available.length) {
        if (status) status.textContent = `Le dé affiche ${landedFace}, mais aucun projet n’est disponible dans la vitrine.`;
        if (placeholder) placeholder.hidden = false;
        return;
      }
      chosen = available[Math.floor(Math.random() * available.length)];
      const name = chosen.querySelector('.game-card__title')?.textContent?.trim() || 'Projet sans titre';
      const detail = chosen.querySelector('.game-card__summary')?.textContent?.trim() || chosen.querySelector('.game-card__genre')?.textContent?.trim() || 'Projet sélectionné dans la vitrine.';
      if (title) title.textContent = name;
      if (summary) summary.textContent = detail;
      result.hidden = false;
      if (status) status.textContent = `Le dé s’arrête sur ${landedFace} : voici le projet tiré au sort !`;
    } catch (error) {
      console.error('Lancer du dé 3D impossible :', error);
      if (status) status.textContent = 'Le dé 3D n’a pas pu se charger. Vérifie que js/scenes/dice-d6-3d.js est présent et servi par le site.';
      if (placeholder) placeholder.hidden = false;
    } finally {
      sceneWrap?.classList.remove('is-rolling');
      rolling = false;
      rollButton.disabled = false;
    }
  });

  // Initialise le dé dès le chargement : il est déjà visible et flotte doucement à l'ouverture de l'onglet.
  getScene().catch((error) => {
    console.error('Initialisation du dé 3D impossible :', error);
    if (status) status.textContent = 'Le dé 3D ne peut pas être dessiné. Vérifie le canvas et le module de scène.';
  });

  document.getElementById('dice-open-showcase')?.addEventListener('click', () => {
    if (!chosen) return;
    document.querySelector('.nav-tab[data-tab="vitrine"]')?.click();
    chosen.scrollIntoView({ behavior: 'smooth', block: 'center' });
    chosen.querySelector('.game-card__actions button, .game-card__actions a, button')?.click();
  });
}

function setupShiftBoost() {
  let active = false;
  const setBoost = (next) => {
    if (active === next) return;
    active = next;
    const scene = window.orbitalSpaceScene;
    if (scene) {
      if (typeof scene.setBoost === 'function') scene.setBoost(next);
      if (typeof scene.setSpeedMultiplier === 'function') scene.setSpeedMultiplier(next ? 1.8 : 1);
      if (typeof scene.setFlightSpeed === 'function') scene.setFlightSpeed(next ? 1.8 : 1);
    }
    window.dispatchEvent(new CustomEvent('orbital:boost', { detail: { active: next, multiplier: next ? 1.8 : 1 } }));
    document.documentElement.classList.toggle('is-boosting', next);
  };
  window.addEventListener('keydown', (event) => { if (event.key === 'Shift' && !event.repeat) setBoost(true); });
  window.addEventListener('keyup', (event) => { if (event.key === 'Shift') setBoost(false); });
  window.addEventListener('blur', () => setBoost(false));
}

setupNavigationFallback();
setupTheme();
setupFilterToggle();
setupProjectFilters();
setupProjectDie();
setupShiftBoost();
