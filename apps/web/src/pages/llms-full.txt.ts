import { absolute, entries, langs, trackName, url } from '../lib/content.ts';

function fence(content: string, language: string) {
  let width = 3;
  for (const [run] of content.matchAll(/`+/g)) width = Math.max(width, run.length + 1);
  const ticks = '`'.repeat(width);
  return `${ticks}${language}\n${content.replace(/\n$/, '')}\n${ticks}`;
}

export function GET() {
  const lines = [
    '# fede.day',
    '',
    '> 双语技术精读。每篇末尾列出两种语言共用的完整实现和参考来源。',
    '',
    'Each bilingual article ends with its shared source files and references.',
    '',
  ];
  for (const entry of entries) {
    for (const lang of langs) {
      const text = entry[lang];
      const page = absolute(url(entry, lang));
      lines.push(
        `## ${entry.date} · ${trackName(entry, lang)} · ${text.title}`,
        '',
        `[${page}](${page})`,
        '',
        text.summary,
        '',
        text.focus,
        '',
      );
      for (const section of entry.sections[lang]) {
        const body = section.body.replace(
          /^\{\{code:([^:]+):(\d+)-(\d+)\}\}$/gm,
          (_marker, file, first, last) => `\`${file}#L${first}-L${last}\``,
        );
        lines.push(body, '');
      }
      lines.push(lang === 'zh' ? '### 验证结果' : '### Verified result', '', text.result, '');
      if (text.reason) lines.push(text.reason, '');
    }
    lines.push('### 环境与源码 / Environment and source', '', entry.environment, '');
    if (entry.output) lines.push(fence(entry.output, 'text'), '');
    for (const file of entry.files) {
      lines.push(`#### \`${file.path}\``, '', fence(file.content, file.language), '');
    }
    lines.push('### 来源 / References', '');
    for (const source of entry.sources) {
      const details = [source.date === 'living' ? '' : source.date, source.status, source.version]
        .filter(Boolean)
        .join(' · ');
      lines.push(`- [${source.title}](${source.url}) — ${details}`);
    }
    lines.push('', '---', '');
  }
  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
