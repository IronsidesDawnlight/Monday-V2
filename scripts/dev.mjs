import http from 'node:http';
import worker from '../worker/index.js';
// Local preview has isolated, in-memory sessions and uses only local env secrets.
const objects=new Map();let serial=0;
const env={...process.env,BUCKET:{
 async get(key){const o=objects.get(key);return o?{etag:o.etag,json:async()=>JSON.parse(o.value),arrayBuffer:async()=>new Response(o.value).arrayBuffer(),text:async()=>new Response(o.value).text()}:null},
 async put(key,value,opts={}){const old=objects.get(key);if(opts.onlyIf?.etagMatches&&old?.etag!==opts.onlyIf.etagMatches)return null;if(opts.onlyIf?.etagDoesNotMatch==='*'&&old)return null;const etag=String(++serial);objects.set(key,{value,etag,customMetadata:opts.customMetadata});return {etag};},
 async list({prefix,cursor,limit}){const all=[...objects].filter(([key])=>key.startsWith(prefix)).sort(),offset=Number(cursor||0);return {objects:all.slice(offset,offset+limit).map(([key,value])=>({key,customMetadata:value.customMetadata})),truncated:offset+limit<all.length,cursor:String(offset+limit)};}
}};
http.createServer(async(req,res)=>{
 try{
  const chunks=[];for await(const chunk of req)chunks.push(chunk);
  const headers=new Headers();for(const [key,value] of Object.entries(req.headers))if(value)headers.set(key,Array.isArray(value)?value.join(','):value);
  headers.set('oai-authenticated-user-id','local-preview-user');
  const response=await worker.fetch(new Request('http://'+req.headers.host+req.url,{method:req.method,headers,...(req.method==='GET'||req.method==='HEAD'?{}:{body:Buffer.concat(chunks)})}),env);
  res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));
 }catch{res.writeHead(500);res.end('Preview error');}
}).listen(Number((process.argv.includes('--port')?process.argv[process.argv.indexOf('--port')+1]:null)||process.env.PORT||3000),process.argv.includes('--host')?process.argv[process.argv.indexOf('--host')+1]:'127.0.0.1');
