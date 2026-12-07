// atelier-orbital/js/data/games.js
export const GAMES_CATALOG = [
  {
    id: 'kessler-protocol',
    code: 'PRJ-01',
    title: 'Kessler Protocol',
    status: 'Disponible',
    filterKey: 'production',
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
    filterKey: 'archive',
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
  }
];