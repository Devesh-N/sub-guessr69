import { render, screen, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type {
  GameView,
  GuessResult,
  QuestionView,
  SubredditReveal,
} from '../../shared/api';
import { RevealPanel } from './RevealPanel';

const question: QuestionView = {
  id: 'q1',
  name: 'askreddit',
  description: 'Question shown before guessing.',
};

const nextRound: GameView = {
  status: 'playing',
  round: 4,
  totalRounds: 10,
  score: 3,
  question: { id: 'q2', name: 'other', description: 'next' },
};

const finished: GameView = {
  status: 'finished',
  round: 10,
  totalRounds: 10,
  score: 7,
  question: null,
};

const result = (
  overrides: Partial<GuessResult> & { reveal: SubredditReveal | null }
): GuessResult => ({
  correct: true,
  exists: true,
  game: nextRound,
  ...overrides,
});

const realReveal: SubredditReveal = {
  name: 'AskReddit',
  description: 'The real description.',
  subscribers: 1500000,
};

const renderPanel = (r: GuessResult, onNext = vi.fn()) =>
  render(
    <RevealPanel question={question} guess={true} result={r} onNext={onNext} />
  );

describe('RevealPanel', () => {
  it('announces a correct guess', () => {
    renderPanel(result({ correct: true, reveal: realReveal }));

    expect(screen.getByRole('status')).toHaveTextContent('Correct!');
  });

  it('announces a wrong guess', () => {
    renderPanel(result({ correct: false, reveal: realReveal }));

    expect(screen.getByRole('status')).toHaveTextContent('Nope!');
  });

  it('shows the real details of a subreddit that exists', () => {
    renderPanel(result({ reveal: realReveal }));

    expect(screen.getByText('r/AskReddit')).toBeInTheDocument();
    expect(screen.getByText('1.5M members')).toBeInTheDocument();
    expect(screen.getByText('The real description.')).toBeInTheDocument();
  });

  it('says when the subreddit does not exist', () => {
    renderPanel(result({ exists: false, reveal: null }));

    expect(screen.getByText("r/askreddit doesn't exist")).toBeInTheDocument();
    expect(screen.queryByText(/members/)).toBeNull();
  });

  it('says when the subreddit exists but is banned', () => {
    renderPanel(
      result({
        reveal: { name: 'gone', description: '', subscribers: 0, banned: true },
      })
    );

    expect(
      screen.getByText("r/gone exists, but it's banned")
    ).toBeInTheDocument();
    expect(screen.queryByText(/members/)).toBeNull();
  });

  it('hides details of an NSFW or quarantined subreddit', () => {
    renderPanel(result({ exists: true, reveal: null }));

    expect(
      screen.getByText('r/askreddit exists (details hidden)')
    ).toBeInTheDocument();
    expect(screen.queryByText(/members/)).toBeNull();
  });

  it('renders HTML in the revealed description as plain text', () => {
    const evil = '<img src=x onerror=alert(1)>';
    const { container } = renderPanel(
      result({ reveal: { ...realReveal, description: evil } })
    );

    expect(screen.getByText(evil)).toBeInTheDocument();
    expect(container.querySelector('img')).toBeNull();
  });

  it('offers Next while the game continues', async () => {
    const onNext = vi.fn();
    renderPanel(result({ reveal: realReveal }), onNext);

    await userEvent.setup().click(screen.getByRole('button', { name: 'Next' }));

    expect(onNext).toHaveBeenCalledTimes(1);
  });

  it('offers See results after the last round', async () => {
    const onNext = vi.fn();
    renderPanel(result({ reveal: realReveal, game: finished }), onNext);

    expect(screen.queryByRole('button', { name: 'Next' })).toBeNull();
    await userEvent
      .setup()
      .click(screen.getByRole('button', { name: 'See results' }));

    expect(onNext).toHaveBeenCalledTimes(1);
  });

  it('keeps the verdict inside the status region only once', () => {
    renderPanel(result({ correct: true, reveal: realReveal }));

    expect(
      within(screen.getByRole('status')).getAllByText(/Correct!/)
    ).toHaveLength(1);
  });
});
