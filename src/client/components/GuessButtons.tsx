type Props = { disabled: boolean; onGuess: (exists: boolean) => void };

const base =
  'flex-1 rounded-full py-4 text-lg font-black transition-opacity disabled:cursor-not-allowed disabled:opacity-50';

export const GuessButtons = ({ disabled, onGuess }: Props) => (
  <div className="flex flex-col gap-2">
    <div className="flex gap-3">
      <button
        type="button"
        className={`${base} bg-lime-300 text-gray-900`}
        disabled={disabled}
        onClick={() => onGuess(true)}
      >
        Real
      </button>
      <button
        type="button"
        className={`${base} border-2 border-gray-900 bg-pink-200 text-gray-900`}
        disabled={disabled}
        onClick={() => onGuess(false)}
      >
        Fake
      </button>
    </div>
    {/* Always mounted so screen readers announce the change. */}
    <p aria-live="polite" className="min-h-5 text-center text-sm font-bold">
      {disabled ? 'Checking Reddit…' : ''}
    </p>
  </div>
);
