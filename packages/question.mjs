/** Return the description followed by one entry per expected outcome. */
export function questionParts(summary, lang, { legacy = false } = {}) {
  const text = typeof summary === 'string' ? summary.trim() : '';
  const parts = text.split(/\r?\n[ \t]*\r?\n/).map((part) => part.trim());
  if (legacy && parts.length === 1) {
    // The first edition put its expected outcome in the last sentence.
    const sentences = new Intl.Segmenter(lang, { granularity: 'sentence' });
    const last = [...sentences.segment(text)].at(-1);
    if (last?.index) return [text.slice(0, last.index).trim(), last.segment.trim()];
  }
  if (parts.length !== 2 || parts.some((part) => !part)) {
    throw new Error(`${lang}.summary: separate the description and expected outcome with a blank line`);
  }
  const outcomes = parts[1].split(/\r?\n/).map((line) => line.trim());
  return [parts[0], ...outcomes];
}
