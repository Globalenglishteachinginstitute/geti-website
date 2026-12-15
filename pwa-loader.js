(() => {
  // iOS / PWA metadata injected without changing GETI functions.
  const ensureMeta = (name, content) => {
    if (!document.querySelector(`meta[name="${name}"]`)) {
      const meta = document.createElement('meta');
      meta.name = name;
      meta.content = content;
      document.head.appendChild(meta);
    }
  };
  ensureMeta('apple-mobile-web-app-capable', 'yes');
  ensureMeta('apple-mobile-web-app-status-bar-style', 'default');
  ensureMeta('mobile-web-app-capable', 'yes');

  // Register the GETI service worker.
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/service-worker.js', { scope: '/' })
        .catch(err => console.warn('GETI PWA service worker:', err));
    });
  }

  // Keep the install entry available in the browser even without a native prompt.
  function installHelp(){
    const ua = navigator.userAgent || '';
    const ios = /iPhone|iPod|iPad/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const guide = ios ? 'Open GETI in Safari. Tap Share, choose Add to Home Screen, then tap Add.'
      : /Android/i.test(ua) ? 'Open GETI in Chrome. Tap ⋮ and choose Add to Home screen or Install app.'
      : /Macintosh/i.test(ua) && !/Chrome|Edg/i.test(ua) ? 'Open GETI in Safari and choose File → Add to Dock, if available.'
      : 'Open GETI in Chrome or Edge. Look for the install icon in the address bar or the install option in the browser menu.';
    window.alert('INSTALL GETI APP\n\n'+guide+'\n\nIf already installed, open GETI from your apps.');
  }
  let deferredPrompt = null;
  let installBtn = null;
  let installed = !!navigator.standalone || window.matchMedia('(display-mode: standalone)').matches;

  const createInstallButton = () => {
    if (installBtn) return;
    installBtn = document.createElement('button');
    installBtn.id = 'getiInstallApp';
    installBtn.type = 'button';
    installBtn.textContent = '⬇ INSTALL GETI APP';
    installBtn.setAttribute('aria-label', 'Install GETI App');
    Object.assign(installBtn.style, {
      position: 'fixed',
      right: '16px',
      bottom: 'calc(16px + env(safe-area-inset-bottom, 0px))',
      zIndex: '2147483645',
      border: '0',
      borderRadius: '999px',
      padding: '12px 18px',
      background: '#082e5d',
      color: '#ffffff',
      fontWeight: '800',
      boxShadow: '0 8px 24px rgba(0,0,0,.20)',
      cursor: 'pointer',
      fontSize: '13px'
    });

    installBtn.addEventListener('click', async () => {
      if (installed) return window.alert('GETI is already installed on this device.');
      if (location.protocol === 'file:') {
        window.open('https://getienglish.com/?install=1','_blank','noopener');
        return;
      }
      const prompt = deferredPrompt;
      if (!prompt) return installHelp();
      deferredPrompt = null;
      try {
        await prompt.prompt();
        await prompt.userChoice;
      } catch { installHelp(); }
    });

    document.body.appendChild(installBtn);
    if (new URLSearchParams(location.search).get('install') === '1') {
      installBtn.style.bottom = 'auto';
      installBtn.style.top = 'calc(12px + env(safe-area-inset-top, 0px))';
      installBtn.style.right = '50%';
      installBtn.style.transform = 'translateX(50%)';
    }
  };

  if (document.body) createInstallButton();
  else document.addEventListener('DOMContentLoaded', createInstallButton, {once:true});
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    deferredPrompt = event;
    createInstallButton();
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    installed = true;
  });
})();

