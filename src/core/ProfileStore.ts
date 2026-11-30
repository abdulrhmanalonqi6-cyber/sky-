export interface Envelope<T> {
  version: number;
  updatedAt: number;
  data: T;
}

export interface ProfileStore<T> {
  load(): Promise<Envelope<T> | null>;
  save(data: T): Promise<void>;
}

/** Local implementation. A CloudProfileStore will implement the same interface later. */
export class LocalProfileStore<T> implements ProfileStore<T> {
  constructor(private key: string, private version = 1) {}

  async load(): Promise<Envelope<T> | null> {
    try {
      const raw = localStorage.getItem(this.key);
      if (!raw) return null;
      const p = JSON.parse(raw);
      if (p && typeof p.version === 'number' && 'data' in p) return p as Envelope<T>;
      return { version: 0, updatedAt: 0, data: p as T }; // legacy unversioned save
    } catch {
      return null;
    }
  }

  async save(data: T): Promise<void> {
    try {
      localStorage.setItem(
        this.key,
        JSON.stringify({ version: this.version, updatedAt: Date.now(), data })
      );
    } catch {
      /* storage full or blocked */
    }
  }
}
