# Sub Guessr: handover (frontend phase)

Written 2026-12-08 at the end of the backend phase, so a fresh session can build
the frontend without re-reading backend history. **Read this, `AGENTS.md`, and
`src/shared/api.ts` first.** You should not need to open backend code beyond that.

---

## 1. The game

A Reddit Devvit Web app. A post shows a subreddit **name + description**; the
player guesses **Real** (it exists) or **Fake** (it doesn't). The server checks
the answer live against Reddit and reveals the truth. 10 rounds per game, score
out of 10. The player never types a subreddit name.

- Repo: `/Users/deveshnair/Vibecoding/reddit-app/sub-guessr69`
- Dev subreddit: `r/sub_guessr69_dev`
- Stack: React 19 + Tailwind 4 + Vite (client), Hono on Devvit (server), zod,
  Vitest. Node >= 24.

## 2. Working rules (from the project owner, non-negotiable)

1. **Tests first.** Write the tests for a chunk, commit them on their own
   (`test: ...`), confirm they fail for the right reason, then write the code.
2. **Locked tests.** Once a test file is committed, never edit it to make code
   pass. If a test seems wrong, stop and ask the owner. Amending a locked test
   needs explicit approval and its own clearly labelled commit (precedent:
   `cafedc6`). New behaviour = new test file or new tests, never rewritten ones.
3. **Small chunks, small commits.** One concern per commit, short imperative
   messages (`test: ...`, `feat: ...`, `fix: ...`, `chore: ...`, `refactor: ...`,
   `docs: ...`). End every commit message with:
   `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`
4. **Branches.** Cut each chunk from `develop` as `feat/…`, `test/…`, `chore/…`,
   `fix/…`. At the end of each chunk, stop, summarise (commits, test count,
   types/lint/build status, locked tests untouched) and **ask before merging**.
   Merge with `git merge --no-ff` into `develop`, then delete the branch.
5. **`main` is releases only.** `develop` → `main` only when the owner says so,
   tagged (`v0.1.0` exists). Never merge or push on your own. No git remote.
6. **Quality bar:** `npm test`, `npm run test:types`, `npm run lint` all clean and
   the build passing before asking to merge. Follow `AGENTS.md`: type aliases,
   named exports, **no type casts** (`as`), no `@devvit/public-api`.

## 3. Status

| Stage | What                                                           | State    |
| ----- | -------------------------------------------------------------- | -------- |
| 0     | Scaffold, Vitest + zod, `createApp()` split, demo removed      | done     |
| 1     | Shared API types, question pool (30 entries)                   | done     |
| 2     | Live existence check, rate limiter, game state                 | done     |
| 3     | `/api` routes, validation, errors, post-create menu            | done     |
| 4     | Live playtest; fixes for markdown reveals and banned subs      | done     |
| —     | **`v0.1.0` released to `main`** (backend only, placeholder UI) | done     |
| **5** | **Frontend**                                                   | **next** |
| 6     | Security audit (`/security-review` + checklist)                | todo     |
| 7     | Ship (`devvit upload` / `publish`), only if the owner asks     | todo     |

209 tests pass on `develop`. Branches: `main`, `develop`, and
`debug/playtest-probe` (throwaway, **never merge**, see §8).

## 4. Commands and gotchas

- `npm test` (Vitest), `npm run test:types` (`tsc --build`), `npm run lint`.
- `npm run dev` = `devvit playtest`: builds in watch mode and uploads to
  `r/sub_guessr69_dev`. The owner often has it running.
- **Vite allows one build per project.** While the playtest watcher runs,
  `npm run build` fails with "Found another Vite build process". Don't kill the
  watcher; build a detached copy instead:
  ```sh
  REPO=/Users/deveshnair/Vibecoding/reddit-app/sub-guessr69
  W=<your scratchpad dir>/build-check
  git -C "$REPO" worktree add -q --detach "$W" HEAD
  (cd "$W" && ln -s "$REPO/node_modules" node_modules && npm run build)
  git -C "$REPO" worktree remove --force "$W"
  ```
- The playtest uploads **whatever is checked out**, so switching branches changes
  what the owner sees on Reddit.
- Vitest config is `vitest.config.ts` (environment `node`). For client tests use
  jsdom, either per file (`// @vitest-environment jsdom`) or a Vitest project
  for `src/client/**`.
- `restoreMocks: true` doesn't reset `vi.fn()` implementations: call
  `mockReset()` in `beforeEach`.
- TS is strict with `exactOptionalPropertyTypes` and `noUncheckedIndexedAccess`.
  E.g. `fetch(url, { body: maybeUndefined })` fails; build `RequestInit`
  conditionally.

## 5. Backend contract (all the frontend needs)

Types live in `src/shared/api.ts` (import from the client as
`../shared/api` or similar). Abridged:

```ts
type QuestionView = { id: string; name: string; description: string };
type GameView = {
  status: 'playing' | 'finished';
  round: number; // 1-based current round; = totalRounds when finished
  totalRounds: number; // 10
  score: number;
  question: QuestionView | null; // null when finished
};
type GuessRequest = { questionId: string; exists: boolean };
type SubredditReveal = {
  name: string;
  description: string;
  subscribers: number;
  banned?: true; // present only for banned subs
};
type GuessResult = {
  correct: boolean;
  exists: boolean;
  reveal: SubredditReveal | null; // null if the sub doesn't exist, OR is NSFW/quarantined
  game: GameView; // state after the guess (next question or finished)
};
type ApiError = { status: 'error'; code: ApiErrorCode; message: string };
```

| Endpoint                              | Success           | Notes                                                            |
| ------------------------------------- | ----------------- | ---------------------------------------------------------------- |
| `GET /api/state`                      | 200 `GameView`    | Auto-starts a game if none exists. Same question until answered. |
| `POST /api/guess` body `GuessRequest` | 200 `GuessResult` | Strict body: extra fields → 400.                                 |
| `POST /api/new-game` (no body)        | 200 `GameView`    | Replaces the current game.                                       |

Errors are always `ApiError` JSON:

| Status    | `code`         | When / what the UI should do                                          |
| --------- | -------------- | --------------------------------------------------------------------- |
| 401       | `unauthorized` | Logged out → "Log in to play".                                        |
| 400 / 413 | `bad_request`  | Client bug; show a generic error.                                     |
| 404       | `not_found`    | Guess with no game → refetch `/api/state`.                            |
| 409       | `conflict`     | Stale/double guess → refetch `/api/state` and continue.               |
| 429       | `rate_limited` | `Retry-After` header (seconds) → "Slow down" and retry later.         |
| 503       | `unavailable`  | Reddit down; **round is kept** → offer "Try again" on the same guess. |
| 500       | `internal`     | Generic error.                                                        |

Reveal states the UI must handle:

- `exists: false` → "r/X doesn't exist".
- `exists: true`, `reveal` with data → name, member count, plain-text description
  (already cleaned server-side, ≤ 300 chars; render as **text only**, never HTML).
- `exists: true`, `reveal.banned === true` → "r/X exists, but it's banned".
- `exists: true`, `reveal: null` → NSFW/quarantined: "r/X exists (details hidden)".

Never send subreddit names to the server, and never use `dangerouslySetInnerHTML`.

## 6. Client constraints (from `AGENTS.md` and the template)

- Entrypoints: `src/client/splash.html` → `splash.tsx` (inline feed view, keep it
  light) and `game.html` → `game.tsx` (expanded view, opened from the splash via
  `requestExpandedMode(e.nativeEvent, 'game')`).
- `game.tsx` and `splash.tsx` call `createRoot(...)` at import time. **Move the
  components into their own modules** (e.g. `App.tsx`, `Splash.tsx`) so tests can
  import them without bootstrapping.
- Use `navigateTo` / `showToast` / `showForm` from `@devvit/web/client` instead of
  `window.location` / `alert`. No inline `<script>` tags.
- Assets go in `public/` (served at `/`). `snoo.png` exists. Images can be
  imported thanks to `src/client/module.d.ts`.
- External fonts or CDNs may be blocked inside Reddit's webview. Prefer bundled
  fonts (e.g. an `@fontsource/*` package, **ask the owner before adding deps**) or
  a system font stack at heavy weight.

## 7. Design brief

References (owner-supplied): `docs/design-refs/ref-bold-playful.png` and
`docs/design-refs/ref-clean-quiz.png`. Blend them: the **personality and palette
of the bold/playful ref**, with the **clear structure of the clean quiz ref**.

Palette (approximate, from the refs):

- Lavender `#C9B6F2` (main screen background), deep ink `#14121A` (text,
  outlines, dark pills), lime `#E6F35A` (primary action, progress fill), pink
  `#F8C8E2` (secondary cards / "Fake"), white `#FFFFFF` (cards), indigo `#2A0FA0`
  plus magenta `#D63AAF` as accents (from the clean ref: current-question number,
  strong CTA).
- Chunky, heavy, rounded display type for headings and the subreddit name
  ("Q. 3", "Real or Fake?"); a clean sans for body text.
- Large radii (cards ~24px, buttons fully pill-shaped), 2px ink outlines on
  secondary pills, a subtle grid/line-art background, playful line-art doodles
  (question marks, stars) as decoration.

Screen mapping:

- **Splash (feed):** lavender background, chunky "Real or Fake?" title, one-line
  pitch ("Can you tell which subreddits actually exist?"), lime **Play Now** pill.
  Optionally show "Round 4/10 · Score 3" if a game is in progress.
- **Question:** header "Q. 3" (chunky) with "3/10" and a lime progress bar on a
  pale track; score pill top-right. Big white/pink rounded card with
  **r/SubName** in display type and the description below. Two big pill buttons:
  **Real** (lime, filled) and **Fake** (pink or white with an ink outline). No
  timer, no "Previous" (answers are final). Disable both while a guess is pending.
- **Reveal:** same card. Show ✅ "Correct!" / ❌ "Nope!", then the reveal state
  from §5 (member count formatted, e.g. "1.5M members"). Full-width lime **Next**
  pill (or **See results** after round 10).
- **End:** circular badge with stars/confetti line art, "Your Score", big
  "7/10", a tier message (e.g. 9–10 "Subreddit sommelier", 6–8 "Seasoned
  redditor", 4–5 "Lurker energy", 0–3 "Touch grass"), and a full-width **Play
  again** button (calls `/api/new-game`).
- **Out of scope for now:** bottom nav, leaderboards, avatars, timers,
  categories. Possible later features.
- Mobile-first (most Reddit traffic is mobile), but it must also look right in
  the desktop expanded view. Support dark mode or deliberately force the light
  palette; make that call explicitly.

Defaults the owner was offered and didn't change: buttons labelled
**Real / Fake**, keep Snoo as the only stock asset, no sharing/leaderboards.

## 8. Stage 5 plan (frontend, tests first)

Each line is one branch from `develop`, ending with a merge approval request.

0. `chore/client-test-tooling`: dev deps `jsdom`, `@testing-library/react`,
   `@testing-library/user-event`, `@testing-library/jest-dom` (confirm with the
   owner before installing; they asked for "tests first", which needs these).
   jsdom environment for `src/client/**`, setup file for jest-dom, one smoke test.
1. `refactor/client-entrypoints`: move `App`/`Splash` out of the bootstrapping
   files (test first that they render without calling `createRoot`).
2. `feat/client-api`: typed fetch wrapper (`getState`, `submitGuess`, `newGame`)
   returning a discriminated result `{ ok: true, data } | { ok: false, error,
status, retryAfter? }`. Tests: success paths, every error code above, malformed
   JSON → `internal`, network failure, `Retry-After` parsing, guess body is exactly
   `{ questionId, exists }`.
3. `feat/use-game`: `useGame` hook / reducer with states `loading → question →
submitting → revealed → … → finished`, plus `error`. Tests: double-click sends
   one request, 409 → refetch, 503 → retry same guess, 429 → message, Next
   advances, Play again resets.
4. `feat/game-ui`: components (`ProgressHeader`, `QuestionCard`, `GuessButtons`,
   `RevealPanel`, `EndScreen`, `ErrorBanner`). Tests: answer never shown before
   guessing, buttons disabled while pending, all four reveal states, member count
   formatting, tier messages, accessible names/roles, and an XSS test (a
   description containing `<img src=x onerror=alert(1)>` renders as literal text).
5. `feat/splash`: feed view with Play Now → `requestExpandedMode`.
6. `style/visual-pass`: apply the design brief (no logic changes), then playtest
   on phone and desktop with the owner.

Then Stage 6 (security audit), then ask the owner about release `v1.0.0`.

## 9. Open items

- **Verify on the next playtest:** banned-sub detection assumes Reddit returns
  _no_ `name/type/title/description/subscribersCount` for banned subs. The probe
  confirmed no name/type/subscribers/description but didn't record `title`.
  `debug/playtest-probe` has a probe endpoint and UI (`/api/debug-probe`); it's
  based on pre-fix code, so rebase or cherry-pick carefully if you reuse it, and
  delete the branch when done.
- Stage 6 checklist additions: confirm Devvit only lets the platform call
  `/internal/*` (menu/trigger endpoints aren't user-authenticated in our code);
  `npm audit`; the `.github/workflows/ci.yaml` permissions; no PII in logs.
- Rate limits: 30 guesses/min and 10 new games/min per user
  (`src/server/core/ratelimit.ts`).
- Question pool: `src/server/core/questions.ts`. All 15 "real" and 15 "fake"
  entries were verified against live Reddit on 2026-12-08. Ids are random hex;
  keep it that way (tests enforce it).
