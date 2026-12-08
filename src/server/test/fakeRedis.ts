type Entry = { value: string; expiresAt: number | null };

/**
 * Minimal in-memory stand-in for the Devvit redis client, for tests.
 * Time is controlled with `advance()`; expired keys behave as missing.
 */
export const createFakeRedis = () => {
  const store = new Map<string, Entry>();
  let now = 0;

  const read = (key: string): Entry | undefined => {
    const entry = store.get(key);
    if (entry && entry.expiresAt !== null && entry.expiresAt <= now) {
      store.delete(key);
      return undefined;
    }
    return entry;
  };

  return {
    now: () => now,
    advance: (ms: number) => {
      now += ms;
    },
    keys: () => [...store.keys()].filter((key) => read(key) !== undefined),

    async get(key: string): Promise<string | undefined> {
      return read(key)?.value;
    },
    async set(
      key: string,
      value: string,
      options?: { nx?: boolean; expiration?: Date }
    ): Promise<string> {
      if (options?.nx && read(key)) return '';
      store.set(key, {
        value,
        expiresAt: options?.expiration ? options.expiration.getTime() : null,
      });
      return 'OK';
    },
    async del(...keys: string[]): Promise<void> {
      for (const key of keys) store.delete(key);
    },
    async exists(...keys: string[]): Promise<number> {
      return keys.filter((key) => read(key) !== undefined).length;
    },
    async incrBy(key: string, value: number): Promise<number> {
      const entry = read(key);
      const next = Number(entry?.value ?? '0') + value;
      if (!Number.isInteger(next)) throw new Error('value is not an integer');
      store.set(key, {
        value: String(next),
        expiresAt: entry?.expiresAt ?? null,
      });
      return next;
    },
    async expire(key: string, seconds: number): Promise<void> {
      const entry = read(key);
      if (entry) entry.expiresAt = now + seconds * 1000;
    },
    async expireTime(key: string): Promise<number> {
      const entry = read(key);
      if (!entry) return -2;
      return entry.expiresAt === null ? -1 : Math.floor(entry.expiresAt / 1000);
    },
  };
};

export type FakeRedis = ReturnType<typeof createFakeRedis>;
