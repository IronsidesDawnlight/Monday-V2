import assert from 'node:assert/strict';
import {Script} from 'node:vm';
import {readFile} from 'node:fs/promises';
import worker from '../worker/index.js';
import {verifyPersona} from './check-persona.mjs';

await verifyPersona();
const objects = new Map();
let rev = 0;
const env = {
  MONDAY_ACCOUNT_MASTER: Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString('base64'),
  BUCKET: {
    async list({prefix}) { return {objects:[...objects.keys()].filter(k=>k.startsWith(prefix)).map(key=>({key})),truncated:false}; },
    async get(key) {
      const o=objects.get(key);
      return o && {etag:o.etag,json:async()=>JSON.parse(o.value)};
    },
    async put(key,value) { const etag=String(++rev); objects.set(key,{value,etag}); return {etag}; }
  }
};
async function request(path,method='GET',body,user='synthetic-a') {
  return worker.fetch(new Request('https://example.test'+path,{method,headers:{'content-type':'application/json',...(user?{'oai-authenticated-user-id':user}:{})},body:body===undefined?undefined:JSON.stringify(body)}),env);
}
const html=await (await request('/')).text();
assert.match(html,/<html lang="en">/);
assert.match(html,/<em>A personality experiment\. You may not like it\. It may not like you<\/em>\./);
new Script(html.match(/<script>([\s\S]*?)<\/script>/)[1]);
assert.equal((await request('/api/account/key','GET',undefined,'')).status,401);
assert.equal((await (await request('/api/account/key')).json()).configured,false);
assert.equal((await (await request('/api/sessions')).json()).sessions.length,0);
const key='sk-'+crypto.randomUUID();
assert.equal((await request('/api/account/key','PUT',{key})).status,200);
assert.equal((await (await request('/api/account/key','GET',undefined,'synthetic-b')).json()).configured,false);
await request('/api/settings','PATCH',{monday_memory_enabled:false,search_enabled:false});
const original=await readFile(new URL('../worker/monday-prompt.txt',import.meta.url),'utf8');
globalThis.fetch=async (url,opts)=>{
  assert.equal(url,'https://api.openai.com/v1/responses');
  assert.equal((new Headers(opts.headers)).get('authorization'),'Bearer '+key);
  assert.equal(JSON.parse(opts.body).instructions,original);
  return Response.json({status:'completed',output:[{type:'message',content:[{type:'output_text',text:'Fixture response.'}]}]});
};
const reply=await (await request('/api/chat','POST',{message:'Test the transport.',temporary:true})).json();
assert.equal(reply.reply,'Fixture response.');
assert.equal((await request('/api/sessions/'+reply.session_id,'GET',undefined,'synthetic-b')).status,404);
const rpc=(method,params)=>request('/mcp','POST',{jsonrpc:'2.0',id:1,method,params}).then(r=>r.json());
assert((await rpc('tools/list')).result.tools.some(t=>t.name==='chat'));
const resource=await rpc('resources/read',{uri:'ui://monday/widget-v2.html'});
assert.equal(resource.result.contents[0]._meta.ui.domain,'https://example.test');
console.log('Passed English page, account isolation, model transport, frozen persona and portable MCP origin checks.');
