import { describe, expect, it } from 'vitest';
import { findQuestion, QUESTION_POOL, toQuestionView } from './questions';

// Reddit names: 3-21 chars, letters/digits/underscores, no leading underscore.
const SUBREDDIT_NAME = /^[A-Za-z0-9][A-Za-z0-9_]{2,20}$/;
const QUESTION_ID = /^[a-z0-9-]{1,40}$/;

describe('QUESTION_POOL', () => {
  it('has at least 30 entries', () => {
    expect(QUESTION_POOL.length).toBeGreaterThanOrEqual(30);
  });

  it('has at least 10 real and 10 fake entries', () => {
    const real = QUESTION_POOL.filter((q) => q.kind === 'real');
    const fake = QUESTION_POOL.filter((q) => q.kind === 'fake');

    expect(real.length).toBeGreaterThanOrEqual(10);
    expect(fake.length).toBeGreaterThanOrEqual(10);
  });

  it('uses unique ids', () => {
    const ids = QUESTION_POOL.map((q) => q.id);

    expect(new Set(ids).size).toBe(ids.length);
  });

  it('uses unique names, ignoring case', () => {
    const names = QUESTION_POOL.map((q) => q.name.toLowerCase());

    expect(new Set(names).size).toBe(names.length);
  });

  it.each(QUESTION_POOL.map((q) => [q.id, q] as const))(
    '%s is well formed',
    (_id, q) => {
      expect(q.id).toMatch(QUESTION_ID);
      expect(q.name).toMatch(SUBREDDIT_NAME);
      expect(q.description).toBe(q.description.trim());
      expect(q.description.length).toBeGreaterThan(0);
      expect(q.description.length).toBeLessThanOrEqual(200);
    }
  );

  it.each(QUESTION_POOL.map((q) => [q.id, q] as const))(
    '%s has an id that does not leak the answer',
    (_id, q) => {
      expect(q.id).not.toMatch(/real|fake/);
      expect(q.id).not.toContain(q.name.toLowerCase());
    }
  );
});

describe('findQuestion', () => {
  it('finds every pool entry by id', () => {
    for (const q of QUESTION_POOL) {
      expect(findQuestion(q.id)).toEqual(q);
    }
  });

  it.each(['', 'nope', 'q-999', '__proto__', 'constructor', 'toString'])(
    'returns undefined for %j',
    (id) => {
      expect(findQuestion(id)).toBeUndefined();
    }
  );
});

describe('toQuestionView', () => {
  it('exposes only id, name and description', () => {
    const q = QUESTION_POOL[0];
    if (!q) throw new Error('empty pool');

    expect(toQuestionView(q)).toStrictEqual({
      id: q.id,
      name: q.name,
      description: q.description,
    });
  });
});
