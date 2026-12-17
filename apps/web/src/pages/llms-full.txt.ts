import { absolute, entries, langs, trackName, url } from '../lib/content.ts';

function fence(content: string, language: string) {
  let width = 3;
  for (const [run] of content.matchAll(/`+/g)) width = Math.max(width, run.length + 1);
  const ticks = '`'.repeat(width);
  return `${ticks}${language}\n${content.replace(/\n$/, '')}\n${ticks}`;
}

export function GET() {
  const lines = ['# fede.day', ''];
  for (const entry of entries) {
    for (const lang of langs) {
      const page = absolute(url(entry, lang));
      lines.push(
        `## ${entry.date} · ${trackName(entry, lang)} · ${entry[lang].title}`,
        '',
        `[${page}](${page})`,
        '',
      );
    }
    for (const file of entry.files) {
      lines.push(`#### \`${file.path}\``, '', fence(file.content, file.language), '');
    }
    lines.push('', '---', '');
  }
  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
