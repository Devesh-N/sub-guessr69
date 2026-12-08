import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { GameView, GuessResult } from '../../shared/api';
import { EndScreen } from './EndScreen';
import { GuessButtons } from './GuessButtons';
import { RevealPanel } from './RevealPanel';

const finished: GameView = {
  status: 'finished',
  round: 10,
  totalRounds: 10,
  score: 7,
  question: null,
};

const result: GuessResult = {
  correct: false,
  exists: true,
  reveal: { name: 'AskReddit', description: 'Ask.', subscribers: 5 },
  game: finished,
};

const question = { id: 'q', name: 'AskReddit', description: 'Ask.' };

describe('RevealPanel shows what the player guessed', () => {
  it.each<[boolean, string]>([
    [true, 'You said Real'],
    [false, 'You said Fake'],
  ])('guess %s → %s', (guess, text) => {
    render(
      <RevealPanel
        question={question}
        guess={guess}
        result={result}
        onNext={vi.fn()}
      />
    );

    expect(screen.getByText(text)).toBeInTheDocument();
  });
});

describe('GuessButtons pending feedback', () => {
  it('says it is checking while a guess is pending', () => {
    render(<GuessButtons disabled={true} onGuess={vi.fn()} />);

    expect(screen.getByText('Checking Reddit…')).toBeInTheDocument();
  });

  it('says nothing extra when idle', () => {
    render(<GuessButtons disabled={false} onGuess={vi.fn()} />);

    expect(screen.queryByText('Checking Reddit…')).toBeNull();
  });
});

describe('decorations', () => {
  it('hides end-screen decorations from assistive technology', () => {
    const { container } = render(
      <EndScreen game={finished} onPlayAgain={vi.fn()} />
    );

    for (const svg of container.querySelectorAll('svg')) {
      expect(svg.closest('[aria-hidden="true"]')).not.toBeNull();
    }
    expect(screen.queryAllByRole('img')).toHaveLength(0);
  });
});
