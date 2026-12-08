import type { GuessResult, QuestionView } from '../../shared/api';
import { nameFontSize } from '../fitName';
import { formatMembers } from '../format';

type Props = {
  question: QuestionView;
  guess: boolean;
  result: GuessResult;
  onNext: () => void;
};

// Everything from Reddit is rendered as text, never as HTML.
const Truth = ({ question, result }: Pick<Props, 'question' | 'result'>) => {
  const { exists, reveal } = result;
  if (!exists) {
    return <p className="font-bold">r/{question.name} doesn't exist</p>;
  }
  if (reveal === null) {
    return (
      <p className="font-bold">r/{question.name} exists (details hidden)</p>
    );
  }
  if (reveal.banned === true) {
    return <p className="font-bold">r/{reveal.name} exists, but it's banned</p>;
  }
  return (
    <div className="flex flex-col gap-1">
      <p
        className="whitespace-nowrap font-black leading-tight"
        style={{ fontSize: nameFontSize(reveal.name, 1.25) }}
      >
        r/{reveal.name}
      </p>
      <p className="text-sm font-bold text-gray-600">
        {formatMembers(reveal.subscribers)}
      </p>
      {reveal.description !== '' && (
        <p className="text-base text-gray-700">{reveal.description}</p>
      )}
    </div>
  );
};

export const RevealPanel = ({ question, guess, result, onNext }: Props) => (
  <section className="@container flex flex-col gap-4 rounded-3xl bg-white p-6 shadow-sm">
    <p role="status" className="text-2xl font-black">
      <span aria-hidden="true">{result.correct ? '✅ ' : '❌ '}</span>
      {result.correct ? 'Correct!' : 'Nope!'}
    </p>
    <p className="text-sm font-bold">You said {guess ? 'Real' : 'Fake'}</p>
    <Truth question={question} result={result} />
    <button
      type="button"
      className="rounded-full bg-lime-300 py-4 text-lg font-black text-gray-900"
      onClick={onNext}
    >
      {result.game.status === 'finished' ? 'See results' : 'Next'}
    </button>
  </section>
);
