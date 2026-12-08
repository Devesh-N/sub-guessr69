import type { QuestionView } from '../../shared/api';

type Props = { question: QuestionView };

// Text only: names and descriptions come from Reddit and are never treated as HTML.
export const QuestionCard = ({ question }: Props) => (
  <section className="flex flex-col gap-3 rounded-3xl bg-white p-6 shadow-sm">
    <h1 className="break-words text-3xl font-black">r/{question.name}</h1>
    <p className="text-base text-gray-700">{question.description}</p>
  </section>
);