;(()=>{
if(!['/','/index.html'].includes(location.pathname)||window.top!==window||document.getElementById('geti-cloud-bell'))return;
const root=document.createElement('div');root.id='geti-cloud-bell';
root.style.cssText='position:fixed;right:12px;bottom:calc(74px + env(safe-area-inset-bottom));z-index:2147483646';
document.body.append(root);
const ui=root.attachShadow({mode:'open'});
ui.innerHTML=`<style>
*{box-sizing:border-box} :host{font:14px/1.45 system-ui;color:#132c4d;text-align:left}
section,aside,#bell{background:white;box-shadow:0 6px 32px #0c234338;border:1px solid #dae3ef;border-radius:20px}
section,aside{width:min(366px,calc(100vw - 24px));margin-bottom:10px;padding:15px;max-height:calc(100dvh - 155px);overflow:auto;overscroll-behavior:contain}
button,select{font:inherit;border:0;border-radius:18px;background:#eff4fa;color:#17457d;padding:8px 12px;cursor:pointer;font-weight:600}
button:hover,button.active{background:#daeaff;color:#075ac9}
#bell{position:relative;float:right;padding:10px;width:48px;height:48px;color:#104997}
b{position:absolute;top:-5px;right:-4px;background:#df2345;color:white;border-radius:16px;padding:2px 6px;font-size:12px}
header,nav,footer{display:flex;align-items:center;gap:6px;margin-bottom:10px}header{font-size:21px;font-weight:750;justify-content:space-between}nav,footer{font-size:13px;flex-wrap:wrap}
article button{text-align:left;width:100%;display:flex;gap:10px;align-items:center;background:white;color:#172944;border-radius:12px;padding:12px 8px}
article button.unread{background:#edf5ff;margin-bottom:3px}article button.unread:after{content:'';background:#1376ef;border-radius:50%;width:9px;height:9px;flex:none;margin-left:auto}
small{display:block;color:#536b89;font-weight:400;overflow-wrap:anywhere}i{font-style:normal;font-size:20px}
label{display:block;margin:12px 0}#push{background:#095cc2;color:white;margin:10px 0}footer{margin:10px 0 0}aside{cursor:pointer}p{margin:8px 0}
</style><aside role="status" hidden></aside><section hidden>
<header>Notifications<button id="close" aria-label="Close">×</button></header>
<nav><button id="all">All</button><button id="new">Unread</button><button id="settings">⚙ Settings</button></nav>
<div id="feed"><article></article><footer><button id="read">Mark all as read</button><button id="clear">Clear all</button></footer></div>
<div id="prefs" hidden><strong>Notifications on this device</strong><br><button id="push">Enable notifications</button><small id="hint">On iPhone or iPad, use Safari → Share → Add to Home Screen, then open GETI from its icon.</small>
<label>Sound <select aria-label="Sound"></select> <button id="play">▶ Listen</button></label>
<label>Volume <input type="range" min="0" max="100"></label>
<label><input type="checkbox" id="mute"> Silent mode in GETI</label>
<label><input type="checkbox" id="vibrate"> Vibrate in GETI</label><small>When GETI is closed, your device controls the sound and vibration.</small></div><p role="status"></p></section>
<button id="bell" aria-label="Notifications" aria-expanded="false"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 1a2 2 0 0 0-2 2v.4A7 7 0 0 0 5 10v3l-2 3v2h18v-2l-2-3v-3a7 7 0 0 0-5-6.6V3a2 2 0 0 0-2-2M9 20a3 3 0 0 0 6 0Z"/></svg><b hidden></b></button>`;
const $=s=>ui.querySelector(s), box=$('aside'),menu=$('section'),sel=$('select');
const tunes=[[72,76,79],[79,84],[76,74,72],[69,76,81],[84,79,76,72],[74,78,81,86],[81,83,84],[67,72,76,79],[77,81,79],[72,79,84,88]];
const memory=new Map(),read=k=>{try{return localStorage.getItem(k)??memory.get(k)}catch{return memory.get(k)}},save=(k,v)=>{memory.set(k,v);try{localStorage.setItem(k,v)}catch{}};
const pref='geti.sound.v1';
tunes.forEach((_,i)=>sel.add(new Option('Sound '+(i+1),i+1)));
sel.value=read(pref)||'1';if(!sel.value)sel.value='1';
let ctx,timer,owner;
function unlock(){try{ctx??=new (window.AudioContext||window.webkitAudioContext)();if(ctx.state==='suspended')ctx.resume().catch(()=>{})}catch{}}
for(const e of ['click','keydown'])document.addEventListener(e,unlock,{capture:true,once:true});
function play(){try{unlock();tunes[sel.selectedIndex].forEach((n,i)=>{
const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+i*.135;
o.frequency.value=440*2**((n-69)/12);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.16*volume.value/100,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+.49);o.connect(g).connect(ctx.destination);o.start(t);o.stop(t+.5)
})}catch{}}
sel.onchange=()=>{save(pref,sel.value);play()};$('#play').onclick=play;
const volume=$('input'),mute=$('#mute'),vib=$('#vibrate'),msg=$('p'),badge=$('b'),push=$('#push');
volume.value=read('bell.volume')??75;volume.oninput=()=>save('bell.volume',volume.value);
for(const el of [mute,vib]){el.checked=read('bell.'+el.id)==='1';el.onchange=()=>save('bell.'+el.id,el.checked?'1':'0')}
vib.parentElement.hidden=!navigator.vibrate;
let rows=[],tab='all',uid='',stamp=0,loading=false,again=false,want=new URLSearchParams(location.search).get('notifications')==='1';
const labels=['Registration successful','Exam result available','Exam passed','Certificate available','Transcript available','Recommendation available'],icons=['✓','📊','🎓','📜','📄','✉️'];
const db=()=>window.GETI_SB,table=()=>db().from('geti_bell_events');
function draw(){
const unread=rows.filter(r=>!r.seen),n=unread.length;
badge.hidden=!n;badge.textContent=n>99?'99+':n;
$('#bell').setAttribute('aria-label','Notifications, '+n+' unread');
for(const k of ['all','new','settings'])$('#'+k).classList.toggle('active',tab===k);
$('#feed').hidden=tab==='settings';$('#prefs').hidden=tab!=='settings';
const list=$('article');list.replaceChildren();
const items=tab==='new'?unread:rows;
$('footer').hidden=!rows.length;$('#read').disabled=!n;
if(!items.length)list.textContent=!uid?'Sign in to view notifications.':tab==='new'?'You’re all caught up.':'No notifications yet.';
for(const r of items){
const a=document.createElement('button'),i=document.createElement('i'),t=document.createElement('span'),d=document.createElement('small');
i.textContent=icons[r.kind];t.textContent=labels[r.kind];d.textContent=[r.title,new Date(r.created_at).toLocaleString()].filter(Boolean).join(' · ');t.append(d);a.append(i,t);a.className=r.seen?'':'unread';
a.onclick=()=>{update([r.id],{seen:true});toggle(false);if(r.kind)window.openMyResult?.()};list.append(a)}
push.textContent=uid&&read('bell.device')===uid?'Disable notifications':'Enable notifications';
}
function toggle(open){menu.hidden=!open;box.hidden=true;$('#bell').setAttribute('aria-expanded',String(open));if(open){draw();sync()}}
$('#bell').onclick=()=>toggle(menu.hidden);$('#close').onclick=()=>toggle(false);
document.addEventListener('click',e=>{if(!e.composedPath().includes(root))toggle(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')toggle(false)});
for(const k of ['all','new','settings'])$('#'+k).onclick=()=>{tab=k;msg.textContent='';draw()};
async function update(ids,values){if(!uid||!ids.length)return;const {error}=await table().update(values).eq('user_id',uid).in('id',ids);if(error)msg.textContent='Unable to save. Please retry.';else sync()}
$('#read').onclick=()=>update(rows.filter(r=>!r.seen).map(r=>r.id),{seen:true});
$('#clear').onclick=()=>{if(confirm('Clear your notification history on all devices?'))update(rows.map(r=>r.id),{dismissed:true,seen:true})};

const passCard=document.createElement('div');
passCard.id='passedNotice';passCard.hidden=true;
passCard.innerHTML=`<button id="passOpen"><span aria-hidden="true">✓</span><span role="status" aria-live="polite"><strong>Congratulations! You passed!</strong><small></small><em>View my results →</em></span></button><button id="passClose" aria-label="Dismiss notification">×</button>`;
const passStyle=document.createElement('style');
passStyle.textContent=`
#passedNotice:not([hidden]){display:flex;position:fixed;top:calc(14px + env(safe-area-inset-top,0px));right:14px;width:min(378px,calc(100vw - 28px));background:#fff;border-radius:18px;box-shadow:0 8px 36px #061d4240;border:1px solid #c7dfd6;overflow:hidden;z-index:20;align-items:flex-start}
#passOpen,#passClose{background:white;color:#10294a;border-radius:0}
#passOpen{display:flex;gap:12px;align-items:center;text-align:left;flex:1;min-width:0;padding:16px 0 16px 14px}
#passOpen>span:first-child{flex:none;background:#087653;color:white;font-size:23px;line-height:42px;width:42px;text-align:center;border-radius:50%}
#passOpen strong{font-size:16px;line-height:1.3}#passOpen small{margin:4px 0;overflow-wrap:anywhere;font-size:13px}
#passOpen em{color:#1255a8;font:600 13px system-ui}#passClose{font-size:22px;padding:8px 13px}
#passClose:hover,#passOpen:hover{background:#f0f7ff}
@media(prefers-reduced-motion:no-preference){#passedNotice:not([hidden]){animation:passIn .28s ease-out}@keyframes passIn{from{opacity:0;transform:translateY(-24px)}}}
@media print{#passedNotice{display:none!important}}`;
ui.append(passStyle,passCard);
let passTimer;
function closePass(){clearTimeout(passTimer);passCard.hidden=true;passCard.querySelector('small').textContent=''}
function showPass(row){
 closePass();box.hidden=true;
 passCard.querySelector('small').textContent=row.title||'GETI examination';
 passCard.hidden=false;passTimer=setTimeout(closePass,10000);
}
$('#passClose').onclick=closePass;
$('#passOpen').onclick=()=>{closePass();toggle(false);window.openMyResult?.()};
const saveExam=window.saveGetiResultToSupabase;
if(typeof saveExam==='function')window.saveGetiResultToSupabase=function(...args){
 const result=saveExam.apply(this,args);
 Promise.resolve(result).then(res=>{
  if(res?.success===true&&!res.error&&String(res.result?.status||'').trim().toUpperCase()==='PASSED')sync();
 }).catch(()=>{});
 return result;
};

function account(id){if(uid===id)return;closePass();uid=id;rows=[];stamp=0;msg.textContent='';box.hidden=true;box.textContent='';draw()}
async function sync(){
if(!db()||document.hidden)return;if(loading){again=true;return}loading=true;
try{
const id=(await db().auth.getSession()).data.session?.user?.id||'';
account(id);if(!id)return;
const {data,error}=await table().select('id,kind,title,created_at,seen').eq('user_id',id).eq('dismissed',false).order('id',{ascending:false}).limit(100);
if(error)throw error;if(uid!==id)return;
const fresh=data.filter(r=>!r.seen&&r.id>stamp&&(stamp||Date.now()-Date.parse(r.created_at)<90000)&&!read('bell.toast.'+id+'.'+r.id));
rows=data;stamp=Math.max(stamp,data[0]?.id||0);draw();
if(want){want=false;tab='all';toggle(true)}
if(fresh.length){
fresh.forEach(r=>save('bell.toast.'+id+'.'+r.id,'1'));
if(!mute.checked){play();if(vib.checked)navigator.vibrate?.(160)}
const passedEvent=fresh.find(event=>Number(event.kind)===2);
if(passedEvent)showPass(passedEvent);
else if(menu.hidden&&passCard.hidden){box.textContent='🔔 '+labels[fresh[0].kind]+(fresh.length>1?'  +'+(fresh.length-1):'');box.hidden=false;clearTimeout(timer);timer=setTimeout(()=>box.hidden=true,6000)}
}
}catch{msg.textContent='Could not refresh notifications.'}finally{loading=false;if(again){again=false;setTimeout(sync,100)}}
}
box.onclick=()=>toggle(true);
async function call(body){const {data,error}=await db().functions.invoke('geti-bell',{body});if(error||!data)throw Error('Connection failed. Please retry.');return data}
push.onclick=async()=>{
if(!uid){msg.textContent='Sign in first.';return}
if(!('PushManager'in window&&'Notification'in window&&navigator.serviceWorker)){msg.textContent='Use a supported browser or install GETI on your home screen.';return}
push.disabled=true;msg.textContent='Connecting…';
try{
const off=read('bell.device')===uid;
if(!off&&await Notification.requestPermission()!=='granted')throw Error('Allow notifications in your device settings.');
const reg=await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(Error('Reload GETI and try again.')),12000))]);
let sub=await reg.pushManager.getSubscription();
if(off){if(sub){await sub.unsubscribe();await call({action:'remove',subscription:sub})}save('bell.device','')}
else{
const {key}=await call({action:'key'});
if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:Uint8Array.from(atob(key.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))});
if(!(await call({action:'subscribe',subscription:sub})).ok)throw Error('Subscription failed.');
save('bell.device',uid)}
msg.textContent=off?'Notifications disabled.':'Notifications enabled on this device.';draw()
}catch(e){msg.textContent=e.message}finally{push.disabled=false}
};
navigator.serviceWorker?.addEventListener('message',e=>{if(e.data==='geti-open'){tab='all';toggle(true)}if(e.data==='geti-refresh')sync()});
db()?.auth.onAuthStateChange((event,s)=>{account(s?.user?.id||'');if(event==='SIGNED_OUT'&&read('bell.device')){save('bell.device','');navigator.serviceWorker?.ready.then(r=>r.pushManager.getSubscription()).then(s=>s?.unsubscribe()).catch(()=>{})}setTimeout(sync,50)});

