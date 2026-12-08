import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GuessResult } from '../../shared/api';
import { QuestionCard } from './QuestionCard';
import { RevealPanel } from './RevealPanel';

// jsdom has no layout or canvas, so fake a browser that can measure: every
// element is 300px wide and every text is 600px wide at the maximum size.
const AVAILABLE = 300;
const TEXT_AT_MAX = 600;

vi.mock('../measureText', () => ({
  measureTextWidth: () => TEXT_AT_MAX,
}));

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(
    AVAILABLE
  );
});

afterEach(() => {
  vi.restoreAllMocks();
});

const pixels = (fontSize: string) => {
  const match = /^([\d.]+)px$/.exec(fontSize);
  if (match?.[1] === undefined) throw new Error(`not px: ${fontSize}`);
  return Number(match[1]);
};

describe('measured name fitting', () => {
  it('sizes the question name to fill the card when the browser can measure', () => {
    render(
      <QuestionCard
        question={{ id: 'q', name: 'GrandmasWifiPasswords', description: 'd' }}
      />
    );

    const size = pixels(
      screen.getByRole('heading', { name: 'r/GrandmasWifiPasswords' }).style
        .fontSize
    );
    const maxPx = 2 * 16;
    expect((TEXT_AT_MAX * size) / maxPx).toBeLessThanOrEqual(AVAILABLE);
    expect((TEXT_AT_MAX * size) / maxPx).toBeGreaterThan(AVAILABLE * 0.9);
  });

  it('sizes the revealed name the same way', () => {
    const result: GuessResult = {
      correct: true,
      exists: true,
      reveal: {
        name: 'AccidentalRenaissance',
        description: 'Real.',
        subscribers: 10,
      },
      game: {
        status: 'finished',
        round: 10,
        totalRounds: 10,
        score: 1,
        question: null,
      },
    };
    render(
      <RevealPanel
        question={{ id: 'q', name: 'AccidentalRenaissance', description: 'd' }}
        guess={true}
        result={result}
        onNext={vi.fn()}
      />
    );

    const size = pixels(
      screen.getByText('r/AccidentalRenaissance').style.fontSize
    );
    const maxPx = 1.5 * 16;
    expect((TEXT_AT_MAX * size) / maxPx).toBeLessThanOrEqual(AVAILABLE);
    expect((TEXT_AT_MAX * size) / maxPx).toBeGreaterThan(AVAILABLE * 0.9);
  });
});
