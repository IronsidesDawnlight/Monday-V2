export const accountPanel = `<section id="account-panel" role="tabpanel" aria-labelledby="tab-account" hidden>
<h3>Account API key</h3><p>Your browser and plugin share this key. The server encrypts it before saving.</p>
<label for="account-key">OpenAI API Key</label>
<input id="account-key" type="password" autocomplete="off" spellcheck="false" maxlength="512">
<button type="button" id="key-save">Save key</button><button type="button" id="key-test">Test connection</button><button type="button" id="key-remove">Remove key</button>
<p id="key-status" role="status"></p>
<h3>Account data</h3><a href="/api/account/backup" download="monday-account.zip">Download account backup</a>
<p>Includes conversations, the Monday snapshot, settings, attachments and imported source text. Each ZIP can hold up to 24 MiB. Store your download securely.</p>
<label for="account-archive">Import a Monday ZIP backup</label><input type="file" id="account-archive" accept=".zip,application/zip">
<p>Imported conversations keep their temporary status. Duplicates are skipped and conflicting conversations are kept separately. Backups signed by this site can restore attachments and widgets. Other sites' backups restore conversation text.</p>
<label><input type="checkbox" id="account-restore-settings"> Also restore web and host settings</label>
<button type="button" id="account-import">Import and rebuild memory</button><p id="account-result" role="status"></p></section>`;

export function installAccountUI(api, loadSessions) {
  const el=id=>document.getElementById(id);
  async function keyAction(method) {
    const field=el('account-key'),status=el('key-status');
    try {
      const options={method};
      if(method==='PUT') {options.headers={'content-type':'application/json'};options.body=JSON.stringify({key:field.value.trim()});}
      const data=await api('/api/account/key',options);
      field.value='';
      status.textContent=(method==='POST'?"Connected.":'')+(data.configured?"Configured"+(data.suffix?"  · ending in  "+data.suffix:''):"No key configured");
    }catch(e){status.textContent=e.message;}
  }
  el('key-save').onclick=()=>keyAction('PUT');
  el('key-test').onclick=()=>keyAction('POST');
  el('key-remove').onclick=()=>{if(confirm("Remove the API key used by this account in the browser and plugin?"))keyAction('DELETE');};
  el('account-import').onclick=async event=>{
    const file=el('account-archive').files[0],status=el('account-result'),button=event.currentTarget;
    if(!file||file.size>24*1024*1024){status.textContent="Choose a Monday ZIP of up to 24 MiB.";return;}
    if(!confirm("Import these conversations into your account? If Monday memory is enabled for the web, your API key will be used to rebuild the snapshot. API charges may apply."))return;
    button.disabled=true;
    let result='';
    try {
      const data=await api('/api/account/backup'+(el('account-restore-settings').checked?'?restore_settings=1':''),{method:'POST',headers:{'content-type':'application/zip'},body:file});
      result="Imported  "+data.added+"  conversations, skipped  "+data.duplicates+"  duplicates and kept  "+data.conflicts+"  conflict copies."+(data.rich?'':"  Imported text from another site's backup.");
      status.textContent=result;await loadSessions();
      let job=data.job;
      while(job?.state==='running'){
        status.textContent=result+"  Rebuilding snapshot ·  "+job.phase;
        job=(await api('/api/memory/rebuild?scope=web',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({action:'step',job_id:job.job_id})})).job;
      }
      status.textContent=result+(job?.state==='completed'?"  Snapshot rebuilt.":data.note||(!data.memory_enabled?"  Monday memory is off.":''));
    }catch(e){status.textContent=result+' '+e.message+(result?"  You can resume the rebuild in web settings.":'');}
    finally{button.disabled=false;}
  };
  return ()=>keyAction('GET');
}
