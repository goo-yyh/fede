import { sourceTokens } from '../../../../packages/source-tokens.mjs';
import type { SourceFile } from './content';

export function highlight(file: SourceFile) {
  const tokens = sourceTokens(file);
  return tokens.map((line) =>
    line
      .map((t) => {
        const escaped = t.content
          .replaceAll('&', '&amp;')
          .replaceAll('<', '&lt;')
          .replaceAll('>', '&gt;');
        return `<span style="color:${t.color}">${escaped}</span>`;
      })
      .join(''),
  );
}
