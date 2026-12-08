import type { QuestionView } from '../../shared/api';
import { nameFontSize } from '../fitName';
import { useFittedFontSize } from '../useFittedFontSize';

type Props = { question: QuestionView };

// Text only: names and descriptions come from Reddit and are never treated as HTML.
export const QuestionCard = ({ question }: Props) => {
  const nameRef = useFittedFontSize<HTMLHeadingElement>(
    `r/${question.name}`,
    2
  );
  return (
    <section className="@container flex flex-col gap-3 rounded-[28px] border-2 border-ink bg-white p-6 shadow-hard-lg motion-safe:animate-pop">
      <p className="text-xs font-bold tracking-[0.18em] text-magenta uppercase">
        Real or fake?
      </p>
      {/* One line, shrunk to fit: long names used to break after "r/".
        The style is a safe estimate; the hook refines it by measuring. */}
      <h1
        ref={nameRef}
        className="font-display leading-tight font-extrabold tracking-tight whitespace-nowrap"
        style={{ fontSize: nameFontSize(question.name, 2) }}
      >
        r/{question.name}
      </h1>
      <p className="text-base leading-relaxed text-ink/80">
        {question.description}
      </p>
    </section>
  );
};
