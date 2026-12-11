// js/data/site-info.js
// Informations légales affichées dans « Mentions légales » et « Confidentialité ».
// À COMPLÉTER : mettez une adresse de contact (e-mail ou formulaire) avant la mise en ligne.
// Pour un site personnel non professionnel, la loi (LCEN, art. 6-III-2) permet de rester
// anonyme à condition de communiquer son identité à l'hébergeur.

export const SITE_INFO = {
  name: 'Orbital Project',
  nature: 'Site personnel non professionnel présentant des projets (jeux, sites, applications…).',
  publisher: 'Orbital Project (éditeur particulier, non professionnel)',
  contact: '', // ex. 'contact@mon-domaine.fr' ou lien vers une page de contact
  host: {
    name: 'GitHub Pages — GitHub, Inc.',
    address: '88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, États-Unis',
    url: 'https://pages.github.com'
  },
  database: {
    name: 'Supabase, Inc.',
    address: '', // facultatif : la région de vos serveurs (ex. Europe — Francfort), visible dans le tableau de bord Supabase
    url: 'https://supabase.com'
  },
  thirdParties: [
    { name: 'esm.sh', purpose: 'client Supabase (bibliothèque de connexion à la base)', data: 'adresse IP et navigateur, transmis au chargement' },
    { name: 'GitHub (api.github.com)', purpose: 'afficher la dernière activité des dépôts dans les fiches', data: 'adresse IP et navigateur, transmis à l’ouverture d’une fiche liée à GitHub' },
    { name: 'GitHub (opengraph.githubassets.com)', purpose: 'image d’aperçu des projets liés à un dépôt GitHub', data: 'adresse IP et navigateur, transmis à l’affichage de la vitrine' },
    { name: 'thum.io', purpose: 'capture d’écran d’aperçu des projets qui ont un lien de site', data: 'adresse IP et navigateur, transmis à l’affichage de la vitrine' },
    { name: 'Supabase', purpose: 'base de données des projets, images et connexion administrateur', data: 'adresse IP ; pour l’administrateur seulement : e-mail et session de connexion' }
  ],
  updatedAt: '11 décembre 2026'
};
