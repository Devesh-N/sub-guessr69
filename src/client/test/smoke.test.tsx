import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';

const Counter = () => {
  const [count, setCount] = useState(0);
  return (
    <button type="button" onClick={() => setCount((c) => c + 1)}>
      Clicked {count}
    </button>
  );
};

describe('client test tooling', () => {
  it('runs in a DOM environment', () => {
    expect(typeof window).toBe('object');
    expect(typeof document).toBe('object');
  });

  it('renders a component and exposes jest-dom matchers', () => {
    render(<Counter />);
    const button = screen.getByRole('button', { name: 'Clicked 0' });
    expect(button).toBeInTheDocument();
    expect(button).toBeVisible();
    expect(button).toBeEnabled();
  });

  it('handles user events', async () => {
    const user = userEvent.setup();
    render(<Counter />);
    await user.click(screen.getByRole('button', { name: 'Clicked 0' }));
    expect(screen.getByRole('button')).toHaveTextContent('Clicked 1');
  });

  it('cleans up the DOM between tests', () => {
    expect(document.body).toBeEmptyDOMElement();
  });
});
