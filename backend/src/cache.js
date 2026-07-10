// Tiny in-memory TTL cache. This is the single seam to swap for Redis in production:
// replace get/set/delByPrefix with Redis calls and the rest of the app stays the same.

const store = new Map(); // key -> { value, expiresAt }

export function get(key) {
  const hit = store.get(key);
  if (!hit) return undefined;
  if (hit.expiresAt !== 0 && hit.expiresAt < Date.now()) {
    store.delete(key);
    return undefined;
  }
  return hit.value;
}

export function set(key, value, ttlSeconds = 60) {
  store.set(key, {
    value,
    expiresAt: ttlSeconds > 0 ? Date.now() + ttlSeconds * 1000 : 0,
  });
}

// Invalidate everything for a tenant after writes, e.g. delByPrefix(`t:${storeId}:`)
export function delByPrefix(prefix) {
  for (const key of store.keys()) {
    if (key.startsWith(prefix)) store.delete(key);
  }
}

// Wrap an async loader with caching.
export async function cached(key, ttlSeconds, loader) {
  const existing = get(key);
  if (existing !== undefined) return existing;
  const value = await loader();
  set(key, value, ttlSeconds);
  return value;
}
