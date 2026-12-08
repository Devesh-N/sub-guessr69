import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { QuestionCard } from './QuestionCard';

describe('QuestionCard', () => {
  it('shows the subreddit name and description', () => {
    render(
      <QuestionCard
        question={{ id: 'q1', name: 'AskReddit', description: 'Ask anything.' }}
      />
    );

    expect(
      screen.getByRole('heading', { name: 'r/AskReddit' })
    ).toBeInTheDocument();
    expect(screen.getByText('Ask anything.')).toBeInTheDocument();
  });

  it('renders HTML in the description as plain text', () => {
    const evil = '<img src=x onerror=alert(1)>';
    const { container } = render(
      <QuestionCard question={{ id: 'q1', name: 'x', description: evil }} />
    );

    expect(screen.getByText(evil)).toBeInTheDocument();
    expect(container.querySelector('img')).toBeNull();
  });

  it('renders HTML in the name as plain text', () => {
    const { container } = render(
      <QuestionCard
        question={{ id: 'q1', name: '<b>bold</b>', description: 'd' }}
      />
    );

    expect(
      screen.getByRole('heading', { name: 'r/<b>bold</b>' })
    ).toBeInTheDocument();
    expect(container.querySelector('b')).toBeNull();
  });
});
