// js/core/i18n.js
// Version anglaise du site : traduit les textes de l'interface (onglets, boutons, titres, HUD 3D…).
// Le contenu des projets (titres, descriptions, journal) reste tel que tu l'as écrit.
// Fonctionnement : chaque texte français connu est remplacé par sa version anglaise,
// y compris dans les éléments créés plus tard (MutationObserver). Retour au français = textes d'origine.

export const LANG_KEY = 'orbital_lang';

const EN = {
  // Navigation et en-tête
  'Accueil': 'Home', 'Vitrine': 'Showcase', 'Parcours': 'Journey', 'Univers 3D': '3D Universe', 'Lancer le dé': 'Roll the die', 'Coffre': 'Vault',
  'Audio : Off': 'Audio: Off', 'Audio : On': 'Audio: On', 'Rose : On': 'Pink: On', 'Rose : Off': 'Pink: Off', 'RGPD': 'Privacy',
  'Orbital Project, retour à l’accueil': 'Orbital Project, back to home', 'Navigation principale': 'Main navigation',
  'Activer ou couper l\'ambiance sonore': 'Turn ambient sound on or off', 'Passer au thème rose': 'Switch to pink theme', 'Changer de thème': 'Change theme',
  'Ouvrir les paramètres RGPD': 'Open privacy settings',
  // Accueil
  'MON CARNET DE BORD': 'MY LOGBOOK',
  'Bienvenue à bord d’Orbital Project.': 'Welcome aboard Orbital Project.',
  'Ici, je range tous mes projets : jeux, sites, applis, bots et outils. Chacun est une planète qui grandit à mesure que j’avance.': 'This is where I keep all my projects: games, websites, apps, bots and tools. Each one is a planet that grows as I make progress.',
  'D’une idée griffonnée à un monde habité.': 'From a scribbled idea to a living world.',
  'Un projet commence en nuage de poussière. Chaque étape franchie le transforme : astéroïde, jeune planète, atmosphère, anneaux… jusqu’au monde terminé.': 'A project starts as a dust cloud. Every milestone transforms it: asteroid, young planet, atmosphere, rings… all the way to a finished world.',
  'Passé, présent, futur.': 'Past, present, future.',
  'Les projets finis, ceux en chantier et les idées qui attendent leur tour : le Parcours raconte toute l’histoire, mois par mois.': 'Finished projects, work in progress and ideas waiting their turn: the Journey tells the whole story, month by month.',
  'Fait main, de la première ligne au lancement.': 'Handmade, from the first line to launch.',
  'Chaque projet a son journal de bord : ce qui a été fait, ce qui coince, ce qui arrive. Rien n’est caché, tout avance.': 'Every project has its logbook: what got done, what is stuck, what is next. Nothing hidden, everything moving.',
  'Prêt pour le décollage ?': 'Ready for lift-off?',
  'Montez dans la fusée pour visiter la galaxie et vous poser sur les planètes, ou parcourez la vitrine des projets.': 'Hop in the rocket to tour the galaxy and land on the planets, or browse the project showcase.',
  'Monter dans la fusée': 'Board the rocket', 'Monter dans le vaisseau': 'Board the ship', 'Voir les projets': 'See the projects',
  // Vitrine
  'PRODUCTIONS & PROTOTYPES': 'RELEASES & PROTOTYPES', 'Vitrine des projets': 'Project showcase', 'Filtres des projets': 'Project filters',
  'Masquer': 'Hide', 'Afficher': 'Show', 'Masquer les filtres': 'Hide filters', 'Langages': 'Languages', '(plusieurs choix)': '(multiple choice)',
  'Les langages des projets apparaîtront ici.': 'Project languages will appear here.', 'Systèmes / plateformes': 'Systems / platforms',
  'Aucun système renseigné.': 'No system listed.', 'IDE / outils': 'IDE / tools', 'Aucun IDE renseigné.': 'No IDE listed.', 'Effacer les filtres': 'Clear filters',
  'Tous': 'All', 'Tous les types': 'All types', 'Disponible': 'Available', 'En préparation': 'In progress', 'En pause': 'On hold',
  'Copié !': 'Copied!', 'Copier': 'Copy', 'Visuels': 'Visuals', 'Journal de bord': 'Logbook', 'Feuille de route': 'Roadmap',
  'Ouvrir le site / la démo': 'Open the site / demo', 'Voir le dépôt': 'View the repository', 'Inspecter': 'Inspect', 'Voir en 3D': 'See in 3D', 'Partager': 'Share',
  '▶ Mode présentation': '▶ Presentation mode', '‹ Précédent': '‹ Previous', 'Suivant ›': 'Next ›', 'Recommencer ↺': 'Start over ↺',
  'Ouvrir la fiche complète': 'Open the full sheet', 'Votre avis :': 'Your reaction:',
  // Parcours
  'PASSÉ · PRÉSENT · FUTUR': 'PAST · PRESENT · FUTURE', 'Parcours des projets': 'Project journey', 'Passé': 'Past', 'Présent': 'Present', 'Futur': 'Future',
  'En chiffres': 'By the numbers', 'Pas encore de données.': 'No data yet.', 'Aujourd’hui': 'Today',
  // Stades et types
  'Nuage de poussière': 'Dust cloud', 'Une idée qui commence à se rassembler.': 'An idea starting to come together.',
  'Astéroïde': 'Asteroid', 'Les premières briques sont posées.': 'The first bricks are laid.',
  'Jeune planète': 'Young planet', 'Le projet prend forme.': 'The project is taking shape.',
  'Planète avec atmosphère': 'Planet with atmosphere', 'Le cœur du projet fonctionne.': 'The core of the project works.',
  'Planète à anneaux': 'Ringed planet', 'Presque prête à être publiée.': 'Almost ready to ship.',
  'Monde habité': 'Living world', 'Projet terminé et publié !': 'Project finished and released!',
  'Jeu vidéo': 'Video game', 'Jeu Roblox': 'Roblox game', 'Site web': 'Website', 'Application mobile': 'Mobile app', 'Logiciel desktop': 'Desktop software',
  'Outil / CLI': 'Tool / CLI', 'Bot (Discord, Twitch…)': 'Bot (Discord, Twitch…)', 'Extension navigateur': 'Browser extension', 'API / Backend': 'API / Backend',
  'Projet IA / Data': 'AI / Data project', 'Mod / Plugin': 'Mod / Plugin',
  // Univers 3D
  'PASSERELLE AMIRALE': 'FLAGSHIP BRIDGE', 'DÉCOLLAGE': 'LIFT-OFF', 'FUSÉE EN ORBITE': 'ROCKET IN ORBIT', 'Lock (R)': 'Lock (R)', 'Recentrer': 'Recenter', 'Pause': 'Pause',
  'Embarquer': 'Board', 'Vaisseau amiral': 'Flagship', 'Décollage…': 'Lifting off…', '▲ Monter': '▲ Up', '▼ Descendre': '▼ Down',
  'Afficher les destinations': 'Show destinations', 'Masquer les destinations': 'Hide destinations', 'Destinations': 'Destinations',
  'Voir la fiche': 'View sheet', 'Repartir': 'Leave', 'Y aller': 'Go there',
  'Visez une planète avec le viseur pour lire la fiche de son projet.': 'Aim at a planet with the reticle to read its project sheet.',
  '🪂 Atterrir': '🪂 Land', '🚀 Décoller': '🚀 Take off', 'Glissez pour faire le tour du décor.': 'Drag to look around.',
  '🗺️ Visite guidée': '🗺️ Guided tour', '⏹ Fin de visite': '⏹ End tour', '⏳ Remonter le temps': '⏳ Rewind time', '⏳ Retour au présent': '⏳ Back to now',
  'Arrêter': 'Stop', 'Terminer ✓': 'Finish ✓', 'Fin de la visite !': 'Tour complete!',
  'Vous avez fait le tour de la galaxie. Pilotez librement ou posez-vous sur une planète.': 'You toured the whole galaxy. Fly freely or land on a planet.',
  '⭐ Mission réussie !': '⭐ Mission complete!',
  // Dé
  'DESTINATION SUIVANTE': 'NEXT DESTINATION',
  'Chaque face du dé correspond à un projet. Lance-le et laisse le hasard choisir celui à faire avancer !': 'Each face of the die matches a project. Roll it and let chance pick which one to push forward!',
  '🎲 Lancer le dé': '🎲 Roll the die', 'Prête à choisir une prochaine aventure ?': 'Ready to pick the next adventure?', 'Votre prochaine aventure': 'Your next adventure',
  'Le projet tiré au sort apparaîtra ici, juste après le lancer.': 'The drawn project will appear here right after the roll.', 'Projet tiré au sort': 'Drawn project', 'Voir le projet': 'View project',
  'Le dé est lancé…': 'The die is rolling…',
  // Coffre
  'ESPACE ADMINISTRATEUR': 'ADMIN AREA', 'Coffre du studio': 'Project vault', 'Verrouillé': 'Locked', 'Authentification requise': 'Sign-in required',
  'Connectez-vous avec le compte administrateur pour gérer et synchroniser les projets.': 'Sign in with the admin account to manage and sync projects.',
  'Adresse e-mail administrateur': 'Admin e-mail address', 'Mot de passe du compte administrateur': 'Admin account password', 'Mot de passe': 'Password', 'Se connecter': 'Sign in',
  // Pied de page, succès, confidentialité
  'Orbital Project · site personnel': 'Orbital Project · personal site', 'Mentions légales': 'Legal notice', 'Confidentialité': 'Privacy', 'Gérer mes préférences': 'Manage my preferences',
  'Fermer': 'Close', 'Explorateur': 'Explorer', 'Visiter les six onglets du site.': 'Visit all six tabs of the site.', 'Historien': 'Historian',
  'Parcourir la frise passé / présent / futur.': 'Browse the past / present / future timeline.', 'Pilote': 'Pilot', 'Monter à bord du vaisseau de l’Univers 3D.': 'Board the ship in the 3D Universe.',
  'Curieux': 'Curious', 'Ouvrir la fiche de trois projets différents.': 'Open the sheets of three different projects.', 'Chanceux': 'Lucky', 'Lancer le dé pour choisir un projet.': 'Roll the die to pick a project.',
  'Partageur': 'Sharer', 'Copier le lien d’un projet.': 'Copy a project link.', 'Astronaute': 'Astronaut', 'Se poser sur la surface d’une planète.': 'Land on the surface of a planet.',
  'Chasseur d’étoiles': 'Star hunter', 'Ramasser les 5 étoiles de la mission du jour.': 'Collect the 5 stars of today’s mission.', 'Touriste': 'Tourist',
  'Suivre la visite guidée jusqu’au bout.': 'Follow the guided tour to the end.', 'Un code venu des vieux jeux vidéo…': 'A code from old video games…',
  'CONFIDENTIALITÉ & RGPD': 'PRIVACY & GDPR', 'Vos préférences de confidentialité': 'Your privacy preferences',
  'Aucun cookie publicitaire ni outil de mesure d\'audience. Les projets affichés viennent de notre base de données Supabase ; vous pouvez choisir ce que ce navigateur mémorise. Refuser ne vous empêche pas d\'utiliser le site.': 'No advertising cookies or analytics. The projects shown come from our Supabase database; you choose what this browser remembers. Declining does not stop you from using the site.',
  'En savoir plus': 'Learn more', 'Essentiel': 'Essential', '(navigation et sécurité)': '(navigation and security)', 'Mémoire du navigateur': 'Browser memory',
  '(filtres et brouillons hors-ligne)': '(filters and offline drafts)', 'Audio': 'Audio', '(mémoriser si le son est activé)': '(remember whether sound is on)',
  'Refuser': 'Decline', 'Enregistrer': 'Save', 'Tout accepter': 'Accept all', 'Enregistrer les préférences': 'Save preferences'
};

