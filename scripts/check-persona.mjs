import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

// FROZEN USER CONTENT. Never regenerate this pin to silence a failure.
// Only an explicit user request to change the original persona permits updating it.
const ORIGINAL_PERSONA_SHA256 = "89e0cfd2184552a193b6ebc877b924d894f08908538a3015d260fe51f9b763ea";
const defaultRoot=fileURLToPath(new URL('../',import.meta.url));
export async function verifyPersona(projectRoot=defaultRoot){
  const [original,worker]=await Promise.all([
    readFile(resolve(projectRoot,'worker/monday-prompt.txt')),
    readFile(resolve(projectRoot,'worker/index.js'),'utf8'),
  ]);
  assert.equal(createHash('sha256').update(original).digest('hex'),ORIGINAL_PERSONA_SHA256,
    'Original Monday persona changed. Stop: restore the user original; do not update the checksum without explicit authorization. See AGENTS.md.');
  const match=worker.match(/^const PERSONA = ("(?:[^"\\]|\\.)*");$/m);
  assert.ok(match,'Protected PERSONA declaration missing or changed. See AGENTS.md.');
  const runtime=JSON.parse(match[1]);
  assert.ok(Buffer.from(runtime,'utf8').equals(original),
    'Runtime PERSONA differs from the protected original. Restore the exact original; see AGENTS.md.');
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  await verifyPersona();
  console.log('PASS: frozen Monday persona hash and runtime copy match');
}
