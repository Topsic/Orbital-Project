-- Pourquoi « Bouclier Orbital », « Télécommande Orbitale » (et aussi « Yoko », « Sites vitrines… »)
-- n'apparaissent PAS pour les visiteurs du site ?
-- Ces projets ont is_user_created = true (créés depuis le Coffre). Les visiteurs (rôle « anon »)
-- ne voient que 4 projets, tous avec is_user_created = false : la règle de lecture (RLS) de la
-- table « projects » filtre très probablement sur cette colonne.
--
-- À lancer dans Supabase → SQL Editor, partie par partie.

-- 1) VOIR les règles de lecture actuelles de la table (regarde la colonne « qual ») :
select policyname, roles, cmd, qual
from pg_policies
where schemaname = 'public' and tablename = 'projects';

-- 2) CORRIGER : tout projet enregistré dans la base est fait pour être montré
--    (les brouillons privés du Coffre restent dans le navigateur, ils ne sont jamais envoyés).
--    Le site masque déjà lui-même les projets « Indisponible » et « Archivé ».
--    Cette règle laisse donc les visiteurs LIRE tous les projets, sans pouvoir les modifier.
drop policy if exists "projets lisibles par tous" on public.projects;
create policy "projets lisibles par tous"
  on public.projects for select
  to anon, authenticated
  using (true);

-- 3) VÉRIFIER : doit lister tous tes projets, y compris les deux nouveaux.
select id, title, status, is_user_created from public.projects order by sort_order;
