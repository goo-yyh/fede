import { marked } from 'marked';
import sanitizeHtml from 'sanitize-html';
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
export function markdown(body: string) {
  const html = marked.parse(body, { async: false, gfm: true });
  return sanitizeHtml(html, {
    allowedTags: [
      'p',
      'em',
      'strong',
      'a',
      'del',
      'code',
      'ul',
      'li',
      'ol',
      'blockquote',
      'br',
      'table',
      'thead',
      'tr',
      'th',
      'td',
      'tbody',
      'h3',
      'h4',
      'hr',
      'pre',
    ],
    allowedAttributes: { a: ['href', 'title'] },
    allowedSchemes: ['https'],
    allowProtocolRelative: false,
  });
}
export const split = (src: string) =>
  src
    .split(/^(\{\{code:[^\n]+\}\})\s*$/gm)
    .filter((s) => s.trim())
    .map((block) => {
      const match = block.match(/^\{\{code:(.+):(\d+)-(\d+)\}\}$/);
      if (match)
        return {
          kind: 'excerpt' as const,
          path: match[1],
          start: Number(match[2]),
          end: Number(match[3]),
        };
      return { kind: 'prose' as const, html: markdown(block) };
    });
