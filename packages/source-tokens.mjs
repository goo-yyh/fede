import { createHighlighter } from 'shiki';

const theme = 'github-light';
const highlighter = await createHighlighter({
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

// Use the same grammar for comment boundaries and syntax highlighting.
export function sourceTokens(file, scopes = false) {
  return highlighter.codeToTokensBase(file.content.replace(/\n$/, ''), {
    lang: file.language,
    theme,
    ...(scopes ? { includeExplanation: 'scopeName', mergeWhitespaces: false } : {}),
  });
}
