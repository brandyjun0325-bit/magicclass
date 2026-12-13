// 모듈(js/*.js)을 하나의 일반 스크립트(js/app.bundle.js)로 묶습니다.
// → index.html 을 더블클릭(file://)해도 실행되고, 서버 없이도 동작합니다.
// 사용: node tools/build.mjs   (소스 수정 후 다시 실행)
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const ENTRY = 'js/main.js';

const modules = new Map(); // id -> {code, deps}
const order = [];

function transform(id, src) {
  const deps = [];
  const exportsList = [];
  const dir = posix.dirname(id);
  let code = src.replace(/^import\s+([\s\S]+?)\s+from\s+['"](.+?)['"];?[ \t]*$/gm, (_, spec, from) => {
    const dep = posix.normalize(posix.join(dir, from));
    deps.push(dep);
    const parts = [];
    const m = spec.match(/^([A-Za-z_$][\w$]*)?\s*,?\s*(\{[^}]*\})?$/);
    if (!m) throw new Error(`${id}: 지원하지 않는 import 형식: ${spec}`);
    const v = JSON.stringify(dep);
    if (m[1]) parts.push(`const ${m[1]} = __req(${v}).default;`);
    if (m[2]) parts.push(`const ${m[2].replace(/\s+as\s+/g, ': ')} = __req(${v});`);
    return parts.join(' ');
  });
  code = code.replace(/^export\s+default\s+class\s+([A-Za-z_$][\w$]*)/gm, (_, n) => { exportsList.push(['default', n]); return `class ${n}`; });
  code = code.replace(/^export\s+(async\s+function|function|class|const|let)\s+([A-Za-z_$][\w$]*)/gm, (_, kw, n) => { exportsList.push([n, n]); return `${kw} ${n}`; });
  if (/^\s*(import|export)\s/m.test(code)) throw new Error(`${id}: 변환되지 않은 import/export가 남아 있습니다.`);
  code = code.replace(/import\.meta\.url/g, '__base');
  code += `\n${exportsList.map(([k, n]) => `__exports.${k} = ${n};`).join('\n')}\n`;
  return { code, deps };
}

function visit(id) {
  if (modules.has(id)) return;
  const src = readFileSync(join(ROOT, id), 'utf8');
  const mod = transform(id, src);
  modules.set(id, mod);
  mod.deps.forEach(visit);
  order.push(id);
}
visit(ENTRY);

const out = [
  '/* 무브런 모션 아케이드 - 자동 생성 파일입니다. 직접 수정하지 말고 js/ 폴더 수정 후 `node tools/build.mjs` 실행 */',
  '(function () {',
  "'use strict';",
  "var __base = (document.currentScript && document.currentScript.src) || new URL('js/app.bundle.js', document.baseURI).href;",
  'var __defs = {}, __cache = {};',
  'function __req(id) { if (__cache[id]) return __cache[id]; var e = __cache[id] = {}; __defs[id](e); return e; }',
  ...order.map((id) => `__defs[${JSON.stringify(id)}] = function (__exports) {\n${modules.get(id).code}};`),
  `__req(${JSON.stringify(ENTRY)});`,
  '})();',
  '',
].join('\n');

writeFileSync(join(ROOT, 'js/app.bundle.js'), out);
console.log(`js/app.bundle.js 생성 완료 (${order.length}개 모듈, ${(out.length / 1024).toFixed(1)}KB)`);
export { out };
