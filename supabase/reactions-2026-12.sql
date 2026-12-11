-- Réactions des visiteurs sur les projets (🚀 ❤️ ⭐ 😂), sans compte.
-- À lancer UNE fois dans Supabase → SQL Editor → Run.
--
-- Protection contre le spam :
--  * les visiteurs ne peuvent PAS écrire dans la table directement (pas de droit INSERT/UPDATE) ;
--  * ils passent par la fonction add_project_reaction, qui n'accepte que 4 émojis
--    et seulement pour un projet qui existe ;
--  * une même adresse IP ne peut réagir qu'une fois par projet et par émoji toutes les 24 h
--    (l'IP est gardée sous forme d'empreinte SHA-256 salée, jamais en clair, et effacée après 2 jours).

create extension if not exists pgcrypto;

create table if not exists public.project_reactions (
  project_id text not null references public.projects(id) on delete cascade,
  emoji text not null check (emoji in ('🚀', '❤️', '⭐', '😂')),
  count integer not null default 0 check (count >= 0),
  primary key (project_id, emoji)
);

create table if not exists public.project_reaction_hits (
  ip_hash text not null,
  project_id text not null,
  emoji text not null,
  created_at timestamptz not null default now(),
  primary key (ip_hash, project_id, emoji)
);

alter table public.project_reactions enable row level security;
alter table public.project_reaction_hits enable row level security;

-- Tout le monde peut LIRE les compteurs ; personne ne peut les modifier directement.
drop policy if exists "reactions lisibles par tous" on public.project_reactions;
create policy "reactions lisibles par tous" on public.project_reactions for select using (true);
-- Aucune politique sur project_reaction_hits : invisible et non modifiable par les visiteurs.

create or replace function public.add_project_reaction(p_project_id text, p_emoji text)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ip text := coalesce(split_part(current_setting('request.headers', true)::json ->> 'x-forwarded-for', ',', 1), 'inconnue');
  v_hash text := encode(digest(v_ip || ':orbital-reactions-sel', 'sha256'), 'hex');
  v_count integer;
begin
  if p_emoji not in ('🚀', '❤️', '⭐', '😂') then
    raise exception 'Réaction non autorisée';
  end if;
  if not exists (select 1 from projects where id = p_project_id) then
    raise exception 'Projet inconnu';
  end if;

  delete from project_reaction_hits where created_at < now() - interval '2 days';

  if exists (
    select 1 from project_reaction_hits
    where ip_hash = v_hash and project_id = p_project_id and emoji = p_emoji
      and created_at > now() - interval '24 hours'
  ) then
    select count into v_count from project_reactions where project_id = p_project_id and emoji = p_emoji;
    return coalesce(v_count, 0);
  end if;

  insert into project_reaction_hits (ip_hash, project_id, emoji) values (v_hash, p_project_id, p_emoji)
  on conflict (ip_hash, project_id, emoji) do update set created_at = now();

  insert into project_reactions (project_id, emoji, count) values (p_project_id, p_emoji, 1)
  on conflict (project_id, emoji) do update set count = project_reactions.count + 1
  returning count into v_count;
  return v_count;
end;
$$;

revoke all on function public.add_project_reaction(text, text) from public;
grant execute on function public.add_project_reaction(text, text) to anon, authenticated;
grant select on public.project_reactions to anon, authenticated;

-- Vérification
select * from public.project_reactions limit 5;
