import test from 'node:test';
import assert from 'node:assert/strict';
import { compileComponents } from '../packages/components-node.mjs';
import { buildPreview } from '../packages/preview.mjs';

const html = { path: 'index.html', language: 'html', content: '<div id="app"></div>' };
const vue = (content, entry = "import App from './App.vue'; createApp(App).mount('#app');") =>
  compileComponents(
    [
      html,
      { path: 'main.js', language: 'javascript', content: "import { createApp } from 'vue'; " + entry },
      { path: 'App.vue', language: 'vue', content },
    ],
    'vue',
  );
const react = (content) => compileComponents([{ path: 'main.tsx', language: 'tsx', content }], 'react');

test('component previews only resolve framework and declared lesson modules', async () => {
  for (const source of ['node:fs', 'https://example.com/remote.js', '../README.md', './absent.js']) {
    await assert.rejects(
      react(`import '${source}'; console.log(<div />);`),
      /Unsupported import|Missing lesson file/,
    );
  }
  await assert.rejects(react('const file = import(name); console.log(<p />);'), /static imports/);
  await assert.rejects(
    vue('<template><div /></template><script setup src="./absent.js"></script>'),
    /Component preview:/,
  );
});

test('renaming a render function or adding a token component does not meet the tag contract', async () => {
  await assert.rejects(react("console.log('<p />');"), /TSX tags/);
  await assert.rejects(
    react("import React from 'react'; const h = React.createElement; console.log(<div>{h('i')}</div>);"),
    /must use tags/,
  );
  await assert.rejects(react("import {createElement as h} from 'react'; h('p');"), /must use tags/);
  await assert.rejects(vue('<script setup>const a = 1;</script>'), /needs <template>/);
  const app = '<template><output>{{ n }}</output></template><script setup>const n = 1;</script>';
  await assert.rejects(vue(app, "createApp({}).mount('#app');"), /Mount App.vue/);
  await assert.rejects(vue(app.replace('<output>', '<output onclick="run()">')), /event bindings/);
  await assert.rejects(
    vue(app.replace('const n = 1;', "import { h } from 'vue'; const n = h('span');")),
    /must use tags/,
  );
});

test('Vue TS and scoped styles compile in memory, with no lesson execution or relaxed iframe CSP', async () => {
  const compiled = await vue(`
    <template><div>{{ text }}</div></template>
    <script setup lang="ts">const text: string = 'ok';</script>
    <style scoped>div { color: green; }</style>`);
  const scope = compiled.css.match(/div\[(data-v-\w+)\]/)?.[1];
  assert.ok(scope && compiled.js.includes(scope));
  const preview = buildPreview([html], 'test', '/* library */', 'zh', compiled);
  assert.ok(preview.includes(compiled.css) && preview.includes(compiled.js));
  assert.match(preview, /script-src 'unsafe-inline';/);
  assert.doesNotMatch(preview, /unsafe-eval|new Function|<script setup/);
  const js = await react("throw Error('iframe only'); console.log(<p />);");
  assert.ok(js.js.includes('iframe only'));
});
