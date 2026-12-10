import {zipSync, unzipSync, strToU8, strFromU8} from 'fflate';
import {boundedBytes} from './account.js';

const maxBytes = 24 * 1024 * 1024;
const uuid = '[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}';
const sessionPath = new RegExp('^('+uuid+')\\.json$');
const assetPath = new RegExp('^(?:attachments/'+uuid+'/(?:meta\\.json|data)|imports/'+uuid+'/source\\.txt)$');
const snapshot = 'memory/snapshot-v2.json';
const bytesOf = value => strToU8(JSON.stringify(value));
const hex = bytes => Array.from(new Uint8Array(bytes), n=>n.toString(16).padStart(2,'0')).join('');
const hash = async bytes => hex(await crypto.subtle.digest('SHA-256',bytes));
const idFrom = s => [s.slice(0,8),s.slice(8,12),s.slice(12,16),s.slice(16,20),s.slice(20,32)].join('-');

async function signature(env, inventory) {
  if (!env.MONDAY_ACCOUNT_MASTER) return null;
  const material = await crypto.subtle.importKey('raw',Uint8Array.from(atob(env.MONDAY_ACCOUNT_MASTER),c=>c.charCodeAt(0)),'HKDF',false,['deriveKey']);
  const key = await crypto.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt:strToU8('Monday V2'),info:strToU8('backup v1')},material,{name:'HMAC',hash:'SHA-256',length:256},false,['sign']);
  return hex(await crypto.subtle.sign('HMAC',key,bytesOf(inventory)));
}

