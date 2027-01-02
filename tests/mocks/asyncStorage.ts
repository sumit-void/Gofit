/** In-memory storage with the limit that matters on a phone: Android can't read back a row over 2 MB. */
export const ROW_LIMIT = 2 * 1024 * 1024;

// Kept outside the module, so it survives "reopening the app" the way a phone's storage does.
const shared = globalThis as unknown as { __disk?: Map<string, string>; __stats?: { writes: string[]; bytes: number; failWrites: boolean } };
export const disk = (shared.__disk ??= new Map<string, string>());
export const stats = (shared.__stats ??= { writes: [], bytes: 0, failWrites: false });

const read = (key: string) => {
  const value = disk.get(key) ?? null;
  if (value && Buffer.byteLength(value) > ROW_LIMIT) throw new Error('SQLiteBlobTooBigException');
  return value;
};
const write = (key: string, value: string) => {
  stats.writes.push(key);
  stats.bytes += value.length;
  disk.set(key, value);
};

export default {
  getItem: async (key: string) => read(key),
  setItem: async (key: string, value: string) => { if (stats.failWrites) throw new Error('disk full'); write(key, value); },
  removeItem: async (key: string) => { disk.delete(key); },
  getMany: async (keys: string[]) => Object.fromEntries(keys.map((k) => [k, read(k)])),
  // One transaction on the phone: everything is written, or nothing.
  setMany: async (entries: Record<string, string>) => { if (stats.failWrites) throw new Error('disk full'); Object.entries(entries).forEach(([k, v]) => write(k, v)); },
  removeMany: async (keys: string[]) => { keys.forEach((k) => disk.delete(k)); },
  getAllKeys: async () => [...disk.keys()],
  clear: async () => { disk.clear(); },
};
