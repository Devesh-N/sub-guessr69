import { QuestionMark, Sparkle, Star } from './components/Doodles';
import { EndScreen } from './components/EndScreen';
import { ErrorBanner } from './components/ErrorBanner';
import { GuessButtons } from './components/GuessButtons';
import { ProgressHeader } from './components/ProgressHeader';
import { QuestionCard } from './components/QuestionCard';
import { RevealPanel } from './components/RevealPanel';
import { useGame, type UseGame } from './useGame';

// Faint line art in the empty space, as in the bold reference.
const Backdrop = () => (
  <div
    aria-hidden="true"
    className="pointer-events-none absolute inset-0 overflow-hidden text-ink/20"
  >
    <QuestionMark className="absolute top-[30%] -left-3 h-16 w-12 -rotate-12" />
    <Star className="absolute top-[24%] right-[6%] size-8 rotate-12" />
    <Sparkle className="absolute top-[46%] right-[3%] size-7" />
    <QuestionMark className="absolute right-[10%] bottom-[22%] h-20 w-14 rotate-12" />
    <Star className="absolute bottom-[26%] left-[8%] size-6 -rotate-6" />
    <Sparkle className="absolute top-[68%] left-[30%] size-5" />
  </div>
);

const Loading = () => (
  <div className="flex flex-1 flex-col items-center justify-center gap-3">
    <QuestionMark className="h-16 w-12 motion-safe:animate-float" />
    <p className="font-display text-xl font-extrabold">Loading…</p>
  </div>
);

// Header at the top, content in the middle, actions within thumb reach.
const Screen = ({ screen, error, guess, next, playAgain, retry }: UseGame) => {
  const banner =
    error === null ? null : <ErrorBanner error={error} onRetry={retry} />;

  switch (screen.kind) {
    case 'loading':
      return <Loading />;
    case 'failed':
      return (
        <div className="flex flex-1 flex-col items-center justify-center gap-5 text-center">
          <QuestionMark className="h-16 w-12 -rotate-6" />
          <h1 className="font-display text-5xl leading-none font-extrabold tracking-tight">
            Real or Fake?
          </h1>
          <div className="w-full text-left">{banner}</div>
        </div>
      );
    case 'question':
      return (
        <>
          <ProgressHeader
            round={screen.game.round}
            totalRounds={screen.game.totalRounds}
            score={screen.game.score}
          />
          <div className="flex flex-1 flex-col justify-center gap-4 py-4">
            <QuestionCard key={screen.question.id} question={screen.question} />
            {banner}
          </div>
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
          <div className="flex flex-1 flex-col justify-center py-4">
            <RevealPanel
              question={screen.question}
              guess={screen.guess}
              result={screen.result}
              onNext={next}
            />
          </div>
        </>
      );
    case 'finished':
      return (
        <div className="flex flex-1 flex-col justify-center gap-4">
          <EndScreen game={screen.game} onPlayAgain={playAgain} />
          {banner}
        </div>
      );
  }
};

export const App = () => {
  const game = useGame();
  return (
    <main className="grid-paper relative min-h-dvh bg-lavender font-sans text-ink">
      <Backdrop />
      <div className="relative mx-auto flex min-h-dvh w-full max-w-md flex-col sm:max-w-lg px-5 pt-6 pb-4">
        <Screen {...game} />
      </div>
    </main>
  );
};
