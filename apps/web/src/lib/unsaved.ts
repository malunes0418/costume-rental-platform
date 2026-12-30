/**
 * Half-filled forms, kept while someone looks at another page of the site. They last until the tab
 * is closed or reloaded, and `beforeunload` warns about that.
 */
const kept = new Map<string, unknown>();

export const keptWork = {
  get: <T>(key: string) => kept.get(key) as T | undefined,
  keep: (key: string, work: unknown) => void kept.set(key, work),
  drop: (key: string) => void kept.delete(key)
};
