import { afterEach, describe, expect, it } from 'vitest';
import { getRootElement } from './root';

describe('getRootElement', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('returns the #root element', () => {
    document.body.innerHTML = '<div id="root"></div>';
    expect(getRootElement()).toBe(document.getElementById('root'));
  });

  it('throws a clear error when #root is missing', () => {
    expect(() => getRootElement()).toThrow('Missing #root element');
  });
});
