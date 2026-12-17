import test from 'node:test';
import assert from 'node:assert/strict';
import { localizedSource, validateLocalizedLesson } from '../packages/localized-source.mjs';

test('a translation pair becomes one comment in either locale with identical code positions', () => {
  for (const [language, start, end] of [
    ['rust', '//', ''],
    ['javascript', '//', ''],
    ['css', '/*', ' */'],
    ['html', '<!--', ' -->'],
  ]) {
    const line = (text) => '  ' + start + ' ' + text + end + '\n';
    const file = {
      path: 'demo',
      language,
      content: line('[zh] 保留 None。') + line('[en] Keep None.') + '\n',
    };
    const before = file.content;
    assert.equal(localizedSource(file, 'zh').content, line('保留 None。') + '\n');
    assert.equal(localizedSource(file, 'en').content, line('Keep None.') + '\n');
    assert.equal(file.content, before);
  }
});

test('comment markers in string literals and templates remain data', () => {
  const content =
    'const url = "https://example.org/中文";\nconst sample = `\n// [zh] 原文\n// [en] Literal\n`;\n';
  const file = { path: 'source.js', language: 'javascript', content };
  for (const lang of ['zh', 'en']) assert.deepEqual(localizedSource(file, lang), file);
  assert.throws(
    () => validateLocalizedLesson('@@ file source.js javascript\n' + content),
    /at least one/,
  );
});

test('reject missing, unlabelled, misplaced or mismatched comments even after a valid pair', () => {
  const lesson = (text) =>
    '@@ file lib.js javascript\n// [zh] 捕获异常。\n// [en] Catch errors.\n' + text;
  validateLocalizedLesson(lesson('run();'));
  for (const bad of [
    '// [zh] 缺少译文。',
    '// [en] Missing.',
    '// 中文\n// English',
    '// [zh] 重试。\n  // [en] Retry.',
    '// [zh] 重试。\n// [en] 重试。',
    '// [zh] Retry.\n// [en] Retry.',
    'run(); // Retry.',
    '// [zh] 重试。 [en] Retry.\n// [en] Retry.',
  ])
    assert.throws(() => validateLocalizedLesson(lesson(bad)), /localized comments: lib.js/);
});

test('CSS declarations and closing braces use real line breaks, including nested rules', () => {
  const css = (body) => '@@ file demo.css css\n/* [zh] 标签。 */\n/* [en] Badge. */\n' + body;
  const block = `@supports selector(video:playing) {
  video:is(:paused, :playing) + #badge .fallback {
    display: none;
    content: ";{}";
    background: url(data:text/plain;a);
  }
}
`;
  validateLocalizedLesson(css(block));
  for (const packed of [
    'body { margin: 0; }',
    'body { margin: 0;\n}',
    'body {\n  margin: 0; color: red;\n}',
    'body {\n  margin: 0; }',
    block.replace('  }\n}', '  }}'),
  ])
    assert.throws(() => validateLocalizedLesson(css(packed)), /CSS layout: demo\.css:/);
});
