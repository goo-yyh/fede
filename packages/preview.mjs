/**
 * Standalone source for an opaque-origin iframe. Never insert this document in
 * the parent DOM. Used verbatim by the verifier and the interactive reader.
 * @param {{path:string,language:string,content:string}[]} files
 * @param {string} [session]
 * @param {string} [libraries]
 * @param {'zh'|'en'} [lang] Default for examples without an explicit document language.
 * @param {{js:string,css:string}} [compiled] Precompiled component modules, never run in the reader.
 */
export function buildPreview(files, session = '', libraries = '', lang = 'en', compiled) {
  const html = files.find((file) => file.path === 'index.html')?.content;
  if (!html || !/^[a-z0-9-]*$/i.test(session)) throw new Error('Invalid preview');
  const by = (language) => files.filter((f) => f.language === language).map((f) => f.content);
  const css = by('css')
    .concat(compiled?.css || [])
    .join('\n')
    .replace(/<\/style/gi, '<\\/style');
  const js = [libraries, ...(compiled ? [compiled.js] : by('javascript'))]
    .filter(Boolean)
    .map((src) => '<script>' + src.replace(/<\/script/gi, '<\\/script') + '</script>')
    .join('\n');
  const monitor = `<script>(() => {
    document.documentElement.lang ||= '${lang === 'zh' ? 'zh' : 'en'}';
    const send = (type, message = '') => parent.postMessage({session:'${session}', type, message:String(message).slice(0,500)}, '*');
    addEventListener('error', event => send('error', event.message));
    addEventListener('unhandledrejection', event => send('error', event.reason));
    addEventListener('load', () => send('ready'));
  })()</script>`;
  const head = `<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; media-src blob:; connect-src 'none'; form-action 'none'; base-uri 'none'; object-src 'none'"><meta name="viewport" content="width=device-width, initial-scale=1"><style>body{font:16px/1.5 system-ui;color:#27231e;overflow-wrap:anywhere}*,*::before,*::after{box-sizing:border-box}button{cursor:pointer}\n${css}</style>${monitor}`;
  let doc = html.replace(/^\s*<!doctype html>/i, '');
  if (/<head(?:\s[^>]*)?>/i.test(doc)) doc = doc.replace(/<head(?:\s[^>]*)?>/i, (tag) => tag + head);
  else if (/<html(?:\s[^>]*)?>/i.test(doc))
    doc = doc.replace(/<html(?:\s[^>]*)?>/i, (tag) => tag + '<head>' + head + '</head>');
  else doc = head + doc;
  const end = doc.search(/<\/body\s*>|<\/html\s*>/i);
  return '<!doctype html>' + (end < 0 ? doc + js : doc.slice(0, end) + js + doc.slice(end));
}
