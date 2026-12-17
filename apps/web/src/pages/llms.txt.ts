import {
  absolute,
  archiveUrl,
  entries,
  langs,
  localSummary,
  trackName,
  panelUrl,
} from '../lib/content.ts';

function label(text: string) {
  return text.replace(/\s+/g, ' ').replace(/[\\[\]]/g, '\\$&');
}

export function GET() {
  const lines = [
    '# fede.day',
    '',
    '> ' + localSummary('en'),
    '',
    localSummary('zh'),
    '',
    '## Library',
    '',
    '- [All tasks and source files](' + absolute('/llms-full.txt') + ')',
  ];
  for (const lang of langs) {
    lines.push('', lang === 'zh' ? '## 中文' : '## English');
    const labels = lang === 'zh' ? ['今日', '历史'] : ['Today', 'History'];
    lines.push(
      '',
      `- [${labels[0]}](${absolute('/' + lang + '/')})`,
      `- [${labels[1]}](${absolute(archiveUrl(lang, 1))})`,
    );
    for (const entry of entries.slice(0, 10)) {
      const text = entry[lang];
      lines.push(
        `- [${entry.date} · ${trackName(entry, lang)} · ${label(text.title)}](${absolute(panelUrl(entry, lang))})`,
      );
    }
  }
  lines.push(
    '',
    '## Optional',
    '',
    '- [RSS 中文](' + absolute('/zh/feed.xml') + ')',
    '- [RSS English](' + absolute('/en/feed.xml') + ')',
    '- [Sitemap](' + absolute('/sitemap.xml') + ')',
    '',
  );
  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
