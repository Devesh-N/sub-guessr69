import type { QuestionView } from '../../shared/api';
import { nameFontSize } from '../fitName';

type Props = { question: QuestionView };

// Text only: names and descriptions come from Reddit and are never treated as HTML.
export const QuestionCard = ({ question }: Props) => (
  <section className="@container flex flex-col gap-3 rounded-3xl bg-white p-6 shadow-sm">
    {/* One line, shrunk to fit: long names used to break after "r/". */}
    <h1
      className="whitespace-nowrap font-black leading-tight"
      style={{ fontSize: nameFontSize(question.name, 1.875) }}
    >
      r/{question.name}
    </h1>
    <p className="text-base text-gray-700">{question.description}</p>
  </section>
);
