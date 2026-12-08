import { describe, expect, it } from 'vitest';
import { formatMembers, tierFor } from './format';

describe('formatMembers', () => {
  it.each<[number, string]>([
    [0, '0 members'],
    [1, '1 member'],
    [2, '2 members'],
    [999, '999 members'],
    [1000, '1K members'],
    [1500, '1.5K members'],
    [12345, '12.3K members'],
    [999999, '1M members'],
    [1500000, '1.5M members'],
    [52000000, '52M members'],
    [1200000000, '1.2B members'],
  ])('%i → %s', (count, text) => {
    expect(formatMembers(count)).toBe(text);
  });
});

describe('tierFor', () => {
  it.each<[number, string]>([
    [10, 'Subreddit sommelier'],
    [9, 'Subreddit sommelier'],
    [8, 'Seasoned redditor'],
    [6, 'Seasoned redditor'],
    [5, 'Lurker energy'],
    [4, 'Lurker energy'],
    [3, 'Touch grass'],
    [0, 'Touch grass'],
  ])('score %i → %s', (score, tier) => {
    expect(tierFor(score)).toBe(tier);
  });
});
