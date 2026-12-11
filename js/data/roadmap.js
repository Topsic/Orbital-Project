// js/data/roadmap.js
// Feuille de route (7 phases) et tutoriel Claude Code générés pour chaque projet.
// Avancement = phases cochées / nombre de phases. Tous les projets démarrent à 0 %.

export const ROADMAP_PHASES = [
  { key: 'cadrage', title: 'Cadrage et vision', goal: 'Fixer la promesse du projet, à qui il s’adresse et les limites de la première version.' },
  { key: 'proto', title: 'Prototype', goal: 'Une première version minimale qui marche de bout en bout, sans habillage.' },
  { key: 'coeur', title: 'Fonctions principales', goal: 'Ce qui fait l’identité du projet (mécaniques de jeu, fonctionnalités clés), testé et réglé.' },
  { key: 'contenu', title: 'Contenu et finitions', goal: 'Niveaux, pages, écrans, options : tout le contenu prévu, plus le texte des 4 actes.' },
  { key: 'art', title: 'Design, interface et sons', goal: 'Style visuel, interface, animations, bruitages et musique si besoin.' },
  { key: 'tests', title: 'Tests et corrections', goal: 'Bugs, performances, sécurité, accessibilité, retours de premiers testeurs.' },
  { key: 'sortie', title: 'Publication', goal: 'Version en ligne ou téléchargeable, page de présentation, retours des utilisateurs.' }
];

export function getDoneList(game) {
  const raw = game && Array.isArray(game.done) ? game.done : [];
  return [...new Set(raw.map(Number).filter((n) => Number.isInteger(n) && n >= 0 && n < ROADMAP_PHASES.length))].sort((a, b) => a - b);
}

export function getProgress(game) {
  return Math.round((getDoneList(game).length / ROADMAP_PHASES.length) * 100);
}

