
(function(){
 "use strict";
 if(window.getiWaitProgress)return;
 const SHOW_AFTER=180,QUIET=100,LINK_WINDOW=1600,MAX_BUSY_ONLY=90000;
 const style=document.createElement("style");style.id="geti-action-progress-style";style.textContent="\n/* Small, non-blocking feedback for deliberate actions; never affects exam timing. */\n#geti-action-progress[hidden]{display:none!important}\n#geti-action-progress{position:fixed!important;left:50%!important;bottom:calc(14px + env(safe-area-inset-bottom,0px))!important;transform:translateX(-50%)!important;z-index:2147483647!important;box-sizing:border-box!important;width:min(360px,calc(100vw - 28px))!important;max-width:360px!important;min-width:0!important;padding:10px 13px!important;margin:0!important;border:1px solid #d7e4f0!important;border-radius:12px!important;background:#fff!important;color:#123451!important;box-shadow:0 5px 24px #12345124!important;pointer-events:none!important;font:600 12px/1.45 Arial,sans-serif!important;text-align:left!important}\n#geti-action-progress .geti-action-progress-head{display:flex!important;align-items:center!important;justify-content:space-between!important;gap:12px!important;margin:0 0 5px!important;padding:0!important;color:#123451!important}\n#geti-action-progress .geti-action-percent{font-weight:800!important;font-variant-numeric:tabular-nums!important;color:#14763e!important}\n#geti-action-progress .geti-action-progress-rail{width:100%!important;height:6px!important;overflow:hidden!important;border-radius:10px!important;background:#e6eef6!important;margin:0!important}\n#geti-action-progress .geti-action-progress-fill{height:100%!important;border-radius:inherit!important;background:#159447!important;width:0%;transition:width .15s linear}\n#geti-action-progress[data-complete=\"true\"] .geti-action-progress-fill{background:#14834a!important}\n#geti-action-progress[data-complete=\"true\"] .geti-action-percent{color:#14834a!important}\n@media(prefers-reduced-motion:reduce){#geti-action-progress .geti-action-progress-fill{transition:none}}\n\n#geti-action-progress[data-inline=\"true\"]{position:relative!important;left:auto!important;bottom:auto!important;transform:none!important;margin:12px auto!important;width:min(360px,100%)!important;box-shadow:none!important;pointer-events:none!important}\n#geti-action-progress[data-inline=\"true\"] .geti-action-progress-head{justify-content:flex-end!important}\n#geti-action-progress[data-inline=\"true\"] .geti-action-progress-label{display:none!important}\n#geti-action-progress .geti-action-progress-rail{height:8px!important;background:#e0eee5!important}\n#geti-action-progress .geti-action-progress-fill{background:linear-gradient(90deg,#15803d,#22c55e)!important}\n#geti-action-progress[data-error=\"true\"] .geti-action-progress-fill{background:#b91c1c!important}\n";(document.head||document.documentElement).append(style);
 let average=1800;
 const statusFailures=new WeakMap();
 const statuses='[role="status"],[aria-live],.geti-sync-note,.loading,.loading-text,.status,.status-message,.message,.msg,.loading-message,[id*="loading" i],.exam-subtitle,.geti-exact-state,.myresult-empty,.result-box > p,.success,.error,.bad,[id*="status" i]';
 const waiting=/^(?:(?:opening|loading|resuming|checking|connecting|saving|submitting|processing|calculating|retrieving|verifying|generating|preparing|sending|synchronizing|syncing|signing|registering|authenticating|downloading|exporting|updating|working|creating|please wait|wait)(?:\b[^.!?]{0,110})?[.…]+|please wait|loading|wait|\.{3}|…)$/i;
 const isVisible=n=>!!(n?.isConnected&&n.getClientRects?.().length&&!n.closest('[hidden],[aria-hidden="true"],#geti-action-progress')&&getComputedStyle(n).visibility!=="hidden");
 const statusText=n=>String(n?.textContent||"").trim().replace(/\s+/g," ");
 function place(a){if(!view)return;const n=a.anchor;if(isVisible(n)&&!n.matches('button,input,textarea,select')&&n.parentElement){if(view.root.previousElementSibling!==n)n.insertAdjacentElement("afterend",view.root);view.root.dataset.inline="true";}else{if(view.root.parentElement!==document.body)document.body.append(view.root);view.root.dataset.inline="false";}}
 function learn(a){if(a.workAt!==null)average=Math.max(300,Math.min(20000,average*.75+(clock()-a.workAt)*.25));}
 function make(control,anchor,label){return {control,anchor,label,initialText:textOf(control),created:clock(),workAt:null,idleAt:null,pending:0,interval:null,expiry:null,shown:false,shownAt:0,percent:-1,failed:false,confirmed:false,stopped:false,explicit:false,statusOnly:false,floor:0};}
 
 const clock=()=>performance.now();
 const selector='button,input[type="button"],input[type="submit"],[role="button"],a.btn,a.button';
 let current=null,displayOwner=null,view=null;
 const busyWords=/\b(?:loading|opening|checking|verifying|registering|saving|preparing|submitting|sending|processing|downloading|generating|connecting|authenticating|signing|working|updating|exporting|creating|please wait)\b/i;
 function textOf(control){return String(control?.textContent||control?.value||"").trim();}
 function controlBusy(a){
  const b=a.control;
  if(!b?.isConnected)return false;
  if(b.getAttribute("aria-busy")==="true")return true;
  return (b.disabled===true||b.getAttribute("aria-disabled")==="true")&&busyWords.test(textOf(b))&&textOf(b)!==a.initialText;
 }
 function ensureView(){
  if(view?.root?.isConnected)return view;
  if(!document.body)return null;
  const root=document.createElement("div");root.id="geti-action-progress";root.hidden=true;
  const head=document.createElement("div");head.className="geti-action-progress-head";
  const label=document.createElement("span");label.className="geti-action-progress-label";label.setAttribute("role","status");label.textContent="Processing…";
  const percent=document.createElement("span");percent.className="geti-action-percent";percent.setAttribute("aria-hidden","true");percent.textContent="0%";
  const rail=document.createElement("div");rail.className="geti-action-progress-rail";rail.setAttribute("role","progressbar");rail.setAttribute("aria-label","Estimated processing progress");rail.setAttribute("aria-valuemin","0");rail.setAttribute("aria-valuemax","100");rail.setAttribute("aria-valuenow","0");
  const fill=document.createElement("div");fill.className="geti-action-progress-fill";
  head.append(label,percent);rail.append(fill);root.append(head,rail);document.body.append(root);
  view={root,label,percent,rail,fill};return view;
 }
 function paint(a,value,label){
  const v=ensureView();if(!v)return;
  if(displayOwner!==a){
   displayOwner=a;v.root.hidden=false;v.root.dataset.complete="false";v.fill.style.width="0%";v.percent.textContent="0%";v.rail.setAttribute("aria-valuenow","0");
   a.shownAt=clock();a.shown=true;a.percent=-1;
   place(a);
  }
  if(a.anchor&&!isVisible(a.anchor))place(a);
  if(label&&v.label.textContent!==label)v.label.textContent=label;
  if(value!==a.percent){
   a.percent=value;v.fill.style.width=value+"%";v.percent.textContent=value+"%";v.rail.setAttribute("aria-valuenow",String(value));
  }
 }
 function hide(a){
  if(displayOwner===a&&view){view.root.hidden=true;displayOwner=null;}
 }
 function stop(a,success){
  if(a.stopped)return;
  a.stopped=true;clearInterval(a.interval);clearTimeout(a.expiry);if(success)learn(a);else if(a.anchor)statusFailures.set(a.anchor,statusText(a.anchor));
  if(current===a)current=null;
  if(a.shown&&success&&displayOwner===a){
   paint(a,100,"Complete");view.root.dataset.complete="true";if(a.explicit&&view.root.parentElement!==document.body){document.body.append(view.root);view.root.dataset.inline="false";}
   setTimeout(()=>hide(a),180);
  }else hide(a);
 }
 function tick(a){
  if(current!==a||a.stopped){stop(a,false);return;}
  const t=clock(),pending=a.explicit||a.pending>0||controlBusy(a)||(a.statusOnly&&isVisible(a.anchor)&&waiting.test(statusText(a.anchor)));
  if(pending){
   if(a.workAt===null)a.workAt=t;
   a.idleAt=null;
   // A busy attribute without a tracked request must not leave a stale bar forever.
   if(t-a.workAt>MAX_BUSY_ONLY){stop(a,false);return;}
   if(a.immediate||t-a.workAt>=SHOW_AFTER){
    if(!a.shown)paint(a,0,a.label||"Processing…");
    else{
     // True byte-level progress is not available for ordinary requests.
     // This estimate never reaches 100 while anything is still pending.
     const elapsed=Math.max(0,t-a.shownAt),rtt=Number(navigator.connection?.rtt)||0,scale=Math.max(500,average,rtt*4)*(navigator.connection?.saveData?1.4:1),estimated=Math.min(95,Math.floor(a.floor+(95-a.floor)*(1-Math.exp(-elapsed/scale))));
     paint(a,Math.max(a.percent,a.floor,estimated),a.label||(t-a.workAt>12000?"Still processing…":"Processing…"));
    }
   }
  }else{
   if(a.workAt===null){return;}
   if(a.idleAt===null)a.idleAt=t;
   if(t-a.idleAt>=QUIET)stop(a,!a.failed&&a.confirmed);
  }
 }
 function monitor(a){
  if(a.stopped||current!==a)return;
  if(a.workAt===null)a.workAt=clock();
  a.idleAt=null;
  if(a.interval===null){a.interval=setInterval(()=>tick(a),80);}
  tick(a);
 }
 function actionFor(control){
  if(!control||control.disabled===true||control.getAttribute("aria-disabled")==="true")return;
  if(current&&!current.stopped&&current.control===control&&(current.pending>0||controlBusy(current)||clock()-current.created<100))return;
  if(current?.explicit)return;
  if(current)stop(current,false);
  if(displayOwner)hide(displayOwner);
  const a=make(control,null,"");
  current=a;
  // Fast local actions have no progress indicator and no ongoing timer.
  setTimeout(()=>{if(current===a&&!a.stopped&&controlBusy(a))monitor(a);},0);
  a.expiry=setTimeout(()=>{if(current===a&&a.workAt===null)stop(a,false);},LINK_WINDOW);
 }
 function observeHandler(element,property){
  // Dynamically assigned async handlers (including local PDF generation) may
  // have no network request or busy flag. Observe their existing return value.
  try{
   const original=element?.[property];
   if(typeof original!=="function"||original.getiWaitHandler)return;
   function wrapped(){
    const a=eligible(),result=original.apply(this,arguments);
    return track(result,a);
   }
   Object.defineProperty(wrapped,"getiWaitHandler",{value:true});
   element[property]=wrapped;
  }catch{}
 }
 document.addEventListener("click",event=>{
  if(event.isTrusted===false||event.button>0)return;
  const control=event.target?.closest?.(selector);
  if(control){
   if(current?.control===control&&!current.stopped&&(current.explicit||current.pending>0||controlBusy(current))&&clock()-current.created>75){event.preventDefault();event.stopImmediatePropagation();return;}
   actionFor(control);observeHandler(control,"onclick");
  }
 },true);
 document.addEventListener("submit",event=>{
  if(event.isTrusted===false)return;
  const control=event.submitter||event.target?.querySelector?.('button[type="submit"],input[type="submit"],button:not([type])');
  if(control){actionFor(control);observeHandler(event.target,"onsubmit");}
 },true);
 window.addEventListener("pagehide",()=>{if(current)stop(current,false);if(displayOwner)hide(displayOwner);});
 function eligible(){
  const a=current;
  return a&&!a.stopped&&(a.workAt!==null||clock()-a.created<LINK_WINDOW)?a:null;
 }
 function classify(value){
  if(value&&typeof value==="object"){
   if(typeof value.ok==="boolean"&&typeof value.status==="number"){
    if(value.type==="opaque")return null;
    return value.ok?null:false;
   }
   if(value.success===false||value.error)return false;
   if("data" in value&&"error" in value&&value.error===null)return true;
   if(value.success===true)return true;
  }
  return null; // "false" often means preventDefault, not a failed operation.
 }
 function track(promise,a=eligible()){
  if(!a||a.stopped||!promise||typeof promise.then!=="function")return promise;
  a.pending++;monitor(a);
  // Observe the same promise; preserve its identity, result, and rejection.
  Promise.resolve(promise).then(
   value=>{a.pending=Math.max(0,a.pending-1);const outcome=classify(value);if(outcome===false)a.failed=true;else if(outcome===true)a.confirmed=true;if(current===a&&!a.stopped)tick(a);},
   ()=>{a.pending=Math.max(0,a.pending-1);a.failed=true;if(current===a&&!a.stopped)tick(a);}
  ).catch(()=>{});
  return promise;
 }
 function relevantRequest(input,init){
  let url="";
  try{url=typeof input==="string"?input:String(input?.url||input);}catch{return true;}
  if(/^(?:blob:|data:)/i.test(url)||/\bgeti[-_]analytics\b/i.test(url)||/\/(?:assets|images|videos|fonts)\//i.test(url)||/\.(?:png|jpe?g|webp|gif|svg|ico|mp4|webm|woff2?|css|js)(?:[?#]|$)/i.test(url))return false;
  if(/geti-daily-preferences/i.test(url)&&typeof init?.body==="string"&&/"action"\s*:\s*"account_timezone"/.test(init.body))return false;
  return true;
 }
 // Install before the Supabase SDK captures fetch; no network requests are added.
 const nativeFetch=window.fetch;
 if(typeof nativeFetch==="function"){
  window.fetch=function(input,init){
   const a=eligible(),promise=nativeFetch.apply(window,arguments);
   if(a&&relevantRequest(input,init)){
    track(promise,a);
    Promise.resolve(promise).then(response=>{
     if(!response?.ok||response.type==="opaque")return;
     // Observe the consumer's existing parsing; never clone/download the body twice.
     for(const method of ["json","text"]){try{const original=response[method];if(typeof original!=="function")continue;response[method]=function(){const parsed=original.apply(this,arguments);track(parsed,a);Promise.resolve(parsed).then(value=>{try{const data=method==="text"?JSON.parse(value):value;const result=classify(data);if(result===false)a.failed=true;else if(result===true||Array.isArray(data))a.confirmed=true;}catch{}},()=>{});return parsed;};}catch{}}
    },()=>{});
   }
   return promise;
  };
 }
 function wrap(name){
  const original=window[name];if(typeof original!=="function"||original.getiWaitWrapped)return;
  function wrapped(){
   const a=eligible(),result=original.apply(this,arguments);
   return track(result,a);
  }
  Object.defineProperty(wrapped,"getiWaitWrapped",{value:true});
  window[name]=wrapped;
 }
 
 function status(node){
  if(!node||!isVisible(node)||!waiting.test(statusText(node)))return;
  const label=statusText(node);
  if(statusFailures.get(node)===label&&!eligible())return;
  if(current?.explicit){if(!current.anchor){current.anchor=node;if(current.shown)place(current);}return;}
  let a=eligible();
  if(!a){a=make(null,node,label);current=a;}
  a.anchor=node;a.label=label;a.statusOnly=true;monitor(a);if(a.shown)place(a);
 }
 function scan(node){
  if(!node)return;const el=node.nodeType===1?node:node.parentElement;
  if(!el||el.closest?.('#geti-action-progress,script,style,textarea,pre,code'))return;
  if(el.matches?.('[role="alert"],.error,.geti-advanced-error')&&isVisible(el)&&/\b(?:unable|error|failed to|timed out|try again|not confirmed|not saved)\b/i.test(statusText(el))&&current&&!current.explicit){stop(current,false);return;}
  const candidate=el.closest?.(statuses);if(candidate)status(candidate);
  if(el.matches?.(statuses)||(!el.children?.length&&el.matches?.("p,span,div,strong")))status(el);
  if(el.querySelectorAll){let count=0;for(const n of el.querySelectorAll(statuses)){status(n);if(++count>=40)break;}}
 }
 function observe(){
  if(!document.body)return;
  const mo=new MutationObserver(changes=>{for(const change of changes){
    if(change.target?.closest?.('#geti-action-progress'))continue;
    if(change.type==="characterData")scan(change.target);
    else if(change.type==="attributes")scan(change.target);
    else {if(change.target?.matches?.(statuses))scan(change.target);for(const node of change.addedNodes)scan(node);}
  }});
  mo.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:["aria-busy","hidden","aria-hidden"]});scan(document.body);
 }
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",observe,{once:true});else observe();
 function begin(options={}){
  if(current?.explicit)stop(current,false);
  let a=eligible()||make(null,options.anchor||null,options.label||"Processing…");current=a;a.explicit=true;a.immediate=!!options.immediate;a.anchor=options.anchor||a.anchor;a.label=options.label||a.label;a.floor=0;
  monitor(a);if(a.shown)place(a);
  return {
   stage(value,label){if(a.stopped)return;a.floor=Math.max(a.floor,Math.min(95,Math.max(0,Number(value)||0)));if(label)a.label=label;tick(a);},
   success(){stop(a,true);},fail(){stop(a,false);},cancel(){stop(a,false);}
  };
 }
 // XHR has a real byte counter where the server reports a length.
 if(window.XMLHttpRequest){const p=XMLHttpRequest.prototype,open=p.open,send=p.send;
  p.open=function(method,url){this.__getiProgressURL=url;return open.apply(this,arguments);};
  p.send=function(){const a=eligible();if(a&&relevantRequest(this.__getiProgressURL)){a.pending++;monitor(a);this.addEventListener("progress",e=>{if(e.lengthComputable&&e.total&&!a.explicit){a.floor=Math.max(a.floor,Math.min(95,Math.floor(95*e.loaded/e.total)));tick(a);}});this.addEventListener("loadend",()=>{a.pending=Math.max(0,a.pending-1);if(this.status<200||this.status>=300)a.failed=true;else{try{const value=this.responseType==="json"?this.response:JSON.parse(this.responseText);const result=classify(value);if(result===false)a.failed=true;else if(result===true||Array.isArray(value))a.confirmed=true;}catch{}}tick(a);},{once:true});}return send.apply(this,arguments);};
 }
 window.getiWaitProgress={track,wrap,status,begin};
 
})();
