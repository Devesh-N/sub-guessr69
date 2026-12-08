import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const createRoot = vi.hoisted(() => vi.fn());
vi.mock('react-dom/client', () => ({ createRoot }));

const devvit = vi.hoisted(() => ({
  context: { username: 'tester' },
  navigateTo: vi.fn(),
  requestExpandedMode: vi.fn(),
}));
vi.mock('@devvit/web/client', () => devvit);

import { SplashScreen } from './SplashScreen';

describe('SplashScreen', () => {
  beforeEach(() => {
    devvit.navigateTo.mockReset();
    devvit.requestExpandedMode.mockReset();
  });

  it('can be imported without bootstrapping the page', () => {
    expect(createRoot).not.toHaveBeenCalled();
  });

  it('opens the game in expanded mode from its start button', async () => {
    const user = userEvent.setup();
    render(<SplashScreen />);

    await user.click(screen.getByRole('button', { name: /start|play/i }));

    expect(devvit.requestExpandedMode).toHaveBeenCalledTimes(1);
    expect(devvit.requestExpandedMode).toHaveBeenCalledWith(
      expect.any(Event),
      'game'
    );
  });
});
