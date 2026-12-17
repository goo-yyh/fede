import { absolute, entries, langs, trackName, panelUrl } from '../lib/content.ts';
import { localizedSource } from '../../../../packages/localized-source.mjs';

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
      const page = absolute(panelUrl(entry, lang));
      lines.push(
        `## ${entry.date} · ${trackName(entry, lang)} · ${entry[lang].title}`,
        '',
        entry[lang].summary,
        '',
        `[${page}](${page})`,
        '',
      );
      for (const file of entry.files) {
        const { content } = localizedSource(file, lang);
        lines.push(`#### \`${file.path}\``, '', fence(content, file.language), '');
      }
      lines.push('---', '');
    }
  }
  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
