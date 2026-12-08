import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { nameSizeCqi } from '../fitName';
import { QuestionCard } from './QuestionCard';

const name = 'GrandmasWifiPasswords';

describe('QuestionCard long names', () => {
  it('keeps the name on one line, sized to fit the card', () => {
    render(<QuestionCard question={{ id: 'q', name, description: 'd' }} />);

    const heading = screen.getByRole('heading', { name: `r/${name}` });
    expect(heading).toHaveClass('whitespace-nowrap');
    expect(heading.style.fontSize).toMatch(
      new RegExp(`^min\\([\\d.]+rem, ${nameSizeCqi(name)}cqi\\)$`)
    );
  });

  it('measures the size against the card', () => {
    const { container } = render(
      <QuestionCard question={{ id: 'q', name, description: 'd' }} />
    );

    expect(container.firstElementChild).toHaveClass('@container');
  });
});
