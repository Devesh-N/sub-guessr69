type Props = { round: number; totalRounds: number; score: number };

export const ProgressHeader = ({ round, totalRounds, score }: Props) => (
  <header className="flex flex-col gap-3">
    <div className="flex items-center justify-between">
      <h2 className="font-display text-4xl font-extrabold tracking-tight">
        Q. {round}
      </h2>
      {/* Keyed on the score so it pops when it goes up. */}
      <span
        key={score}
        className="rounded-full bg-ink px-4 py-1.5 text-sm font-bold text-white motion-safe:animate-pop"
      >
        Score {score}
      </span>
    </div>
    <div className="flex items-center gap-3">
      <div
        role="progressbar"
        aria-label="Progress"
        aria-valuenow={round}
        aria-valuemin={0}
        aria-valuemax={totalRounds}
        className="h-3.5 flex-1 overflow-hidden rounded-full border-2 border-ink bg-white/70"
      >
        <div
          className="h-full rounded-full bg-lime transition-[width] duration-500 ease-out"
          style={{ width: `${(round / totalRounds) * 100}%` }}
        />
      </div>
      <span className="font-display text-base font-extrabold tabular-nums">
        {round}/{totalRounds}
      </span>
    </div>
  </header>
);
