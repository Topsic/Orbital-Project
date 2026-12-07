// atelier-orbital/js/core/security.js
const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export function createEl(tag, options = {}) {
  const el = document.createElement(tag);
  if (options.className) {
    el.className = options.className;
  }
  if (options.text !== undefined && options.text !== null) {
    el.textContent = String(options.text);
  }
  if (options.attrs && typeof options.attrs === 'object') {
    for (const [key, value] of Object.entries(options.attrs)) {
      if (value === undefined || value === null || value === false) continue;
      if (key.toLowerCase().startsWith('on')) continue;
      el.setAttribute(key, value === true ? '' : String(value));
    }
  }
  if (options.dataset && typeof options.dataset === 'object') {
    for (const [key, value] of Object.entries(options.dataset)) {
      if (value !== undefined && value !== null) {
        el.dataset[key] = String(value);
      }
    }
  }
  if (Array.isArray(options.children)) {
    for (const child of options.children) {
      if (!child) continue;
      if (typeof child === 'string' || typeof child === 'number') {
        el.appendChild(document.createTextNode(String(child)));
      } else if (child instanceof Node) {
        el.appendChild(child);
      }
    }
  }
  return el;
}

export function clearElement(el) {
  if (!el) return;
  while (el.firstChild) {
    el.removeChild(el.firstChild);
  }
}

export function isValidHttpsUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || rawUrl.trim().length === 0) {
    return false;
  }
  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === 'https:' && parsed.hostname.length > 0;
  } catch {
    return false;
  }
}

export function sanitizePlainObject(value) {
  if (Array.isArray(value)) {
    return value.map(sanitizePlainObject);
  }
  if (value !== null && typeof value === 'object') {
    const clean = Object.create(null);
    for (const key of Object.keys(value)) {
      if (DANGEROUS_KEYS.has(key)) continue;
      clean[key] = sanitizePlainObject(value[key]);
    }
    return clean;
  }
  return value;
}

export function safeJsonParse(rawText, fallback = null) {
  if (typeof rawText !== 'string' || rawText.trim() === '') {
    return fallback;
  }
  try {
    const parsed = JSON.parse(rawText, (key, val) => {
      if (DANGEROUS_KEYS.has(key)) return undefined;
      return val;
    });
    return sanitizePlainObject(parsed);
  } catch {
    return fallback;
  }
}