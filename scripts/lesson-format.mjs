import { execFileSync } from 'node:child_process';
import { isDeepStrictEqual } from 'node:util';
import { diffChars } from 'diff';
import { format } from 'prettier';
import { parse, stringify } from 'smol-toml';

const parsers = new Map([
  ['html', 'html'],
  ['javascript', 'babel'],
  ['typescript', 'typescript'],
  ['tsx', 'typescript'],
  ['vue', 'vue'],
  ['css', 'css'],
]);

// Only ever format source text. No plugins, workspace config, file writes or module traversal.
export async function formatSource({ path, language, content }) {
  try {
    if (path === 'Cargo.lock') return content;
    if (path === 'Cargo.toml') {
      const manifest = parse(content);
      // The manifest schema permits simple package fields and empty dependency tables.
      // Preserve comments if present, and never accept a change in their parsed values.
      const formatted = content.includes('#')
        ? content.replace(/^[ \t]*([\w-]+)[ \t]*=[ \t]*/gm, '$1 = ').trimEnd() + '\n'
        : stringify(manifest).trimEnd() + '\n';
      if (!isDeepStrictEqual(parse(formatted), manifest)) throw Error('manifest changed');
      return formatted;
    }
    if (language === 'rust') {
      return execFileSync(
        'rustup',
        [
          'run',
          '1.96.0',
          'rustfmt',
          '--edition',
          '2024',
          '--emit',
          'stdout',
          '--config',
          'skip_children=true',
        ],
        {
          input: content,
          encoding: 'utf8',
          timeout: 10000,
          stdio: 'pipe',
        },
      );
    }
    const parser = parsers.get(language);
    if (!parser) throw Error('missing formatter');
    return await format(content, {
      parser,
      filepath: path,
      printWidth: 80,
      singleQuote: true,
      tabWidth: 2,
      endOfLine: 'lf',
    });
  } catch (cause) {
    throw new Error(`Source format: ${path} (${language})`, { cause });
  }
}

// Anchor the original line ranges to matching characters, not to the old line numbers.
// Layout churn is excluded from the diff; syntax changes (e.g. trailing commas) still count.
function positions(source) {
  let text = '',
    line = 1;
  const lines = [];
  for (const char of source) {
    if (char === '\n') line++;
    if (/\s/.test(char)) continue;
    text += char;
    lines.push(line);
  }
  return { text, lines, count: line - 1 };
}

function rangeMapper(path, before, after) {
  const a = positions(before),
    b = positions(after);
  const changes = diffChars(a.text, b.text, { maxEditLength: 4096, timeout: 1000 });
  if (!changes) throw new Error('Source format: review ranges for ' + path);
  const start = [],
    end = [];
  let i = 0,
    j = 0;
  for (const edit of changes) {
    if (edit.added) j += edit.count;
    else if (edit.removed) i += edit.count;
    else {
      for (let k = 0; k < edit.count; k++) {
        const from = a.lines[i++],
          to = b.lines[j++];
        start[from] ??= to;
        end[from] = to;
      }
    }
  }
  return (first, last) => {
    if (first < 1 || last > a.count || first > last) throw new Error(path + ': reference out of bounds');
    while (first <= last && !start[first]) first++;
    while (last >= first && !end[last]) last--;
    if (first > last) throw new Error('Source format: cannot locate reference in ' + path);
    return `${start[first]}-${end[last]}`;
  };
}

// Build a new draft in memory. The caller seals and runs the resulting files in its private workspace.
export async function formatDraft(input) {
  const files = { ...input };
  const [intro, ...blocks] = files['lesson.md'].replaceAll('\r\n', '\n').split(/^@@ file /m);
  const ranges = new Map();
  const output = [];
  for (const block of blocks) {
    const newline = block.indexOf('\n');
    const marker = block.slice(0, newline);
    const [path, language] = marker.trim().split(/\s+/);
    const content = block.slice(newline + 1).replace(/\n+$/, '') + '\n';
    const formatted = await formatSource({ path, language, content });
    if (formatted !== content) ranges.set(path, rangeMapper(path, content, formatted));
    output.push('@@ file ' + marker + '\n' + formatted);
  }
  const header = intro.replace(
    /^\{\{code:([^:\n]+):([1-9]\d*)-([1-9]\d*)\}\}$/gm,
    (marker, path, first, last) => {
      const map = ranges.get(path);
      return map ? '{{code:' + path + ':' + map(Number(first), Number(last)) + '}}' : marker;
    },
  );
  files['lesson.md'] = header + output.join('\n');
  if (files['deps/Cargo.toml'] !== undefined)
    files['deps/Cargo.toml'] = await formatSource({
      path: 'Cargo.toml',
      language: 'toml',
      content: files['deps/Cargo.toml'],
    });
  return files;
}
