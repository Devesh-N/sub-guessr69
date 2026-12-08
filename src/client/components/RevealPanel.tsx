import type { GuessResult, QuestionView } from '../../shared/api';
import { nameFontSize } from '../fitName';
import { formatMembers } from '../format';
import { useFittedFontSize } from '../useFittedFontSize';
import { Check, Cross } from './Doodles';

type Props = {
  question: QuestionView;
  guess: boolean;
  result: GuessResult;
  onNext: () => void;
};

const Verdict = ({ real }: { real: boolean }) => (
  <span
    className={`self-start rounded-full border-2 border-ink px-3 py-0.5 text-xs font-extrabold tracking-[0.14em] uppercase ${
      real ? 'bg-lime' : 'bg-pink'
    }`}
  >
    {real ? "It's real" : "It's fake"}
  </span>
);

const RevealedName = ({ name }: { name: string }) => {
  const ref = useFittedFontSize<HTMLParagraphElement>(`r/${name}`, 1.5);
  return (
    <p
      ref={ref}
      className="font-display leading-tight font-extrabold tracking-tight whitespace-nowrap"
      style={{ fontSize: nameFontSize(name, 1.5) }}
    >
      r/{name}
    </p>
  );
};

// Everything from Reddit is rendered as text, never as HTML.
const Truth = ({ question, result }: Pick<Props, 'question' | 'result'>) => {
  const { exists, reveal } = result;
  if (!exists) {
    return (
      <div className="flex flex-col gap-2">
        <Verdict real={false} />
        <p className="text-lg font-bold">r/{question.name} doesn't exist</p>
      </div>
    );
  }
  if (reveal === null) {
    return (
      <div className="flex flex-col gap-2">
        <Verdict real={true} />
        <p className="text-lg font-bold">
          r/{question.name} exists (details hidden)
        </p>
      </div>
    );
  }
  if (reveal.banned === true) {
    return (
      <div className="flex flex-col gap-2">
        <Verdict real={true} />
        <p className="text-lg font-bold">
          r/{reveal.name} exists, but it's banned
        </p>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-2">
      <Verdict real={true} />
      <RevealedName name={reveal.name} />
      <p className="self-start rounded-full bg-ink px-3 py-0.5 text-sm font-bold text-white">
        {formatMembers(reveal.subscribers)}
      </p>
      {reveal.description !== '' && (
        <p className="text-base leading-relaxed text-ink/80">
          {reveal.description}
        </p>
      )}
    </div>
  );
};

export const RevealPanel = ({ question, guess, result, onNext }: Props) => {
  const Icon = result.correct ? Check : Cross;
  return (
    <section className="@container overflow-hidden rounded-[28px] border-2 border-ink bg-white shadow-hard-lg motion-safe:animate-pop">
      <div
        className={`flex items-center gap-3 border-b-2 border-ink px-6 py-4 ${
          result.correct ? 'bg-lime' : 'bg-pink'
        }`}
      >
        <span className="grid size-11 shrink-0 place-items-center rounded-full border-2 border-ink bg-white">
          <Icon className="size-6" />
        </span>
        <div>
          <p role="status" className="font-display text-3xl font-extrabold">
            {result.correct ? 'Correct!' : 'Nope!'}
          </p>
          <p className="text-sm font-bold">
            You said {guess ? 'Real' : 'Fake'}
          </p>
        </div>
      </div>
      <div className="flex flex-col gap-5 p-6">
        <Truth question={question} result={result} />
        <button
          type="button"
          className="h-14 rounded-full border-2 border-ink bg-lime font-display text-xl font-extrabold shadow-hard transition-[transform,box-shadow] active:translate-y-1 active:shadow-none"
          onClick={onNext}
        >
          {result.game.status === 'finished' ? 'See results' : 'Next'}
        </button>
      </div>
    </section>
  );
};