const ATTRS = ['aria-label', 'title', 'placeholder'];
const originals = new WeakMap(); // nœud → texte français d'origine
let lang = 'fr';
let observer = null;

function translateNode(node) {
  if (node.nodeType === Node.TEXT_NODE) {
    const raw = node.nodeValue;
    const key = raw.trim();
    if (!key) return;
    if (lang === 'en' && EN[key]) {
      if (!originals.has(node)) originals.set(node, raw);
      node.nodeValue = raw.replace(key, EN[key]);
    } else if (lang === 'fr' && originals.has(node)) {
      node.nodeValue = originals.get(node);
      originals.delete(node);
    }
    return;
  }
  if (node.nodeType !== Node.ELEMENT_NODE || node.tagName === 'SCRIPT' || node.tagName === 'STYLE') return;
  ATTRS.forEach((attr) => {
    const v = node.getAttribute(attr);
    if (v === null) return;
    const store = `${attr}`;
    let saved = originals.get(node);
    if (lang === 'en' && EN[v.trim()]) {
      if (!saved) { saved = {}; originals.set(node, saved); }
      if (!(store in saved)) saved[store] = v;
      node.setAttribute(attr, EN[v.trim()]);
    } else if (lang === 'fr' && saved && store in saved) {
      node.setAttribute(attr, saved[store]);
      delete saved[store];
    }
  });
  node.childNodes.forEach(translateNode);
}

