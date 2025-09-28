import { set, get, del, clear } from 'idb-keyval';

type Persistence = {
  setItem(key: string, value: string): Promise<void>;
  getItem(key: string): Promise<string | null>;
  removeItem(key: string): Promise<void>;
  clear(): Promise<void>;
  // File System Access API handles
  setHandle?(key: string, handle: any): Promise<void>;
  getHandle?(key: string): Promise<any | null>;
};

export const persistence: Persistence = {
  async setItem(key, value) {
    await set(key, value);
  },
  async getItem(key) {
    const v = await get<string | null>(key);
    return (v as any) ?? null;
  },
  async removeItem(key) {
    await del(key);
  },
  async clear() {
    await clear();
  },
  async setHandle(key, handle) {
    await set(`handle:${key}`, handle);
  },
  async getHandle(key) {
    const h = await get<any>(`handle:${key}`);
    return h ?? null;
  }
};