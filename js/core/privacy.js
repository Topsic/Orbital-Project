// js/core/privacy.js
import { safeJsonParse, sanitizePlainObject } from './security.js';

const CONSENT_KEY = 'orbital_rgpd_consent_v1';
const MANAGED_PREFIX = 'orbital_';

let memoryConsent = {
  decided: false,
  storage: false,
  audio: false,
  updatedAt: null
};

const listeners = new Set();

function notify() {
  const snapshot = getConsent();
  for (const fn of listeners) {
    fn(snapshot);
  }
}

function readPersistedConsent() {
  try {
    const raw = window.localStorage.getItem(CONSENT_KEY);
    if (!raw) return null;
    const parsed = safeJsonParse(raw, null);
    if (!parsed || typeof parsed !== 'object') return null;
    return {
      decided: Boolean(parsed.decided),
      storage: Boolean(parsed.storage),
      audio: Boolean(parsed.audio),
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : null
    };
  } catch {
    return null;
  }
}

export function initPrivacy() {
  const persisted = readPersistedConsent();
  if (persisted && persisted.decided) {
    memoryConsent = persisted;
  }
  return getConsent();
}

export function getConsent() {
  return { ...memoryConsent };
}

export function hasConsentFor(category) {
  if (!memoryConsent.decided) return false;
  return Boolean(memoryConsent[category]);
}

export function onConsentChange(callback) {
  if (typeof callback === 'function') {
    listeners.add(callback);
  }
  return () => listeners.delete(callback);
}

export function saveConsent({ storage = false, audio = false }) {
  const next = {
    decided: true,
    storage: Boolean(storage),
    audio: Boolean(audio),
    updatedAt: new Date().toISOString()
  };
  memoryConsent = next;

  try {
    // Le choix lui-même est toujours mémorisé (traceur strictement nécessaire, exempté de consentement) :
    // sinon un refus ferait réapparaître le bandeau à chaque visite.
    if (!next.storage) purgeAllLocalData(false, ['audio']);
    if (!next.audio) window.localStorage.removeItem(`${MANAGED_PREFIX}audio_enabled`);
    window.localStorage.setItem(CONSENT_KEY, JSON.stringify(next));
  } catch {
    // Stockage indisponible
  }

  notify();
  return getConsent();
}

export function writeConsentedItem(category, key, value) {
  if (!hasConsentFor(category)) return false;
  const fullKey = key.startsWith(MANAGED_PREFIX) ? key : `${MANAGED_PREFIX}${key}`;
  try {
    const serialized = typeof value === 'string' ? value : JSON.stringify(sanitizePlainObject(value));
    window.localStorage.setItem(fullKey, serialized);
    return true;
  } catch {
    return false;
  }
}

export function readConsentedItem(category, key, fallback = null) {
  if (!hasConsentFor(category)) return fallback;
  const fullKey = key.startsWith(MANAGED_PREFIX) ? key : `${MANAGED_PREFIX}${key}`;
  try {
    const raw = window.localStorage.getItem(fullKey);
    if (raw === null) return fallback;
    return safeJsonParse(raw, raw);
  } catch {
    return fallback;
  }
}

export function exportPersonalDataArt20() {
  const exportedEntries = Object.create(null);
  try {
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith(MANAGED_PREFIX)) {
        const raw = window.localStorage.getItem(k);
        exportedEntries[k] = safeJsonParse(raw, raw);
      }
    }
  } catch {
    // Lecture impossible
  }

  const payload = {
    article: 'RGPD Article 20 - Droit à la portabilité des données',
    controller: 'Orbital Project (site personnel)',
    note: 'Ce fichier contient les données mémorisées par ce navigateur. Les projets publiés sont stockés dans la base Supabase du site.',
    exportedAt: new Date().toISOString(),
    consentState: getConsent(),
    localStorageEntries: exportedEntries
  };

  return JSON.stringify(payload, null, 2);
}

export function erasePersonalDataArt17() {
  purgeAllLocalData(true);
  notify();
  return getConsent();
}

// Clés conservées tant que l'utilisateur ne demande pas l'effacement complet.
const KEEP_KEYS = { consent: CONSENT_KEY, theme: 'orbital_theme_v3', audio: 'orbital_audio_enabled', lang: 'orbital_lang' };

function purgeAllLocalData(resetMemory, alsoKeep = []) {
  try {
    const keep = resetMemory ? new Set() : new Set([KEEP_KEYS.consent, KEEP_KEYS.theme, KEEP_KEYS.lang, ...alsoKeep.map((c) => KEEP_KEYS[c])]);
    const keysToRemove = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith(MANAGED_PREFIX) && !keep.has(k)) {
        keysToRemove.push(k);
      }
    }
    for (const k of keysToRemove) {
      window.localStorage.removeItem(k);
    }
  } catch {
    // Suppression impossible
  }

  if (resetMemory) {
    memoryConsent = {
      decided: false,
      storage: false,
      audio: false,
      updatedAt: null
    };
  }
}