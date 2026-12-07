// atelier-orbital/js/core/crypto-vault.js
import { safeJsonParse, sanitizePlainObject } from './security.js';

const PBKDF2_ITERATIONS = 300000;
const SALT_BYTES = 16;
const IV_BYTES = 12;
const MAX_FREE_ATTEMPTS = 3;

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

let failedAttempts = 0;
let lockoutUntil = 0;

function bytesToBase64(bytes) {
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(b64) {
  const binary = atob(b64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function deriveAesKey(passphrase, saltBytes, usages) {
  const keyMaterial = await window.crypto.subtle.importKey(
    'raw',
    textEncoder.encode(passphrase),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );

  return window.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: saltBytes,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256'
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    usages
  );
}

export function getLockoutStatus() {
  const now = Date.now();
  const remainingMs = Math.max(0, lockoutUntil - now);
  return {
    lockedOut: remainingMs > 0,
    remainingSeconds: Math.ceil(remainingMs / 1000),
    failedAttempts
  };
}

export function resetLockoutCounter() {
  failedAttempts = 0;
  lockoutUntil = 0;
}

export async function encryptVaultPayload(plainData, passphrase) {
  if (typeof passphrase !== 'string' || passphrase.length < 4) {
    throw new Error('Clé de chiffrement trop courte.');
  }
  const salt = window.crypto.getRandomValues(new Uint8Array(SALT_BYTES));
  const iv = window.crypto.getRandomValues(new Uint8Array(IV_BYTES));
  const key = await deriveAesKey(passphrase, salt, ['encrypt']);

  const serialized = JSON.stringify(sanitizePlainObject(plainData));
  const cipherBuffer = await window.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    textEncoder.encode(serialized)
  );

  return {
    v: 1,
    kdf: 'PBKDF2-SHA256',
    iter: PBKDF2_ITERATIONS,
    alg: 'AES-GCM-256',
    salt: bytesToBase64(salt),
    iv: bytesToBase64(iv),
    ciphertext: bytesToBase64(new Uint8Array(cipherBuffer))
  };
}

export async function decryptVaultPayload(envelope, passphrase) {
  const status = getLockoutStatus();
  if (status.lockedOut) {
    throw new Error(`Accès suspendu pendant ${status.remainingSeconds} s après plusieurs échecs.`);
  }

  if (!envelope || typeof envelope !== 'object' || !envelope.salt || !envelope.iv || !envelope.ciphertext) {
    throw new Error('Enveloppe chiffrée invalide.');
  }

  try {
    const salt = base64ToBytes(envelope.salt);
    const iv = base64ToBytes(envelope.iv);
    const cipherBytes = base64ToBytes(envelope.ciphertext);
    const key = await deriveAesKey(passphrase, salt, ['decrypt']);

    const plainBuffer = await window.crypto.subtle.decrypt(
      { name: 'AES-GCM', iv },
      key,
      cipherBytes
    );

    resetLockoutCounter();
    const decoded = textDecoder.decode(plainBuffer);
    return safeJsonParse(decoded, null);
  } catch {
    failedAttempts += 1;
    if (failedAttempts >= MAX_FREE_ATTEMPTS) {
      const exponent = failedAttempts - MAX_FREE_ATTEMPTS;
      const delayMs = Math.min(300000, 5000 * Math.pow(2, exponent));
      lockoutUntil = Date.now() + delayMs;
    }
    const nextStatus = getLockoutStatus();
    if (nextStatus.lockedOut) {
      throw new Error(`Clé incorrecte. Verrouillage actif pendant ${nextStatus.remainingSeconds} s.`);
    }
    const left = MAX_FREE_ATTEMPTS - failedAttempts;
    throw new Error(`Clé incorrecte (${left} essai${left > 1 ? 's' : ''} avant temporisation).`);
  }
}

export async function rotateVaultPassphrase(envelope, oldPassphrase, newPassphrase) {
  if (typeof newPassphrase !== 'string' || newPassphrase.trim().length < 6) {
    throw new Error('La nouvelle clé doit contenir au moins 6 caractères.');
  }
  const decrypted = await decryptVaultPayload(envelope, oldPassphrase);
  return encryptVaultPayload(decrypted, newPassphrase.trim());
}