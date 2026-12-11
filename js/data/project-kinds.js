// js/data/project-kinds.js
// Catalogue des types de projets utilisés par le générateur d'idées du Coffre :
// jeux (tous moteurs et langages), jeux Roblox, sites, applications, outils, bots, etc.
// Chaque type fournit ses propres genres, technologies, fonctionnalités et rebondissements.

export const PROJECT_KINDS = [
  {
    id: 'game',
    color: '#8B5CF6',
    icon: '🎮',
    label: 'Jeu vidéo',
    article: 'Un jeu',
    genres: [
      'Course antigravité', 'Plateforme à rebonds', 'Puzzle de gravité', 'Survie orbitale',
      'Coopération chaotique', 'Aventure narrative', 'Tour de défense spatiale', 'Rogue-lite de fusée',
      'Jeu de rythme', 'Metroidvania', 'Simulation de gestion', 'Party game local'
    ],
    stacks: [
      'Godot 4 / GDScript', 'Unity / C#', 'Unreal Engine 5 / C++', 'Three.js / WebGL', 'Canvas 2D / JavaScript',
      'C++ / SDL2', 'C / raylib', 'Rust / Bevy', 'Python / Pygame', 'Lua / LÖVE', 'Java / LibGDX', 'GameMaker / GML'
    ],
    features: [
      'chaque rebond change la gravité de la zone', 'une fusée rafistolée dont les pièces se détachent en plein vol',
      'un grappin élastique qui s’étire comme un élastique de dessin animé', 'des portails à traverser dans l’ordre inverse de leur apparition',
      'un chargement fragile dont le contenu réagit à chaque virage', 'des planètes minuscules qu’on fait rouler comme des balles',
      'un rival qui pose des pièges absurdes à chaque niveau', 'un compte à rebours qu’on met en pause en faisant des grimaces au robot de bord'
    ],
    extras: [
      'un trou noir en forme de trou de souris', 'un panneau « Danger » qui s’excuse quand on le percute',
      'un robot de bord qui commente tout avec un accent exagéré', 'un « BOUM ! » en lettres géantes à chaque erreur',
      'un astéroïde qui joue la comédie pour éviter de payer le péage'
    ],
    twists: [
      'les niveaux se rejouent à l’envers au deuxième passage', 'les ennemis deviennent alliés si on arrive à les faire rire',
      'chaque victoire modifie la carte de l’univers', 'le décor réagit à la musique du moment',
      'une seule vie, mais elle se recharge quand on fait rire l’équipage'
    ],
    titles: [(k) => `Opération ${k}`, (k) => `${k} Zéro-G`, (k) => `La Cavale du ${k}`, (k) => `${k} Rodéo`, (k) => `Le Grand ${k} Fiasco`],
    build: { systems: 'Systèmes de jeu', prototype: 'Boucle de 60 secondes', firstTest: 'Contrôles à un doigt', roadmap: 'prototype jouable, test avec 5 joueurs, polish des effets, publication', next: 'Prototype jouable' }
  },
  {
    id: 'roblox',
    color: '#EF4444',
    icon: '🧱',
    label: 'Jeu Roblox',
    article: 'Une expérience Roblox',
    genres: ['Obby', 'Tycoon', 'Simulator', 'Tower Defense Roblox', 'Roleplay', 'Horreur coop', 'Combat d’arène', 'Escape room'],
    stacks: ['Roblox Studio / Luau', 'Roblox Studio / Luau + Rojo', 'Roblox Studio / Luau + Knit'],
    features: [
      'des plateformes qui disparaissent au rythme de la musique', 'une économie où chaque joueur possède une boutique',
      'des familiers à faire évoluer en les combinant', 'une carte qui s’agrandit à chaque palier débloqué par le serveur entier',
      'des rôles secrets attribués au début de chaque manche', 'un boss géant que tout le serveur doit affronter ensemble'
    ],
    extras: [
      'des emotes exclusives à débloquer', 'un classement hebdomadaire affiché dans le lobby',
      'des badges cachés dans le décor', 'des codes promo publiés sur le groupe Roblox'
    ],
    twists: [
      'les joueurs votent pour la règle de la prochaine manche', 'la carte change de saison chaque week-end',
      'les meilleurs joueurs deviennent les obstacles des autres', 'un événement live surprise une fois par jour'
    ],
    titles: [(k) => `${k} Simulator`, (k) => `${k} Tycoon`, (k) => `Obby ${k}`, (k) => `${k} Legends`, (k) => `Escape ${k}`],
    build: { systems: 'Systèmes de jeu', prototype: 'Place de test jouable', firstTest: '10 joueurs sur un serveur', roadmap: 'place jouable, test entre amis, monétisation (game passes), publication et événement de lancement', next: 'Place jouable' }
  },
  {
    id: 'website',
    color: '#38BDF8',
    icon: '🌐',
    label: 'Site web',
    article: 'Un site web',
    genres: ['Portfolio', 'Blog', 'Site vitrine', 'E-commerce', 'Landing page', 'Wiki / documentation', 'Forum communautaire', 'Site événementiel'],
    stacks: ['HTML / CSS / JavaScript', 'React / Vite', 'Next.js', 'Astro', 'Vue / Nuxt', 'Svelte / SvelteKit', 'WordPress / PHP', 'Laravel / PHP', 'Django / Python'],
    features: [
      'une page d’accueil animée au défilement', 'un moteur de recherche instantané',
      'un espace membre avec favoris', 'un thème clair / sombre qui suit l’heure de la journée',
      'un formulaire de contact qui répond automatiquement', 'une galerie filtrable par catégories'
    ],
    extras: [
      'un mode hors-ligne grâce à un service worker', 'un score Lighthouse visé à 100',
      'une version bilingue français / anglais', 'des micro-animations sur chaque bouton'
    ],
    twists: [
      'le design change selon la saison', 'chaque visiteur laisse une trace visible sur la page',
      'un easter egg caché dans le code Konami', 'le contenu se met à jour depuis un tableur partagé'
    ],
    titles: [(k) => `${k}.web`, (k) => `Le Coin ${k}`, (k) => `${k} Hub`, (k) => `Atelier ${k}`, (k) => `${k} Online`],
    build: { systems: 'Fonctionnalités', prototype: 'Maquette de la page d’accueil', firstTest: 'Affichage mobile', roadmap: 'maquette, intégration des pages, tests mobile et accessibilité, mise en ligne', next: 'Maquette' }
  },
  {
    id: 'mobile',
    color: '#10B981',
    icon: '📱',
    label: 'Application mobile',
    article: 'Une application mobile',
    genres: ['Productivité', 'Santé / sport', 'Réseau social', 'Utilitaire', 'Éducation', 'Finance perso', 'Musique', 'Voyage'],
    stacks: ['Flutter / Dart', 'React Native / TypeScript', 'Kotlin / Jetpack Compose', 'Swift / SwiftUI', 'Expo / React Native', 'PWA / JavaScript'],
    features: [
      'des rappels intelligents selon les habitudes', 'un widget sur l’écran d’accueil',
      'un mode hors-ligne qui se synchronise plus tard', 'un scan d’objets par la caméra',
      'des statistiques hebdomadaires en graphiques', 'un partage rapide entre amis par QR code'
    ],
    extras: [
      'des notifications push personnalisables', 'un système de séries (streaks) motivant',
      'une connexion par Google / Apple', 'des retours haptiques soignés'
    ],
    twists: [
      'l’interface se simplifie quand on est pressé', 'une mascotte qui évolue selon l’usage',
      'tout fonctionne sans créer de compte', 'les données restent 100 % sur le téléphone'
    ],
    titles: [(k) => `${k}Go`, (k) => `My${k}`, (k) => `${k} Pocket`, (k) => `${k}ly`, (k) => `${k} Daily`],
    build: { systems: 'Fonctionnalités', prototype: 'Écran principal cliquable', firstTest: 'Parcours en 3 taps', roadmap: 'maquette, écran principal, bêta-test sur téléphone, publication sur les stores', next: 'Maquette des écrans' }
  },
  {
    id: 'desktop',
    color: '#6366F1',
    icon: '🖥️',
    label: 'Logiciel desktop',
    article: 'Un logiciel desktop',
    genres: ['Éditeur', 'Lecteur multimédia', 'Gestionnaire de fichiers', 'Outil créatif', 'Lanceur', 'Utilitaire système'],
    stacks: ['Electron / TypeScript', 'Tauri / Rust', 'C# / WPF', 'C# / .NET MAUI', 'Python / PyQt', 'C++ / Qt', 'Java / JavaFX'],
    features: [
      'une palette de commandes au clavier', 'du glisser-déposer partout',
      'des plugins installables', 'une icône dans la barre des tâches avec actions rapides',
      'un historique d’annulation illimité', 'une synchronisation avec un dossier cloud'
    ],
    extras: ['des thèmes personnalisables', 'des raccourcis clavier configurables', 'un mode portable sans installation', 'des mises à jour automatiques'],
    twists: ['tout se pilote sans souris', 'l’appli démarre en moins d’une seconde', 'une version ligne de commande en bonus', 'un mode focus qui cache tout le reste'],
    titles: [(k) => `${k} Studio`, (k) => `${k}Desk`, (k) => `${k} Pro`, (k) => `Open${k}`, (k) => `${k} Box`],
    build: { systems: 'Fonctionnalités', prototype: 'Fenêtre principale', firstTest: 'Installation sur un autre PC', roadmap: 'fenêtre principale, fonctions clés, installateur, publication', next: 'Fenêtre principale' }
  },
  {
    id: 'tool',
    color: '#94A3B8',
    icon: '⌨️',
    label: 'Outil / CLI',
    article: 'Un outil en ligne de commande',
    genres: ['Automatisation', 'Outil de dev', 'Script utilitaire', 'Générateur', 'Convertisseur', 'Analyseur'],
    stacks: ['Python', 'Go', 'Rust', 'Node.js / TypeScript', 'Bash / PowerShell', 'C', 'C# / .NET'],
    features: [
      'une commande unique qui fait tout le travail', 'un mode interactif avec questions',
      'une sortie en couleurs lisible', 'un fichier de config simple',
      'un mode « surveillance » qui réagit aux changements de fichiers', 'un export en JSON / CSV'
    ],
    extras: ['une barre de progression animée', 'l’autocomplétion dans le terminal', 'un binaire unique sans dépendances', 'une documentation générée automatiquement'],
    twists: ['il se branche dans n’importe quel pipeline', 'il apprend des commandes les plus utilisées', 'un mode « dry-run » pour tout tester sans risque', 'il fonctionne sur Windows, Mac et Linux'],
    titles: [(k) => `${k}-cli`, (k) => `${k}ctl`, (k) => `${k}kit`, (k) => `quick-${k}`, (k) => `${k}sh`],
    build: { systems: 'Fonctionnalités', prototype: 'Première commande', firstTest: 'Cas réel de bout en bout', roadmap: 'première commande, options, tests automatisés, publication du paquet', next: 'Première commande' }
  },
  {
    id: 'bot',
    color: '#5865F2',
    icon: '🤖',
    label: 'Bot (Discord, Twitch…)',
    article: 'Un bot',
    genres: ['Bot Discord', 'Bot Twitch', 'Bot Telegram', 'Bot de modération', 'Bot de jeu', 'Bot musique'],
    stacks: ['Node.js / discord.js', 'Python / discord.py', 'Python / python-telegram-bot', 'Node.js / tmi.js', 'Go / discordgo'],
    features: [
      'des commandes slash avec menus', 'un système d’XP et de niveaux',
      'des mini-jeux dans le chat', 'des annonces automatiques de stream',
      'une modération anti-spam', 'des sondages et votes en un clic'
    ],
    extras: ['un tableau de bord web de configuration', 'des réactions avec emojis personnalisés', 'des statistiques du serveur', 'des messages de bienvenue illustrés'],
    twists: ['le bot a une vraie personnalité', 'la communauté vote ses nouvelles fonctions', 'il organise des événements tout seul', 'il raconte une histoire au fil des messages'],
    titles: [(k) => `${k}Bot`, (k) => `Capitaine ${k}`, (k) => `${k} Helper`, (k) => `Mr. ${k}`, (k) => `${k}Buddy`],
    build: { systems: 'Fonctionnalités', prototype: 'Première commande', firstTest: 'Serveur de test', roadmap: 'commande de base, hébergement 24/7, test sur un serveur, ouverture publique', next: 'Première commande' }
  },
  {
    id: 'extension',
    color: '#F59E0B',
    icon: '🧩',
    label: 'Extension navigateur',
    article: 'Une extension navigateur',
    genres: ['Productivité', 'Confidentialité', 'Personnalisation', 'Accessibilité', 'Outil de lecture'],
    stacks: ['JavaScript / WebExtensions', 'TypeScript / Plasmo', 'TypeScript / WXT'],
    features: [
      'un bouton qui résume la page en cours', 'un bloqueur de distractions programmable',
      'des notes épinglées sur n’importe quel site', 'une recherche dans tous les onglets ouverts',
      'un mode lecture épuré', 'un raccourci pour sauvegarder des liens par thème'
    ],
    extras: ['une popup élégante', 'une synchronisation entre navigateurs', 'zéro donnée envoyée sur Internet', 'un thème assorti au site visité'],
    twists: ['elle marche sur Chrome et Firefox', 'tout est réglable depuis un raccourci clavier', 'elle s’adapte au site visité', 'elle transforme les pages en mode bande dessinée'],
    titles: [(k) => `${k} Tab`, (k) => `${k}Lens`, (k) => `${k} Clip`, (k) => `${k}Guard`, (k) => `${k} Plus`],
    build: { systems: 'Fonctionnalités', prototype: 'Popup fonctionnelle', firstTest: '3 sites différents', roadmap: 'popup, logique principale, tests multi-navigateurs, publication sur les stores', next: 'Popup' }
  },
  {
    id: 'backend',
    color: '#14B8A6',
    icon: '🗄️',
    label: 'API / Backend',
    article: 'Une API',
    genres: ['API REST', 'API GraphQL', 'Microservice', 'Serveur temps réel', 'Base de données'],
    stacks: ['Node.js / Express', 'Python / FastAPI', 'Go / Fiber', 'Rust / Axum', 'Java / Spring Boot', 'C# / ASP.NET', 'Supabase / PostgreSQL'],
    features: [
      'une authentification par jeton', 'des webhooks pour prévenir les autres applis',
      'du temps réel par WebSocket', 'une documentation interactive',
      'un cache pour des réponses ultra rapides', 'des limites d’usage par utilisateur'
    ],
    extras: ['un déploiement en un clic', 'des tests automatisés', 'des logs lisibles', 'un tableau de bord de statut'],
    twists: ['elle sert de base à tous tes autres projets', 'une version publique gratuite', 'elle tourne sur un Raspberry Pi', 'elle se documente toute seule'],
    titles: [(k) => `${k} API`, (k) => `${k}Core`, (k) => `${k} Server`, (k) => `${k}Base`, (k) => `${k} Engine`],
    build: { systems: 'Architecture', prototype: 'Première route', firstTest: 'Appel depuis un client', roadmap: 'modèle de données, routes principales, tests, déploiement', next: 'Première route' }
  },
  {
    id: 'ai',
    color: '#EC4899',
    icon: '🧠',
    label: 'Projet IA / Data',
    article: 'Un projet IA',
    genres: ['Chatbot', 'Analyse de données', 'Vision par ordinateur', 'Génération de contenu', 'Recommandation', 'Prédiction'],
    stacks: ['Python / PyTorch', 'Python / scikit-learn', 'Python / API Claude', 'Jupyter / pandas', 'TypeScript / API Claude'],
    features: [
      'un assistant qui répond à partir de tes propres documents', 'un classement automatique d’images',
      'des graphiques générés depuis un fichier', 'des recommandations personnalisées',
      'une détection d’anomalies', 'un résumé automatique de longs textes'
    ],
    extras: ['une interface web simple', 'des explications sur chaque résultat', 'un jeu de données maison', 'un mode comparaison avant / après'],
    twists: ['il apprend de tes corrections', 'il tourne entièrement en local', 'il commente ses résultats avec humour', 'il s’intègre à tes autres projets'],
    titles: [(k) => `${k} AI`, (k) => `Neuro${k}`, (k) => `${k} Insight`, (k) => `${k}GPT`, (k) => `Smart ${k}`],
    build: { systems: 'Modèle & données', prototype: 'Premier notebook', firstTest: 'Résultats sur 20 exemples', roadmap: 'collecte des données, premier modèle, évaluation, interface et mise en ligne', next: 'Collecte des données' }
  },
  {
    id: 'mod',
    color: '#84CC16',
    icon: '🛠️',
    label: 'Mod / Plugin',
    article: 'Un mod',
    genres: ['Mod Minecraft', 'Plugin serveur Minecraft', 'Mod de jeu', 'Plugin d’éditeur', 'Plugin Blender', 'Plugin Roblox Studio'],
    stacks: ['Java / Fabric', 'Java / Forge', 'Java / Paper (Spigot)', 'C# / BepInEx', 'Python / API Blender', 'TypeScript / VS Code API', 'Lua'],
    stacksByGenre: {
      'Mod Minecraft': ['Java / Fabric', 'Java / Forge'],
      'Plugin serveur Minecraft': ['Java / Paper (Spigot)'],
      'Mod de jeu': ['C# / BepInEx', 'Lua'],
      'Plugin d’éditeur': ['TypeScript / VS Code API'],
      'Plugin Blender': ['Python / API Blender'],
      'Plugin Roblox Studio': ['Roblox Studio / Luau']
    },
    features: [
      'de nouveaux objets et recettes', 'une nouvelle dimension à explorer',
      'des commandes pour les admins', 'un outil qui fait gagner du temps aux créateurs',
      'une nouvelle mécanique de combat', 'une interface plus claire'
    ],
    extras: ['un fichier de configuration complet', 'une compatibilité avec les mods populaires', 'des textures faites main', 'une page de présentation avec GIFs'],
    twists: ['il ajoute une histoire au jeu de base', 'tout est désactivable un par un', 'il est pensé pour le multijoueur', 'il change selon l’heure réelle'],
    titles: [(k) => `${k} Mod`, (k) => `${k}Craft`, (k) => `More ${k}`, (k) => `${k} Tweaks`, (k) => `${k}Plus`],
    build: { systems: 'Fonctionnalités', prototype: 'Premier ajout en jeu', firstTest: 'Partie de test', roadmap: 'premier ajout, contenu complet, compatibilité, publication (Modrinth, CurseForge…)', next: 'Premier ajout' }
  }
];

/** Technologies cohérentes avec un genre donné (toutes celles du type sinon). */
export function stacksFor(kind, genre) {
  return (kind.stacksByGenre && kind.stacksByGenre[genre]) || kind.stacks;
}

export const KIND_BY_ID = new Map(PROJECT_KINDS.map((k) => [k.id, k]));

/** Retrouve le type de projet d'un genre (ou le jeu vidéo par défaut). */
export function kindOfGenre(genre) {
  return PROJECT_KINDS.find((k) => k.genres.includes(genre)) || PROJECT_KINDS[0];
}
