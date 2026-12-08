import type { GameView } from '../../shared/api';
import { tierFor } from '../format';

type Props = { game: GameView; onPlayAgain: () => void };

export const EndScreen = ({ game, onPlayAgain }: Props) => (
  <section className="flex flex-col items-center gap-3 text-center">
    <p className="text-base font-bold">Your Score</p>
    <p className="text-6xl font-black">
      {game.score}/{game.totalRounds}
    </p>
    <p className="text-2xl font-black">{tierFor(game.score)}</p>
    <button
      type="button"
      className="mt-4 w-full rounded-full bg-lime-300 py-4 text-lg font-black text-gray-900"
      onClick={onPlayAgain}
    >
      Play again
    </button>
  </section>
);
