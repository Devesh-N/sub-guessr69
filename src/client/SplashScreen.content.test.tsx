import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const devvit = vi.hoisted(() => {
  const context: { username: string | undefined } = { username: undefined };
  return { context, navigateTo: vi.fn(), requestExpandedMode: vi.fn() };
});
vi.mock('@devvit/web/client', () => devvit);

import { SplashScreen } from './SplashScreen';

const fetchSpy = vi.fn<typeof fetch>();

beforeEach(() => {
  devvit.context.username = 'tester';
  devvit.navigateTo.mockReset();
  devvit.requestExpandedMode.mockReset();
  fetchSpy.mockReset();
  vi.stubGlobal('fetch', fetchSpy);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('SplashScreen content', () => {
  it('shows the title and a one-line pitch', () => {
    render(<SplashScreen />);

    expect(
      screen.getByRole('heading', { name: 'Real or Fake?' })
    ).toBeInTheDocument();
    expect(
      screen.getByText('Can you tell which subreddits actually exist?')
    ).toBeInTheDocument();
  });

  it('has a single Play Now button that opens the game', async () => {
    render(<SplashScreen />);

    expect(screen.getAllByRole('button')).toHaveLength(1);
    await userEvent
      .setup()
      .click(screen.getByRole('button', { name: 'Play Now' }));

    expect(devvit.requestExpandedMode).toHaveBeenCalledWith(
      expect.any(Event),
      'game'
    );
  });

  it('greets a logged-in player by username', () => {
    render(<SplashScreen />);

    expect(screen.getByText('Hey u/tester')).toBeInTheDocument();
  });

  it('skips the greeting for a logged-out player', () => {
    devvit.context.username = undefined;

    render(<SplashScreen />);

    expect(screen.queryByText(/Hey/)).toBeNull();
    expect(screen.queryByText(/undefined/)).toBeNull();
  });

  it('has none of the template leftovers', () => {
    render(<SplashScreen />);

    expect(screen.queryByText(/src\/client\/splash\.tsx/)).toBeNull();
    expect(screen.queryByText(/Docs|Discord|r\/Devvit/)).toBeNull();
    expect(screen.queryByRole('img', { name: 'Snoo' })).toBeNull();
  });

  it('stays light: no network requests from the feed', () => {
    render(<SplashScreen />);

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(devvit.navigateTo).not.toHaveBeenCalled();
  });
});
