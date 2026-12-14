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

  // Install button for browsers that support beforeinstallprompt.
  let deferredPrompt = null;
  let installBtn = null;

  const createInstallButton = () => {
    if (installBtn || window.matchMedia('(display-mode: standalone)').matches) return;
    installBtn = document.createElement('button');
    installBtn.type = 'button';
    installBtn.textContent = '⬇ INSTALL GETI APP';
    installBtn.setAttribute('aria-label', 'Install GETI App');
    Object.assign(installBtn.style, {
      position: 'fixed',
      right: '16px',
      bottom: '16px',
      zIndex: '99999',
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
      if (!deferredPrompt) return;
      deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      deferredPrompt = null;
      installBtn.remove();
      installBtn = null;
    });

    document.body.appendChild(installBtn);
  };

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
draw();sync();setInterval(()=>{if(uid)sync()},30000);document.addEventListener('visibilitychange',sync);
})();
