/** Saved data. Every game on the site shares one storage, so keys carry the game's name. */
const key = (name: string) => `GAME_ID.${name}`;

export function load<T>(name: string, fallback: T): T {
  try { const text = localStorage.getItem(key(name)); return text ? (JSON.parse(text) as T) : fallback; } catch { return fallback; }
}

export function save(name: string, value: unknown) {
  try { localStorage.setItem(key(name), JSON.stringify(value)); } catch { /* private window or full disk: play on without saving */ }
}
