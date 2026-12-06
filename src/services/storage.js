import { buildSeed } from '../data/seed.js';

const DB_KEY = 'econplay.db.v1';
const SESSION_KEY = 'econplay.session.v1';
const DB_VERSION = 1;

const clone = (value) => JSON.parse(JSON.stringify(value));

export function getDB() {
  let raw = null;
  try {
    raw = localStorage.getItem(DB_KEY);
  } catch {
    raw = null;
  }
  if (!raw) {
    const seed = buildSeed();
    saveDB(seed);
    return seed;
  }
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.version !== DB_VERSION) {
      const seed = buildSeed();
      saveDB(seed);
      return seed;
    }
    return parsed;
  } catch {
    const seed = buildSeed();
    saveDB(seed);
    return seed;
  }
}

export function saveDB(db) {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
  } catch {
    /* Bỏ qua nếu trình duyệt chặn localStorage (chế độ riêng tư). */
  }
}

export function resetDB() {
  const seed = buildSeed();
  saveDB(seed);
  return clone(seed);
}

export function hasStoredDB() {
  try {
    return Boolean(localStorage.getItem(DB_KEY));
  } catch {
    return false;
  }
}

export function getSessionUserId() {
  try {
    return localStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
}

export function setSessionUserId(userId) {
  try {
    localStorage.setItem(SESSION_KEY, userId);
  } catch {
    /* ignore */
  }
}

export function clearSession() {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    /* ignore */
  }
}

export { clone };
