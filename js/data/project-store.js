import { GAMES_CATALOG } from './games.js';
import { SUPABASE_ANON_KEY, SUPABASE_URL } from './supabase-config.js';

let client = null;
let remoteEnabled = false;

function fromRow(row) {
  return {
    ...(row.data && typeof row.data === 'object' ? row.data : {}),
    id: row.id,
    title: row.title,
    status: row.status,
    filterKey: row.category || row.data?.filterKey || 'prototype',
    isUserCreated: Boolean(row.is_user_created)
  };
}

function toRow(project, sortOrder) {
  const data = { ...project, filterKey: project.filterKey || 'prototype' };
  return {
    id: String(project.id),
    title: String(project.title || 'Projet sans titre'),
    status: String(project.status || 'En préparation'),
    category: String(project.filterKey || 'prototype'),
    is_user_created: Boolean(project.isUserCreated),
    sort_order: Number.isFinite(project.sortOrder) ? project.sortOrder : sortOrder,
    data
  };
}

function replaceCatalog(projects) {
  GAMES_CATALOG.splice(0, GAMES_CATALOG.length, ...projects);
  return projects;
}

async function readProjects() {
  if (!client) return null;
  const { data, error } = await client
    .from('projects')
    .select('id,title,status,category,is_user_created,sort_order,data')
    .order('sort_order', { ascending: true });
  if (error) throw error;
  return (data || []).map(fromRow);
}

export async function initProjectStore() {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    return { enabled: false, signIn: async () => ({ error: new Error('Supabase n’est pas configuré.') }), signOut: async () => ({ error: null }) };
  }

  try {
    const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2');
    client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
    });
    remoteEnabled = true;
    try {
      const projects = await readProjects();
      if (projects?.length) replaceCatalog(projects);
      else console.warn('Supabase est configuré, mais la table projects est vide. Exécutez supabase/seed.sql.');
    } catch (error) {
      console.error('Lecture Supabase impossible; le catalogue local est conservé.', error);
    }
  } catch (error) {
    client = null;
    remoteEnabled = false;
    console.error('Le client Supabase n’a pas pu être chargé; le site reste en mode local.', error);
  }

  return {
    enabled: remoteEnabled,
    async signIn(email, password) {
      if (!client) return { error: new Error('Client Supabase indisponible.') };
      const authResult = await client.auth.signInWithPassword({ email, password });
      if (authResult.error) return authResult;
      try {
        const projects = await readProjects();
        if (projects) replaceCatalog(projects);
        return { ...authResult, projects: projects || [] };
      } catch (error) {
        return { ...authResult, error };
      }
    },
    async signOut() {
      if (!client) return { error: null };
      return client.auth.signOut();
    },
    async upsertProject(project) {
      if (!client) return { skipped: true };
      const order = GAMES_CATALOG.findIndex((game) => String(game.id) === String(project.id));
      const { error } = await client.from('projects').upsert(toRow(project, Math.max(0, order)), { onConflict: 'id' });
      if (error) throw error;
      return { skipped: false };
    },
    async deleteProject(id) {
      if (!client) return { skipped: true };
      const { error } = await client.from('projects').delete().eq('id', String(id));
      if (error) throw error;
      return { skipped: false };
    },
    // Réactions des visiteurs (🚀 ❤️ ⭐ 😂), sans compte. Renvoie null si la table n'existe pas encore.
    async readReactions() {
      if (!client) return null;
      const { data, error } = await client.from('project_reactions').select('project_id,emoji,count');
      if (error) return null;
      const map = new Map();
      (data || []).forEach((r) => {
        if (!map.has(r.project_id)) map.set(r.project_id, {});
        map.get(r.project_id)[r.emoji] = Number(r.count) || 0;
      });
      return map;
    },
    async addReaction(projectId, emoji) {
      if (!client) return null;
      const { data, error } = await client.rpc('add_project_reaction', { p_project_id: String(projectId), p_emoji: String(emoji) });
      if (error) throw error;
      return Number(data) || 0;
    },
    async uploadProjectMedia(projectId, file) {
      if (!client) throw new Error('Supabase n’est pas configuré.');
      if (!file || !String(file.type || '').startsWith('image/')) throw new Error('Choisissez un fichier image.');
      const cleanName = String(file.name || 'image').normalize('NFKD').replace(/[^a-zA-Z0-9._-]+/g, '-').slice(-90);
      const uuid = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const path = `${String(projectId).replace(/[^a-zA-Z0-9_-]/g, '-')}/${uuid}-${cleanName}`;
      const { error } = await client.storage.from('project-media').upload(path, file, { cacheControl: '3600', upsert: false, contentType: file.type });
      if (error) throw error;
      const { data } = client.storage.from('project-media').getPublicUrl(path);
      return { path, url: data.publicUrl };
    }
  };
}
