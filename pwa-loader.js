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

  const createInstallButton = () => {
    if (installBtn || navigator.standalone || window.matchMedia('(display-mode: standalone)').matches) return;
    installBtn = document.createElement('button');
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
      const prompt = deferredPrompt;
      if (!prompt) return installHelp();
      deferredPrompt = null;
      try {
        await prompt.prompt();
        await prompt.userChoice;
      } catch { installHelp(); }
    });

    document.body.appendChild(installBtn);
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
    if (installBtn) installBtn.remove();
    installBtn = null;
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
function account(id){if(uid===id)return;uid=id;rows=[];stamp=0;msg.textContent='';box.hidden=true;box.textContent='';draw()}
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
if(menu.hidden){box.textContent='🔔 '+labels[fresh[0].kind]+(fresh.length>1?'  +'+(fresh.length-1):'');box.hidden=false;clearTimeout(timer);timer=setTimeout(()=>box.hidden=true,6000)}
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
let mode='auto',index=-1;
try{
 const saved=JSON.parse(localStorage.getItem(key)||'{}');
 if(['manual','default'].includes(saved.mode))mode=saved.mode;
 if(Number.isInteger(saved.index)&&themes[saved.index])index=saved.index;
}catch{}
function locked(){
 if((typeof examState!=='undefined'&&examState.started)||(typeof geti30State!=='undefined'&&geti30State.started)||(typeof examProtectionEnabled!=='undefined'&&examProtectionEnabled))return true;
 try{return Object.keys(localStorage).some(k=>k.startsWith('GETI_ACTIVE_EXAM_SESSION_V2_')&&Date.now()-Date.parse(JSON.parse(localStorage.getItem(k))?.savedAt)<86400000)}catch{return false}
}
function next(i){return i<0?Math.floor(Math.random()*10):(i+1+Math.floor(Math.random()*9))%10}
if(mode==='auto'&&!locked())index=next(index);
if(index<0)index=0;
const style=document.createElement('style'),shadow=document.createElement('style'),panel=document.createElement('div');
style.media='screen';document.head.append(style);ui.append(shadow);
panel.id='appearance';
panel.innerHTML=`<strong>Appearance</strong>
<label>Theme <select aria-label="Theme mode"><option value="auto">Automatic</option><option value="manual">Manual</option><option value="default">Default</option></select></label>
<div id="tones"></div><small aria-live="polite"></small>`;
ui.querySelector('#prefs').prepend(panel);
const picker=panel.querySelector('select'),grid=panel.querySelector('#tones'),hint=panel.querySelector('small');
const base=`#appearance{border-bottom:1px solid #d5dfeb;padding:0 0 14px;margin-bottom:16px}#tones{display:grid;grid-template-columns:repeat(5,1fr);gap:9px;margin:10px 3px}
#tones button{height:36px;padding:0;border:2px solid white;box-shadow:0 0 0 1px #cad3dc;font-size:17px;color:white}
#tones button[aria-pressed=true]{outline:2px solid #172739;outline-offset:1px}#appearance :disabled{opacity:.6;cursor:default}`;
for(const [i,[name,a,b,c]] of themes.entries()){
 const btn=document.createElement('button');btn.title=name;btn.setAttribute('aria-label',name);btn.style.background='linear-gradient(115deg,'+a+','+b+' 72%,'+c+' 73%)';
 btn.onclick=()=>change('manual',i);grid.append(btn)
}
function change(m,i){if(!locked()){mode=m;index=i;apply()}else controls()}
picker.onchange=()=>change(picker.value,picker.value==='auto'&&mode!=='auto'?next(index):index);
function controls(){
 const busy=locked();picker.value=mode;picker.disabled=busy;
 Array.from(grid.children).forEach((btn,i)=>{const on=mode!=='default'&&i===index;btn.disabled=busy;btn.textContent=on?'✓':'';btn.setAttribute('aria-pressed',String(on))});
 hint.textContent=busy?'Appearance is locked during your exam.':mode==='default'?'Original GETI design.':themes[index][0]+(mode==='auto'?' · Changes on each visit. Select a color to keep it.':' · Saved on this device.');
}
ui.querySelector('#settings').addEventListener('click',controls);
function apply(){
 try{localStorage.setItem(key,JSON.stringify({mode,index}))}catch{}
 controls();style.textContent='';shadow.textContent=base;
 if(mode==='default')return;
 const [,a,b,c,d]=themes[index],gradient='linear-gradient(120deg,'+a+','+b+')';
 shadow.textContent+=`#bell,#push,button.active{background:${b};color:white}#bell{border-color:${c}}header,#appearance strong{color:${a}}article button.unread,nav button:hover{background:${d};color:${a}}article button.unread:after{background:${b}}input{accent-color:${b}}`;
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
})();