// ---------- profils techniques ----------
const PROFILES = [
  {
    test: /unreal|ue5|ue4/i, label: 'Unreal Engine (C++)',
    prereq: ['Unreal Engine 5.x installé via Epic Games Launcher', 'Visual Studio 2022 avec « Développement de jeux en C++ » (ou Rider)', 'Git et Git LFS : git lfs install', 'Node.js 18+ pour installer Claude Code'],
    tools: [
      ['Plugin Claude Code « git » et commandes /commit', '/plugin', 'Parcourir les plugins disponibles et installer ceux qui gèrent les commits et revues de code.'],
      ['Serveur MCP GitHub', 'claude mcp add --transport http github https://api.githubcopilot.com/mcp/', 'Créer les issues, branches et pull requests directement depuis Claude Code.'],
      ['Serveur MCP Context7', 'claude mcp add --transport http context7 https://mcp.context7.com/mcp', 'Donne à Claude la documentation à jour de l’API Unreal.']
    ],
    build: 'Construire avec UnrealBuildTool : Engine/Build/BatchFiles/Build.bat <Projet>Editor Win64 Development <Projet>.uproject',
    tests: 'Lancer les tests : UnrealEditor-Cmd.exe <Projet>.uproject -ExecCmds="Automation RunTests <Prefixe>; Quit" -unattended',
    notes: 'Claude Code écrit le C++ et le texte de configuration ; les Blueprints et le niveau se règlent à la main dans l’éditeur. Demandez-lui des classes C++ exposées en Blueprint (UCLASS, UFUNCTION(BlueprintCallable)).'
  },
  {
    test: /roblox|luau/i, label: 'Roblox Studio (Luau)',
    prereq: ['Roblox Studio installé', 'Rokit (ou Aftman) pour installer Rojo : https://github.com/rojo-rbx/rokit', 'Rojo, Selene et StyLua déclarés dans rokit.toml', 'Node.js 18+ pour installer Claude Code'],
    tools: [
      ['Rojo (synchronisation fichiers vers Studio)', 'rokit add rojo-rbx/rojo', 'Claude écrit les scripts Luau dans le dossier du projet, Rojo les synchronise dans Studio.'],
      ['Selene + StyLua', 'rokit add Kampfkarren/selene && rokit add JohnnyMorganz/StyLua', 'Vérification automatique et formatage du Luau.'],
      ['Serveur MCP GitHub', 'claude mcp add --transport http github https://api.githubcopilot.com/mcp/', 'Branches, issues et pull requests sans quitter le terminal.']
    ],
    build: 'Lancer la synchronisation : rojo serve (puis « Connect » dans le plugin Rojo de Studio)',
    tests: 'Contrôle statique : selene src/ && stylua --check src/',
    notes: 'Utilisez le typage strict (--!strict) et demandez des ModuleScripts testables. Les modèles 3D et l’interface se montent dans Studio.'
  },
  {
    test: /qt|c\+\+20/i, label: 'C++20 / Qt 6',
    prereq: ['Qt 6 (Qt Online Installer) avec Qt Widgets', 'CMake 3.24+ et Ninja', 'Un compilateur C++20 (MSVC 2022, GCC 12+ ou Clang 15+)', 'Node.js 18+ pour installer Claude Code'],
    tools: [
      ['Serveur MCP GitHub', 'claude mcp add --transport http github https://api.githubcopilot.com/mcp/', 'Gestion des issues et des pull requests.'],
      ['Serveur MCP Context7', 'claude mcp add --transport http context7 https://mcp.context7.com/mcp', 'Documentation Qt 6 à jour pendant l’écriture du code.'],
      ['Plugins de revue de code', '/plugin', 'Installer un plugin de revue pour relire chaque modification avant commit.']
    ],
    build: 'cmake -S . -B build -G Ninja && cmake --build build',
    tests: 'ctest --test-dir build --output-on-failure',
    notes: 'Demandez à Claude de séparer la logique (bibliothèque sans Qt) de l’interface (widgets) pour tester la logique avec ctest.'
  },
  {
    test: /godot|gdscript/i, label: 'Godot 4 (GDScript)',
    prereq: ['Godot 4.x (version standard)', 'Git', 'Node.js 18+ pour installer Claude Code', 'Option : GUT ou gdUnit4 pour les tests'],
    tools: [
      ['Serveur MCP GitHub', 'claude mcp add --transport http github https://api.githubcopilot.com/mcp/', 'Issues et pull requests.'],
      ['GUT (tests GDScript)', 'Ajouter l’addon GUT dans addons/gut', 'Claude écrit des tests, vous les lancez en ligne de commande.'],
      ['Serveur MCP Context7', 'claude mcp add --transport http context7 https://mcp.context7.com/mcp', 'Documentation Godot 4 à jour.']
    ],
    build: 'Lancer le jeu : godot --path . ',
    tests: 'godot --headless -s addons/gut/gut_cmdln.gd -gdir=res://tests -gexit',
    notes: 'Les scènes (.tscn) sont du texte : Claude peut les lire, mais gardez le montage visuel dans l’éditeur.'
  },
  {
    test: /unity|c#/i, label: 'Unity (C#)',
    prereq: ['Unity Hub et une version LTS', 'Visual Studio ou Rider', 'Git avec un .gitignore Unity', 'Node.js 18+ pour installer Claude Code'],
    tools: [
      ['Serveur MCP GitHub', 'claude mcp add --transport http github https://api.githubcopilot.com/mcp/', 'Issues et pull requests.'],
      ['Unity Test Framework', 'Package Manager > Test Framework', 'Tests EditMode et PlayMode écrits par Claude.'],
      ['Serveur MCP Context7', 'claude mcp add --transport http context7 https://mcp.context7.com/mcp', 'Documentation de l’API Unity à jour.']
    ],
    build: 'Unity -batchmode -nographics -projectPath . -quit',
    tests: 'Unity -batchmode -projectPath . -runTests -testPlatform EditMode -logFile -',
    notes: 'Faites créer des ScriptableObjects pour les réglages afin de les ajuster sans toucher au code.'
  },
  {
    test: /three|webgl|glsl/i, label: 'Three.js / WebGL',
    prereq: ['Node.js 18+ et npm', 'Git', 'Un navigateur récent avec WebGL 2', 'Un compte GitHub pour héberger la page'],
    tools: [
      ['Vite (serveur de développement)', 'npm create vite@latest . -- --template vanilla && npm i three', 'Démarrage rapide avec rechargement automatique.'],
      ['Serveur MCP Playwright', 'claude mcp add playwright -- npx @playwright/mcp@latest', 'Claude ouvre la page, prend des captures et vérifie le rendu lui-même.'],
      ['Serveur MCP Context7', 'claude mcp add --transport http context7 https://mcp.context7.com/mcp', 'Documentation Three.js à jour.'],
      ['Serveur MCP GitHub', 'claude mcp add --transport http github https://api.githubcopilot.com/mcp/', 'Pull requests et déploiement.']
    ],
    build: 'npm run dev (développement) puis npm run build (production)',
    tests: 'npm i -D vitest && npx vitest run',
    notes: 'Gardez une scène par fichier, libérez les géométries et textures (dispose) et testez sur un téléphone.'
  },
  {
    test: /./, label: 'Web (HTML / Canvas / JavaScript)',
    prereq: ['Node.js 18+ et npm', 'Git', 'Un navigateur récent', 'Un compte GitHub pour héberger la page'],
    tools: [
      ['Serveur MCP Playwright', 'claude mcp add playwright -- npx @playwright/mcp@latest', 'Claude lance le jeu dans un navigateur, joue et prend des captures.'],
      ['Serveur MCP Context7', 'claude mcp add --transport http context7 https://mcp.context7.com/mcp', 'Documentation à jour des API web.'],
      ['Serveur MCP GitHub', 'claude mcp add --transport http github https://api.githubcopilot.com/mcp/', 'Issues et pull requests.']
    ],
    build: 'npx serve . (ou python -m http.server) puis ouvrir http://localhost:3000',
    tests: 'npm i -D vitest && npx vitest run',
    notes: 'Tout en JavaScript modulaire : un fichier par système (entrées, physique, rendu, son).'
  }
];

