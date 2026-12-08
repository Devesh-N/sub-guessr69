import { context, requestExpandedMode } from '@devvit/web/client';
import { QuestionMark, Sparkle, Star } from './components/Doodles';

// Inline feed view: keep it light. No data fetching here (loading the game
// state would start a game for everyone who scrolls past).

export const SplashScreen = () => {
  const username = context.username;

  return (
    <main className="grid-paper relative flex h-full min-h-screen flex-col items-center justify-center gap-4 overflow-hidden bg-lavender px-6 text-center font-sans text-ink">
      <div aria-hidden="true">
        <QuestionMark className="absolute top-[12%] left-[8%] h-12 w-9 -rotate-12 opacity-70 motion-safe:animate-float" />
        <QuestionMark className="absolute right-[7%] bottom-[4%] h-14 w-10 rotate-12 opacity-70" />
        <Star className="absolute top-[16%] right-[14%] size-7 text-magenta" />
        <Star className="absolute bottom-[8%] left-[10%] size-5 opacity-70" />
        <Sparkle className="absolute top-[42%] right-[6%] size-6 opacity-70" />
      </div>

      {username !== undefined && (
        <p className="relative rounded-full border-2 border-ink bg-white px-3 py-1 text-sm font-bold">
          Hey u/{username}
        </p>
      )}

      <h1 className="relative font-display text-[clamp(2.5rem,12vw,4rem)] leading-none font-extrabold tracking-tight">
        Real or Fake?
      </h1>

      <p className="relative max-w-xs text-base font-semibold text-balance">
        Can you tell which subreddits actually exist?
      </p>

      <button
        type="button"
        className="relative mt-2 cursor-pointer rounded-full border-2 border-ink bg-lime px-10 py-3 font-display text-xl font-extrabold shadow-hard transition-[transform,box-shadow] active:translate-y-1 active:shadow-none"
        onClick={(e) => requestExpandedMode(e.nativeEvent, 'game')}
      >
        Play Now
      </button>

      <p className="relative text-xs font-bold tracking-widest uppercase opacity-70">
        10 rounds · Bragging rights
      </p>
    </main>
  );
};
