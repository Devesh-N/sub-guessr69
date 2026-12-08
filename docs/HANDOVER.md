# Sub Guessr: handover

First written 2026-12-08 at the end of the backend phase; **updated 2026-12-08 at
the end of Stage 5 (frontend)**. Task 3 (§9) was **dropped by the owner** on
2026-12-08. Next up: **Stage 6 (security audit, §10)**. Don't start it until the
owner says go. **Read this, `AGENTS.md`, and `src/shared/api.ts` first.**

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
   `fix/…`, `refactor/…`, `style/…`, `docs/…`. At the end of each chunk, stop, summarise (commits, test count,
   types/lint/build status, locked tests untouched) and **ask before merging**.
   Merge with `git merge --no-ff` into `develop`, then delete the branch.
5. **`main` is releases only.** `develop` → `main` only when the owner says so,
   tagged (`v0.1.0` exists). Never merge or push on your own. No git remote.
6. **Quality bar:** `npm test`, `npm run test:types`, `npm run lint` all clean and
   the build passing before asking to merge. Follow `AGENTS.md`: type aliases,
   named exports, **no type casts** (`as`), no `@devvit/public-api`. In
   `src/client`, lint enforces no `as` casts (`as const` is fine) and no `!`.
7. **Ask before installing any dependency**, and **explain in plain language**:
   the owner is a beginner and wants decisions explained, not just listed.

## 3. Status

| Stage | What                                                           | State    |
| ----- | -------------------------------------------------------------- | -------- |
| 0     | Scaffold, Vitest + zod, `createApp()` split, demo removed      | done     |
| 1     | Shared API types, question pool (30 entries)                   | done     |
| 2     | Live existence check, rate limiter, game state                 | done     |
| 3     | `/api` routes, validation, errors, post-create menu            | done     |
| 4     | Live playtest; fixes for markdown reveals and banned subs      | done     |
| —     | **`v0.1.0` released to `main`** (backend only, placeholder UI) | done     |
| 5     | Frontend: game screens, splash, visual pass (see §8)           | done     |
| T3    | Harder, bigger question pool (see §9)                          | dropped  |
| **6** | **Security audit (see §10)**                                   | **next** |
| 7     | Ship (`devvit upload` / `publish`), only if the owner asks     | todo     |

374 tests pass on `develop`. Branches: `main` (`v0.1.0`), `develop`, and
`debug/playtest-probe` (throwaway, **never merge**, see §11). Stage 5 is not
released: `main` still has the placeholder UI until the owner asks for a release.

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

## 8. Stage 5 (done): what was built

All merged into `develop` on 2026-12-08, each branch tests first.

| Branch                                         | Result                                                                                                                                                                                                                                 |
| ---------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `chore/client-test-tooling`                    | Vitest projects: `server` (node, `src/server` + `src/shared`) and `client` (jsdom, `src/client`, setup `src/client/test/setup.ts`). Dev deps: jsdom, Testing Library (react, dom, user-event, jest-dom).                               |
| `refactor/client-entrypoints`                  | Components in `App.tsx` and `SplashScreen.tsx` (not `Splash.tsx`: macOS is case-insensitive and it collides with `splash.tsx`).                                                                                                        |
| `fix/client-root-guard`                        | `getRootElement()` (`root.ts`) instead of `!`; client lint bans `!` and `as`.                                                                                                                                                          |
| `feat/client-api`                              | `src/client/api.ts`: `getState`, `submitGuess`, `newGame`, never throw, return `ApiResult<T>`. Responses validated with `zod/mini`. Network failure = `unavailable`, status 0.                                                         |
| `feat/use-game`                                | `src/client/useGame.ts`: `screen` (`loading`/`question`/`revealed`/`finished`/`failed`) + `error` + `guess`/`next`/`playAgain`/`retry`. Double taps send one request; 409/404 refetch; `retry` repeats the last failed action.         |
| `feat/game-ui`                                 | `src/client/components/*`, `format.ts` (member counts, tiers). XSS tests: Reddit text is always rendered as text.                                                                                                                      |
| `fix/long-sub-names` + `fix/measured-name-fit` | Names stay on one line: a safe CSS estimate (`fitName.ts`) is refined in the browser by measuring (`useFittedFontSize.ts`, `fitText.ts`, `measureText.ts`).                                                                            |
| `feat/splash`                                  | Lavender splash, "Real or Fake?", **Play Now**. No fetching in the feed (it would start a game for every viewer).                                                                                                                      |
| `style/visual-pass`                            | Design tokens in `src/client/index.css` (`@theme`), font `@fontsource-variable/bricolage-grotesque` (owner-approved), line art in `components/Doodles.tsx`, "You said Real/Fake", "Checking Reddit…". Light palette forced on purpose. |

