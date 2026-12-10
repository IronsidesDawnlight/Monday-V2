import {readFile, mkdir, writeFile, rename, rm} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {zipSync, strToU8} from 'fflate';

const [id, ...extra] = process.argv.slice(2);
if (!/^asdk_app_[a-zA-Z0-9_-]+$/.test(id ?? '') || extra.length) {
  console.error('Usage: npm run package:plugin -- <actual asdk_app_… ID of your Site app>');
  process.exit(2);
}

const root = new URL('../plugin/', import.meta.url);
const manifestPath = '.codex-plugin/plugin.json';
const manifest = JSON.parse(await readFile(new URL(manifestPath, root), 'utf8'));
const files = {};
for (const path of ['skills/monday-chat/SKILL.md', 'assets/monday.png']) {
  files[path] = new Uint8Array(await readFile(new URL(path, root)));
}
manifest.apps = './.app.json';
files[manifestPath] = strToU8(JSON.stringify(manifest, null, 2));
files['.app.json'] = strToU8(JSON.stringify({
  apps: {['dev-' + id.slice('asdk_app_'.length)]: {id}}
}, null, 2));

const directory = new URL('../dist/', import.meta.url);
await mkdir(directory, {recursive:true});
const target = new URL('monday-release-plugin.zip', directory);
const temp = new URL(randomUUID() + '.tmp', directory);
try {
  await writeFile(temp, zipSync(files));
  await rename(temp, target);
} finally {
  await rm(temp, {force:true});
}
console.log(fileURLToPath(target));
