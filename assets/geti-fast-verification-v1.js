/* GETI public certificate lookup — live official register only.
   No full-register download, offline verification, or cached verdicts. */
(() => {
  'use strict';
  const endpoint='https://syawyulrelrhjprnxdyn.supabase.co/functions/v1/geti-verify-certificate';
  const clean=value=>String(value??'').normalize('NFKC').trim().replace(/\s+/g,' ');
  const classify=value=>{
    const raw=clean(value), compact=raw.replace(/\s+/g,'').toUpperCase();
    if(!raw)return {raw,type:null,value:'',ready:false,automatic:false};
    const id=raw.match(/^(?:(?:GETI[\s-]*CERT|CERT)[\s-]*)?(\d{5,12})$/i);
    if(id)return {raw,type:'id',value:'GETI-CERT'+id[1],ready:true,automatic:true};
    if(/^\d+$/.test(compact)||/^(?:GETI[- ]*CERT|CERT)[- ]*\d*$/i.test(raw)||
       ['GETI-CERT','GETICERT','CERT'].some(prefix=>compact.length>=2&&prefix.startsWith(compact))){
      return {raw,type:'id',value:raw,ready:false,automatic:false};
    }
    return {raw,type:'name',value:raw,ready:true,automatic:raw.replace(/\s/g,'').length>=3};
  };
  async function request(type,value,signal,apiKey){
    const controller=new AbortController();
    const abort=()=>controller.abort();
    if(signal?.aborted)controller.abort();
    else signal?.addEventListener('abort',abort,{once:true});
    const timer=setTimeout(abort,30000);
    try{
      const url=endpoint+'?type='+encodeURIComponent(type)+'&value='+encodeURIComponent(value)+'&_t='+Date.now();
      const opts={method:'GET',cache:'no-store',signal:controller.signal};
      // The existing public Edge Function is callable without an API header;
      // use a simple CORS GET and retain the published-key fallback if required.
      let response=await fetch(url,opts);
      if(apiKey&&[401,403].includes(response.status))response=await fetch(url,{...opts,headers:{apikey:apiKey}});
      const data=await response.json();
      if(!response.ok||!data||data.success!==true||!Array.isArray(data.results)){
        throw Error(data?.message||'Official GETI register unavailable.');
      }
      return data.results;
    }finally{
      clearTimeout(timer);
      signal?.removeEventListener('abort',abort);
    }
  }
  function unique(records){
    const seen=new Set();
    return records.filter(r=>{
      if(!r||typeof r!=='object')return false;
      const id=clean(r.certificate_id||r.certificateId||r.id).toUpperCase();
      if(!/^GETI-CERT\d{5,12}$/.test(id)||seen.has(id))return false;
      seen.add(id);return true;
    });
  }
  function createSearch({input,onSearching,onResult,onError,onClear,onBusy,apiKey,includeNationality=false}){
    let timer=null,pending=null,revision=0;
    function cancel(){
      clearTimeout(timer);timer=null;
      revision++;
      if(pending)pending.controller.abort();
      pending=null;
      onBusy?.(false);
    }
    function descriptor(){return classify(input.value)}
    function key(q){return q.type+'|'+q.value.toUpperCase()}
    function search(){
      clearTimeout(timer);timer=null;
      const q=descriptor();
      if(!q.ready){
        cancel();
        if(!q.raw)onError('Please enter a Certificate ID or certificate holder name.');
        else onError('Enter the complete GETI Certificate ID (at least five digits).');
        return Promise.resolve();
      }
      const currentKey=key(q);
      if(pending?.key===currentKey)return pending.promise;
      cancel();
      const current=++revision, controller=new AbortController();
      onBusy?.(true);
      onSearching();
      const p={key:currentKey,controller,promise:null};
      pending=p;
      p.promise=(async()=>{
        try{
          let rows=await request(q.type,q.value,controller.signal,apiKey);
          if(includeNationality&&q.type==='name'&&rows.length===0){
            rows=await request('nationality',q.value,controller.signal,apiKey);
          }
          if(current!==revision||key(descriptor())!==currentKey)return;
          onResult(unique(rows),q);
        }catch(err){
          if(current!==revision||controller.signal.aborted)return;
          onError('The official GETI register is temporarily unavailable. Please try again.');
        }finally{
          if(current===revision){pending=null;onBusy?.(false);}
        }
      })();
      return p.promise;
    }
    function changed(event){
      const q=descriptor(), currentKey=key(q);
      if(pending?.key===currentKey)return;
      cancel();
      onClear();
      if(!q.automatic)return;
      onBusy?.(true);
      onSearching();
      if(event?.inputType==='insertFromPaste'||event?.inputType==='insertReplacementText')return search();
      // A complete ID or name can be searched automatically after a short
      // quiet period; Enter / Verify starts without any debounce.
      timer=setTimeout(search,q.type==='id'?80:180);
    }
    return {search,changed,cancel};
  }
  window.GETIFastVerification={classify,request,createSearch,unique};
})();
