import { createHighlighter, type BundledLanguage } from 'shiki';
import type { SourceFile } from './content';

const theme = 'github-light';
const highlighter = createHighlighter({
  themes: [theme],
  langs: [
    'javascript',
    'typescript',
    'css',
    'html',
    'tsx',
    'jsx',
    'vue',
    'rust',
    'json',
    'toml',
    'bash',
    'shell',
    'yaml',
    'sql',
    'markdown',
  ],
});
export async function highlight(file: SourceFile) {
  const shiki = await highlighter;
  const { tokens } = shiki.codeToTokens(file.content.replace(/\n$/, ''), {
    lang: file.language as BundledLanguage,
    theme,
  });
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
