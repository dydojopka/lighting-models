import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmdirSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// Сборка: node build-html.mjs [путь-к-marp-cli.js]
// Если путь опущен, используется локальный пакет @marp-team/marp-cli.
const dir = dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const cli = process.argv[2]
  ? resolve(process.argv[2])
  : require.resolve('@marp-team/marp-cli/marp-cli.js');
const scratch = mkdtempSync(join(tmpdir(), 'lighting-marp-'));
const exported = join(scratch, 'slides.html');

try {
  execFileSync(process.execPath, [cli, 'Презентация.md', '--html', '-o', exported], {
    cwd: dir,
    stdio: 'inherit',
  });
  const slides = readFileSync(exported, 'utf8');
  const playback = readFileSync(join(dir, 'video', 'playback.js'), 'utf8');
  const bodyEnd = slides.lastIndexOf('</body>');
  if (bodyEnd < 0) throw new Error('В HTML Marp не найден закрывающий тег body.');

  const html = slides.slice(0, bodyEnd) + '<script>\n' + playback + '</script>\n' + slides.slice(bodyEnd);
  const mime = { png: 'image/png', svg: 'image/svg+xml', mp4: 'video/mp4' };
  const embedded = new Map();
  const standalone = html.replace(/(?:assets|Pudge\/PNG|video)\/[a-z\d-]+\.(png|svg|mp4)\b/g, (file, ext) => {
    if (!embedded.has(file)) {
      const base64 = readFileSync(join(dir, file)).toString('base64');
      embedded.set(file, `data:${mime[ext]};base64,${base64}`);
    }
    return embedded.get(file);
  });
  writeFileSync(join(dir, 'Презентация.html'), standalone);
  console.log(`Презентация.html · встроено файлов: ${embedded.size}`);
} finally {
  rmSync(exported, { force: true });
  rmdirSync(scratch);
}
