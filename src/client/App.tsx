import { EndScreen } from './components/EndScreen';
import { ErrorBanner } from './components/ErrorBanner';
import { GuessButtons } from './components/GuessButtons';
import { ProgressHeader } from './components/ProgressHeader';
import { QuestionCard } from './components/QuestionCard';
import { RevealPanel } from './components/RevealPanel';
import { useGame, type UseGame } from './useGame';

const Screen = ({ screen, error, guess, next, playAgain, retry }: UseGame) => {
  const banner =
    error === null ? null : <ErrorBanner error={error} onRetry={retry} />;

  switch (screen.kind) {
    case 'loading':
      return <p className="text-center font-bold">Loading…</p>;
    case 'failed':
      return banner;
    case 'question':
      return (
        <>
          <ProgressHeader
            round={screen.game.round}
            totalRounds={screen.game.totalRounds}
            score={screen.game.score}
          />
          <QuestionCard question={screen.question} />
          {banner}
          <GuessButtons disabled={screen.pending} onGuess={guess} />
        </>
      );
    case 'revealed':
      return (
        <>
          <ProgressHeader
            round={screen.game.round}
            totalRounds={screen.game.totalRounds}
            score={screen.result.game.score}
          />
          <RevealPanel
            question={screen.question}
            guess={screen.guess}
            result={screen.result}
            onNext={next}
          />
        </>
      );
    case 'finished':
      return (
        <>
          <EndScreen game={screen.game} onPlayAgain={playAgain} />
          {banner}
        </>
      );
  }
};

export const App = () => {
  const game = useGame();
  return (
    <main className="min-h-screen bg-violet-200 text-gray-900">
      <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-5 p-5">
        <Screen {...game} />
      </div>
    </main>
  );
};
