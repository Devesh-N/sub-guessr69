import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { GuessResult } from '../../shared/api';
import { nameSizeCqi } from '../fitName';
import { RevealPanel } from './RevealPanel';

const name = 'AccidentalRenaissance';

const result: GuessResult = {
  correct: true,
  exists: true,
  reveal: { name, description: 'Real.', subscribers: 10 },
  game: {
    status: 'playing',
    round: 2,
    totalRounds: 10,
    score: 1,
    question: { id: 'q2', name: 'n', description: 'd' },
  },
};

describe('RevealPanel long names', () => {
  it('keeps the revealed name on one line, sized to fit the panel', () => {
    const { container } = render(
      <RevealPanel
        question={{ id: 'q', name, description: 'd' }}
        guess={true}
        result={result}
        onNext={vi.fn()}
      />
    );

    const line = screen.getByText(`r/${name}`);
    expect(line).toHaveClass('whitespace-nowrap');
    expect(line.style.fontSize).toMatch(
      new RegExp(`^min\\([\\d.]+rem, ${nameSizeCqi(name)}cqi\\)$`)
    );
    expect(container.firstElementChild).toHaveClass('@container');
  });
});