Possible later UI ideas (not started): "Round 4/10 · Score 3" on the splash
(needs a read-only state endpoint so the feed never starts games), sharing,
leaderboards.

## 9. Task 3 (dropped): harder, bigger question pool

**Dropped by the owner on 2026-12-08** (not judged in the hackathon). The
30-entry pool stays. Kept below for reference only. What was tried: a balance
test file (on the deleted branch `test/harder-pool`, commit `020a08a`) and a
moderator menu item that checks candidate names live (deleted branch
`debug/pool-verify`, `e65e437`). Reddit answers 403 to plain requests from the
dev machine, so live checks must run inside a playtest.

Owner playtest feedback: "way too easy, not enough to impress". Owner chose
**"Hard + bigger pool"**. Only `src/server/core/questions.ts` (+ tests) changes.

Why it is easy today (all 30 entries):

1. **Casing tells.** Real names keep Reddit's messy casing (`Breadstapledtotrees`,
   `Catswithjobs`); every fake is neat PascalCase (`PigeonsWithReceipts`).
2. **Description tells.** Real descriptions are short and blunt; fakes are longer
   and polished ("confessions", "rated by the community").
3. **Famous reals, whimsical fakes.** Regular redditors know the real ones.
4. **Small pool.** 30 entries are easy to memorise.

Plan (tests first, ask before starting):

- Grow to roughly **80–100 entries**, about half real and half fake.
- **Reals:** obscure but genuine, active, SFW subs that sound made up.
  **Fakes:** plausible, ordinary-sounding niche hobby subs.
- Mix casing styles across both kinds; write both kinds in the same terse tone
  and similar length.
- **New tests** (new file, existing tests stay locked; they only set minimums,
  so a bigger pool is compatible): pool size, balance, and "no tells", e.g. the
  share of all-lowercase or PascalCase names, and the average description length,
  must be similar for real and fake.
- **Verify every name against live Reddit** before committing: each real must
  exist (and not be banned/NSFW/quarantined), each fake must not exist. First
  find out whether that can be checked from the dev machine; otherwise use a
  playtest probe (see `debug/playtest-probe`) and record the date verified.
- Ids stay random hex (`q-xxxxxx`), never hinting at the answer.

## 10. Stage 6: security audit

Run `/security-review` on `develop`, then work through this checklist and report
findings to the owner before fixing anything:

- Devvit only lets the platform call `/internal/*` (menu and trigger endpoints
  are not user-authenticated in our code).
- `npm audit`: there are existing findings (present before Stage 5; the font
  added none). Review each; don't run `npm audit fix --force` without asking.
- `.github/workflows/ci.yaml` permissions are minimal.
- No PII (usernames, ids) in server logs.
- Client: no `dangerouslySetInnerHTML`, no `innerHTML`; Reddit text rendered as
  text (XSS tests exist in `QuestionCard.test.tsx` and `RevealPanel.test.tsx`).
- The guess body is exactly `{ questionId, exists }` (tested in `api.test.ts`);
  the client never sends subreddit names.
- Rate limits hold (30 guesses/min, 10 new games/min per user).
- Fonts and assets are bundled; no external CDNs.

Then ask the owner about releasing `v1.0.0` (`develop` → `main`, tagged).

## 11. Open items

- **Verify on the next playtest:** banned-sub detection assumes Reddit returns
  _no_ `name/type/title/description/subscribersCount` for banned subs. The probe
  confirmed no name/type/subscribers/description but didn't record `title`.
  `debug/playtest-probe` has a probe endpoint and UI (`/api/debug-probe`); it's
  based on pre-fix code, so rebase or cherry-pick carefully if you reuse it, and
  delete the branch when done.
- Rate limits: 30 guesses/min and 10 new games/min per user
  (`src/server/core/ratelimit.ts`).
- Question pool: `src/server/core/questions.ts`. All 15 "real" and 15 "fake"
  entries were verified against live Reddit on 2026-12-08. Ids are random hex;
  keep it that way (tests enforce it).
- **Seeing the UI without Reddit:** `@devvit/web/client` needs Reddit's webview,
  so a plain browser shows a blank page. For screenshots, build a throwaway Vite
  preview outside the repo that aliases `@devvit/web/client` and `./api` to stubs,
  add `@source '../src'` for Tailwind, serve it and use headless Chrome. Never
  commit it.
- **jsdom limits:** no layout (`clientWidth` is 0) and no canvas, so measured
  name sizing falls back to the CSS estimate in tests (by design).
- **Lint:** `react-hooks/set-state-in-effect` flags any function called from an
  effect that sets state; set state from a promise callback instead (see
  `useGame.ts`).
