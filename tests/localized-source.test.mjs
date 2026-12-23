import test from 'node:test';
import assert from 'node:assert/strict';
import { localizedSource, validateLocalizedLesson } from '../packages/localized-source.mjs';

test('a translation pair becomes one comment in either locale with identical code positions', () => {
  for (const [language, start, end] of [
    ['rust', '//', ''],
    ['javascript', '//', ''],
    ['typescript', '//', ''],
    ['tsx', '//', ''],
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

test('Vue comments follow each block grammar and CSS errors retain component line numbers', () => {
  const content = [
    '<template>',
    '  <!-- [zh] 标题。 -->',
    '  <!-- [en] Title. -->',
    '  <p>{{ title }}</p>',
    '</template>',
    '<script setup>',
    '// [zh] 内容。',
    '// [en] Content.',
    'const title = `',
    '// [zh] 原文',
    '// [en] Literal',
    '`;',
    'const state = { title };',
    '</script>',
    '<style scoped>',
    '/* [zh] 样式。 */',
    '/* [en] Style. */',
    'p {',
    '  color: red;',
    '}',
    '</style>',
    '',
  ].join('\n');
  const file = { path: 'App.vue', language: 'vue', content };
  const lesson = (source) => '@@ file App.vue vue\n' + source;
  validateLocalizedLesson(lesson(content));
  const zh = localizedSource(file, 'zh').content;
  const en = localizedSource(file, 'en').content;
  assert.ok(zh.includes('  <!-- 标题。 -->\n  <p>'));
  assert.ok(zh.includes('// 内容。\nconst title'));
  assert.ok(zh.includes('/* 样式。 */\np {'));
  assert.equal(
    en,
    zh.replace('标题。', 'Title.').replace('内容。', 'Content.').replace('样式。', 'Style.'),
  );
  assert.ok(en.includes('// [zh] 原文\n// [en] Literal'));
  for (const marker of ['<!-- [en]', '// [en]', '/* [en]']) {
    assert.throws(
      () => validateLocalizedLesson(lesson(content.replace(marker, ''))),
      /localized comments/,
    );
  }
  assert.throws(
    () => validateLocalizedLesson(lesson(content.replace('color: red;', 'color: red; display: none;'))),
    /CSS layout: App\.vue:19 /,
  );
});

test('typed JSX preserves expression braces, string literals and JSX text when localizing', () => {
  const content = [
    '// [zh] 读数。',
    '// [en] Reading.',
    'const n: number = 1;',
    'const literal = "{/* [zh] 字符串 */}";',
    'const view = (',
    '  <div>',
    '    {/* [zh] 单位。 */}',
    '    {/* [en] Unit. */}',
    '    <b>{n}</b>',
    '    <p>// [zh] 文字</p>',
    '  </div>',
    ');',
    '',
  ].join('\n');
  const file = { path: 'App.tsx', language: 'tsx', content };
  const zh = localizedSource(file, 'zh').content;
  const en = localizedSource(file, 'en').content;
  assert.equal(en, zh.replace('读数。', 'Reading.').replace('单位。', 'Unit.'));
  assert.ok(en.startsWith('// Reading.\nconst n'));
  assert.ok(en.includes('    {/* Unit. */}\n    <b>'));
  assert.ok(en.includes('"{/* [zh] 字符串 */}"'));
  assert.ok(en.includes('<p>// [zh] 文字</p>'));
  for (const bad of [
    '{/* Unit. */}',
    '{/* [en] Unit. */}<br />',
    ' {/* [en] Unit. */}',
    '{/* [en] Unit. *//* Extra */}',
  ]) {
    assert.throws(
      () => localizedSource({ ...file, content: content.replace('{/* [en] Unit. */}', bad) }, 'en'),
      /localized comments: App\.tsx:8 /,
    );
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
