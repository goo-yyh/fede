import { posix } from 'node:path';
import { createHash } from 'node:crypto';

// Only the contents of a lesson enter the module graph. Neither the static build nor
// the verifier imports the lesson itself, reads its imports from disk or evaluates JS.
async function compileVue({ path, content }) {
  const { parse, compileScript, compileStyle } = await import('vue/compiler-sfc');
  const { descriptor, errors } = parse(content, { filename: path, sourceMap: false });
  if (errors.length) throw errors[0];
  const { template, scriptSetup, styles } = descriptor;
  if (!template || !scriptSetup || descriptor.script || descriptor.customBlocks.length)
    throw Error(path + ' needs <template> and <script setup>');
  if (
    template.src ||
    template.lang ||
    scriptSetup.src ||
    ![undefined, 'js', 'ts'].includes(scriptSetup.lang) ||
    styles.some((s) => s.src || s.module || (s.lang && s.lang !== 'css'))
  )
    throw Error(path + ' expects local HTML, JS or TS, and CSS');
  if (
    /<script\b|<[a-z][^>]*\s(?:on[a-z]+\s*=|(?:href|src)\s*=\s*["']?\s*javascript:)/i.test(
      template.content,
    )
  )
    throw Error(path + ' use Vue event bindings');
  const id = 'data-v-' + createHash('sha256').update(path).digest('hex').slice(0, 8);
  const script = compileScript(descriptor, {
    id,
    inlineTemplate: true,
    templateOptions: { transformAssetUrls: false },
    genDefaultAs: '__sfc__',
    isProd: true,
    sourceMap: false,
    fs: { fileExists: () => false, readFile: () => undefined },
  });
  const css = styles.map(({ content, scoped }) => {
    const result = compileStyle({ filename: path, id, source: content, scoped: !!scoped, isProd: true });
    if (result.errors.length) throw result.errors[0];
    return result.code;
  });
  const scope = styles.some((s) => s.scoped) ? `__sfc__.__scopeId = "${id}";` : '';
  return {
    code: script.content + '\n' + scope + '\nexport default __sfc__;',
    moduleType: scriptSetup.lang || 'js',
    css: css.join('\n'),
  };
}

export async function compileComponents(files, runtime) {
  if (!files.some((f) => f.language === 'tsx' || f.language === 'vue')) return;
  const { build } = await import('rolldown');
  const { parseSync, Visitor } = await import('rolldown/utils');
  const vue = runtime === 'vue';
  const globals = vue ? { vue: 'Vue' } : { react: 'React', 'react-dom/client': 'ReactDOM' };
  const modules = new Map(files.map((f) => [f.path, f]));
  const styles = new Map();
  const jsxFiles = new Set();
  function checkModule(path, code, lang) {
    const ast = parseSync(path, code, { lang });
    if (ast.errors.length) throw Error(path + ': ' + ast.errors[0].message);
    if (ast.module.dynamicImports.length) throw Error(path + ' requires static imports');
    // Check the author's JSX before Rolldown lowers it to React.createElement.
    const factory = vue ? 'h' : 'createElement';
    const namespaces = new Set([vue ? 'Vue' : 'React']);
    for (const { moduleRequest, entries } of ast.module.staticImports) {
      if (moduleRequest.value !== runtime) continue;
      for (const { importName, localName } of entries) {
        if (importName.name === factory) throw Error(path + ' must use tags instead of ' + factory);
        if (importName.kind !== 'Name') namespaces.add(localName.value);
      }
    }
    new Visitor({
      JSXElement() {
        jsxFiles.add(path);
      },
      MemberExpression({ object, property }) {
        if (namespaces.has(object.name) && property.name === factory)
          throw Error(path + ' must use tags instead of ' + factory);
      },
    }).visit(ast.program);
  }
  try {
    const { output } = await build({
      input: vue ? 'main.js' : 'main.tsx',
      write: false,
      tsconfig: false,
      transform: { jsx: 'react' },
      external: Object.keys(globals),
      output: { format: 'iife', globals },
      plugins: [
        {
          name: 'lesson-files',
          resolveId(source, importer) {
            if (importer && !/^\.\.?\//.test(source)) throw Error('Unsupported import: ' + source);
            const path = importer ? posix.join(posix.dirname(importer.slice(1)), source) : source;
            if (!modules.has(path)) throw Error('Missing lesson file: ' + path);
            return '\0' + path;
          },
          async load(id) {
            const file = modules.get(id.slice(1));
            if (!file) throw Error('Unknown lesson module');
            const { path, language, content } = file;
            if (language === 'vue' && vue) {
              const { code, moduleType, css } = await compileVue(file);
              checkModule(path, code, moduleType);
              styles.set(path, css);
              return { code, moduleType };
            }
            const moduleType = { javascript: 'js', typescript: 'ts', tsx: 'tsx' }[language];
            if (!moduleType || (vue && moduleType === 'tsx')) throw Error('Unsupported module: ' + path);
            checkModule(path, content, moduleType);
            return { code: content, moduleType };
          },
        },
      ],
    });
    const [chunk] = output;
    if (output.length !== 1 || chunk.type !== 'chunk') throw Error('Expected one offline bundle');
    if (vue && !chunk.moduleIds.includes('\0App.vue')) throw Error('Mount App.vue from main.js');
    if (!vue && !chunk.moduleIds.some((id) => jsxFiles.has(id.slice(1))))
      throw Error('Write React markup as TSX tags');
    return {
      js: chunk.code,
      css: files
        .map((f) => styles.get(f.path))
        .filter(Boolean)
        .join('\n'),
    };
  } catch (error) {
    throw Error('Component preview: ' + error.message, { cause: error });
  }
}
