/**
 * Os idiomas do Codex. O código é escrito em português; na montagem, cada frase que está em src/i18n/<idioma>.json
 * vira uma busca nesse arquivo. Uma frase com contas no meio vira uma só, com {0}, {1}… no lugar delas:
 *   <p>{have} de {all} conquistas</p>   ->   "{0} de {1} conquistas": "{0} of {1} achievements"
 *
 *   node tools/i18n.mjs        lista as frases da tela que ainda faltam em algum idioma
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseSync } from 'vite';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIR = path.join(ROOT, 'src/i18n');
/** Nunca aparecem na tela, ou já têm os idiomas delas. */
const SKIP = /shared[\\/]achievement|src[\\/]i18n/;

/** O texto de um JSX como o React o vê: sem as quebras de linha e o recuo do código. */
const clean = s => {
  const lines = s.split(/\r?\n/);
  return lines.map((l, i) => { let x = l.replace(/\t/g, ' '); if (i) x = x.trimStart(); if (i < lines.length - 1) x = x.trimEnd(); return x; }).filter(Boolean).join(' ');
};

/** Troca, no trecho de um nó, o que `found` disser. `found(chave)` decide se a frase tem tradução. */
export function translate(code, file, found) {
  const ast = parseSync(file, code, { lang: file.endsWith('x') ? 'tsx' : 'ts' }).program;
  let used = false;
  const call = (fn, key, args) => { used = true; return `${fn}(${JSON.stringify(key)}${args.length ? `, [${args.join(', ')}]` : ''})`; };
  const kids = n => Object.entries(n).flatMap(([k, v]) => (k === 'type' || k === 'parent' ? [] : Array.isArray(v) ? v : [v])).filter(v => v && typeof v === 'object' && typeof v.type === 'string');
  /** O código do nó, com as trocas dentro dele. */
  const text = n => {
    const edits = [];
    collect(n, edits, true);
    return apply(n.start, n.end, edits);
  };
  const apply = (start, end, edits) => {
    let out = '', at = start;
    for (const e of edits.sort((a, b) => a.start - b.start)) { out += code.slice(at, e.start) + e.text; at = e.end; }
    return out + code.slice(at, end);
  };
  const collect = (n, edits, self) => {
    if (/^TS/.test(n.type) && !/^TS(As|Satisfies|NonNull)/.test(n.type)) return;
    if (n.type === 'ImportDeclaration' || n.directive) return;
    if (n.type === 'TSAsExpression' || n.type === 'TSSatisfiesExpression') return collect(n.expression, edits, true);
    if (n.type === 'ExportNamedDeclaration' && n.source) return;
    if (n.type === 'Literal') { if (typeof n.value === 'string' && found(n.value)) edits.push({ start: n.start, end: n.end, text: call('__T', n.value, []) }); return; }
    if (n.type === 'TemplateLiteral' && n.expressions.length) {
      const key = n.quasis.map((q, i) => q.value.cooked + (i < n.expressions.length ? `{${i}}` : '')).join('');
      if (found(key)) { edits.push({ start: n.start, end: n.end, text: call('__T', key, n.expressions.map(text)) }); return; }
    } else if (n.type === 'TemplateLiteral') { if (found(n.quasis[0].value.cooked)) edits.push({ start: n.start, end: n.end, text: call('__T', n.quasis[0].value.cooked, []) }); return; }
    if (n.type === 'Property' || n.type === 'PropertyDefinition' || n.type === 'MethodDefinition') { if (n.computed) collect(n.key, edits); if (n.shorthand) { if (n.value?.type === 'AssignmentPattern') collect(n.value.right, edits); } else if (n.value) collect(n.value, edits); return; }
    if (n.type === 'JSXAttribute') {
      if (n.name.name === 'className' || !n.value) return;
      if (n.value.type === 'Literal') { if (found(n.value.value)) edits.push({ start: n.value.start, end: n.value.end, text: `{${call('__T', n.value.value, [])}}` }); return; }
      return collect(n.value, edits);
    }
    if (n.type === 'JSXElement' || n.type === 'JSXFragment') {
      if (n.openingElement) collect(n.openingElement, edits);
      let run = [];
      const flush = () => {
        const group = run; run = [];
        const key = group.map(c => (c.type === 'JSXText' ? clean(c.value) : null));
        if (!group.some((c, i) => key[i])) return group.forEach(c => c.type !== 'JSXText' && collect(c, edits));
        // comentários e o espaço em branco das pontas não fazem parte da frase
        let i = 0;
        const vars = [];
        const whole = group.map((c, k) => (c.type === 'JSXText' ? key[k] : c.expression.type === 'JSXEmptyExpression' ? '' : (vars.push(c), `{${i++}}`))).join('');
        const lead = /^\s*/.exec(whole)[0], tail = /\s*$/.exec(whole)[0];
        const msg = whole.trim();
        if (found(msg)) {
          const q = s => (s ? `{${JSON.stringify(s)}}` : '');
          edits.push({ start: group[0].start, end: group.at(-1).end, text: `${q(lead)}{${call('__J', msg, vars.map(v => text(v.expression)))}}${q(msg ? tail : '')}` });
        } else group.forEach(c => c.type !== 'JSXText' && collect(c, edits));
      };
      for (const c of n.children) { if (c.type === 'JSXText' || c.type === 'JSXExpressionContainer') run.push(c); else { flush(); collect(c, edits); } }
      flush();
      return;
    }
    for (const c of kids(n)) collect(c, edits);
  };
  const edits = [];
  for (const n of ast.body) collect(n, edits);
  const out = apply(0, code.length, edits);
  return used ? `import { __T, __J } from '/src/i18n.ts';\n${out}` : code;
}

