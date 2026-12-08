type Props = { round: number; totalRounds: number; score: number };

export const ProgressHeader = ({ round, totalRounds, score }: Props) => (
  <header className="flex flex-col gap-2">
    <div className="flex items-center justify-between">
      <h2 className="text-2xl font-black">Q. {round}</h2>
      <span className="rounded-full bg-gray-900 px-3 py-1 text-sm font-bold text-white">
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
        className="h-2 flex-1 overflow-hidden rounded-full bg-gray-200"
      >
        <div
          className="h-full rounded-full bg-lime-400"
          style={{ width: `${(round / totalRounds) * 100}%` }}
        />
      </div>
      <span className="text-sm font-bold">
        {round}/{totalRounds}
      </span>
    </div>
  </header>
);
