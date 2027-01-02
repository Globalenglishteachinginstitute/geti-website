/* GETI TALK — opt-in student profile photos, private to verified GETI students. */
(function(){
'use strict';
if(window.GETIPhotos)return;
const $=id=>document.getElementById(id),uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const valid=s=>typeof s==='string'&&s.length<=32768&&/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(s);
const table='geti_talk_avatars',ttl=60000;
let client=null,owner=null,epoch=0,cache=new Map(),pending=new Set(),inflight=new Set(),timer=null,busy=false,mounted=false,ownVersion=0;
function paint(node,id){
 const src=cache.get(id)?.photo,old=node.querySelector('.gt-photo-image');
 if(!src){old?.remove();return;}
 if(old?.getAttribute('src')===src)return;
 old?.remove();const im=document.createElement('img');im.className='gt-photo-image';im.alt='';im.draggable=false;im.decoding='async';im.addEventListener('error',()=>im.remove(),{once:true});im.src=src;node.append(im);
}
function redraw(id){for(const node of document.querySelectorAll('[data-gt-photo-id]'))if(node.dataset.gtPhotoId===id)paint(node,id);if(id===owner&&$('gtPhotoRemove'))$('gtPhotoRemove').disabled=busy||!cache.get(owner)?.photo;}
function remember(id,photo){cache.delete(id);cache.set(id,{photo:valid(photo)?photo:null,time:Date.now()});while(cache.size>500){const first=cache.keys().next().value;if(first===owner){const item=cache.get(first);cache.delete(first);cache.set(first,item);}else cache.delete(first);}redraw(id);}
function request(id,force=false){
 if(!owner||!uuid.test(id)||inflight.has(id)||pending.has(id)||(!force&&Date.now()-(cache.get(id)?.time||0)<ttl))return;
 pending.add(id);if(timer===null)timer=setTimeout(flush,50);
}
async function flush(){
 timer=null;if(!owner||!client)return;const ids=[...pending].slice(0,50),token=epoch,sb=client,version=ownVersion;for(const id of ids){pending.delete(id);inflight.add(id);}
 if(pending.size)timer=setTimeout(flush,50);if(!ids.length)return;
 try{const {data,error}=await sb.from(table).select('user_id,photo').in('user_id',ids);if(error)throw error;if(epoch!==token)return;const found=new Map((data||[]).map(r=>[r.user_id,r.photo]));for(const id of ids){if(id===owner&&(busy||version!==ownVersion))continue;remember(id,found.get(id));}}
 catch{ /* Photos are optional; chat and calls remain usable. */ }
 finally{if(epoch===token)for(const id of ids)inflight.delete(id);}
}
function decorate(node,id){
 if(!node)return;const prior=node.dataset.gtPhotoId;if(prior!==id)node.querySelector('.gt-photo-image')?.remove();
 if(!uuid.test(id||'')){delete node.dataset.gtPhotoId;return;}
 node.dataset.gtPhotoId=id;paint(node,id);request(id);
}
function status(text=''){if($('gtPhotoStatus'))$('gtPhotoStatus').textContent=text;}
function controls(){if(!$('gtPhotoUpload'))return;$('gtPhotoUpload').disabled=busy||!owner;$('gtPhotoRemove').disabled=busy||!owner||!cache.get(owner)?.photo;}
function mount(host){
 if(mounted||!host)return;mounted=true;
 const style=document.createElement('style');style.textContent=`
[data-gt-photo-id]{position:relative}
.gt-photo-image{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;max-width:none!important;max-height:none!important;object-fit:cover!important;border-radius:50%!important;pointer-events:none!important;display:block!important;margin:0!important}
.gt-dot{z-index:2}
#gtRoot #gtProfileToggle{display:flex!important;align-items:center!important;gap:9px!important;width:100%!important;text-align:left!important;padding:7px 8px!important;margin-bottom:9px!important;background:#edf4fb!important;color:#123c69!important;border-radius:10px!important;min-height:48px!important}
#gtProfileToggle .gt-avatar{width:34px;height:34px;flex-basis:34px}
#gtProfileToggle b{flex:1;text-align:left;font-size:13px}#gtProfileToggle small{font-size:11px;font-weight:500}
#gtProfilePanel{border:1px solid #dae5ef;border-radius:10px;background:#fff;padding:10px;margin-bottom:10px;color:#233e59;font-size:12px}
#gtProfilePanel[hidden],#gtPhotoInput[hidden]{display:none!important}
#gtProfilePanel .gt-photo-actions{display:flex;flex-wrap:wrap;gap:7px;margin:7px 0}
#gtRoot #gtProfilePanel button{min-height:34px!important;padding:6px 9px!important;border-radius:8px!important;font-size:12px!important}
#gtRoot #gtPhotoRemove{background:#f2e9ea!important;color:#a33347!important}
#gtPhotoStatus{font-size:11px;min-height:14px;color:#43617e}
.gt-peer-photo{width:36px;height:36px;flex:0 0 36px}
.gt-group-author{display:flex!important;align-items:center;gap:6px}
.gt-group-photo{width:24px;height:24px;flex:0 0 24px;display:grid;place-items:center;border-radius:50%;background:#dceaf8;color:#0b3d72;font-size:9px;font-weight:800}
`;document.head.append(style);
 const wrap=document.createElement('div');wrap.id='gtProfile';wrap.innerHTML='<button type="button" id="gtProfileToggle" aria-expanded="false"><span id="gtMyAvatar" class="gt-avatar" aria-hidden="true">ME</span><b>My profile</b><small>Edit photo</small></button><section id="gtProfilePanel" hidden><div>Your photo is visible to verified GETI students.</div><div class="gt-photo-actions"><button type="button" id="gtPhotoUpload">Choose photo</button><button type="button" id="gtPhotoRemove" disabled>Remove</button></div><input type="file" id="gtPhotoInput" accept="image/jpeg,image/png,image/webp,image/avif,image/heic,image/heif" hidden><div id="gtPhotoStatus" role="status" aria-live="polite"></div></section>';
 host.insertBefore(wrap,host.firstChild);
 $('gtProfileToggle').onclick=()=>{const p=$('gtProfilePanel');p.hidden=!p.hidden;$('gtProfileToggle').setAttribute('aria-expanded',String(!p.hidden));if(!p.hidden&&owner){request(owner,true);controls();}};
 $('gtPhotoUpload').onclick=()=>{if(owner&&!busy)$('gtPhotoInput').click();};
 $('gtPhotoInput').onchange=()=>{const f=$('gtPhotoInput').files?.[0];$('gtPhotoInput').value='';if(f)void upload(f);};
 $('gtPhotoRemove').onclick=()=>void remove();controls();
}
async function compress(file){
 if(file.size>10*1024*1024)throw Error('Please choose a photo smaller than 10 MB.');
 if(!/^image\/(jpeg|png|webp|avif|heic|heif)$/i.test(file.type))throw Error('Choose a JPG, PNG or WebP photo.');
 const url=URL.createObjectURL(file);
 try{
  const photo=new Image();photo.src=url;await photo.decode();
  const w=photo.naturalWidth,h=photo.naturalHeight;if(!w||!h)throw Error('This photo could not be opened.');
  const canvas=document.createElement('canvas');canvas.width=canvas.height=160;const ctx=canvas.getContext('2d');if(!ctx)throw Error('Image editing is unavailable in this browser.');
  ctx.fillStyle='#ffffff';ctx.fillRect(0,0,160,160);const size=Math.min(w,h);
  ctx.drawImage(photo,(w-size)/2,(h-size)/2,size,size,0,0,160,160);
  for(const quality of [0.85,0.7,0.5,0.35]){const src=canvas.toDataURL('image/jpeg',quality);if(valid(src))return src;}
  throw Error('This photo is too large after compression. Choose another photo.');
 }finally{URL.revokeObjectURL(url);}
}
async function upload(file){
 if(!owner||busy)return;const id=owner,token=epoch,sb=client;++ownVersion;busy=true;controls();status('Preparing photo…');
 let src;
 try{src=await compress(file);}catch(e){if(epoch===token){busy=false;controls();status(e.message||'Unable to open this image.');}return;}
 try{if(epoch!==token)return;status('Saving photo…');const {error}=await sb.from(table).upsert({user_id:id,photo:src},{onConflict:'user_id'});if(error)throw error;if(epoch!==token)return;remember(id,src);status('Profile photo saved.');}
 catch{if(epoch===token)status('Photo not saved. Please retry.');}
 finally{if(epoch===token){busy=false;controls();}}
}
async function remove(){
 if(!owner||busy)return;const id=owner,token=epoch,sb=client;++ownVersion;busy=true;controls();status('Removing photo…');
 try{const {error}=await sb.from(table).delete().eq('user_id',id);if(error)throw error;if(epoch!==token)return;remember(id,null);status('Profile photo removed.');}
 catch{if(epoch===token)status('Photo not removed. Please retry.');}
 finally{if(epoch===token){busy=false;controls();}}
}
function detach(){
 ++epoch;clearTimeout(timer);timer=null;client=null;owner=null;busy=false;cache.clear();pending.clear();inflight.clear();
 for(const node of document.querySelectorAll('[data-gt-photo-id]')){node.querySelector('.gt-photo-image')?.remove();delete node.dataset.gtPhotoId;}
 if($('gtProfilePanel')){$('gtProfilePanel').hidden=true;$('gtProfileToggle').setAttribute('aria-expanded','false');$('gtMyAvatar').textContent='ME';}
 status();controls();
}
function attach(sb,user){
 if(owner===user?.id&&client===sb)return;detach();if(!uuid.test(user?.id||''))return;client=sb;owner=user.id;
 const name=user.user_metadata?.full_name||user.user_metadata?.name||'My profile';const node=$('gtMyAvatar');
 if(node){node.textContent=String(name).trim().split(/\s+/).slice(0,2).map(s=>s[0]||'').join('').toUpperCase();decorate(node,owner);}controls();
}
window.GETIPhotos={mount,attach,detach,decorate};
})();
