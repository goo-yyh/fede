import { sourceTokens } from '../../../../packages/source-tokens.mjs';
import type { SourceFile } from './content';

export function highlight(file: SourceFile) {
  const tokens = sourceTokens(file);
  const lines = file.content.split('\n');
  return tokens.map((line, index) => ({
    indent: lines[index].match(/^[ \t]*/)?.[0].replaceAll('\t', '    ').length ?? 0,
    html: line
      .map((t) => {
        const escaped = t.content
          .replaceAll('&', '&amp;')
          .replaceAll('<', '&lt;')
          .replaceAll('>', '&gt;');
        return `<span style="color:${t.color}">${escaped}</span>`;
      })
      .join(''),
  }));
}
