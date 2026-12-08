import type { GameView } from '../../shared/api';
import { tierFor } from '../format';
import { Sparkle, Star } from './Doodles';

type Props = { game: GameView; onPlayAgain: () => void };

export const EndScreen = ({ game, onPlayAgain }: Props) => (
  <section className="flex flex-col items-center gap-4 text-center motion-safe:animate-pop">
    <p className="text-sm font-bold tracking-[0.18em] uppercase">Your Score</p>
    <div className="relative grid size-64 place-items-center">
      <div aria-hidden="true" className="text-ink">
        <div className="absolute inset-3 rounded-full border-2 border-dashed border-ink/60" />
        <Star className="absolute top-0 left-6 size-7 text-magenta" />
        <Star className="absolute right-2 bottom-8 size-6" />
        <Sparkle className="absolute top-6 right-3 size-6" />
        <Sparkle className="absolute bottom-2 left-4 size-5 text-magenta" />
        <Star className="absolute -left-1 top-1/2 size-4" />
      </div>
      <div className="grid size-44 place-items-center rounded-full border-2 border-ink bg-pink shadow-hard-lg">
        <span className="font-display text-5xl font-extrabold tracking-tight tabular-nums">
          {game.score}/{game.totalRounds}
        </span>
      </div>
    </div>
    <p className="font-display text-3xl font-extrabold text-indigo">
      {tierFor(game.score)}
    </p>
    <button
      type="button"
      className="mt-2 h-14 w-full rounded-full border-2 border-ink bg-lime font-display text-xl font-extrabold shadow-hard transition-[transform,box-shadow] active:translate-y-1 active:shadow-none"
      onClick={onPlayAgain}
    >
      Play again
    </button>
  </section>
);
