// atelier-orbital/js/data/games.js
export const GAMES_CATALOG = [
  {
    id: 'kessler-protocol',
    code: 'PRJ-01',
    title: 'Kessler Protocol',
    status: 'Disponible',
    filterKey: 'production',
    languages: ['C++'],
    systems: ['Windows', 'Linux'],
    tools: ['Unreal Engine 5.4'],
    stack: 'Unreal Engine 5.4 / C++',
    genre: 'Survie orbitale & récupération',
    orbitColor: '#E6482E',
    orbitRadius: 135,
    orbitSpeed: 0.42,
    bodyRadius: 15,
    tagline: 'Désamorcez des satellites en dérive en apesanteur sous contrainte d’inertie réelle.',
    repoUrl: 'https://github.com/orbital-project/kessler-protocol',
    acts: [
      {
        heading: 'Acte I : Genèse du chantier',
        copy: 'Né d’un prototype de mécanique newtonienne pure, Kessler Protocol transforme chaque sortie extravéhiculaire en calcul de trajectoire où chaque impulsion consomme votre réserve d’azote.',
        metrics: [
          { label: 'Moteur', value: 'Unreal Engine 5.4' },
          { label: 'Cadence cible', value: '60 FPS natif' },
          { label: 'Version', value: 'v1.4.2 Stable' }
        ],
        wipCode: null
      },
      {
        heading: 'Acte II : Systèmes physiques',
        copy: 'Six degrés de liberté sans assistance magnétique artificielle. Les câbles d’amarrage simulent la tension et la torsion en temps réel.',
        metrics: [
          { label: 'Sous-pas physique', value: '120 Hz' },
          { label: 'Propulseurs', value: '12 tuyères RCS' },
          { label: 'Pannes simulées', value: '34 modules' }
        ],
        wipCode: null
      },
      {
        heading: 'Acte III : Direction artistique',
        copy: 'Contraste brutal entre l’ombre d’encre du vide spatial et les revêtements thermiques cuivre et vermillon des modules soviétiques et européens.',
        metrics: [
          { label: 'Éclairage', value: 'Lumen sans rebond' },
          { label: 'Audio', value: 'Propagation solide' },
          { label: 'HUD', value: 'Diégétique casque' }
        ],
        wipCode: null
      },
      {
        heading: 'Acte IV : Télémétrie & Distribution',
        copy: 'Disponible en téléchargement direct sans DRM, accompagné de ses outils de modélisation de débris.',
        metrics: [
          { label: 'Plateformes', value: 'Windows / Linux' },
          { label: 'Empreinte disque', value: '4.8 Go' },
          { label: 'Statut', value: 'Disponible' }
        ],
        wipCode: null
      }
    ]
  },
  {
    id: 'atelier-gravite-luau',
    code: 'PRJ-02',
    title: 'Convoyeurs de Cérès',
    status: 'Disponible',
    filterKey: 'production',
    languages: ['Luau'],
    systems: ['Roblox'],
    tools: ['Roblox Studio'],
    stack: 'Roblox Studio / Luau typé',
    genre: 'Logistique coopérative',
    orbitColor: '#F4F1EA',
    orbitRadius: 195,
    orbitSpeed: 0.29,
    bodyRadius: 13,
    tagline: 'Construisez des lignes de tri minier à faible gravité avec jusqu’à huit ingénieurs.',
    repoUrl: 'https://github.com/orbital-project/ceres-conveyors-luau',
    acts: [
      {
        heading: 'Acte I : Genèse multijoueur',
        copy: 'Conçu pour offrir une simulation industrielle accessible immédiatement en session partagée, sans latence serveur perceptible.',
        metrics: [
          { label: 'Langage', value: 'Luau --!strict' },
          { label: 'Joueurs', value: '1 à 8 coop' },
          { label: 'Version', value: 'v2.1.0 Live' }
        ],
        wipCode: null
      },
      {
        heading: 'Acte II : Architecture déterministe',
        copy: 'Les minerais ne sont pas des pièces physiques coûteuses mais des entités interpolées sur des splines mathématiques synchronisées.',
        metrics: [
          { label: 'Entités actives', value: '2 400 / serveur' },
          { label: 'Bande passante', value: '< 18 Ko/s' },
          { label: 'Tick logique', value: '30 Hz' }
        ],
        wipCode: null
      },
      {
        heading: 'Acte III : Lisibilité industrielle',
        copy: 'Code couleur industriel inspiré des plans d’architecture navale pour identifier instantanément les goulots d’étranglement.',
        metrics: [
          { label: 'Palette', value: 'Carbone & Ocre' },
          { label: 'Interface', value: 'Monospace tactique' },
          { label: 'Accessibilité', value: 'Daltonisme natif' }
        ],
        wipCode: null
      },
      {
        heading: 'Acte IV : Télémétrie & Distribution',
        copy: 'Déployé en production avec mises à jour hebdomadaires de contrats logistiques.',
        metrics: [
          { label: 'Sessions moy.', value: '42 minutes' },
          { label: 'Rétention J7', value: '38 %' },
          { label: 'Statut', value: 'Disponible' }
        ],
        wipCode: null
      }
    ]
  },
  {
    id: 'chronographe-qt',
    code: 'PRJ-03',
    title: 'Astrolabe Tactique',
    status: 'En préparation',
    filterKey: 'prototype',
    languages: ['C++20'],
    systems: ['Desktop'],
    tools: ['Qt Creator', 'Qt 6'],
    stack: 'C++20 / Qt 6 Widgets',
    genre: 'Wargame naval & balistique',
    orbitColor: '#D9822B',
    orbitRadius: 255,
    orbitSpeed: 0.21,
    bodyRadius: 12,
    tagline: 'Commandez une flotte de frégates à travers une interface d’instruments de bord authentiques.',
    repoUrl: 'https://github.com/orbital-project/astrolabe-qt',
    acts: [
      {
        heading: 'Acte I : Genèse de l’outil',
        copy: 'Détourner la rigueur des logiciels d’ingénierie Qt pour en faire le poste de commandement d’un jeu de stratégie navale asymétrique.',
        metrics: [
          { label: 'Compilateur', value: 'C++20 / Clang' },
          { label: 'Framework UI', value: 'Qt 6.7 Core/Gui' },
          { label: 'Avancement', value: 'Alpha 0.6' }
        ],
        wipCode: null
      },
      {
        heading: 'Acte II : Solveur balistique (WIP)',
        copy: 'Intégration numérique de la dérive thermique et de la courbure gravitationnelle sur des salves longue portée.',
        metrics: [
          { label: 'Intégrateur', value: 'Runge-Kutta 4' },
          { label: 'Précision', value: 'Double 64 bits' },
          { label: 'Latence calcul', value: '0.4 ms' }
        ],
        wipCode: `// Extrait WIP : Solveur d'interception balistique (C++20)
struct BallisticState {
  double x, y, vx, vy;
};

BallisticState stepRK4(const BallisticState& s, double dt, double drag) {
  auto accel = [drag](double vx, double vy) {
    const double speed = std::hypot(vx, vy);
    return std::pair{-drag * speed * vx, -drag * speed * vy - 9.81};
  };
  const auto [ax1, ay1] = accel(s.vx, s.vy);
  const auto [ax2, ay2] = accel(s.vx + 0.5 * dt * ax1, s.vy + 0.5 * dt * ay1);
  return {
    s.x + dt * (s.vx + 0.5 * dt * ax1),
    s.y + dt * (s.vy + 0.5 * dt * ay1),
    s.vx + dt * ax2,
    s.vy + dt * ay2
  };
}`
      },
      {
        heading: 'Acte III : Esthétique vectorielle',
        copy: 'Rendu QPainter haute densité DPI imitant les tables traçantes électromécaniques des années 1970.',
        metrics: [
          { label: 'Rendu', value: 'QPainter Vectoriel' },
          { label: 'Police', value: 'Monospace système' },
          { label: 'Thème', value: 'Théâtre Carbone' }
        ],
        wipCode: null
      },
      {
        heading: 'Acte IV : Feuille de route',
        copy: 'Finalisation de la campagne solo de 12 scénarios avant ouverture de la bêta fermée.',
        metrics: [
          { label: 'Scénarios', value: '7 / 12 prêts' },
          { label: 'Cible', value: 'Automne 2026' },
          { label: 'Statut', value: 'En préparation' }
        ],
        wipCode: null
      }
    ]
  },
  {
    id: 'turbo-anneau-arcade',
    code: 'PRJ-04',
    title: 'Vélodrome Solis',
    status: 'En préparation',
    filterKey: 'prototype',
    languages: ['C99'],
    systems: ['Desktop'],
    tools: ['Moteur Arcade Custom'],
    stack: 'Moteur Arcade Custom / C99',
    genre: 'Course antigravité arcade',
    orbitColor: '#4EA8DE',
    orbitRadius: 315,
    orbitSpeed: 0.16,
    bodyRadius: 14,
    tagline: 'Dérapages magnétiques à 900 km/h sur des anneaux suspendus inspirés des classiques karting.',
    repoUrl: 'https://github.com/orbital-project/velodrome-solis',
    acts: [
      {
        heading: 'Acte I : Genèse arcade',
        copy: 'Retrouver la nervosité immédiate des jeux de course arcade type Mario Kart tout en introduisant des transferts d’énergie entre concurrents.',
        metrics: [
          { label: 'Noyau', value: 'C99 déterministe' },
          { label: 'Écran scindé', value: '4 joueurs local' },
          { label: 'Avancement', value: 'Prototype 0.4' }
        ],
        wipCode: null
      },
      {
        heading: 'Acte II : Courbe de dérapage (WIP)',
        copy: 'Accumulation de charge cinétique selon l’angle de glisse et la proximité des rails magnétiques.',
        metrics: [
          { label: 'Paliers boost', value: '3 niveaux' },
          { label: 'Vitesse pointe', value: '940 km/h' },
          { label: 'Circuits', value: '4 tracés test' }
        ],
        wipCode: `/* Extrait WIP : Accumulation de charge de dérapage (C99) */
float update_drift_charge(float current_charge, float slip_angle, float speed_ratio, float dt) {
  if (slip_angle < 0.18f || speed_ratio < 0.45f) {
    return current_charge > 0.0f ? current_charge - dt * 0.6f : 0.0f;
  }
  const float gain = (slip_angle * 1.45f) * speed_ratio;
  const float next = current_charge + gain * dt;
  return next > 3.0f ? 3.0f : next;
}`
      },
      {
        heading: 'Acte III : Lisibilité à haute vitesse',
        copy: 'Géométrie épurée à fort contraste et signaux sonores procéduraux indiquant la charge du réacteur sans quitter la piste des yeux.',
        metrics: [
          { label: 'FOV dynamique', value: '75° à 105°' },
          { label: 'Audio', value: 'Synthèse FM moteur' },
          { label: 'Style', value: 'Cell-shading mat' }
        ],
        wipCode: null
      },
      {
        heading: 'Acte IV : Feuille de route',
        copy: 'Équilibrage des objets tactiques et validation du mode contre-la-montre fantôme.',
        metrics: [
          { label: 'Fantômes', value: 'Replay 60 Hz' },
          { label: 'Cible', value: 'Hiver 2026' },
          { label: 'Statut', value: 'En préparation' }
        ],
        wipCode: null
      }
    ]
  },
  {
    id: 'observatoire-webgl',
    code: 'PRJ-05',
    title: 'Cartographe WebGL',
    status: 'Disponible',
    filterKey: 'production',
    languages: ['JavaScript', 'GLSL'],
    systems: ['Web'],
    tools: ['Three.js', 'WebGL 2'],
    stack: 'Three.js / WebGL 2 / GLSL',
    genre: 'Atlas stellaire interactif',
    orbitColor: '#8AC926',
    orbitRadius: 375,
    orbitSpeed: 0.11,
    bodyRadius: 11,
    tagline: 'Exploration navigateur de 40 000 exoplanètes et systèmes binaires avec shaders personnalisés.',
    repoUrl: 'https://github.com/orbital-project/cartographe-webgl',
    acts: [
      {
        heading: 'Acte I : Genèse Web',
        copy: 'Démontrer qu’un navigateur sans installation peut afficher un atlas astronomique complet avec un temps de chargement inférieur à deux secondes.',
        metrics: [
          { label: 'Rendu', value: 'Three.js / WebGL 2' },
          { label: 'Catalogue', value: '40 000 astres' },
          { label: 'Version', value: 'v1.2 Archive' }
        ],
        wipCode: null
      },
      {
        heading: 'Acte II : Instanciation GPU',
        copy: 'Regroupement des corps célestes par classes spectrales dans un seul appel de dessin instancié avec tri spatial par octree.',
        metrics: [
          { label: 'Draw calls', value: '14 par frame' },
          { label: 'Mémoire VRAM', value: '64 Mo' },
          { label: 'Précision', value: 'Double émulation' }
        ],
        wipCode: null
      },
      {
        heading: 'Acte III : Shaders atmosphériques',
        copy: 'Diffusion de Rayleigh approximée en temps réel pour visualiser la composition chimique des atmosphères exoplanétaires.',
        metrics: [
          { label: 'Shaders', value: 'GLSL ES 3.0' },
          { label: 'Spectres', value: 'O B A F G K M' },
          { label: 'Export', value: 'Capture PNG 4K' }
        ],
        wipCode: null
      },
      {
        heading: 'Acte IV : Télémétrie & Archive',
        copy: 'Code source ouvert servant de base expérimentale aux outils de visualisation d’Orbital Project.',
        metrics: [
          { label: 'Licence', value: 'MIT Ouverte' },
          { label: 'Poids bundle', value: '185 Ko gzip' },
          { label: 'Statut', value: 'Disponible' }
        ],
        wipCode: null
      }
    ]
  },
  // Projets du studio et pistes communiqués par la propriétaire.
  {
    "id": "serveurs-mods-minecraft",
    "code": "PRJ-06",
    "title": "Serveurs & Mods Minecraft",
    "status": "En préparation",
    "filterKey": "prototype",
    "stack": "Minecraft Forge 1.20.1 / Cobblemon / WebDisplays / MCEF",
    "genre": "Aventure multijoueur",
    "orbitColor": "#f4a261",
    "orbitRadius": 480,
    "orbitSpeed": 0.1,
    "bodyRadius": 10,
    "tagline": "Hébergement et configuration de serveurs moddés, avec Cobblemon, Forge 1.20.1 et écrans web interactifs en jeu.",
    "repoUrl": "",
    "languages": [],
    "systems": [
      "Minecraft Java",
      "Forge 1.20.1"
    ],
    "tools": [
      "Cobblemon",
      "WebDisplays",
      "MCEF"
    ],
    "done": [],
    "acts": [
      {
        "heading": "Présentation",
        "copy": "Mise en place d’environnements stables, compatibilité des mods et équilibrage de l’expérience communautaire.",
        "metrics": [
          {
            "label": "Technologie",
            "value": "Minecraft Forge 1.20.1"
          },
          {
            "label": "Outil",
            "value": "Cobblemon"
          },
          {
            "label": "Outil",
            "value": "WebDisplays"
          },
          {
            "label": "Outil",
            "value": "MCEF"
          }
        ],
        "wipCode": null
      }
    ]
  },
  {
    "id": "bot-discord-uid-genshin",
    "code": "PRJ-07",
    "title": "Bot Discord UID Genshin",
    "status": "En préparation",
    "filterKey": "prototype",
    "stack": "Discord / API Genshin Impact / UID",
    "genre": "Bot communautaire",
    "orbitColor": "#8b7cf6",
    "orbitRadius": 526,
    "orbitSpeed": 0.11800000000000001,
    "bodyRadius": 12,
    "tagline": "Consultation rapide des profils et personnages Genshin Impact à partir d’un UID, directement dans Discord.",
    "repoUrl": "",
    "languages": [],
    "systems": [
      "Discord"
    ],
    "tools": [
      "Discord API"
    ],
    "done": [],
    "acts": [
      {
        "heading": "Présentation",
        "copy": "Recherche d’UID et présentation lisible des informations de profil pour les sessions entre amis ou en communauté.",
        "metrics": [
          {
            "label": "Technologie",
            "value": "Discord"
          },
          {
            "label": "Outil",
            "value": "API Genshin Impact"
          },
          {
            "label": "Outil",
            "value": "UID"
          }
        ],
        "wipCode": null
      }
    ]
  },
  {
    "id": "catalogue-builds-genshin",
    "code": "PRJ-08",
    "title": "Catalogue Builds Genshin",
    "status": "En préparation",
    "filterKey": "prototype",
    "stack": "HTML / CSS / JavaScript / Builds de personnages",
    "genre": "Site web",
    "orbitColor": "#39bde8",
    "orbitRadius": 572,
    "orbitSpeed": 0.136,
    "bodyRadius": 14,
    "tagline": "Catalogue visuel des personnages, équipements recommandés et orientations de gameplay de Genshin Impact.",
    "repoUrl": "",
    "languages": [
      "HTML",
      "CSS",
      "JavaScript"
    ],
    "systems": [
      "Web"
    ],
    "tools": [],
    "done": [],
    "acts": [
      {
        "heading": "Présentation",
        "copy": "Fiches modulaires, consultation rapide et comparaison des builds au fil des ajouts de personnages.",
        "metrics": [
          {
            "label": "Technologie",
            "value": "HTML"
          },
          {
            "label": "Outil",
            "value": "CSS"
          },
          {
            "label": "Outil",
            "value": "JavaScript"
          },
          {
            "label": "Outil",
            "value": "Builds de personnages"
          }
        ],
        "wipCode": null
      }
    ]
  },
  {
    "id": "velox",
    "code": "PRJ-09",
    "title": "Velox",
    "status": "En préparation",
    "filterKey": "prototype",
    "stack": "Unreal Engine 4.27.2 / Blueprints / FPS",
    "genre": "Prototype FPS",
    "orbitColor": "#f26b74",
    "orbitRadius": 618,
    "orbitSpeed": 0.154,
    "bodyRadius": 10,
    "tagline": "Prototype inspiré de la précision de Valorant et de la mobilité d’Overwatch 2, développé avec Unreal Engine 4.27.2.",
    "repoUrl": "",
    "languages": [],
    "systems": [
      "Unreal Engine 4.27.2"
    ],
    "tools": [
      "Unreal Engine 4.27.2",
      "Blueprints"
    ],
    "done": [],
    "acts": [
      {
        "heading": "Présentation",
        "copy": "Prototypage des sensations de tir, des déplacements rapides et des capacités de mobilité aérienne.",
        "metrics": [
          {
            "label": "Technologie",
            "value": "Unreal Engine 4.27.2"
          },
          {
            "label": "Outil",
            "value": "Blueprints"
          },
          {
            "label": "Outil",
            "value": "FPS"
          }
        ],
        "wipCode": null
      }
    ]
  },
  {
    "id": "the-legends-of-souls",
    "code": "PRJ-10",
    "title": "The Legends of Souls",
    "status": "En préparation",
    "filterKey": "prototype",
    "stack": "C++ / Qt Creator / MVC / Sprites 2D",
    "genre": "Action RPG 2D",
    "orbitColor": "#bf78e6",
    "orbitRadius": 664,
    "orbitSpeed": 0.1,
    "bodyRadius": 12,
    "tagline": "Action RPG en vue de dessus, en C++ et Qt Creator, avec menus, contrôles clavier et affrontements de boss.",
    "repoUrl": "",
    "languages": [
      "C++"
    ],
    "systems": [
      "Desktop"
    ],
    "tools": [
      "Qt Creator"
    ],
    "done": [],
    "acts": [
      {
        "heading": "Présentation",
        "copy": "Architecture MVC, menu principal et pause, gestion audio et sprites de boss.",
        "metrics": [
          {
            "label": "Technologie",
            "value": "C++"
          },
          {
            "label": "Outil",
            "value": "Qt Creator"
          },
          {
            "label": "Outil",
            "value": "MVC"
          },
          {
            "label": "Outil",
            "value": "Sprites 2D"
          }
        ],
        "wipCode": null
      }
    ]
  },
  {
    "id": "super-heros-parkour-roblox",
    "code": "PRJ-11",
    "title": "Super-Héros & Parkour Roblox",
    "status": "En préparation",
    "filterKey": "prototype",
    "stack": "Luau / Roblox Studio / Claude Code / MCP",
    "genre": "Action / parkour",
    "orbitColor": "#49c8a4",
    "orbitRadius": 710,
    "orbitSpeed": 0.11800000000000001,
    "bodyRadius": 14,
    "tagline": "Jeu Roblox avec balancement, wall-running, arbre de compétences et plusieurs zones à explorer.",
    "repoUrl": "",
    "languages": [
      "Luau"
    ],
    "systems": [
      "Roblox"
    ],
    "tools": [
      "Roblox Studio",
      "Claude Pro",
      "Claude Code",
      "MCP"
    ],
    "done": [],
    "acts": [
      {
        "heading": "Présentation",
        "copy": "Prototype construit avec Roblox Studio et workflow d’itération assisté par Claude Pro, Claude Code et MCP.",
        "metrics": [
          {
            "label": "Technologie",
            "value": "Luau"
          },
          {
            "label": "Outil",
            "value": "Roblox Studio"
          },
          {
            "label": "Outil",
            "value": "Claude Code"
          },
          {
            "label": "Outil",
            "value": "MCP"
          }
        ],
        "wipCode": null
      }
    ]
  },
  {
    "id": "yoko",
    "code": "PRJ-12",
    "title": "Yoko",
    "status": "En préparation",
    "filterKey": "prototype",
    "stack": "C# / HTML / CSS / Windows / WinForms",
    "genre": "Assistant IA desktop",
    "orbitColor": "#ed86b7",
    "orbitRadius": 756,
    "orbitSpeed": 0.136,
    "bodyRadius": 10,
    "tagline": "Assistant IA local sur Windows et compagnon HUD flottant, avec mascotte renard personnalisable.",
    "repoUrl": "",
    "languages": [
      "C#",
      "HTML",
      "CSS"
    ],
    "systems": [
      "Windows"
    ],
    "tools": [
      "WinForms"
    ],
    "done": [],
    "acts": [
      {
        "heading": "Présentation",
        "copy": "C# WinForms, interface HTML/CSS, raccourci Ctrl+Space, système d’XP, capture d’écran et historique local unifié.",
        "metrics": [
          {
            "label": "Technologie",
            "value": "C#"
          },
          {
            "label": "Outil",
            "value": "HTML"
          },
          {
            "label": "Outil",
            "value": "CSS"
          },
          {
            "label": "Outil",
            "value": "Windows"
          }
        ],
        "wipCode": null
      }
    ]
  },
  {
    "id": "modules-roblox-modulaires",
    "code": "IDEA-01",
    "title": "Modules Roblox modulaires",
    "status": "En pause",
    "filterKey": "prototype",
    "stack": "Luau / Roblox Studio / Parkour / Inventaire",
    "genre": "Piste à explorer · outils créateurs",
    "orbitColor": "#64c7a3",
    "orbitRadius": 802,
    "orbitSpeed": 0.154,
    "bodyRadius": 12,
    "tagline": "Suite de modules Luau configurables : parkour, balancement, arbre de compétences, inventaire et effets cartoon.",
    "repoUrl": "",
    "languages": [
      "Luau"
    ],
    "systems": [
      "Roblox"
    ],
    "tools": [
      "Roblox Studio"
    ],
    "done": [],
    "acts": [
      {
        "heading": "Piste à explorer",
        "copy": "Piste de création de systèmes réutilisables et documentés pour les créateurs Roblox.",
        "metrics": [
          {
            "label": "Technologie",
            "value": "Luau"
          },
          {
            "label": "Outil",
            "value": "Roblox Studio"
          },
          {
            "label": "Outil",
            "value": "Parkour"
          },
          {
            "label": "Outil",
            "value": "Inventaire"
          }
        ],
        "wipCode": null
      }
    ]
  },
  {
    "id": "companion-desktop-pour-joueurs",
    "code": "IDEA-02",
    "title": "Companion desktop pour joueurs",
    "status": "En pause",
    "filterKey": "prototype",
    "stack": "Windows / HUD / Raccourcis clavier",
    "genre": "Piste à explorer · utilitaire",
    "orbitColor": "#f2a2bd",
    "orbitRadius": 848,
    "orbitSpeed": 0.1,
    "bodyRadius": 14,
    "tagline": "Petit compagnon bureau ou HUD pour raccourcis, suivi de sessions, notes et fiches de jeu.",
    "repoUrl": "",
    "languages": [],
    "systems": [
      "Windows"
    ],
    "tools": [],
    "done": [],
    "acts": [
      {
        "heading": "Piste à explorer",
        "copy": "Idée de MVP Windows à cadrer : overlay léger, raccourcis globaux et sauvegarde locale.",
        "metrics": [
          {
            "label": "Technologie",
            "value": "Windows"
          },
          {
            "label": "Outil",
            "value": "HUD"
          },
          {
            "label": "Outil",
            "value": "Raccourcis clavier"
          }
        ],
        "wipCode": null
      }
    ]
  },
  {
    "id": "sites-vitrines-interactifs",
    "code": "IDEA-03",
    "title": "Sites vitrines interactifs",
    "status": "En pause",
    "filterKey": "prototype",
    "stack": "HTML / CSS / JavaScript / WebGL",
    "genre": "Piste à explorer · création web",
    "orbitColor": "#5bbfe7",
    "orbitRadius": 894,
    "orbitSpeed": 0.11800000000000001,
    "bodyRadius": 10,
    "tagline": "Sites vitrines animés et personnalisés pour studios indépendants, créateurs et projets créatifs.",
    "repoUrl": "",
    "languages": [
      "HTML",
      "CSS",
      "JavaScript"
    ],
    "systems": [
      "Web"
    ],
    "tools": [],
    "done": [],
    "acts": [
      {
        "heading": "Piste à explorer",
        "copy": "Animations au scroll, cartes filtrables, identité visuelle forte et univers interactif.",
        "metrics": [
          {
            "label": "Technologie",
            "value": "HTML"
          },
          {
            "label": "Outil",
            "value": "CSS"
          },
          {
            "label": "Outil",
            "value": "JavaScript"
          },
          {
            "label": "Outil",
            "value": "WebGL"
          }
        ],
        "wipCode": null
      }
    ]
  },
  {
    "id": "bot-discord-gaming",
    "code": "IDEA-04",
    "title": "Bot Discord gaming",
    "status": "En pause",
    "filterKey": "prototype",
    "stack": "Discord / API / Communauté gaming",
    "genre": "Piste à explorer · communauté",
    "orbitColor": "#9a8be9",
    "orbitRadius": 940,
    "orbitSpeed": 0.136,
    "bodyRadius": 12,
    "tagline": "Bot pratique pour rechercher profils, builds et informations de jeu, avec commandes rapides et rappels.",
    "repoUrl": "",
    "languages": [],
    "systems": [
      "Discord"
    ],
    "tools": [
      "Discord API"
    ],
    "done": [],
    "acts": [
      {
        "heading": "Piste à explorer",
        "copy": "Conception des commandes, affichage des réponses, gestion des erreurs, cache et limitation du débit.",
        "metrics": [
          {
            "label": "Technologie",
            "value": "Discord"
          },
          {
            "label": "Outil",
            "value": "API"
          },
          {
            "label": "Outil",
            "value": "Communauté gaming"
          }
        ],
        "wipCode": null
      }
    ]
  },
  {
    "id": "mini-jeu-web-arcade",
    "code": "IDEA-05",
    "title": "Mini-jeu web arcade",
    "status": "En pause",
    "filterKey": "prototype",
    "stack": "HTML / CSS / JavaScript / Navigateur / itch.io",
    "genre": "Piste à explorer · jeu navigateur",
    "orbitColor": "#f1bd55",
    "orbitRadius": 986,
    "orbitSpeed": 0.154,
    "bodyRadius": 14,
    "tagline": "Jeu d’arcade court et rejouable, jouable dans le navigateur et intégrable à Orbital Project ou itch.io.",
    "repoUrl": "",
    "languages": [
      "HTML",
      "CSS",
      "JavaScript"
    ],
    "systems": [
      "Web",
      "itch.io"
    ],
    "tools": [],
    "done": [],
    "acts": [
      {
        "heading": "Piste à explorer",
        "copy": "Boucle de jeu en 30 secondes, score, écran de fin, bouton rejouer, particules et audio.",
        "metrics": [
          {
            "label": "Technologie",
            "value": "HTML"
          },
          {
            "label": "Outil",
            "value": "CSS"
          },
          {
            "label": "Outil",
            "value": "JavaScript"
          },
          {
            "label": "Outil",
            "value": "Navigateur"
          }
        ],
        "wipCode": null
      }
    ]
  }

];