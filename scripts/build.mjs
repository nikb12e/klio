/* Builds the game into dist/: bundles the code, copies the page, the study material and the assets. */
import { build } from 'esbuild';
import { cp, mkdir, rm, copyFile, writeFile } from 'node:fs/promises';

const out = 'dist';
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });

await build({
  entryPoints: ['src/main.js'],
  bundle: true,
  format: 'esm',
  minify: true,
  target: 'es2020',
  outfile: `${out}/game.js`,
  logLevel: 'warning',
});

await copyFile('src/index.html', `${out}/index.html`);
await copyFile('src/data_raw.js', `${out}/data.js`);
for (const dir of ['m', 't', 'hdri']) await cp(`public/${dir}`, `${out}/${dir}`, { recursive: true });
for (const f of ['favicon-32.png', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'icon.svg']) await copyFile(`public/icons/${f}`, `${out}/${f}`);

const manifest = {
  name: 'Klio · A Clan Through Time',
  short_name: 'Klio',
  description: 'A 3D strategy game for learning history with spaced repetition.',
  start_url: '/',
  display: 'standalone',
  orientation: 'any',
  background_color: '#0b1622',
  theme_color: '#0b1622',
  icons: [
    { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
    { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ],
};
await writeFile(`${out}/manifest.webmanifest`, JSON.stringify(manifest, null, 2));
console.log('Built into dist/');
