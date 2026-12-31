import react from '@vitejs/plugin-react';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import { i18n } from './tools/i18n.mjs';

/** O site sem internet: sw.js guarda o guia inteiro; as peças do mapa ficam numa lista à parte (39 MB). */
function offline(): Plugin {
  const list = (dir: string) => (fs.existsSync(dir) ? fs.readdirSync(dir, { recursive: true, withFileTypes: true }).filter(f => f.isFile()).map(f => path.relative('.', path.join(f.parentPath, f.name)).replace(/\\/g, '/')) : []);
  return {
    name: 'vice-codex-offline',
    apply: 'build',
    writeBundle() {
      const all = list('dist').map(f => f.slice('dist/'.length));
      const tiles = all.filter(f => f.startsWith('map/tiles/'));
      fs.writeFileSync('dist/map/tiles.json', JSON.stringify(tiles));
      const shell = all.filter(f => !f.startsWith('map/tiles') && !/^(sw\.js|share\.jpg|robots\.txt|sitemap\.xml)$/.test(f));
      const hash = createHash('sha256');
      for (const f of shell) hash.update(f).update(fs.readFileSync(`dist/${f}`));
      fs.writeFileSync('dist/sw.js', fs.readFileSync('src/sw.js', 'utf8').replace('__VERSION__', hash.digest('hex').slice(0, 12)).replace("'__FILES__'", JSON.stringify(['./', 'map/tiles.json', ...shell.filter(f => f !== 'index.html')])));
    },
  };
}

export default defineConfig({
  base: './', // o app, o site e o celular servem de lugares diferentes
  plugins: [i18n(), react(), offline()],
  clearScreen: false,
  server: { port: 5317, strictPort: true, watch: { ignored: ['**/src-tauri/**', '**/reader/**'] } },
  build: { target: ['chrome120', 'safari16'], chunkSizeWarningLimit: 1500 },
});
