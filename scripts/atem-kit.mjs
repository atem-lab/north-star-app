// Moves the app to a tag of @atem-lab/kit (github.com/atem-lab/kit) and brings that tag's icons, so the two never part.
//   npm run atem-kit -- v0.5.4   install that tag, then its icons
//   npm run atem-kit             the icons of the tag installed now (package.json)
// The icons come from the tag's release (icons.zip, drawn by the kit's CI, so its CI must have finished): each file in
// public/ that the release has for North Star (icons/north-star/) becomes the release's, and index.html asks for a
// changed one with a new ?v=, so browsers fetch it again: index.html first, then the files, so a run stopped in between
// finds them still different next time and asks for them anew again. A failed download changes nothing in public/;
// with a tag, package.json has moved by then (run it again without the tag once the release is there).
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const asked = process.argv[2];
if (asked && !/^v\d+\.\d+\.\d+$/.test(asked)) { console.error(`atem-kit: '${asked}' is not a tag like v0.5.4`); process.exit(1); }
if (asked) execFileSync('npm', ['install', `github:atem-lab/kit#${asked}`], { cwd: root, stdio: 'inherit' });

const spec = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).dependencies['@atem-lab/kit'] || '';
const tag = spec.match(/#(v\d+\.\d+\.\d+)$/)?.[1];
if (!tag) { console.error(`atem-kit: package.json's @atem-lab/kit (${spec}) is not at a tag`); process.exit(1); }

const tmp = mkdtempSync(join(tmpdir(), 'atem-kit-'));
try {
  const res = await fetch(`https://github.com/atem-lab/kit/releases/download/${tag}/icons.zip`);
  if (!res.ok) throw new Error(`${tag} has no release with icons.zip (${res.status}); its CI may still be running`);
  writeFileSync(join(tmp, 'icons.zip'), Buffer.from(await res.arrayBuffer()));
  execFileSync('unzip', ['-q', join(tmp, 'icons.zip'), '-d', tmp]);
  const from = join(tmp, 'icons', 'north-star');
  if (!existsSync(from)) throw new Error(`${tag}'s icons.zip has no icons/north-star/`);
  const changed = [];
  for (const f of readdirSync(join(root, 'public'))) {
    const mine = join(root, 'public', f), theirs = join(from, f);
    if (!existsSync(theirs) || readFileSync(mine).equals(readFileSync(theirs))) continue;
    changed.push(f);
  }
  // index.html: "/favicon.ico" → "/favicon.ico?v=2", "?v=2" → "?v=3".
  const page = join(root, 'index.html');
  let html = readFileSync(page, 'utf8');
  for (const f of changed) {
    const at = new RegExp(`"/${f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:\\?v=(\\d+))?"`, 'g');
    html = html.replace(at, (_, v) => `"/${f}?v=${v ? Number(v) + 1 : 2}"`);
  }
  writeFileSync(page, html);
  for (const f of changed) copyFileSync(join(from, f), join(root, 'public', f));
  console.log(changed.length ? `atem-kit: icons from ${tag}: ${changed.join(' ')}` : `atem-kit: the icons are ${tag}'s`);
} catch (e) {
  console.error(`atem-kit: ${e.message}${asked ? `; package.json is at ${asked}: once the release is there, run npm run atem-kit (no tag) for its icons` : ''}`);
  process.exitCode = 1;
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