export async function backup(req,{env,user,prefix,ChatError,writeSession,memory,settings,restoreSettings,rebuild}) {
  const bucket=env.BUCKET;
  const fail = (message,status=400) => {throw new ChatError(message,status);};
  if (req.method==='GET') {
    const files=Object.create(null), inventory=[];
    let size=0,cursor;
    do {
      const page=await bucket.list({prefix,cursor,limit:500});
      for(const o of page.objects) {
        const path=o.key.slice(prefix.length);
        if (!sessionPath.test(path)&&!assetPath.test(path)&&path!==snapshot) continue;
        if ((size+=o.size)>maxBytes-256000 || inventory.length>=1500) fail("Account data exceeds the single-backup limit of 24 MiB or 1,500 entries.",413);
        const object=await bucket.get(o.key);
        if (!object || (o.etag && object.etag!==o.etag)) fail("Data changed during export. Please retry.",409);
        files[path]=new Uint8Array(await object.arrayBuffer());
        inventory.push([path,await hash(files[path])]);
      }
      cursor=page.truncated?page.cursor:null;
    } while(cursor);
    for(const scope of ['web','host']) {
      const path='settings.'+scope+'.json';
      files[path]=bytesOf((await settings(scope)).settings);
      inventory.push([path,await hash(files[path])]);
    }
    files['manifest.json']=bytesOf({format:'monday-account',version:1,exported_at:new Date().toISOString(),inventory,signature:await signature(env,inventory)});
    const zip=zipSync(files,{level:0});
    if(zip.length>maxBytes) fail("Backup exceeds 24 MiB.",413);
    return new Response(zip,{headers:{'content-type':'application/zip','content-disposition':'attachment; filename="monday-account.zip"','cache-control':'no-store'}});
  }
  if(req.method!=='POST') fail('Method not allowed',405);
  if(req.headers.get('content-type')!=='application/zip') fail("Choose a Monday ZIP backup.",415);
  const data=await boundedBytes(req,maxBytes);
  let files,manifest,expanded=0;
  try {
    files=unzipSync(data,{filter:f=>{
      if(f.compression!==0 || (expanded+=f.size)>maxBytes || f.size!==f.originalSize) throw Error();
      return true;
    }});
    manifest=JSON.parse(strFromU8(files['manifest.json']));
  } catch {fail("Could not read this Monday ZIP backup.");}
  if(manifest?.format!=='monday-account'||manifest.version!==1||!Array.isArray(manifest.inventory)||manifest.inventory.length>1502) fail("Unsupported backup format or version.");
  const inventory=new Map();
  for(const item of manifest.inventory) {
    if(!Array.isArray(item)||item.length!==2) fail("Invalid backup inventory.");
    const [path,digest]=item;
    if(typeof path!=='string'||!(sessionPath.test(path)||assetPath.test(path)||path===snapshot||/^settings\.(web|host)\.json$/.test(path))||inventory.has(path)||!Object.hasOwn(files,path)||await hash(files[path])!==digest) fail("Backup inventory or checksum verification failed.");
    inventory.set(path,digest);
  }
  const rich=!!manifest.signature && manifest.signature===await signature(env,manifest.inventory);
  const profiles=new Map();
  if(new URL(req.url).searchParams.get('restore_settings')==='1'){
    for(const scope of ['web','host']){
      const path='settings.'+scope+'.json';
      if(!inventory.has(path))fail("The backup does not contain settings.");
      const patch=JSON.parse(strFromU8(files[path]));
      profiles.set(scope,patch);
    }
  }
  const sessions=[];
  for(const [path,digest] of inventory) {
    const match=sessionPath.exec(path);
    if(!match) continue;
    const s=JSON.parse(strFromU8(files[path]));
    if(s?.id!==match[1]||typeof s.title!=='string'||!Number.isFinite(Date.parse(s.created_at))||!Array.isArray(s.messages)||s.messages.some(m=>!m||!['user','assistant','unknown'].includes(m.role)||typeof m.content!=='string')) fail("Invalid conversation format in the backup.");
    sessions.push({digest,session:rich?s:{id:s.id,title:s.title.slice(0,120),created_at:s.created_at,updated_at:s.updated_at||s.created_at,source:'import',temporary:!!s.temporary,deleted_at:s.deleted_at||null,messages:s.messages.map(({role,content})=>({role,content}))}});
  }
  // Asset paths are immutable references. Check all collisions before inserting any session.
  if(rich) {
    const additions=[];
    for(const [path,digest] of inventory) if(assetPath.test(path)) {
      const old=await bucket.get(prefix+path);
      if(!old) additions.push(path);
      else if(await hash(await old.arrayBuffer())!==digest) fail("An attachment or source conflicts with an existing file. Conversation import stopped.",409);
    }
    for(const path of additions) {
      const ok=await bucket.put(prefix+path,files[path],{onlyIf:{etagDoesNotMatch:'*'}});
      if(!ok && await hash(await (await bucket.get(prefix+path)).arrayBuffer())!==inventory.get(path)) fail("The attachment changed during import. Please retry.",409);
    }
  }
  for(const [scope,patch] of profiles)await restoreSettings(scope,patch);
  let added=0,duplicates=0,conflicts=0,eligible=false;
  for(const {digest,session:s} of sessions) {
    const receipt=prefix+'account/imported/'+digest+'.json';
    if(await bucket.get(receipt)){duplicates++;continue;}
    let old=await bucket.get(prefix+s.id+'.json');
    const previous=old?new Uint8Array(await old.arrayBuffer()):null;
    if(previous && await hash(previous)===digest){duplicates++;continue;}
    if(previous && JSON.parse(strFromU8(previous)).backup_digest!==digest) {
      const sourceId=s.id;
      s.id=idFrom(await hash(strToU8('monday-conflict:'+sourceId+':'+digest)));
      s.backup_source_id=sourceId;
      old=await bucket.get(prefix+s.id+'.json');
      if(old && (await old.json()).backup_digest!==digest) fail("The destination conversation ID is in use.",409);
      conflicts++;
    }
    s.backup_digest=digest;
    delete s.codex_pending;
    if(!old) await writeSession(env,user,s);
    await memory.onTurn(s,false,false);
    if(!s.temporary&&!s.deleted_at) eligible=true;
    await bucket.put(receipt,bytesOf({id:s.id}));
    added++;
  }
  let job=null,note='';
  const enabled=(await settings('web')).settings.monday_memory_enabled;
  if(eligible&&enabled) {
    try{
      const prepared=await rebuild.call({action:'prepare',executor:'api',reasoning_effort:'medium'});
      job=(await rebuild.call({action:'start',job_id:prepared.job.job_id,confirmation_token:prepared.job.confirmation_token})).job;
    }catch(error){note=error instanceof ChatError?error.message:"Continue the rebuild in settings.";}
  }
  return Response.json({added,duplicates,conflicts,rich,job,note,memory_enabled:enabled},{headers:{'cache-control':'no-store'}});
}
