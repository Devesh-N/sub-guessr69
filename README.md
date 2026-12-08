# Sub Guessr: Real or Fake?

Reddit has subreddits for bread stapled to trees, birds with arms, and cats standing up. Some names on Reddit are too weird to be real, and some are made up. Can you tell which?

## How to play

1. Open a **Sub Guessr** post and tap **Play Now**.
2. You'll see a subreddit name, like **r/SomeName**, and a one-line description.
3. Tap **Real** if you think it exists, or **Fake** if you think it doesn't.
4. Your answer is checked **live against Reddit**, and the reveal shows the real subreddit's member count and description (or that it doesn't exist).
5. After **10 rounds** you get your score and a title, from _Touch grass_ up to _Subreddit sommelier_. Tap **Play again** for a new set.

## For moderators

- Installing the app creates a first game post automatically.
- To post another game, use the subreddit menu: **Create a Sub Guessr post** (moderators only).

## Fair play and safety

- Answers come straight from Reddit at the moment you guess, so there's no answer key to peek at.
- NSFW and quarantined subreddits are never revealed, and banned ones are labelled as banned.
- Subreddit text is always shown as plain text.
- Each player gets a sensible number of guesses per minute, so nobody can flood the game.

## Built with

Devvit Web, React, Tailwind CSS, Vite, Hono, Redis, TypeScript, zod and Vitest.

## Development

```sh
npm install
npm run dev        # playtest on your dev subreddit
npm test           # unit tests
npm run test:types # type check
npm run lint
npm run deploy     # upload a new version (does not publish)
```
