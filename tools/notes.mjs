// Texto da versão no GitHub, tirado das novidades do app: node tools/notes.mjs > notas.md
// Falha quando a versão do package.json não tem novidades escritas: assim nenhuma atualização sai sem contar o que mudou.
import fs from 'node:fs';
const read = f => JSON.parse(fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'));
const { version } = read('package.json');
const n = read('src/content/news.json')[0];
const app = read('src-tauri/tauri.conf.json').version;
if (n.version !== version || app !== version) { console.error(`Versões diferentes: package.json ${version}, app ${app}, novidades ${n.version}. Escreva as novidades em src/content/news.json.`); process.exit(1); }
if (process.argv[2] === '--title') { console.log(`VIce Codex ${version.replace(/^(\d+\.\d+)\.0(?=-|$)/, '$1').replace(/-beta\.(\d+)$/, (_, b) => ` beta${b === '1' ? '' : ` ${b}`}`)}`); process.exit(); }
console.log(`## ${n.title}\n\n${n.intro}\n\n${n.items.map(i => `- **${i.title}.** ${i.text}`).join('\n')}`);
