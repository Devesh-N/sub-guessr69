// Line-art decorations. Every one is aria-hidden: they carry no meaning.

type DoodleProps = { className?: string };

const line = {
  fill: 'none',
  stroke: 'currentColor',
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

export const QuestionMark = ({ className }: DoodleProps) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 32"
    strokeWidth="2.5"
    className={className}
    {...line}
  >
    <path d="M5 9a7 7 0 1 1 9.5 6.5c-1.6.7-2.5 2-2.5 3.7V21" />
    <circle cx="12" cy="27" r="1.2" fill="currentColor" />
  </svg>
);

export const Star = ({ className }: DoodleProps) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    strokeWidth="2"
    className={className}
    {...line}
  >
    <path d="M12 2l2.6 6.6L21 9.5l-5 4.4 1.5 6.6L12 17l-5.5 3.5L8 13.9 3 9.5l6.4-.9z" />
  </svg>
);

export const Sparkle = ({ className }: DoodleProps) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    strokeWidth="2"
    className={className}
    {...line}
  >
    <path d="M12 3v5M12 16v5M3 12h5M16 12h5" />
  </svg>
);

export const Check = ({ className }: DoodleProps) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    strokeWidth="3"
    className={className}
    {...line}
  >
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
);

export const Cross = ({ className }: DoodleProps) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    strokeWidth="3"
    className={className}
    {...line}
  >
    <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />
  </svg>
);
