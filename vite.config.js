import {defineConfig} from 'vite';
import {cpSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync} from 'node:fs';
import {join, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const ROOT = dirname(fileURLToPath(import.meta.url));
// The band is finished work: every build takes its player and its recordings from reference/band as they are, so later tunes come along by themselves.
const band = {name: 'band', buildStart() {
  const from = join(ROOT, 'reference/band'), to = join(ROOT, 'public/band'); if (!existsSync(from)) return;
  const walk = (a, b) => { mkdirSync(b, {recursive: true}); for (const f of readdirSync(a, {withFileTypes: true})) { const x = join(a, f.name), y = join(b, f.name); if (f.isDirectory()) walk(x, y); else if (!/\.m?js$|^\./.test(f.name) && (!existsSync(y) || statSync(y).size !== statSync(x).size || statSync(y).mtimeMs < statSync(x).mtimeMs)) cpSync(x, y); } }; walk(from, to);
  const player = readFileSync(join(from, 'band.js'), 'utf8'), mine = join(ROOT, 'src/sound/band.js'); if (!existsSync(mine) || readFileSync(mine, 'utf8') !== player) writeFileSync(mine, player);
}};
// The page's door (src/entry.js) asks for the game only after a look at the browser. The game itself should be on its way by then.
const ahead = {name: 'ahead', transformIndexHtml: {order: 'post', handler(html, {bundle}) { const f = Object.values(bundle ?? {}).find(c => c.type === 'chunk' && c.name === 'main'); return f ? html.replace('</head>', `<link rel="modulepreload" crossorigin href="./${f.fileName}">\n</head>`) : html; }}};
// Relative paths, so the built game runs from any folder. The bake files stay as they are.
export default defineConfig({
  base: './', plugins: [band, ahead],
  server: {port: 5173, strictPort: true, host: '127.0.0.1'},
  preview: {port: 4173, strictPort: true, host: '127.0.0.1'},
  worker: {format: 'es'},
  build: {target: 'esnext', outDir: 'dist', assetsInlineLimit: 0, chunkSizeWarningLimit: 4000, rollupOptions: {output: {entryFileNames: 'assets/[name]-[hash].js', chunkFileNames: 'assets/[name]-[hash].js', assetFileNames: 'assets/[name]-[hash][extname]'}}},
});
