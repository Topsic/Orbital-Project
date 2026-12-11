-- Ajoute deux nouveaux projets à la table « projects ».
-- À lancer une fois dans Supabase : tableau de bord → SQL Editor → coller ce fichier → Run.
-- Sans risque si on le relance : un projet déjà présent (même id) n'est pas dupliqué.

with base as (
  select coalesce(max(sort_order), -1) as last_order, count(*) as n from public.projects
),
new_projects(id, title, offset_n, data) as (
  values
  (
    'bouclier-orbital',
    'Bouclier Orbital',
    1,
    $json${
      "kind": "desktop",
      "genre": "Utilitaire système",
      "stack": "Rust / Tauri",
      "languages": ["Rust", "TypeScript"],
      "systems": ["Windows"],
      "tools": ["VS Code", "Tauri", "ClamAV"],
      "tagline": "Un bouclier tout-en-un : il bloque les publicités en ligne et vérifie ce que vous installez pour éviter les virus.",
      "status": "En préparation",
      "filterKey": "prototype",
      "period": "futur",
      "startedAt": "2026-12",
      "done": [],
      "journal": [{ "date": "2026-12-11", "text": "Idée ajoutée au Parcours : bloqueur de pub + protection contre les virus." }],
      "repoUrl": "",
      "orbitColor": "#22C55E",
      "orbitRadius": 240,
      "orbitSpeed": 0.2,
      "bodyRadius": 14,
      "isUserCreated": true,
      "acts": [
        {
          "heading": "Acte I : Genèse de l’idée",
          "copy": "Un seul logiciel pour surfer tranquille : il coupe les publicités et les traqueurs sur tout l’ordinateur, et il vérifie chaque fichier téléchargé ou installé avant qu’il ne puisse faire des dégâts.",
          "metrics": [
            { "label": "Type", "value": "Logiciel desktop" },
            { "label": "Cible", "value": "Windows d’abord" },
            { "label": "Promesse", "value": "Zéro pub, zéro virus" }
          ],
          "wipCode": null
        },
        {
          "heading": "Acte II : Fonctionnalités",
          "copy": "Bloqueur de pub : un filtre DNS local qui s’appuie sur des listes publiques (type EasyList), valable pour tous les navigateurs. Anti-virus : surveillance du dossier Téléchargements, analyse des fichiers avec le moteur libre ClamAV et vérification de leur empreinte auprès d’une base de menaces connues, puis mise en quarantaine en un clic.",
          "metrics": [
            { "label": "Blocage", "value": "Filtre DNS + listes publiques" },
            { "label": "Analyse", "value": "ClamAV + empreintes" },
            { "label": "Premier test", "value": "Bloquer 1 000 domaines de pub" }
          ],
          "wipCode": null
        },
        {
          "heading": "Acte III : Esthétique",
          "copy": "Un petit bouclier dans la barre des tâches qui change de couleur : vert quand tout va bien, orange pendant une analyse, rouge si une menace est trouvée. Un tableau de bord simple avec le nombre de pubs bloquées aujourd’hui.",
          "metrics": [
            { "label": "Interface", "value": "Icône + tableau de bord" },
            { "label": "Couleurs", "value": "Vert, orange, rouge" },
            { "label": "Ton", "value": "Rassurant, jamais alarmiste" }
          ],
          "wipCode": null
        },
        {
          "heading": "Acte IV : Télémétrie & Feuille de route",
          "copy": "Projet en préparation. Étapes : filtre DNS qui bloque les pubs, surveillance des téléchargements, analyse ClamAV, quarantaine, installateur Windows. Attention : un vrai anti-virus demande beaucoup de tests ; ce projet ne remplace pas Windows Defender, il le complète.",
          "metrics": [
            { "label": "Statut", "value": "En préparation" },
            { "label": "Prochaine étape", "value": "Filtre DNS local" },
            { "label": "Catégorie", "value": "prototype" }
          ],
          "wipCode": null
        }
      ]
    }$json$::jsonb
  ),
  (
    'telecommande-orbitale',
    'Télécommande Orbitale',
    2,
    $json${
      "kind": "mobile",
      "genre": "Utilitaire",
      "stack": "Flutter / Dart + serveur Python",
      "languages": ["Dart", "Python"],
      "systems": ["Android", "iOS", "Windows"],
      "tools": ["Flutter", "VS Code"],
      "tagline": "Transformez votre téléphone en souris et clavier pour contrôler votre PC à distance, avec une connexion en un scan.",
      "status": "En préparation",
      "filterKey": "prototype",
      "period": "futur",
      "startedAt": "2026-12",
      "done": [],
      "journal": [{ "date": "2026-12-11", "text": "Idée ajoutée au Parcours : piloter son PC depuis son téléphone." }],
      "repoUrl": "",
      "orbitColor": "#38BDF8",
      "orbitRadius": 240,
      "orbitSpeed": 0.2,
      "bodyRadius": 14,
      "isUserCreated": true,
      "acts": [
        {
          "heading": "Acte I : Genèse de l’idée",
          "copy": "Le téléphone devient un pavé tactile : on glisse le doigt pour bouger la souris, on tape pour cliquer, et un clavier apparaît pour écrire sur le PC. Parfait pour piloter un film ou une présentation depuis le canapé.",
          "metrics": [
            { "label": "Type", "value": "Application mobile" },
            { "label": "Plateformes", "value": "Android, iOS → Windows" },
            { "label": "Promesse", "value": "Connecté en 5 secondes" }
          ],
          "wipCode": null
        },
        {
          "heading": "Acte II : Fonctionnalités",
          "copy": "Connexion facile : un petit programme sur le PC affiche un QR code, le téléphone le scanne et se connecte par le Wi-Fi de la maison (rapide et sans réglage). Le Bluetooth viendra en option pour les endroits sans Wi-Fi. Fonctions : pavé tactile, clic droit à deux doigts, défilement, clavier, boutons multimédia (lecture, volume).",
          "metrics": [
            { "label": "Connexion", "value": "QR code + Wi-Fi local" },
            { "label": "Option", "value": "Bluetooth (plus tard)" },
            { "label": "Premier test", "value": "Bouger la souris sans latence" }
          ],
          "wipCode": null
        },
        {
          "heading": "Acte III : Esthétique",
          "copy": "Un grand pavé tactile qui occupe tout l’écran, des retours haptiques à chaque clic, et un thème sombre pour ne pas éblouir dans le noir.",
          "metrics": [
            { "label": "Écran principal", "value": "Pavé tactile plein écran" },
            { "label": "Retour", "value": "Vibrations légères" },
            { "label": "Thème", "value": "Sombre par défaut" }
          ],
          "wipCode": null
        },
        {
          "heading": "Acte IV : Télémétrie & Feuille de route",
          "copy": "Projet en préparation. Étapes : petit serveur sur le PC qui bouge la souris, appli qui envoie les mouvements, appairage par QR code, clavier et boutons multimédia, option Bluetooth, publication. Sécurité : la connexion est protégée par un code unique pour que personne d’autre ne prenne le contrôle.",
          "metrics": [
            { "label": "Statut", "value": "En préparation" },
            { "label": "Prochaine étape", "value": "Serveur PC + pavé tactile" },
            { "label": "Catégorie", "value": "prototype" }
          ],
          "wipCode": null
        }
      ]
    }$json$::jsonb
  )
)
insert into public.projects (id, title, status, category, is_user_created, sort_order, data)
select
  np.id,
  np.title,
  'En préparation',
  'prototype',
  true,
  base.last_order + np.offset_n,
  np.data
    || jsonb_build_object('id', np.id, 'title', np.title, 'code', 'PRJ-' || lpad((base.n + np.offset_n)::text, 2, '0'))
from new_projects np cross join base
on conflict (id) do nothing;

-- Vérification : les deux projets doivent apparaître.
select id, title, status, sort_order, data->>'code' as code from public.projects
where id in ('bouclier-orbital', 'telecommande-orbitale');
