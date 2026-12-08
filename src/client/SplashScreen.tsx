import { context, requestExpandedMode } from '@devvit/web/client';

// Inline feed view: keep it light. No data fetching here (loading the game
// state would start a game for everyone who scrolls past).

const QuestionMark = ({ className }: { className: string }) => (
  <svg
    viewBox="0 0 24 32"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="round"
    className={className}
  >
    <path d="M5 9a7 7 0 1 1 9.5 6.5c-1.6.7-2.5 2-2.5 3.7V21" />
    <circle cx="12" cy="27" r="1.2" fill="currentColor" />
  </svg>
);

const Star = ({ className }: { className: string }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinejoin="round"
    className={className}
  >
    <path d="M12 2l2.6 6.6L21 9.5l-5 4.4 1.5 6.6L12 17l-5.5 3.5L8 13.9 3 9.5l6.4-.9z" />
  </svg>
);

export const SplashScreen = () => {
  const username = context.username;

  return (
    <main className="relative flex h-full min-h-screen flex-col items-center justify-center gap-4 overflow-hidden bg-[#C9B6F2] bg-[linear-gradient(#14121a0d_1px,transparent_1px),linear-gradient(90deg,#14121a0d_1px,transparent_1px)] bg-[size:28px_28px] px-6 text-center text-[#14121A]">
      <div aria-hidden="true">
        <QuestionMark className="absolute left-[8%] top-[12%] h-12 w-9 -rotate-12 opacity-70" />
        <QuestionMark className="absolute bottom-[4%] right-[7%] h-14 w-10 rotate-12 opacity-70" />
        <Star className="absolute right-[14%] top-[16%] h-7 w-7 opacity-70" />
        <Star className="absolute bottom-[8%] left-[10%] h-5 w-5 opacity-70" />
      </div>

      {username !== undefined && (
        <p className="relative rounded-full border-2 border-[#14121A] bg-white px-3 py-1 text-sm font-bold">
          Hey u/{username}
        </p>
      )}

      <h1 className="relative text-[clamp(2.25rem,11vw,3.75rem)] leading-none font-black tracking-tight">
        Real or Fake?
      </h1>

      <p className="relative max-w-xs text-base font-semibold text-balance">
        Can you tell which subreddits actually exist?
      </p>

      <button
        type="button"
        className="relative mt-2 cursor-pointer rounded-full border-2 border-[#14121A] bg-[#E6F35A] px-10 py-3 text-lg font-black shadow-[0_4px_0_#14121A] transition-transform active:translate-y-1 active:shadow-none"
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
