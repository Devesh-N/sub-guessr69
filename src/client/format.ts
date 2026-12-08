const compact = new Intl.NumberFormat('en', {
  notation: 'compact',
  maximumFractionDigits: 1,
});

/** "1 member", "999 members", "1.5K members", "1.5M members". */
export const formatMembers = (count: number): string =>
  count === 1 ? '1 member' : `${compact.format(count)} members`;

/** The end-screen message for a score out of 10. */
export const tierFor = (score: number): string => {
  if (score >= 9) return 'Subreddit sommelier';
  if (score >= 6) return 'Seasoned redditor';
  if (score >= 4) return 'Lurker energy';
  return 'Touch grass';
};