// Pin the notification control above GETI Robot until the user moves it.
(()=>{
 const bell=$('#bell'),robot=document.getElementById('getiRobotLaunch');
 const key='geti.bell.position.v1',size=48,pad=12;
 const clamp=(v,max)=>Math.max(0,Math.min(max,v));
 const style=document.createElement('style');
 style.textContent='#bell{float:none;display:block;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;cursor:grab}#bell:active{cursor:grabbing}section,aside{position:absolute;margin:0;z-index:1}#resetBell{margin-top:12px}@media print{:host{display:none!important}}';
 ui.append(style);
 Object.assign(root.style,{width:'48px',height:'48px',right:'auto',bottom:'auto'});
 let pos=null,drag=null,suppress=false;
 try{const p=JSON.parse(read(key));if(p&&[p.x,p.y].every(Number.isFinite))pos=p}catch{}
 const reset=document.createElement('button');
 reset.id='resetBell';reset.textContent='Move bell above GETI Robot';
 $('#prefs').append(reset);
 bell.title='Notifications · Drag to move';
 function layout(point){
  const w=document.documentElement.clientWidth,h=window.innerHeight;
  const dx=Math.max(1,w-size-2*pad),dy=Math.max(1,h-size-2*pad);
  const r=robot?.getBoundingClientRect();
  const home=r?.width?{x:r.left+(r.width-size)/2,y:r.top-size-12}:{x:pad,y:h-132};
  const dest=point||(pos?{x:pad+pos.x*dx,y:pad+pos.y*dy}:home);
  const x=pad+clamp(dest.x-pad,dx),y=pad+clamp(dest.y-pad,dy);
  root.style.left=x+'px';root.style.top=y+'px';
  root.style.zIndex=robot?.getAttribute('aria-expanded')==='true'?'2147481999':'2147483646';
  const above=y>=(h-size)/2;
  for(const el of [menu,box]){
   el.style.left=(pad+clamp(x-pad,Math.max(0,w-366-2*pad))-x)+'px';
   el.style.top=above?'auto':'58px';el.style.bottom=above?'58px':'auto';
   el.style.maxHeight=Math.max(60,(above?y:h-y-size)-22)+'px';
  }
  return {x:(x-pad)/dx,y:(y-pad)/dy};
 }
 reset.onclick=()=>{pos=null;save(key,'null');layout();toggle(false)};
 bell.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0)return;
  suppress=false;
  const r=bell.getBoundingClientRect();
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,left:r.left,top:r.top};
  bell.setPointerCapture(e.pointerId);
 });
 bell.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(!suppress&&Math.hypot(dx,dy)<6)return;
  if(!suppress)toggle(false);
  suppress=true;
  drag.next=layout({x:drag.left+dx,y:drag.top+dy});
 });
 function finish(e){
  if(!drag||drag.id!==e.pointerId)return;
  if(drag.next&&e.type==='pointerup'){pos=drag.next;save(key,JSON.stringify(pos))}
  drag=null;layout();
 }
 for(const type of ['pointerup','pointercancel','lostpointercapture'])bell.addEventListener(type,finish);
 bell.addEventListener('click',e=>{if(suppress&&e.detail){e.stopImmediatePropagation();e.preventDefault()}suppress=false},true);
 window.addEventListener('resize',()=>layout());
 window.addEventListener('pageshow',()=>layout());
 if(robot){
  new MutationObserver(()=>layout()).observe(robot,{attributes:true,attributeFilter:['aria-expanded']});
  if(window.ResizeObserver)new ResizeObserver(()=>layout()).observe(robot);
 }
 layout();
})();
draw();sync();setInterval(()=>{if(uid)sync()},30000);document.addEventListener('visibilitychange',sync);
})();