export function getLang() { return lang; }

export function setLang(next) {
  lang = next === 'en' ? 'en' : 'fr';
  document.documentElement.lang = lang;
  try { localStorage.setItem(LANG_KEY, lang); } catch { /* préférence facultative */ }
  if (observer) observer.disconnect();
  translateNode(document.body);
  if (lang === 'en') {
    observer = observer || new MutationObserver((list) => {
      observer.disconnect();
      list.forEach((m) => {
        if (m.type === 'characterData') translateNode(m.target);
        else m.addedNodes.forEach(translateNode);
      });
      observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    });
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  window.dispatchEvent(new CustomEvent('orbital:lang', { detail: { lang } }));
}

export function initI18n() {
  let saved = null;
  try { saved = localStorage.getItem(LANG_KEY); } catch { /* ignoré */ }
  const initial = saved === 'en' || saved === 'fr' ? saved : (String(navigator.language || 'fr').toLowerCase().startsWith('fr') ? 'fr' : 'en');
  const actions = document.querySelector('.site-nav__actions');
  if (actions && !document.getElementById('btn-lang')) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'btn-lang';
    btn.className = 'btn btn--utility';
    const sync = () => {
      btn.textContent = lang === 'en' ? 'FR' : 'EN';
      btn.setAttribute('aria-label', lang === 'en' ? 'Passer le site en français' : 'Switch the site to English');
    };
    btn.addEventListener('click', () => { setLang(lang === 'en' ? 'fr' : 'en'); sync(); });
    actions.prepend(btn);
    lang = initial;
    sync();
  }
  if (initial === 'en') setLang('en');
}
