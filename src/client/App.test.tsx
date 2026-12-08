import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

const createRoot = vi.hoisted(() => vi.fn());
vi.mock('react-dom/client', () => ({ createRoot }));

import { App } from './App';

describe('App', () => {
  it('can be imported without bootstrapping the page', () => {
    expect(createRoot).not.toHaveBeenCalled();
  });

  it('renders', () => {
    const { container } = render(<App />);
    expect(container).not.toBeEmptyDOMElement();
  });
});