const catalogs = () => Object.fromEntries(fs.readdirSync(DIR).filter(f => f.endsWith('.json')).map(f => [f.slice(0, -5), JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8'))]));

export function i18n() {
  let known = new Set();
  return {
    name: 'vice-codex-i18n',
    enforce: 'pre',
    buildStart() { known = new Set(Object.values(catalogs()).flatMap(c => Object.keys(c))); },
    transform(code, id) {
      const file = id.split('?')[0];
      if (!/[\\/]src[\\/].*\.tsx?$/.test(file) || SKIP.test(file) || /src[\\/](i18n|main)\.tsx?$/.test(file)) return null;
      return { code: translate(code, file, k => known.has(k)), map: null };
    },
  };
}

/** Parece texto de gente: tem acento, mais de uma palavra, começa com maiúscula, conta alguma coisa ("{0} metas") ou completa um nome (" curto"). Uma palavra minúscula sozinha ("passos") não dá para separar de um código: vai direto no arquivo do idioma. */
const human = s => /^\{\d\} [a-zà-ÿ]{3,}$|^ [a-zà-ÿ]{3,}$/.test(s) || /[A-Za-zÀ-ÿ]{2}/.test(s) && (/[À-ÿ]/.test(s) || /[a-zà-ÿ,.:!?] [A-Za-zÀ-ÿ0-9{]/.test(s) || /^[A-ZÀ-Ý][a-zà-ÿ]+/.test(s));
export function messages() {
  const all = new Map();
  for (const f of fs.readdirSync(path.join(ROOT, 'src'), { recursive: true }).map(String)) {
    if (!/\.tsx?$/.test(f) || SKIP.test(`src/${f}`) || /^(i18n|main)\.tsx?$/.test(f)) continue;
    translate(fs.readFileSync(path.join(ROOT, 'src', f), 'utf8'), f, k => { if (human(k) && !all.has(k)) all.set(k, f.replace(/\\/g, '/')); return false; });
  }
  const quiet = new Set(['image', 'file', 'photo', 'by', 'page', 'licence', 'id', 'icon', 'to', 'version', 'credit', 'markers', 'photos', 'color', 'shape', 'missions', 'sources', 'url', 'pt']);
  const walk = (v, f, k) => { if (Array.isArray(v)) v.forEach(x => walk(x, f, k)); else if (v && typeof v === 'object') for (const x in v) (!quiet.has(x) || (x === 'missions' && v[x][0]?.steps)) && walk(v[x], f, x); else if (typeof v === 'string' && human(v) && !all.has(v)) all.set(v, f); };
  for (const f of ['public/data/animals.json', 'public/data/missions.json', 'public/data/vehicles.json', 'public/data/weapons.json', 'src/content/news.json', 'public/map/map.json']) walk(JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8')), path.basename(f), '');
  return all;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const all = messages(), same = new Set(JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/i18n-same.json'), 'utf8')));
  let missing = 0;
  for (const [lang, c] of Object.entries(catalogs())) for (const [k, f] of all) if (!(k in c) && !same.has(k)) { missing++; if (missing <= 60) console.log(`${lang}  ${f}: ${k.slice(0, 140)}`); }
  console.log(`${all.size} frases, ${missing} sem tradução.`);
  process.exitCode = missing ? 1 : 0;
}
