import { importState } from './importExport';
import type { AppState } from './state';

/**
 * Warstwa danych (DECYZJE.md D-04). Interfejs pozwala podmienić localStorage na backend (np. Supabase)
 * bez zmian w logice domenowej i komponentach.
 */
export interface StateRepository {
  load(): { state: AppState | null; error?: string };
  save(state: AppState): { ok: true } | { ok: false; error: string };
  clear(): void;
}

export const STORAGE_KEY = 'grafik-hybrydowy:v1';

export const REPO_ERR = {
  full: 'Nie udało się zapisać danych w przeglądarce (brak miejsca lub zapis zablokowany). Zmiany działają do zamknięcia karty. Zrób kopię JSON w zakładce „Dane i eksport”, a potem wyczyść stare dane przeglądarki.',
  blocked: 'Przeglądarka blokuje zapis danych (np. tryb prywatny lub ustawienia). Zmiany działają do zamknięcia karty. Regularnie rób kopię JSON w zakładce „Dane i eksport”.',
  corrupted: 'Zapisane dane były uszkodzone, więc aplikacja zaczyna od stanu początkowego. Jeśli masz kopię JSON, wczytaj ją w zakładce „Dane i eksport”.',
};

export class LocalStorageRepository implements StateRepository {
  constructor(private key = STORAGE_KEY) {}

  load() {
    let text: string | null;
    try {
      text = window.localStorage.getItem(this.key);
    } catch {
      return { state: null, error: REPO_ERR.blocked };
    }
    if (!text) return { state: null };
    const r = importState(text);
    return r.ok ? { state: r.state } : { state: null, error: REPO_ERR.corrupted };
  }

  save(state: AppState) {
    try {
      window.localStorage.setItem(this.key, JSON.stringify(state));
      return { ok: true as const };
    } catch (e) {
      const quota = e instanceof DOMException && (e.name === 'QuotaExceededError' || e.code === 22);
      return { ok: false as const, error: quota ? REPO_ERR.full : REPO_ERR.blocked };
    }
  }

  clear() {
    try {
      window.localStorage.removeItem(this.key);
    } catch {
      /* zapis zablokowany – nic do usunięcia */
    }
  }
}

/** Repozytorium w pamięci (testy, tryb awaryjny). */
export class MemoryRepository implements StateRepository {
  private data: string | null = null;
  load() {
    if (!this.data) return { state: null };
    const r = importState(this.data);
    return r.ok ? { state: r.state } : { state: null, error: REPO_ERR.corrupted };
  }
  save(state: AppState) {
    this.data = JSON.stringify(state);
    return { ok: true as const };
  }
  clear() {
    this.data = null;
  }
}
