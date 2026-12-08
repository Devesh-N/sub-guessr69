import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ProgressHeader } from './ProgressHeader';

describe('ProgressHeader', () => {
  it('shows the question number, progress and score', () => {
    render(<ProgressHeader round={3} totalRounds={10} score={2} />);

    expect(screen.getByRole('heading', { name: 'Q. 3' })).toBeInTheDocument();
    expect(screen.getByText('3/10')).toBeInTheDocument();
    expect(screen.getByText('Score 2')).toBeInTheDocument();
  });

  it('exposes an accessible progress bar', () => {
    render(<ProgressHeader round={3} totalRounds={10} score={2} />);

    const bar = screen.getByRole('progressbar', { name: 'Progress' });
    expect(bar).toHaveAttribute('aria-valuenow', '3');
    expect(bar).toHaveAttribute('aria-valuemin', '0');
    expect(bar).toHaveAttribute('aria-valuemax', '10');
  });
});
