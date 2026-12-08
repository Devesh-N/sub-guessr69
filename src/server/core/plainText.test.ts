import { describe, expect, it } from 'vitest';
import { markdownToPlainText } from './plainText';

// Captured from r/Bossfight during the 2026-12-08 playtest.
const BOSSFIGHT_SIDEBAR =
  '###### [](#h6)\n>Pictures of things that could be boss fights, any kind of picture, gif, or video may be used. Come up with a boss name for the title.';

describe('markdownToPlainText', () => {
  it('cleans a real subreddit sidebar', () => {
    expect(markdownToPlainText(BOSSFIGHT_SIDEBAR)).toBe(
      'Pictures of things that could be boss fights, any kind of picture, gif, or video may be used. Come up with a boss name for the title.'
    );
  });

  it.each([
    ['empty links', 'a [](#h6) b', 'a b'],
    [
      'links',
      'see [the wiki](https://reddit.com/wiki) now',
      'see the wiki now',
    ],
    [
      'images',
      'pic ![alt text](https://i.redd.it/x.png) here',
      'pic alt text here',
    ],
    [
      'bold and italics',
      '**bold** and *italic* and __under__',
      'bold and italic and under',
    ],
    ['strikethrough and code', '~~old~~ `code`', 'old code'],
    ['headings', '# Title\n### Sub', 'Title Sub'],
    ['blockquotes', '> quoted\n>> nested', 'quoted nested'],
    ['list markers', '- one\n* two\n+ three\n1. four', 'one two three four'],
    ['horizontal rules', 'above\n\n---\n\nbelow', 'above below'],
    ['table separators', 'a | b\n:--|:--\n1 | 2', 'a | b 1 | 2'],
    ['html tags', '<b>hi</b> <br/> there', 'hi there'],
    ['extra whitespace', '  lots \n\n of   space  ', 'lots of space'],
  ])('removes %s', (_label, input, expected) => {
    expect(markdownToPlainText(input)).toBe(expected);
  });

  it('keeps underscores inside words', () => {
    expect(markdownToPlainText('join r/sub_guessr69_dev')).toBe(
      'join r/sub_guessr69_dev'
    );
  });

  it('decodes common HTML entities once', () => {
    expect(
      markdownToPlainText(
        'cats &amp; dogs &gt; fish &quot;x&quot; &#39;y&#39; &amp;lt;'
      )
    ).toBe('cats & dogs > fish "x" \'y\' &lt;');
  });

  it('returns an empty string for markup-only input', () => {
    expect(markdownToPlainText('###### [](#h6)\n\n---')).toBe('');
    expect(markdownToPlainText('')).toBe('');
  });
});
