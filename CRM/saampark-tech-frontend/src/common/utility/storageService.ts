const isBrowser = () => typeof window !== "undefined";

const SESSION_ONLY_KEYS = new Set([
  "saampark_tenant_token",
  "saampark_tenant_user",
  "saampark_tenant_role",
  "saampark_tenant_company",
  "saampark_tenant_perms",
  "saampark_active_branch",
  "saampark_active_sub_branch",
]);

function pickStore(key: string): Storage {
  return SESSION_ONLY_KEYS.has(key) ? window.sessionStorage : window.localStorage;
}

function get<T = string>(key: string): T | null;
function get<T>(key: string, fallback: T): T;
function get<T = string>(key: string, fallback?: T): T | null {
  if (!isBrowser()) return fallback !== undefined ? fallback : null;
  const store = pickStore(key);
  if (SESSION_ONLY_KEYS.has(key)) {
    window.localStorage.removeItem(key);
  }
  try {
    const raw = store.getItem(key);
    if (raw === null) return fallback !== undefined ? fallback : null;
    return JSON.parse(raw) as T;
  } catch {
    const raw = store.getItem(key);
    if (raw === null) return fallback !== undefined ? fallback : null;
    return raw as unknown as T;
  }
}

export const storageService = {
  get,
  set(key: string, value: unknown): void {
    if (!isBrowser()) return;
    const store = pickStore(key);
    if (SESSION_ONLY_KEYS.has(key)) {
      window.localStorage.removeItem(key);
    }
    if (value === null || value === undefined) {
      store.removeItem(key);
      return;
    }
    store.setItem(key, typeof value === "string" ? value : JSON.stringify(value));
  },
  remove(key: string): void {
    if (!isBrowser()) return;
    window.sessionStorage.removeItem(key);
    window.localStorage.removeItem(key);
  },
  getRaw(key: string): string | null {
    if (!isBrowser()) return null;
    if (SESSION_ONLY_KEYS.has(key)) {
      window.localStorage.removeItem(key);
    }
    return pickStore(key).getItem(key);
  },
  setRaw(key: string, value: string): void {
    if (!isBrowser()) return;
    if (SESSION_ONLY_KEYS.has(key)) {
      window.localStorage.removeItem(key);
    }
    pickStore(key).setItem(key, value);
  },
};
