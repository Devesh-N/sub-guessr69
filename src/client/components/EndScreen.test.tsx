import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { GameView } from '../../shared/api';
import { EndScreen } from './EndScreen';

const finished = (score: number): GameView => ({
  status: 'finished',
  round: 10,
  totalRounds: 10,
  score,
  question: null,
});

describe('EndScreen', () => {
  it('shows the final score and its tier', () => {
    render(<EndScreen game={finished(7)} onPlayAgain={vi.fn()} />);

    expect(screen.getByText('Your Score')).toBeInTheDocument();
    expect(screen.getByText('7/10')).toBeInTheDocument();
    expect(screen.getByText('Seasoned redditor')).toBeInTheDocument();
  });

  it.each<[number, string]>([
    [10, 'Subreddit sommelier'],
    [5, 'Lurker energy'],
    [0, 'Touch grass'],
  ])('score %i shows %s', (score, tier) => {
    render(<EndScreen game={finished(score)} onPlayAgain={vi.fn()} />);

    expect(screen.getByText(tier)).toBeInTheDocument();
  });

  it('starts a new game from Play again', async () => {
    const onPlayAgain = vi.fn();
    render(<EndScreen game={finished(7)} onPlayAgain={onPlayAgain} />);

    await userEvent
      .setup()
      .click(screen.getByRole('button', { name: 'Play again' }));

    expect(onPlayAgain).toHaveBeenCalledTimes(1);
  });
});
