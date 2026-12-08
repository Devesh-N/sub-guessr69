import { Check, Cross } from './Doodles';

type Props = { disabled: boolean; onGuess: (exists: boolean) => void };

const base =
  'flex h-16 items-center justify-center gap-2 rounded-full border-2 border-ink font-display text-2xl font-extrabold shadow-hard transition-[transform,box-shadow,opacity] active:translate-y-1 active:shadow-none disabled:cursor-wait disabled:opacity-60 disabled:active:translate-y-0 disabled:active:shadow-hard';

export const GuessButtons = ({ disabled, onGuess }: Props) => (
  <div className="flex flex-col gap-2">
    <div className="grid grid-cols-2 gap-3">
      <button
        type="button"
        className={`${base} bg-lime`}
        disabled={disabled}
        onClick={() => onGuess(true)}
      >
        <Check className="size-6" />
        Real
      </button>
      <button
        type="button"
        className={`${base} bg-pink`}
        disabled={disabled}
        onClick={() => onGuess(false)}
      >
        <Cross className="size-6" />
        Fake
      </button>
    </div>
    {/* Always mounted so screen readers announce the change. */}
    <p aria-live="polite" className="min-h-5 text-center text-sm font-bold">
      {disabled ? 'Checking Reddit…' : ''}
    </p>
  </div>
);
