import type { GameError } from '../useGame';

type Props = { error: GameError; onRetry: () => void };

// Server messages are not shown: they are for developers, and the codes are
// enough to tell the player what to do.
const messageFor = (error: GameError): string => {
  switch (error.code) {
    case 'unauthorized':
      return 'Log in to play.';
    case 'rate_limited':
      return error.retryAfter === undefined
        ? 'Slow down a little, then try again.'
        : `Slow down! Try again in ${error.retryAfter}s.`;
    case 'unavailable':
      return "Can't reach Reddit right now.";
    default:
      return 'Something went wrong.';
  }
};

export const ErrorBanner = ({ error, onRetry }: Props) => (
  <div
    role="alert"
    className="flex items-center justify-between gap-3 rounded-2xl bg-gray-900 px-4 py-3 text-white"
  >
    <span>{messageFor(error)}</span>
    {error.code !== 'unauthorized' && (
      <button
        type="button"
        className="shrink-0 rounded-full bg-white px-4 py-1 font-bold text-gray-900"
        onClick={onRetry}
      >
        Try again
      </button>
    )}
  </div>
);