;(()=>{
const ui=document.getElementById('geti-cloud-bell')?.shadowRoot;
if(!ui||ui.querySelector('#appearance'))return;
const themes=[
['Royal Blue','#102c68','#2256b4','#bcdcff','#eef5ff'],
['Emerald Green','#063d36','#087457','#a2f3cb','#ebfaf4'],
['Royal Purple','#371967','#6c3cb3','#e0c6ff','#f6f1ff'],
['Burgundy Red','#540f27','#912544','#ffc7ca','#fff2f3'],
['Luxury Orange','#652602','#a74409','#ffdb98','#fff5e8'],
['Ocean Blue','#063b52','#006988','#a4f0fc','#eafaff'],
['Black and Gold','#131518','#433921','#ffda7d','#faf6eb'],
['Chocolate Brown','#40231d','#75452e','#ffd6ae','#fbf2ec'],
['Rose Gold','#612c42','#974865','#ffd4c3','#fff1f6'],
['Midnight Blue','#090f29','#24365e','#b8ccff','#eff1fb']];
const key='geti.appearance.v1';
let index=-1;
try{
 const saved=JSON.parse(localStorage.getItem(key)||'{}');

 if(Number.isInteger(saved.index)&&themes[saved.index])index=saved.index;
}catch{}
function locked(){
 if((typeof examState!=='undefined'&&examState.started)||(typeof geti30State!=='undefined'&&geti30State.started)||(typeof examProtectionEnabled!=='undefined'&&examProtectionEnabled))return true;
 try{return Object.keys(localStorage).some(k=>k.startsWith('GETI_ACTIVE_EXAM_SESSION_V2_')&&Date.now()-Date.parse(JSON.parse(localStorage.getItem(k))?.savedAt)<86400000)}catch{return false}
}
function next(i){return i<0?Math.floor(Math.random()*10):(i+1+Math.floor(Math.random()*9))%10}
if(!locked())index=next(index);
if(index<0)index=0;
const style=document.createElement('style'),shadow=document.createElement('style'); 
style.media='screen';document.head.append(style);ui.append(shadow);
function apply(){
 try{localStorage.setItem(key,JSON.stringify({mode:'auto',index}))}catch{}
 const [,a,b,c,d]=themes[index],gradient='linear-gradient(120deg,'+a+','+b+')';
 shadow.textContent=`#bell,#push,button.active{background:${b};color:white}#bell{border-color:${c}}header,#appearance strong{color:${a}}article button.unread,nav button:hover{background:${d};color:${a}}article button.unread:after{background:${b}}input{accent-color:${b}}`;
 style.textContent=`
html body #home.geti-home-v2,html body #getiSecondArea .geti-second-area-quicklinks{background:linear-gradient(180deg,${d},white 68%,${d})!important}
html body nav.geti-home-complete-nav,html body #navMenu.geti-home-complete-menu{background:${d}!important;border-color:${b}!important}
html body #navMenu#navMenu li button,html body nav.geti-home-complete-nav .geti-home-menu-toggle{background:${d}!important;color:${a}!important;border-color:${b}!important}
html body #navMenu#navMenu li button:is(:hover,:focus-visible,.geti-home-nav-create),html body #home .geti-first-primary-auth,html body #home .geti-first-auth-tabs button.active,html body #getiSecondArea #getiStudentToolsBtn{background:${b}!important;color:white!important;border-color:${b}!important}
html body #home #verify.geti-home-v2-verify,html body #home .geti-home-v2-footer,html body #getiSecondArea .geti-second-area-entrybar{background:${gradient}!important;color:white!important}
html body #home #verify .geti-home-v2-section-title :is(h2,p),html body #getiSecondArea .geti-second-area-entrybar-inner>strong{color:white!important}
html body #home .geti-home-v2-gold,html body #home .geti-home-v2-verify-btn{background:${c}!important;color:${a}!important;border-color:${c}!important}
html body #home .geti-home-v2-hero-copy h1 em{color:${c}!important}
html body #home :is(.geti-long-v3-program-card,.geti-home-v2-account,.geti-first-quick-card),html body #getiSecondArea .geti-second-area-quicklinks .geti-first-quick-card{border-color:${b}55!important;box-shadow:0 5px 16px ${a}12!important}
html body #home .geti-first-quick-card strong,html body #getiSecondArea .geti-second-area-quicklinks .geti-first-quick-card strong{color:${a}!important}
html body :is(#home,#getiSecondArea) .geti-first-quick-card .geti-first-quick-icon{background:${d}!important;color:${b}!important}
html body #home .geti-first-auth-form input:focus{border-color:${b}!important;box-shadow:0 0 0 3px ${b}24!important}
@media(prefers-reduced-motion:no-preference){#home .geti-first-primary-auth,#navMenu li button{transition:background-color .22s,color .22s,box-shadow .22s}#home .geti-first-primary-auth:hover{box-shadow:0 4px 16px ${b}55!important}}
`;
}
apply();
window.addEventListener('pageshow',event=>{
 if(event.persisted&&!locked()){index=next(index);apply()}
});
})();

;(()=>{
 if(!['/','/index.html'].includes(location.pathname))return;
 const line='© 2018 Global English Teaching Institute. All rights reserved.';
 for(const area of document.querySelectorAll('.geti-home-v2-footer-bottom > a, .footer-bottom')){
  for(const node of area.childNodes){
   if(node.nodeType===3&&/^© (?:GETI — |2026 )Global English Teaching Institute(?:\.\s+All rights reserved\.)?$/.test(node.textContent.trim()))node.textContent=line;
  }
 }
})();

;(()=>{if(document.getElementById('geti-contact-layout')||!document.querySelector('.geti-email-home-col, .geti-department-contacts'))return;const style=document.createElement('style');style.id='geti-contact-layout';style.textContent="\nbody :is(.footer-grid,.geti-home-v2-footer-grid):has(> :is(.footer-contact,.geti-email-home-col)){\n display:grid!important;grid-template-columns:minmax(0,1.4fr) repeat(2,minmax(0,1fr))!important;gap:24px!important;align-items:start!important\n}\nbody :is(.footer-grid>.footer-contact,.geti-home-v2-footer-grid>.geti-email-home-col){\n grid-column:1/-1!important;min-width:0!important;width:100%!important;max-width:none!important;box-sizing:border-box!important;text-align:left!important;\n border:0!important;border-top:1px solid #ffffff45!important;padding:22px 0 10px!important;margin:0!important\n}\nbody .footer-grid .footer-contact-label,body .geti-home-v2-footer-grid .geti-email-home-col>h3{\n color:#ffe399!important;font:700 14px/1.5 Arial,sans-serif!important;text-transform:uppercase!important;letter-spacing:1.6px!important;margin:0 0 12px!important\n}\nbody .footer-grid .footer-contact>h3 a{font-size:clamp(19px,2vw,25px)!important;line-height:1.3!important;color:white!important}\nbody .footer-grid .footer-contact-intro{margin:5px 0 18px!important;line-height:1.5!important}\nbody :is(.footer-contact .geti-department-contacts,.geti-email-home-col .geti-email-home-list){\n display:grid!important;grid-template-columns:repeat(auto-fit,minmax(min(100%,265px),1fr))!important;gap:0 26px!important;margin:0!important;padding:0!important\n}\nbody :is(.footer-contact .footer-contact-row,.geti-email-home-col .geti-email-home-entry){\n display:flex!important;flex-direction:column!important;align-items:flex-start!important;gap:4px!important;background:none!important;\n border:0!important;border-top:1px solid #ffffff30!important;border-radius:0!important;padding:14px 0!important;margin:0!important;min-width:0!important;text-align:left!important\n}\nbody :is(.footer-contact .footer-contact-row,.geti-email-home-col .geti-email-home-entry)>span,\nbody .geti-email-home-col>span::before{\n display:block!important;font:600 14px/1.45 Arial,sans-serif!important;letter-spacing:normal!important;text-transform:none!important;color:white!important;margin:0!important\n}\nbody :is(.footer-grid .footer-contact .footer-contact-row,.geti-email-home-col .geti-email-home-entry) a,\nbody .geti-email-home-col>span a{\n color:#d9efff!important;font:400 15px/1.55 Arial,sans-serif!important;margin:0!important;padding:0!important;text-transform:none!important;letter-spacing:normal!important;\n white-space:normal!important;overflow-wrap:anywhere!important;max-width:100%!important;text-decoration:underline!important;text-decoration-color:#ffffff55!important;text-underline-offset:4px!important\n}\nbody :is(.footer-contact,.geti-email-home-col) a:is(:hover,:focus-visible){color:#ffe399!important;text-decoration-color:currentColor!important}\nbody .footer-contact .footer-contact-row strong{max-width:100%!important;line-height:2!important}\nbody .footer-contact .footer-contact-row strong a,body .geti-email-home-col>span a{display:inline-block!important;margin:0 4px 0 0!important}\nbody .geti-email-home-col>span{display:block!important;border-top:1px solid #ffffff30;padding-top:14px!important;line-height:2!important}\nbody .geti-email-home-col>span::before{content:\"Services\";padding-bottom:4px}\n@media(min-width:1100px){body :is(.footer-contact .geti-department-contacts,.geti-email-home-col .geti-email-home-list){grid-template-columns:repeat(3,minmax(0,1fr))!important}}\n@media(max-width:760px){body :is(.footer-grid,.geti-home-v2-footer-grid):has(> :is(.footer-contact,.geti-email-home-col)){grid-template-columns:minmax(0,1fr)!important;gap:18px!important}}\n";document.head.append(style)})();

