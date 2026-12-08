import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { GuessButtons } from './GuessButtons';

describe('GuessButtons', () => {
  it('guesses Real as exists = true', async () => {
    const onGuess = vi.fn();
    render(<GuessButtons disabled={false} onGuess={onGuess} />);

    await userEvent.setup().click(screen.getByRole('button', { name: 'Real' }));

    expect(onGuess).toHaveBeenCalledExactlyOnceWith(true);
  });

  it('guesses Fake as exists = false', async () => {
    const onGuess = vi.fn();
    render(<GuessButtons disabled={false} onGuess={onGuess} />);

    await userEvent.setup().click(screen.getByRole('button', { name: 'Fake' }));

    expect(onGuess).toHaveBeenCalledExactlyOnceWith(false);
  });

  it('disables both buttons while a guess is pending', async () => {
    const onGuess = vi.fn();
    render(<GuessButtons disabled={true} onGuess={onGuess} />);

    const real = screen.getByRole('button', { name: 'Real' });
    const fake = screen.getByRole('button', { name: 'Fake' });
    expect(real).toBeDisabled();
    expect(fake).toBeDisabled();

    const user = userEvent.setup();
    await user.click(real);
    await user.click(fake);
    expect(onGuess).not.toHaveBeenCalled();
  });
});
