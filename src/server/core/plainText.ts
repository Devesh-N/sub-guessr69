const HORIZONTAL_RULE = /^([-*_]\s*){3,}$/;
const TABLE_SEPARATOR = /^\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?$/;

const ENTITIES: Record<string, string> = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
};

const cleanLine = (line: string): string =>
  line
    .trim()
    .replace(/^#{1,6}\s*/, '')
    .replace(/^(>\s*)+/, '')
    .replace(/^([-*+]|\d+\.)\s+/, '');

const stripInline = (text: string): string =>
  text
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/\*\*|__|~~|`/g, '')
    .replace(/\*/g, '')
    .replace(/(^|\s)_(\S[^_]*)_(?=\s|$)/g, '$1$2');

/** Turns Reddit markdown (e.g. a sidebar) into a single line of plain text. */
export const markdownToPlainText = (markdown: string): string => {
  const text = markdown
    .split('\n')
    .map((line) => line.trim())
    .filter(
      (line) => !HORIZONTAL_RULE.test(line) && !TABLE_SEPARATOR.test(line)
    )
    .map((line) => stripInline(cleanLine(line)))
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();

  return text.replace(
    /&(amp|lt|gt|quot|#39);/g,
    (entity) => ENTITIES[entity] ?? entity
  );
};
