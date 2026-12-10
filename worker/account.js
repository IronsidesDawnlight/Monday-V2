const utf8 = new TextEncoder();
const encode = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes)));
const decode = value => Uint8Array.from(atob(value), c => c.charCodeAt(0));

export async function boundedBytes(request, limit) {
  if (Number(request.headers.get('content-length')) > limit) throw Object.assign(Error("File exceeds the size limit."), {status:413});
  const reader = request.body?.getReader();
  if (!reader) return new Uint8Array();
  const chunks = [];
  let size = 0;
  try {
    for (;;) {
      const {done, value} = await reader.read();
      if (done) break;
      size += value.length;
      if (size > limit) {
        await reader.cancel();
        throw Object.assign(Error("File exceeds the size limit."), {status:413});
      }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
  return bytes;
}

export async function accountFingerprint(user) {
  const digest=await crypto.subtle.digest('SHA-256',utf8.encode('monday-account:'+user));
  return Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
}

export function accountKeys(env, user, prefix, ChatError) {
  const path = prefix + 'account/key.json';
  const context = utf8.encode(path);
  async function cipher() {
    if (!env.MONDAY_ACCOUNT_MASTER) throw new ChatError("The site has not configured encryption for account keys.",503);
    return crypto.subtle.importKey('raw',decode(env.MONDAY_ACCOUNT_MASTER),'AES-GCM',false,['encrypt','decrypt']);
  }
  const record = async () => {
    const object = await env.BUCKET.get(path);
    return object ? object.json() : null;
  };
  async function resolve() {
    const saved = await record();
    if (!saved) return null;
    if (!saved.data) return null;
    const bytes = await crypto.subtle.decrypt({name:'AES-GCM',iv:decode(saved.iv),additionalData:context},await cipher(),decode(saved.data));
    return new TextDecoder().decode(bytes);
  }
  async function handle(request) {
    if (request.method === 'PUT') {
      if (!request.headers.get('content-type')?.startsWith('application/json')) throw new ChatError("JSON required.",415);
      const input = JSON.parse(new TextDecoder().decode(await boundedBytes(request,2048)));
      if (typeof input.key !== 'string' || !/^sk-[A-Za-z0-9_-]{12,500}$/.test(input.key)) throw new ChatError("Invalid API key format.");
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const data = await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:context},await cipher(),utf8.encode(input.key));
      await env.BUCKET.put(path,JSON.stringify({iv:encode(iv),data:encode(data),suffix:input.key.slice(-4)}));
    } else if (request.method === 'DELETE') {
      await env.BUCKET.put(path,'{}');
    } else if (request.method === 'POST') {
      const key = await resolve();
      if (!key) throw new ChatError("Set your account API key first.");
      const response = await fetch('https://api.openai.com/v1/models',{headers:{Authorization:'Bearer '+key},signal:AbortSignal.timeout(15000)});
      await response.body?.cancel();
      if (!response.ok) throw new ChatError("Model list connection test failed (HTTP  "+response.status+').',422);
    } else if (request.method !== 'GET') throw new ChatError('Method not allowed',405);
    const saved = await record();
    return {configured:!!saved?.data,suffix:saved?.suffix||null};
  }
  return {resolve,handle};
}
