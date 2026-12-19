import esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.join(root, 'dist');

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

await esbuild.build({
  entryPoints: [path.join(root, 'src', 'main.ts')],
  outfile: path.join(outDir, 'main.js'),
  bundle: true,
  format: 'cjs',
  platform: 'browser',
  target: ['es2018'],
  external: ['obsidian'],
  sourcemap: false,
  minify: false,
  legalComments: 'none',
  footer: { js: 'module.exports = module.exports.default;' },
});

// 发布包只包含 main.js / manifest.json / styles.css，不携带 data.json、备份或用户附件
for (const name of ['manifest.json', 'styles.css']) {
  fs.copyFileSync(path.join(root, name), path.join(outDir, name));
}

console.log('built dist/: main.js, manifest.json, styles.css');