;(()=>{
 const btn=document.getElementById('getiAboutCertificateRequestBtn');
 if(!btn)return;
 const mail='mailto:admin@getienglish.com';
 if(btn.tagName==='BUTTON'){
 const link=document.createElement('a');
 link.className=btn.className;
 link.id=btn.id;
 link.href=mail;
 link.textContent='SEND MESSAGE TO ADMINISTRATOR';
 link.style.textDecoration='none';
 btn.replaceWith(link);
 }
 for(const id of ['getiAdminMessageIconBtn','getiAboutSectionMessageIconBtn','getiAboutCertificateRequestStatus'])document.getElementById(id)?.remove();
 const compose=()=>{window.location.href=mail};
 window.getiOpenAdministratorChat=window.getiOpenAdministratorChatFromIcon=window.getiRequestCertificateFromAdmin=compose;
 window.getiAdminMessageIconHTML=()=>'';
 window.getiRefreshAdminUnreadCount=async()=>0;
})();

;(()=>{
 if(!document.getElementById('getiHomePrograms'))return;
 const legacy=document.getElementById('geti-lessons');
 if(!legacy)return;
 legacy.hidden=true;legacy.replaceChildren(); // Original exam navigation checks for this container.
 const oldPortal=window.enterGetiPortal;
 window.enterGetiPortal=function(mode,...args){
  if(String(mode).toLowerCase()==='lesson')return false;
  return oldPortal?.call(this,mode,...args)
 };
 for(const key of ['initGetiLessons','openLessonSubjects','openGetiLesson','openLessonExamList','getiCertificateOpenProgramLessons'])window[key]=()=>false;
 function clean(scope){
  if(!scope.querySelectorAll)return;
  const selector='button[onclick],a[onclick]';
  const nodes=[...scope.querySelectorAll(selector)];
  if(scope.matches?.(selector))nodes.push(scope);
  for(const el of nodes){
   const code=el.getAttribute('onclick')||'';
   if(code.includes('getiCertificateOpenProgramLessons')){el.remove();continue}
   if(!/enterGetiPortal\(\s*['"]lesson['"]/.test(code))continue;
   const title=el.textContent.trim();
   if(el.matches('.geti-home-v2-gold'))el.setAttribute('onclick',"openGetiQuickLink('programs')");
   else if(el.closest('#getiHomePrograms')&&!/professional english lessons/i.test(title)){
    el.setAttribute('onclick',/online learning/i.test(title)?"location.href='https://getienglish.com/library'":"openGetiCertificateInfo()");
   }else{
    const card=el.closest('.geti-tools-card');
    if(card&&card.querySelector('p')?.textContent.includes('lesson library')){
     card.querySelector('p').remove();
     const a=document.createElement('a');a.href='https://getienglish.com/library';a.textContent='OPEN LIBRARY';el.replaceWith(a)
    }else el.remove();
   }
  }
 }
 clean(document);
 const tools=document.getElementById('getiStudentToolsOverlay')||document.body;
 new MutationObserver(records=>{for(const r of records)for(const node of r.addedNodes)if(node.nodeType===1)clean(node)}).observe(tools,{subtree:true,childList:true});
})();

;(()=>{if(document.getElementById('geti-transparent-payment'))return;const s=document.createElement('style');s.id='geti-transparent-payment';s.textContent=".geti-footer-payments .geti-footer-logo-row a.geti-payment-logo{background:transparent!important;border:0!important;box-shadow:none!important}\n.geti-footer-payments .geti-footer-logo-row a.geti-payment-logo b{color:white!important;-webkit-text-fill-color:white!important}\n.geti-footer-payments a.geti-payment-logo :is(img,svg){background:transparent!important;filter:drop-shadow(0 0 1px white) drop-shadow(0 0 1px white)}\n.geti-footer-payments a.geti-payment-logo:is(:hover,:focus-visible) b{text-decoration:underline;text-underline-offset:4px}";document.head.append(s)})();

;(()=>{
if(window.getiQuickCertificateV1)return;
window.getiQuickCertificateV1=true;
const request=window.getiVerificationRequest,pending=new Map();
if(typeof request==='function')window.getiVerificationRequest=function(type,value,serial){
 if(serial!==0||!['id','name'].includes(type))return request.apply(this,arguments);
 const key=JSON.stringify([type,value]);
 if(!pending.has(key)){
  const job=Promise.resolve(request.apply(this,arguments)).finally(()=>pending.delete(key));
  pending.set(key,job);
 }
 return pending.get(key);
};
const wait='Please wait about one minute for your certificate';
function revise(panel){
 for(const message of panel.querySelectorAll('.result-box .exam-message')){
  for(const node of Array.from(message.childNodes)){
   if(node.nodeType!==3||!node.data.includes(wait))continue;
   const marker=document.createElement('span');marker.hidden=true;marker.textContent=wait;
   node.data=node.data.replace(wait,'Your certificate will appear here automatically');
   message.append(marker);
  }
 }
}
for(const id of ['examPanel','geti30ExamPanel']){
 const panel=document.getElementById(id);
 if(panel)new MutationObserver(()=>revise(panel)).observe(panel,{childList:true,subtree:true});
}
window.getiAppendTeflResultCertificate=async function(panel,record){
 panel.querySelectorAll('.geti-tefl-result-service,.geti-exam-result-certificate').forEach(x=>x.remove());
 if(String(record.status||'').trim().toUpperCase()!=='PASSED')return;
 const section=document.createElement('section');section.className='geti-lor-service geti-exam-result-certificate';const preview=panel.querySelector('.geti-tr-preview');
 if(preview&&['examPanel','geti30ExamPanel'].includes(panel.id))preview.before(section);
 else panel.append(section);
 const program=String(record.program||record.examTitle||record.exam||'GETI Examination').trim();
 const status=document.createElement('p');status.setAttribute('role','status');section.append(status);
 const retry=document.createElement('button');retry.type='button';retry.textContent='RETRY GOOGLE SHEETS VERIFICATION';section.append(retry);
 let attempts=0,timer=null,busy=false;
 const lookup=async()=>{
  if(busy||!section.isConnected)return;
  clearTimeout(timer);busy=true;attempts++;
  retry.disabled=true;status.textContent='PASSED · Verifying your certificate…';
  try{
   if(!record._getiLiveSheetRow)record.sheetVerifiedCertificate=await window.getiVerifiedSheetCertificate(record,record.certificate_id||record.certificateId||record.sheetVerifiedCertificate);
   const row=getiNormalizePublicRecord(record._getiLiveSheetRow),id=String(row.id).toUpperCase();
   if(!section.isConnected||!panel.contains(section))return;
   record.sheetVerifiedCertificate=id;record.certificate_id=id;
   try{panel.querySelector('.geti-tr-preview')?.refreshVerifiedQr?.(record);}
   catch(error){console.error('Document QR refresh failed',error);}
   const cert={...record,exam_title:row.program,examTitle:row.program,exam:row.program,id,certificate_id:id,name:row.name,nationality:row.nationality,program:row.program||program,certificate:row.certificate||program,type:row.type||program,hours:record.exam_hours||record.hours||row.exam_hours||row.hours||'',exam_hours:record.exam_hours||record.hours||record.examHours||row.exam_hours||row.hours||'',issue_date:row.issue_date||row.date_of_issue||row.issueDate||row.issued_date||row.issued_at||row.date||"",date:row.date||row.date_of_issue||row.issued_at||record.created_at||record.date};
   if(!section.isConnected)return;
    const rendered=document.createElement('div');
    const heading=document.createElement('h3');heading.textContent='OFFICIAL GETI '+String(cert.program||program).toUpperCase()+' CERTIFICATE';rendered.append(heading);
    section.replaceChildren(status,retry,rendered);
    window.getiRenderOfficialExam(rendered,cert);
    if(!rendered.querySelector('iframe')){rendered.remove();throw Error('Official certificate rendering failed.');}
    status.remove();retry.remove();
    window.getiMountPremiumResult(rendered,cert);
   if(section.querySelector('iframe')){panel.querySelector('.geti-sheet-verification-note')?.remove();const box=panel.querySelector('.result-box');const note=box?.querySelector('.geti-sync-note');if(note)note.textContent='Official certificate verified.';}
  }catch(e){if(section.isConnected){status.textContent=(e.message||'Certificate verification failed.')+(attempts<10?' Retrying automatically…':' Please retry or contact admin@getienglish.com.');retry.disabled=false;if(attempts<10)timer=setTimeout(lookup,[800,1600,3000,5000,7500,10000,12000,15000,20000][attempts-1]);}}finally{busy=false;}
 };
 retry.onclick=()=>{if(busy)return;attempts=0;delete record._getiLiveSheetRow;lookup();};
 await lookup();
};
})();

;(()=>{
 if(document.getElementById('geti-grade-colors'))return;
 const style=document.createElement('style');style.id='geti-grade-colors';
 style.textContent=`.geti-academic-transcript .summary,.geti-academic-transcript .summary>div,.geti-academic-transcript .geti-tr-table :is(td,th){background:#fff!important;color:#000!important;-webkit-text-fill-color:#000!important}
 .geti-academic-transcript .summary>div strong{color:#000!important;-webkit-text-fill-color:#000!important}
 .geti-academic-transcript .geti-tr-table tbody tr[data-band="F"] td:not(:first-child),.geti-academic-transcript .summary>div[data-band="F"] strong,.geti-academic-transcript .summary>div strong.failed{color:#bd1826!important;-webkit-text-fill-color:#bd1826!important;print-color-adjust:exact;-webkit-print-color-adjust:exact}`;
 document.head.append(style);
 const bands=[[90,'A+'],[80,'A'],[70,'B'],[60,'C'],[0,'F']];
 function mark(el,score,letter){
  const n=parseFloat(score);
  if(!el||!Number.isFinite(n)||n<0||n>100)return;
  const [,grade]=bands.find(b=>n>=b[0]);
  el.dataset.band=grade;
  if(letter&&letter.textContent.trim()!==grade)letter.textContent=grade;
 }
 function paint(page){
  for(const row of page.querySelectorAll('.geti-tr-table tbody tr')){
   if(row.cells.length>=3)mark(row,row.cells[1].textContent,row.cells[2]);
  }
  const stats=page.querySelectorAll('.summary>div');
  const score=stats[0]?.querySelector('strong')?.textContent;
  for(let i=0;i<Math.min(4,stats.length);i++){
   const value=stats[i].querySelector('strong');
   if(value&&value.textContent.trim()!=='—')mark(stats[i],score,i===1?value:null);
  }
 }
 function scan(node){
  if(node.nodeType!==1)return;
  if(node.matches('.geti-academic-transcript'))paint(node);
  node.querySelectorAll('.geti-academic-transcript').forEach(paint);
 }
 scan(document.body);
 new MutationObserver(changes=>{for(const change of changes)for(const n of change.addedNodes)scan(n)}).observe(document.body,{subtree:true,childList:true});
})();

;(()=>{
 const render=window.getiClassicTeflDocument;
 if(typeof render!=='function'||render.uppercaseHolder)return;
 window.getiClassicTeflDocument=function(record,...args){
  return render.call(this,{...record,name:String(record.name??'').trim().toUpperCase()},...args);
 };
 window.getiClassicTeflDocument.uppercaseHolder=true;
})();

;(()=>{
 const target=document.querySelector('#home .geti-home-v2-level');
 if(!target)return;
 if(!document.getElementById('geti-program-video'))target.insertAdjacentHTML('beforebegin',"<div id=\"geti-program-video\" style=\"width:100%;margin:18px auto 0;max-width:900px;overflow:hidden;border-radius:16px;background:#081b33\">\n  <video autoplay muted controls playsinline preload=\"auto\" aria-label=\"Global English Teaching Institute — Website overview and programs\" style=\"display:block;width:100%;max-height:72vh;aspect-ratio:16/9;object-fit:contain;background:#081b33\" src=\"https://getienglish.com/videos/global-english-teaching-institute-website-overview-and-programs~2.mp4#t=0.1\">\n    <a href=\"https://getienglish.com/videos/global-english-teaching-institute-website-overview-and-programs~2.mp4\">Watch the GETI website overview</a>\n  </video>\n</div>");
 const player=document.querySelector('#geti-program-video video');
 if(!player||player.dataset.playlist)return;
 player.dataset.playlist='4';
 player.defaultMuted=true;
 player.muted=true;
 player.playsInline=true;
 player.autoplay=true;
 player.addEventListener('play',()=>{player.autoplay=false},{once:true});
 const tracks=[["https://getienglish.com/videos/global-english-teaching-institute-website-overview-and-programs~2.mp4","https://raw.githubusercontent.com/Globalenglishteachinginstitute/geti-website/main/videos/global-english-teaching-institute-website-overview-and-programs%7E2.mp4"],["https://getienglish.com/videos/global-english-teaching-institute-tefl-tesol-certification-online-premium-international~2.mp4","https://raw.githubusercontent.com/Globalenglishteachinginstitute/geti-website/main/videos/global-english-teaching-institute-tefl-tesol-certification-online-premium-international%7E2.mp4"],["https://getienglish.com/videos/tefl-certification-website-tour-real-website-walkthrough-for-an-english-teaching-institute~2.mp4","https://raw.githubusercontent.com/Globalenglishteachinginstitute/geti-website/main/videos/tefl-certification-website-tour-real-website-walkthrough-for-an-english-teaching-institute%7E2.mp4"],["https://getienglish.com/videos/untitled-file~2.mp4","https://raw.githubusercontent.com/Globalenglishteachinginstitute/geti-website/main/videos/untitled-file%7E2.mp4"]];
 let index=0,backup=false,failures=0,playing=false,queued=null,activeURL=null;
 function prepare(){
  if(queued||navigator.connection?.saveData||!playing)return;
  const next=(index+1)%tracks.length;
  const q=queued={next,url:null,controller:new AbortController()};
  fetch(tracks[next][0],{signal:q.controller.signal}).then(r=>{
   if(r.status!==200||!/^video\/|^application\/octet-stream/i.test(r.headers.get('content-type')||''))throw Error();
   return r.blob();
  }).then(blob=>{if(queued===q&&blob.size)q.url=URL.createObjectURL(blob)}).catch(()=>{});
 }
 function discard(){
  if(!queued)return;
  queued.controller.abort();
  if(queued.url)URL.revokeObjectURL(queued.url);
  queued=null;
 }
 function switchTo(next,mirror=false){
  const previous=activeURL;
  activeURL=null;
  if(!mirror&&queued?.next===next&&queued.url){activeURL=queued.url;queued.url=null}
  discard();
  index=next;backup=mirror;
  player.setAttribute('aria-label','GETI video '+(index+1)+' of '+tracks.length);
  player.src=activeURL||tracks[index][mirror?1:0];
  if(previous)URL.revokeObjectURL(previous);
  if(playing)player.play().catch(err=>{if(err.name==='NotAllowedError')playing=false});
 }
 player.addEventListener('playing',()=>{playing=true;failures=0;prepare()});
 player.addEventListener('pause',()=>{if(!player.ended&&!player.error)playing=false});
 player.addEventListener('ended',()=>{playing=true;switchTo((index+1)%tracks.length)});
 function recover(){
  if(activeURL)return switchTo(index);
  if(!backup)return switchTo(index,true);
  if(++failures<tracks.length)return switchTo((index+1)%tracks.length);
  playing=false;discard();
  const link=player.querySelector('a');
  if(link){link.style.cssText='display:block;color:white;text-align:center;padding:20px';player.replaceWith(link)}
 }
 player.addEventListener('error',recover);
 playing=true;
 if(player.error)recover();
 else if(player.paused)player.play().catch(err=>{if(err.name==='NotAllowedError')playing=false});
 else prepare();
 const exam=target.querySelector('button');
 exam?.addEventListener('click',()=>{playing=false;player.pause();discard()});
})();
;(()=>{if(document.getElementById('geti-eye-design'))return;const s=document.createElement('style');s.id='geti-eye-design';s.textContent="#getiFirstSignInPane #getiFirstLoginPassword{padding-right:52px!important;margin-bottom:0!important}\n#getiFirstLoginPassword::-ms-reveal{display:none}\n#getiFirstSignInPane .geti-password-input-wrap button.geti-password-toggle{\nposition:absolute!important;inset:50% 4px auto auto!important;transform:translateY(-50%)!important;display:grid!important;place-items:center!important;box-sizing:border-box!important;width:44px!important;min-width:44px!important;height:44px!important;padding:0!important;margin:0!important;background:transparent!important;box-shadow:none!important;border:0!important;border-radius:50%!important;color:#536174!important;font-size:0!important;line-height:0!important;letter-spacing:0!important;cursor:pointer!important;touch-action:manipulation}\n#getiFirstSignInPane button.geti-password-toggle::before{content:\"\";display:block;width:22px;height:22px;background:currentColor;mask:var(--eye) center/contain no-repeat;-webkit-mask:var(--eye) center/contain no-repeat}\n#getiFirstSignInPane button.geti-password-toggle{--eye:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%221.9%22%3E%3Cpath%20d%3D%22M2%2012Q12%20-2%2022%2012Q12%2026%202%2012Z%22%2F%3E%3Ccircle%20cx%3D%2212%22%20cy%3D%2212%22%20r%3D%223%22%2F%3E%3C%2Fsvg%3E\")}\n#getiFirstSignInPane button.geti-password-toggle[aria-pressed=true]{--eye:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%221.9%22%20stroke-linecap%3D%22round%22%3E%3Cpath%20d%3D%22M3%203L21%2021M6%206.8Q3.5%208.6%202%2012Q8%2021%2016%2018M10%205.2Q17%204%2022%2012L19%2016M10%2010A3%203%200%200%200%2014%2014%22%2F%3E%3C%2Fsvg%3E\")}\n#getiFirstSignInPane .geti-password-input-wrap button.geti-password-toggle:is(:hover,:focus-visible){background:#edf3fb!important;color:#165abc!important}\n#getiFirstSignInPane .geti-password-input-wrap button.geti-password-toggle:focus-visible{outline:2px solid #165abc!important;outline-offset:-3px!important}";document.head.append(s)})();

;(()=>{
 if(window.getiMountPremiumResult)return;
 function landscapePDF(jpeg,width,height,lossless=false){
  const chunks=[],offsets=[0];let length=0;
  function add(part){
   if(typeof part==='string')part=new TextEncoder().encode(part);
   chunks.push(part);length+=part.byteLength;
  }
  function start(n){offsets[n]=length;add(n+' 0 obj\n')}
  add('%PDF-1.4\n%âãÏÓ\n');
  start(1);add('<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
  start(2);add('<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');
  start(3);add('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 841.89 595.28] /Resources << /XObject << /Cert 4 0 R >> >> /Contents 5 0 R >>\nendobj\n');
  start(4);add('<< /Type /XObject /Subtype /Image /Width '+width+' /Height '+height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /'+(lossless?'FlateDecode':'DCTDecode')+' /Length '+jpeg.byteLength+' >>\nstream\n');
  add(jpeg);add('\nendstream\nendobj\n');
  const paint='q\n841.89 0 0 595.28 0 0 cm\n/Cert Do\nQ\n';
  start(5);add('<< /Length '+paint.length+' >>\nstream\n'+paint+'endstream\nendobj\n');
  const xref=length;
  add('xref\n0 6\n0000000000 65535 f \n');
  offsets.slice(1).forEach(n=>add(String(n).padStart(10,'0')+' 00000 n \n'));
  add('trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n');
  return new Blob(chunks,{type:'application/pdf'});
 }
 async function exportPremium(svg,format){
  const copy=svg.cloneNode(true);
  copy.removeAttribute('style');
  copy.setAttribute('width','4000');copy.setAttribute('height','2828');
  const images=Array.from(copy.querySelectorAll('image'));
  if(images.length<2)throw Error('Missing QR or template');
  await Promise.all(images.map(async el=>{
   const src=el.getAttribute('href');
   if(!src?.startsWith('data:image/png;base64,'))throw Error('Incomplete certificate');
   const check=new Image();check.src=src;await check.decode();
  }));
  const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(copy)],{type:'image/svg+xml;charset=utf-8'}));
  const canvas=document.createElement('canvas');
  try{
   const image=new Image();image.src=url;await image.decode();
   canvas.width=4000;canvas.height=2828;
   const ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,4000,2828);ctx.drawImage(image,0,0,4000,2828);
   if(format==='pdf'&&typeof CompressionStream==='function'){
    const stream=new CompressionStream('deflate');
    const result=new Response(stream.readable).arrayBuffer();
    const writer=stream.writable.getWriter();
    for(let y=0;y<canvas.height;y+=64){
     const rgba=ctx.getImageData(0,y,canvas.width,Math.min(64,canvas.height-y)).data;
     const rgb=new Uint8Array(rgba.length*3/4);
     for(let i=0,j=0;i<rgba.length;i+=4){rgb[j++]=rgba[i];rgb[j++]=rgba[i+1];rgb[j++]=rgba[i+2]}
     await writer.write(rgb);
    }
    await writer.close();
    return landscapePDF(new Uint8Array(await result),canvas.width,canvas.height,true);
   }
   const file=await new Promise(resolve=>canvas.toBlob(resolve,format==='pdf'?'image/jpeg':'image/png',0.98));
   if(!file)throw Error('Image export failed');
   if(format==='png')return file;
   if(file.type!=='image/jpeg')throw Error('Unsupported PDF encoding');
   return landscapePDF(new Uint8Array(await file.arrayBuffer()),canvas.width,canvas.height);
  }finally{URL.revokeObjectURL(url);canvas.width=canvas.height=0}
 }
 window.getiMountPremiumResult=function(container,cert){
  if(!container.closest('#examPanel,#geti30ExamPanel,.geti-my-result-documents')||container.querySelector('[data-premium-result]'))return;
  const id=String(cert.certificate_id||'').trim().toUpperCase();
  if(String(cert.status).trim().toUpperCase()!=='PASSED'||!/^GETI-CERT\d{5,12}$/.test(id)||!cert.name)return;
  const details={title:cert.program},family=getiPublicPremiumFamily(cert,details);
  if(!['TEFL','TESOL'].includes(family))return;
  const area=document.createElement('div');area.dataset.premiumResult=family;
  const note=document.createElement('p');note.setAttribute('role','status');
  try{
   const draw=family==='TEFL'?getiVerifiedTeflLandscape:getiVerifiedTesolLandscape;
   area.innerHTML=draw({...cert,id},details);
   const svg=area.querySelector('geti-a4-view svg');
   if(!svg)throw Error('Premium preview unavailable');
   const actions=document.createElement('div');
   actions.style.cssText='display:flex;justify-content:center;gap:10px;flex-wrap:wrap;padding:14px 8px';
   for(const format of ['pdf','png']){
    const button=document.createElement('button');button.type='button';
    button.textContent='DOWNLOAD '+format.toUpperCase();
    button.setAttribute('aria-label','Download '+family+' Premium Certificate '+format.toUpperCase());
    button.style.cssText='flex:1 1 145px;max-width:245px;min-height:44px;border:0;border-radius:9px;font:700 14px Arial;cursor:pointer;color:white;background:'+(format==='pdf'?'#103669':'#096553');
    button.onclick=async()=>{
     const buttons=Array.from(actions.children);buttons.forEach(b=>b.disabled=true);
     note.textContent='Preparing '+format.toUpperCase()+'…';
     try{
      const file=await exportPremium(svg,format);
      if(!area.isConnected)return;
      const link=document.createElement('a');link.href=URL.createObjectURL(file);
      link.download=id+'-'+family+'-Premium.'+format;document.body.append(link);link.click();link.remove();
      setTimeout(()=>URL.revokeObjectURL(link.href),60000);
      note.textContent='';
     }catch{note.textContent='Could not export the premium certificate. Please reload your result and try again.'}
     finally{buttons.forEach(b=>b.disabled=false)}
    };
    actions.append(button);
   }
   const expand=document.createElement('button');
   expand.type='button';expand.textContent='ZOOM IN';
   expand.style.cssText='min-height:44px;padding:0 18px;border:1px solid #173e73;border-radius:9px;color:#173e73;background:white;font-weight:700;cursor:pointer';
   expand.onclick=()=>{area.querySelector('geti-a4-view').click();requestAnimationFrame(()=>document.querySelector('.geti-detail .zoom-rail button[aria-label="Zoom in"]')?.click())};
   actions.prepend(expand);
   area.append(actions,note);
  }catch{note.textContent='Premium certificate unavailable. Please refresh your result.';area.replaceChildren(note)}
  container.append(area);
 };
})();
;(()=>{
 if(document.getElementById('geti-premium-sharp'))return;
 const css=document.createElement('style');css.id='geti-premium-sharp';
 css.textContent=`
 geti-a4-view[data-paper="premium certificate"]{height:auto!important;padding:4px!important;max-width:100%;background:white;overflow:visible!important}
 geti-a4-view[data-paper="premium certificate"]>svg{display:block!important;position:static!important;width:100%!important;height:auto!important;aspect-ratio:2000/1414;transform:none!important;text-rendering:geometricPrecision;box-shadow:none!important}
 [data-premium-result] .verified-certificate-section{max-width:1150px!important;width:100%!important}
 dialog.geti-paper-focus.geti-detail[open]{display:flex!important;flex-direction:column;align-items:stretch;overflow:hidden!important;background:#e9eef6}
 .geti-detail .zoom-rail{display:flex;justify-content:center;align-items:center;gap:8px;background:#10294b;padding:8px 4px;flex:none}
 .geti-detail .zoom-rail button{height:40px;min-width:42px;padding:0 10px;background:white;color:#10294b;font:600 16px system-ui;border:0;border-radius:9px;cursor:pointer}
 .geti-detail .zoom-rail button:disabled{opacity:.55}
 .geti-detail .zoom-scroll{overflow:auto;overscroll-behavior:contain;flex:1;min-height:0;display:flex;touch-action:pan-x pan-y pinch-zoom}
 .geti-detail .zoom-scroll>geti-a4-view[data-paper="premium certificate"]{flex:none;margin:auto!important;max-width:none!important;cursor:default;touch-action:pan-x pan-y pinch-zoom}
 `;
 document.head.append(css);
 function enhance(dialog){
  const view=dialog.querySelector('geti-a4-view[data-paper="premium certificate"]');
  if(!view||dialog.classList.contains('geti-detail'))return;
  const svg=view.querySelector('svg');if(!svg)return;
  dialog.classList.add('geti-detail');
  const bar=document.createElement('div'),scroll=document.createElement('div');
  bar.className='zoom-rail';scroll.className='zoom-scroll';
  dialog.append(bar,scroll);
  const paper=document.createElement('div');
  paper.style.cssText='flex:none;margin:auto;box-shadow:0 2px 14px #172b4530;background:white';
  svg.removeAttribute('style');svg.style.cssText='display:block;width:100%;height:auto;aspect-ratio:2000/1414;text-rendering:geometricPrecision';
  paper.append(svg);scroll.append(paper);view.remove();
  dialog.onclick=null;
  let zoom=1;
  function control(label,tip,fn){
   const b=document.createElement('button');b.type='button';b.textContent=label;b.setAttribute('aria-label',tip);b.onclick=fn;bar.append(b);return b;
  }
  const less=control('−','Zoom out',()=>fit(zoom/1.5));
  const reset=control('100%','Fit certificate to screen',()=>fit(1));
  const more=control('+','Zoom in',()=>fit(zoom*1.5));
  const close=control('Close','Close preview',()=>dialog.close());
  function fit(factor){
   const x=(scroll.scrollLeft+scroll.clientWidth/2)/(scroll.scrollWidth||1);
   const y=(scroll.scrollTop+scroll.clientHeight/2)/(scroll.scrollHeight||1);
   zoom=Math.max(1,Math.min(6,factor));
   paper.style.width=Math.max(1,Math.min(scroll.clientWidth-8,(scroll.clientHeight-8)*2000/1414)*zoom)+'px';
   scroll.scrollLeft=x*scroll.scrollWidth-scroll.clientWidth/2;
   scroll.scrollTop=y*scroll.scrollHeight-scroll.clientHeight/2;
   reset.textContent=Math.round(100*zoom)+'%';less.disabled=zoom===1;more.disabled=zoom===6;
  }
  const resize=()=>fit(zoom);
  window.addEventListener('resize',resize);
  dialog.addEventListener('close',()=>window.removeEventListener('resize',resize),{once:true});
  fit(1);more.focus();
 }
 new MutationObserver(records=>{for(const r of records)for(const n of r.addedNodes)if(n.matches?.('dialog.geti-paper-focus'))enhance(n)}).observe(document.body,{childList:true});
})();

