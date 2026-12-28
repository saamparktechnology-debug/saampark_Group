const isBrowser = () => typeof window !== "undefined";

export const storageService = {
  get<T = string>(key: string): T | null {
    if (!isBrowser()) return null;
    window.localStorage.removeItem(key);
    try {
      const raw = window.sessionStorage.getItem(key);
      if (raw === null) return null;
      return JSON.parse(raw) as T;
    } catch {
      return window.sessionStorage.getItem(key) as unknown as T;
    }
  },
  set(key: string, value: unknown): void {
    if (!isBrowser()) return;
    window.localStorage.removeItem(key);
    window.sessionStorage.setItem(key, typeof value === "string" ? value : JSON.stringify(value));
  },
  remove(key: string): void {
    if (!isBrowser()) return;
    window.sessionStorage.removeItem(key);
    window.localStorage.removeItem(key);
  },
  getRaw(key: string): string | null {
    if (!isBrowser()) return null;
    window.localStorage.removeItem(key);
    return window.sessionStorage.getItem(key);
  },
};
