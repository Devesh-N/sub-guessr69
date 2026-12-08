import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { ApiErrorCode } from '../../shared/api';
import { ErrorBanner } from './ErrorBanner';

describe('ErrorBanner', () => {
  it('asks a logged-out player to log in, with no retry', () => {
    render(
      <ErrorBanner
        error={{ code: 'unauthorized', message: 'server text' }}
        onRetry={vi.fn()}
      />
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Log in to play');
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('tells a rate-limited player how long to wait', () => {
    render(
      <ErrorBanner
        error={{ code: 'rate_limited', message: 'x', retryAfter: 5 }}
        onRetry={vi.fn()}
      />
    );

    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('Slow down');
    expect(alert).toHaveTextContent('Try again in 5s');
  });

  it('says slow down without a time when none was given', () => {
    render(
      <ErrorBanner
        error={{ code: 'rate_limited', message: 'x' }}
        onRetry={vi.fn()}
      />
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Slow down');
    expect(screen.getByRole('alert')).not.toHaveTextContent(/\ds/);
  });

  it('explains that Reddit is unavailable', () => {
    render(
      <ErrorBanner
        error={{ code: 'unavailable', message: 'x' }}
        onRetry={vi.fn()}
      />
    );

    expect(screen.getByRole('alert')).toHaveTextContent(
      "Can't reach Reddit right now"
    );
  });

  it.each<ApiErrorCode>(['internal', 'bad_request', 'conflict', 'not_found'])(
    'shows a generic message for %s',
    (code) => {
      render(
        <ErrorBanner
          error={{ code, message: 'secret detail' }}
          onRetry={vi.fn()}
        />
      );

      expect(screen.getByRole('alert')).toHaveTextContent(
        'Something went wrong'
      );
      expect(screen.getByRole('alert')).not.toHaveTextContent('secret detail');
    }
  );

  it.each<ApiErrorCode>(['rate_limited', 'unavailable', 'internal'])(
    'offers Try again for %s',
    async (code) => {
      const onRetry = vi.fn();
      render(<ErrorBanner error={{ code, message: 'x' }} onRetry={onRetry} />);

      await userEvent
        .setup()
        .click(screen.getByRole('button', { name: 'Try again' }));

      expect(onRetry).toHaveBeenCalledTimes(1);
    }
  );
});