function profileFor(game) {
  const text = `${game.stack || ''} ${game.genre || ''}`;
  return PROFILES.find((p) => p.test.test(text)) || PROFILES[PROFILES.length - 1];
}

function actsSummary(game) {
  const acts = Array.isArray(game.acts) ? game.acts.filter((a) => a && (a.heading || a.copy)) : [];
  if (!acts.length) return '(Les 4 actes ne sont pas encore écrits : proposez-les moi.)';
  return acts.map((a, i) => `Acte ${i + 1} : ${a.heading || ''} ${a.copy ? '- ' + a.copy : ''}`.trim()).join('\n');
}

export function buildTutorial(game) {
  const pr = profileFor(game);
  const title = game.title || 'Projet';
  const tag = game.tagline || 'jeu vidéo au style cartoon rétro-spatial';
  const genre = game.genre || 'jeu';
  const stack = game.stack || pr.label;
  const slug = String(title).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'projet';

  const claudeMd = [
    `# ${title}`,
    '',
    `Genre : ${genre}`,
    `Technologie : ${stack}`,
    `Pitch : ${tag}`,
    '',
    '## Règles de travail',
    '- Parle-moi en français, explique brièvement chaque choix.',
    '- Avance par petites étapes : une fonctionnalité, puis un test, puis un commit.',
    '- Avant de coder, propose un plan et attends mon accord.',
    '- Ne modifie jamais de fichiers hors du dossier du projet.',
    '- Style visuel : cartoon rétro-spatial (contours épais, ombres dures, couleurs vives), animations avec écrasement et étirement.',
    '',
    '## Commandes',
    `- Construire / lancer : ${pr.build}`,
    `- Tester : ${pr.tests}`,
    '',
    '## Les 4 actes du projet',
    actsSummary(game),
    '',
    '## Notes techniques',
    pr.notes
  ].join('\n');

  const kickoff = [
    `Tu es mon développeur principal pour le jeu « ${title} » (${genre}, ${stack}).`,
    `Pitch : ${tag}`,
    '',
    'Contexte des 4 actes :',
    actsSummary(game),
    '',
    'Passe en mode plan. Lis le dossier, puis propose :',
    '1. l’architecture des dossiers et des fichiers,',
    '2. la liste des 7 jalons (cadrage, prototype, mécaniques cœur, contenu, direction artistique et sons, tests, publication),',
    '3. les risques techniques et comment les réduire.',
    'N’écris aucun code avant que j’aie validé le plan.'
  ].join('\n');

  const prompts = [
    [`Écris la fiche de cadrage de « ${title} » dans docs/cadrage.md : promesse en une phrase, joueur visé, 3 piliers de gameplay, ce qui est hors périmètre du premier jalon, et 5 critères pour dire « le prototype est réussi ». Garde le ton drôle de dessin animé. Pitch de départ : ${tag}`,
      'Le fichier docs/cadrage.md existe et tient sur une page.'],
    [`Crée le squelette du projet (${stack}) et la plus petite boucle jouable de « ${title} » : démarrage, un contrôle, un objectif, une condition de victoire et de défaite. Pas de décor, que des formes simples. Explique comment lancer : ${pr.build}`,
      'Je peux lancer le jeu et gagner ou perdre en moins d’une minute.'],
    [`Implémente la mécanique cœur de « ${title} » (${genre}) : ${tag} Sépare la logique du rendu, expose les réglages (vitesse, gravité, délais) dans un seul fichier de configuration, et ajoute des tests pour la logique. Commande de test : ${pr.tests}`,
      'Les tests passent et je peux régler la sensation de jeu depuis le fichier de configuration.'],
    [`Ajoute le contenu de « ${title} » : 5 niveaux ou missions progressifs, un système de progression sauvegardé, et les textes des 4 actes affichés aux bons moments. Voici les actes :\n${actsSummary(game)}`,
      'Je peux jouer du début à la fin de l’acte I sans bloquer.'],
    [`Habille « ${title} » en cartoon rétro-spatial façon dessin animé classique : contours épais, ombres dures, palette #07091A, #FFFFFF, #38BDF8, #8B5CF6, #EF4444, #EC4899. Ajoute écrasement et étirement sur les actions clés, un menu, des bruitages « boing » et « boum » et une musique d’ambiance. Respecte prefers-reduced-motion.`,
      'Une capture d’écran ressemble à une image de dessin animé, et les animations se coupent si l’utilisateur le demande.'],
    [`Fais une passe qualité sur « ${title} » : lance les tests (${pr.tests}), cherche les fuites mémoire et les chutes de performances, vérifie les contrôles clavier, manette et tactile si pertinent, ajoute des options d’accessibilité (taille du texte, contrastes) et propose 3 réglages de difficulté. Liste ce qui reste à corriger.`,
      'Aucune erreur dans la console, 60 images par seconde sur un ordinateur moyen.'],
    [`Prépare la publication de « ${title} » : build de production, page de présentation avec captures et bouton « Jouer », fichier README, licence, et un workflow GitHub Actions qui construit et publie. Rédige aussi un court message d’annonce.`,
      'Un inconnu peut jouer en ouvrant un lien, sans rien installer.']
  ];

  const steps = ROADMAP_PHASES.map((ph, i) => ({
    index: i, title: ph.title, goal: ph.goal, prompt: prompts[i][0], check: prompts[i][1]
  }));

  return {
    label: pr.label,
    intro: `Ce guide vous fait construire « ${title} » avec Claude Code, étape par étape. Chaque étape correspond à une phase de la feuille de route : quand elle est terminée, cochez-la pour faire monter l’avancement.`,
    prerequisites: [...pr.prereq, 'Claude Code : npm install -g @anthropic-ai/claude-code puis, dans le dossier du projet, claude'],
    setup: [
      `mkdir ${slug} && cd ${slug} && git init`,
      'claude',
      '/init'
    ],
    tools: pr.tools.map(([name, command, why]) => ({ name, command, why })),
    claudeMd,
    kickoff,
    steps,
    tips: [
      'Appuyez sur Maj+Tab pour passer en mode plan : Claude propose avant d’agir.',
      'Commitez après chaque étape réussie (/commit ou git) pour pouvoir revenir en arrière.',
      'Si Claude s’égare, tapez /clear puis redonnez le fichier CLAUDE.md et la phase en cours.',
      'Un prompt court et précis donne de meilleurs résultats qu’un long roman : une demande, un critère de réussite.'
    ]
  };
}
