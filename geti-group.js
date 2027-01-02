/* GETI Group — authenticated shared conversation and opt-in WebRTC mesh calls. */
(function(){
'use strict';
if(window.GETIGroup)return;
const $=id=>document.getElementById(id),el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
const formatTime=t=>{try{return new Date(t).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});}catch{return '';}};
const initial=name=>String(name||'GETI learner').trim().split(/\s+/).slice(0,2).map(s=>s[0]||'').join('').toUpperCase();
const compare=(a,b)=>BigInt(a.id)<BigInt(b.id)?-1:BigInt(a.id)>BigInt(b.id)?1:0;
const rowsOf=data=>Array.isArray(data)?data:data?[data]:[];
let sb=null,owner=null,hooks={},channel=null,group=null,callWindow=null,invite=null,pin=null,epoch=0,current=null,ignored=null,unread=0,history=new Map(),seen=new Set(),older=false,loading=false,sending=false,joining=false,joinEpoch=0,active=null,refreshTimer=null,refreshing=false;
function notifyBadge(){if(pin){$('ggPinCount').hidden=!unread;$('ggPinCount').textContent=unread>99?'99+':String(unread);$('ggPinHint').textContent=current?(Number(current.participants)>=8?'Group call in progress · Full':'Group call in progress'):'All GETI students';}hooks.badge?.();}
function say(t=''){if($('ggStatus'))$('ggStatus').textContent=t;}
function modal(d){if(!d.open){try{d.showModal();}catch{d.setAttribute('open','');}}}
function close(d){if(d?.open){try{d.close();}catch{d.removeAttribute('open');}}}
function groupViewed(){return !!group?.open&&!active&&!document.hidden;}
function joinButtons(){if(!$('ggAudio'))return;const full=Number(current?.participants||0)>=8,blocked=joining||!!active||!!hooks.busy?.()||full,label=current?(joining?'Joining…':full?'Call full · 8/8':'Join '+current.kind+' call · '+current.participants+'/8'):'';$('ggAudio').disabled=joining||!!active||!!current;$('ggVideo').disabled=joining||!!active||!!current;$('ggJoin').disabled=blocked;$('ggJoin').hidden=!current||!!active;$('ggJoin').textContent=label;$('ggInviteJoin').disabled=blocked;$('ggInviteJoin').textContent=full?'Call full':'Join call';const quick=$('ggPinJoin');if(quick){quick.hidden=!owner||!current||!!active;quick.disabled=blocked;quick.textContent=label;}}
function renderInvite(){if(!invite)return;invite.hidden=!owner||!current||!!active||joining||ignored===current?.id||!!hooks.busy?.();if(current){$('ggInviteText').textContent='GETI Group · '+(current.kind==='video'?'Video':'Audio')+' call';$('ggInviteDetail').textContent=current.starter_name+' · '+current.participants+'/8 participants';}joinButtons();notifyBadge();}
function makeUI(){
 if(group)return;
 const style=el('style');style.id='geti-group-style';style.textContent=`
#ggPin{display:flex!important;align-items:center!important;gap:10px!important;width:calc(100% - 20px)!important;margin:4px 10px 6px!important;padding:11px!important;text-align:left!important;background:#e1eefb!important;color:#0b386a!important;border:1px solid #cbdef1!important;border-radius:12px!important}
#ggPin .gg-pin-icon{display:grid;place-items:center;border-radius:50%;width:42px;height:42px;flex:0 0 42px;background:#0b4a83;color:white;font-weight:800;font-size:13px}
#ggPin .gg-pin-copy{flex:1;min-width:0}#ggPin strong,#ggPin small{display:block}#ggPin small{font-size:11px;color:#486987;margin-top:3px}#ggPinCount{border-radius:20px;background:#bd2b43;color:white;padding:3px 7px;font-size:11px}#ggPinCount[hidden],#ggPin[hidden],#ggPinJoin[hidden]{display:none!important}
#ggPinJoin{display:flex!important;align-items:center!important;justify-content:center!important;width:calc(100% - 20px)!important;margin:0 10px 9px!important;padding:10px!important;min-height:40px!important;border:0!important;border-radius:9px!important;background:#087d70!important;color:#fff!important;font-size:13px!important;font-weight:700!important;cursor:pointer!important}#ggPinJoin:disabled{opacity:.6;cursor:default!important}
#gtGroupRoot,#gtGroupCall{box-sizing:border-box!important;border:0!important;padding:0!important;margin:auto!important;font:15px/1.45 Arial,sans-serif!important;color:#173452;background:white;max-width:100vw!important;max-height:100dvh!important;z-index:2147483647!important}
#gtGroupRoot:not([open]),#gtGroupCall:not([open]){display:none!important}
#gtGroupRoot::backdrop,#gtGroupCall::backdrop{background:#051b32bb}
#gtGroupRoot[open]{width:min(900px,100vw);height:min(750px,100dvh);border-radius:18px;overflow:hidden!important;display:flex!important;flex-direction:column!important}
#gtGroupRoot * ,#gtGroupCall *{box-sizing:border-box!important}
#gtGroupRoot button,#gtGroupCall button,#gtGroupInvite button{font:700 13px Arial,sans-serif!important;border:0!important;cursor:pointer!important;border-radius:9px!important;padding:10px 13px!important;min-height:42px!important}
#gtGroupRoot button:disabled,#gtGroupCall button:disabled,#gtGroupInvite button:disabled{opacity:.55;cursor:not-allowed!important}
.gg-head{background:#0b386a;color:#fff;padding:12px 16px;display:flex;align-items:center;gap:12px;flex-wrap:wrap;flex:none}
.gg-head-name{flex:1;min-width:130px}.gg-head-name strong{font-size:21px}.gg-head-name small{display:block;font-size:12px;color:#cbdff4}
.gg-actions{display:flex;flex-wrap:wrap;gap:6px}.gg-actions button{background:#fff;color:#0b386a}.gg-actions #ggJoin{background:#159b79!important;color:white!important}.gg-close{color:white!important;background:#ffffff20!important}
#ggThread{flex:1;min-height:0;overflow-y:auto;display:flex;flex-direction:column;gap:10px;padding:16px;background:#f1f6fb}
.gg-bubble{align-self:flex-start;max-width:min(82%,600px);background:white;border:1px solid #dbe6f1;padding:10px 13px;border-radius:14px 14px 14px 4px;overflow-wrap:anywhere;white-space:pre-wrap;color:#173452}
.gg-bubble.mine{align-self:flex-end;background:#dbeefc;border-color:#bddaf2;border-radius:14px 14px 4px 14px}.gg-bubble b{display:block;color:#0b4a83;font-size:12px;margin-bottom:3px}.gg-bubble time{display:block;color:#6a8094;font-size:10px;text-align:right;margin-top:5px}
.gg-more{background:#e6eff9;color:#123c69;align-self:center;margin:6px}.gg-more[hidden],#ggJoin[hidden]{display:none!important}
.gg-empty{margin:auto;text-align:center;color:#5c7083}.gg-compose{display:flex;gap:8px;padding:10px 14px;background:white;border-top:1px solid #dce8f1;flex:none}
.gg-compose textarea{min-width:0;flex:1;border:1px solid #cbdbea!important;border-radius:9px!important;padding:10px!important;font:inherit!important;resize:vertical;color:#173452!important;background:white!important;max-height:110px}
.gg-compose button{background:#0b4a83;color:white}.gg-status{padding:4px 14px;color:#8b263a;font-size:12px;min-height:20px}
#gtGroupCall[open]{position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;height:100dvh!important;max-width:100vw!important;max-height:100dvh!important;display:flex!important;flex-direction:column!important;background:#081c32!important;color:white!important;border-radius:0!important;margin:0!important;overflow:hidden!important;isolation:isolate}
.gg-call-head{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:max(15px,env(safe-area-inset-top,0px)) 18px 12px;background:#0c2948;flex:none}.gg-call-head strong{font-size:20px}.gg-call-head small{display:block;color:#b9d1eb}
.gg-grid{flex:1;min-height:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));grid-auto-rows:minmax(135px,1fr);gap:8px;overflow:auto;padding:10px}
.gg-tile{position:relative;min-height:130px;background:#173b5d;border-radius:13px;overflow:hidden;display:grid;place-items:center}
.gg-tile video{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;background:#081c32}.gg-tile video[hidden]{display:none!important}.gg-tile .gg-avatar{display:grid;place-items:center;width:62px;height:62px;border-radius:50%;background:#356c99;color:white;font-size:21px;font-weight:bold}.gg-tile .gg-person{position:absolute;bottom:7px;left:8px;right:8px;background:#071b2ccc;color:white;padding:6px 8px;border-radius:7px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px}
.gg-call-controls{display:flex;justify-content:center;gap:8px;flex-wrap:wrap;padding:12px 10px max(18px,env(safe-area-inset-bottom,0px));background:#0c2948;flex:none}.gg-call-controls button{background:#315d85;color:white}.gg-call-controls .gg-leave{background:#cc394d!important}.gg-call-controls button[hidden]{display:none!important}.gg-call-controls button[aria-pressed=true]{background:white;color:#123c69}
#gtGroupInvite{position:fixed!important;top:max(10px,env(safe-area-inset-top,0px));right:12px;z-index:2147483300!important;display:flex;flex-direction:column;gap:7px;width:min(330px,calc(100vw - 24px));padding:13px!important;border-radius:14px;background:#0c315a!important;color:#fff!important;box-shadow:0 9px 30px #071d3d50;font:14px Arial,sans-serif!important}
#gtGroupInvite[hidden],body:has(#gtGroupRoot[open],#gtGroupCall[open],#gtCall[open]) #gtGroupInvite{display:none!important}
#gtGroupInvite strong,#gtGroupInvite small{color:white!important}#gtGroupInvite small{font-size:12px;color:#ccdff6!important}#gtGroupInvite .gg-invite-actions{display:flex;gap:8px}#ggInviteJoin{background:#179b79!important;color:#fff!important;flex:1}#ggInviteIgnore{background:#ffffff20!important;color:white!important}
body:has(#gtGroupRoot[open],#gtGroupCall[open]) #gtTalkBubble{display:none!important}
@media(max-width:650px){#gtGroupRoot[open]{width:100vw!important;height:100dvh!important;border-radius:0!important}.gg-head{padding:10px}.gg-actions{width:100%;justify-content:flex-end}.gg-actions button{padding:8px!important;min-height:36px!important;font-size:12px!important}.gg-grid{grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-rows:minmax(125px,1fr)}.gg-call-head strong{font-size:17px}.gg-tile .gg-person{font-size:11px}.gg-bubble{max-width:89%}}
`;
 document.head.append(style);
 group=el('dialog');group.id='gtGroupRoot';group.setAttribute('aria-label','GETI Group');
 group.innerHTML='<header class="gg-head"><div class="gg-head-name"><strong>GETI Group</strong><small>Shared conversation for verified GETI students</small></div><div class="gg-actions"><button id="ggAudio" type="button">Audio call</button><button id="ggVideo" type="button">Video call</button><button id="ggJoin" type="button" hidden>Join call</button><button id="ggClose" class="gg-close" type="button" aria-label="Close GETI Group">Close ×</button></div></header><button class="gg-more" id="ggOlder" type="button" hidden>Load earlier messages</button><main id="ggThread" role="log" aria-live="polite"></main><div id="ggStatus" class="gg-status" role="status"></div><form id="ggCompose" class="gg-compose"><textarea id="ggMessage" rows="2" maxlength="3000" placeholder="Message GETI Group" aria-label="Group message"></textarea><button id="ggSend" type="submit">Send</button></form>';
 document.body.append(group);
 invite=el('aside');invite.id='gtGroupInvite';invite.hidden=true;invite.setAttribute('aria-label','GETI Group incoming call');invite.innerHTML='<strong id="ggInviteText"></strong><small id="ggInviteDetail"></small><div class="gg-invite-actions"><button id="ggInviteJoin" type="button">Join call</button><button id="ggInviteIgnore" type="button">Ignore</button></div>';document.body.append(invite);
 callWindow=el('dialog');callWindow.id='gtGroupCall';callWindow.setAttribute('aria-label','GETI Group call');callWindow.innerHTML='<header class="gg-call-head"><div><strong id="ggCallName">GETI Group</strong><small id="ggCallInfo" aria-live="polite">Connecting…</small></div><span id="ggCallClock">00:00</span></header><main class="gg-grid" id="ggGrid"></main><footer class="gg-call-controls"><button id="ggMute" type="button" aria-pressed="false">Mute</button><button id="ggCamera" type="button" aria-pressed="false">Camera off</button><button id="ggLeave" class="gg-leave" type="button">Leave call</button></footer>';document.body.append(callWindow);
 $('ggClose').onclick=()=>close(group);group.addEventListener('cancel',e=>{e.preventDefault();close(group);});group.addEventListener('close',renderInvite);
 $('ggCompose').addEventListener('submit',e=>{e.preventDefault();void sendMessage();});
 $('ggOlder').onclick=()=>void loadHistory(true);
 $('ggAudio').onclick=()=>void joinCall('audio',null);$('ggVideo').onclick=()=>void joinCall('video',null);$('ggJoin').onclick=()=>joinCurrent();$('ggInviteJoin').onclick=()=>joinCurrent();$('ggInviteIgnore').onclick=()=>{ignored=current?.id;renderInvite();};
 $('ggLeave').onclick=()=>void leaveCall();$('ggMute').onclick=()=>toggleTracks('audio');$('ggCamera').onclick=()=>toggleTracks('video');
 callWindow.addEventListener('cancel',e=>e.preventDefault());callWindow.addEventListener('close',()=>{if(active)modal(callWindow);});
}
function makePin(){
 if(pin?.isConnected){pin.hidden=false;joinButtons();notifyBadge();return;}
 const list=$('gtRoot')?.querySelector('.gt-list');if(!list)return;
 pin=el('button');pin.id='ggPin';pin.type='button';pin.innerHTML='<span class="gg-pin-icon" aria-hidden="true">GETI</span><span class="gg-pin-copy"><strong>GETI Group</strong><small id="ggPinHint">All GETI students</small></span><span id="ggPinCount" hidden></span>';
 const people=$('gtPeople');list.insertBefore(pin,people||null);pin.onclick=openGroup;const quick=el('button');quick.id='ggPinJoin';quick.type='button';quick.hidden=true;quick.onclick=joinCurrent;list.insertBefore(quick,people||null);joinButtons();notifyBadge();
}
function renderHistory(prepend=false){
 if(!group?.open)return;const host=$('ggThread'),height=host.scrollHeight,top=host.scrollTop,near=height-top-host.clientHeight<120;host.replaceChildren();
 const rows=[...history.values()].sort(compare);
 if(!rows.length)host.append(el('div','gg-empty','Start the conversation with GETI students.'));
 for(const m of rows){const b=el('div','gg-bubble'+(m.sender_id===owner?' mine':''));const author=el('b','gt-group-author'),pic=el('span','gt-group-photo',initial(m.sender_name));window.GETIPhotos?.decorate(pic,m.sender_id);author.append(pic,el('span','',m.sender_id===owner?'You':m.sender_name));b.append(author,el('span','',m.body),el('time','',formatTime(m.created_at)));host.append(b);}
 if(prepend)host.scrollTop=top+Math.max(0,host.scrollHeight-height);else if(near||rows.length<80)host.scrollTop=host.scrollHeight;
 $('ggOlder').hidden=!older;
}
function receive(m,live=true){
 if(!m?.id||!owner)return;const key=String(m.id),duplicate=seen.has(key);seen.add(key);
 if(seen.size>2500)seen.delete(seen.values().next().value);
 if(group?.open||history.size){history.set(key,m);if(history.size>500){const first=[...history.values()].sort(compare)[0];history.delete(String(first.id));older=true;}}
 if(live&&!duplicate&&m.sender_id!==owner&&!groupViewed()){unread++;notifyBadge();}
 if(group?.open)renderHistory();
}
async function loadHistory(previous=false){
 if(!owner||loading||!group?.open)return;const token=epoch,client=sb;loading=true;$('ggOlder').disabled=true;let before=previous?[...history.values()].sort(compare)[0]?.id:null;
 try{let q=client.from('geti_group_messages').select('id,sender_id,sender_name,body,created_at').order('id',{ascending:false}).limit(80);if(before!=null)q=q.lt('id',before);const {data,error}=await q;if(error)throw error;if(epoch!==token)return;for(const m of data||[]){seen.add(String(m.id));history.set(String(m.id),m);}older=previous||history.size<=80?(data||[]).length===80:older;if(!previous&&groupViewed())unread=0;notifyBadge();renderHistory(previous);say();}
 catch(e){if(epoch===token)say('Unable to load group messages. Please retry.');}finally{if(epoch===token){loading=false;$('ggOlder').disabled=false;}}
}
async function sendMessage(){
 if(!owner||sending)return;const text=$('ggMessage').value.trim();if(!text)return;const token=epoch;sending=true;$('ggSend').disabled=true;say();
 try{const {data,error}=await sb.rpc('geti_group_send',{p_body:text});if(error)throw error;if(token!==epoch)return;for(const m of rowsOf(data))receive(m,false);if($('ggMessage').value.trim()===text)$('ggMessage').value='';$('ggThread').scrollTop=$('ggThread').scrollHeight;}
 catch(e){if(token===epoch)say(/wait before/i.test(e.message||'')?'Please wait before sending another message.':'Message not sent. Please retry.');}
 finally{if(token===epoch){sending=false;$('ggSend').disabled=false;}}
}
function openGroup(){if(!owner)return;makeUI();modal(group);unread=0;notifyBadge();say();void loadHistory();void refreshCurrent();}
async function refreshCurrent(){
 if(!owner||refreshing)return;const token=epoch;refreshing=true;
 try{const {data,error}=await sb.rpc('geti_group_current');if(error)throw error;if(token!==epoch)return;current=Array.isArray(data)?data[0]||null:data||null;renderInvite();}
 catch{}finally{if(token===epoch)refreshing=false;}
}
function joinCurrent(){if(current)void joinCall(current.kind,current.id);}
function stopTracks(stream){stream?.getTracks().forEach(t=>t.stop());}
const iceServers=()=>Array.isArray(window.GETI_TALK_ICE_SERVERS)&&window.GETI_TALK_ICE_SERVERS.length?window.GETI_TALK_ICE_SERVERS:[{urls:'stun:stun.l.google.com:19302'},{urls:'stun:stun1.l.google.com:19302'}];
function callInfo(ctx,text){if(active===ctx)$('ggCallInfo').textContent=text;}
function tile(ctx,id,name,stream,local=false,userId=null){
 const box=el('article','gg-tile'),a=el('span','gg-avatar',initial(name)),label=el('span','gg-person',name+(local?' · You':'')),video=el('video'),audio=el('audio');
 window.GETIPhotos?.decorate(a,userId);video.autoplay=true;video.playsInline=true;video.muted=local;video.hidden=true;audio.autoplay=true;audio.hidden=true;box.append(a,video,audio,label);$('ggGrid').append(box);
 function refresh(){const on=ctx.kind==='video'&&stream.getVideoTracks().some(t=>t.enabled&&!t.muted&&t.readyState==='live');video.hidden=!on;if(on){if(video.srcObject!==stream)video.srcObject=stream;if(!local)audio.srcObject=null;void video.play().catch(()=>{});}else if(!local){video.srcObject=null;if(audio.srcObject!==stream)audio.srcObject=stream;void audio.play().catch(()=>{});}}
 refresh();return {box,refresh,remove(){video.srcObject=null;audio.srcObject=null;box.remove();}};
}
function showCall(ctx){
 $('ggGrid').replaceChildren();$('ggCallName').textContent='GETI Group · '+(ctx.kind==='video'?'Video':'Audio');$('ggCallClock').textContent='00:00';$('ggMute').textContent='Mute';$('ggMute').setAttribute('aria-pressed','false');$('ggCamera').hidden=ctx.kind!=='video';$('ggCamera').textContent='Camera off';$('ggCamera').setAttribute('aria-pressed','false');
 ctx.selfTile=tile(ctx,ctx.join_id,ctx.display_name,ctx.stream,true,owner);callInfo(ctx,'Waiting for other students…');modal(callWindow);
 ctx.clock=setInterval(()=>{if(active!==ctx)return;const t=Math.max(0,Math.floor((performance.now()-ctx.started)/1000)),h=Math.floor(t/3600),m=Math.floor(t/60)%60,p=v=>String(v).padStart(2,'0');$('ggCallClock').textContent=(h?p(h)+':':'')+p(m)+':'+p(t%60);},1000);
}
async function sendSignal(ctx,to,kind,payload){
 if(active!==ctx)return false;try{const {data,error}=await ctx.client.rpc('geti_group_signal',{p_from:ctx.join_id,p_to:to,p_kind:kind,p_payload:payload});return !error&&data===true;}catch{return false;}
}
function newPeer(ctx,m){
 if(ctx.peers.has(m.id))return ctx.peers.get(m.id);
 const pc=new RTCPeerConnection({iceServers:iceServers()}),stream=new MediaStream(),part={pc,member:m,stream,pending:[],chain:Promise.resolve(),tile:tile(ctx,m.id,m.display_name,stream,false,m.user_id),offerMade:false};
 ctx.peers.set(m.id,part);for(const track of ctx.stream.getTracks())pc.addTrack(track,ctx.stream);
 pc.onicecandidate=e=>{if(e.candidate&&active===ctx)void sendSignal(ctx,m.id,'ice',e.candidate.toJSON());};
 pc.ontrack=e=>{if(active!==ctx)return;if(!stream.getTracks().some(t=>t.id===e.track.id))stream.addTrack(e.track);for(const name of ['mute','unmute','ended'])e.track.addEventListener(name,part.tile.refresh);part.tile.refresh();};
 pc.onconnectionstatechange=()=>{if(active!==ctx)return;if(pc.connectionState==='failed')part.tile.box.title='Connection unavailable on this network';else if(pc.connectionState==='connected')part.tile.box.title='Connected';updateCallCount(ctx);};
 return part;
}
function dropPeer(ctx,id){const p=ctx.peers.get(id);if(!p)return;ctx.peers.delete(id);try{p.pc.close();}catch{}stopTracks(p.stream);p.tile.remove();}
function updateCallCount(ctx){const connected=[...ctx.peers.values()].filter(p=>p.pc.connectionState==='connected').length;if(ctx.peers.size)callInfo(ctx,(ctx.peers.size+1)+' in call · '+connected+' media connection'+(connected===1?'':'s'));else callInfo(ctx,'Waiting for other students…');}
async function makeOffer(ctx,p){if(p.offerMade||active!==ctx)return;p.offerMade=true;try{await p.pc.setLocalDescription(await p.pc.createOffer());if(!(await sendSignal(ctx,p.member.id,'offer',{type:p.pc.localDescription.type,sdp:p.pc.localDescription.sdp})))p.tile.box.title='Participant unavailable or contact blocked';}catch{p.tile.box.title='Unable to connect';}}
function handleSignal(ctx,s){
 const p=ctx.peers.get(s.sender_join);if(!p)return false;
 p.chain=p.chain.then(async()=>{if(active!==ctx||ctx.peers.get(s.sender_join)!==p)return;try{
 if(s.kind==='ice'){if(p.pc.remoteDescription)await p.pc.addIceCandidate(s.payload).catch(()=>{});else if(p.pending.length<256)p.pending.push(s.payload);return;}
 if(s.kind==='offer'&&!p.pc.remoteDescription&&ctx.join_id>p.member.id){await p.pc.setRemoteDescription(s.payload);for(const c of p.pending.splice(0))await p.pc.addIceCandidate(c).catch(()=>{});await p.pc.setLocalDescription(await p.pc.createAnswer());await sendSignal(ctx,p.member.id,'answer',{type:p.pc.localDescription.type,sdp:p.pc.localDescription.sdp});}
 if(s.kind==='answer'&&!p.pc.remoteDescription&&ctx.join_id<p.member.id){await p.pc.setRemoteDescription(s.payload);for(const c of p.pending.splice(0))await p.pc.addIceCandidate(c).catch(()=>{});}
 }catch{p.tile.box.title='Media connection unavailable';}});return true;
}
async function syncCall(ctx){
 if(active!==ctx||ctx.syncing)return;ctx.syncing=true;try{
 const {data:members,error}=await ctx.client.from('geti_group_members').select('id,user_id,display_name').eq('call_id',ctx.call_id).is('left_at',null).limit(12);if(error)throw error;if(active!==ctx)return;
 if(!(members||[]).some(m=>m.id===ctx.join_id)){void leaveCall('Group call ended.');return;}
 const others=(members||[]).filter(m=>m.id!==ctx.join_id),ids=new Set(others.map(m=>m.id));for(const id of ctx.peers.keys())if(!ids.has(id))dropPeer(ctx,id);
 for(const m of others){const p=newPeer(ctx,m);if(ctx.join_id<m.id)void makeOffer(ctx,p);}
 const resp=await ctx.client.from('geti_group_signals').select('id,sender_join,kind,payload').eq('recipient_join',ctx.join_id).gt('id',ctx.cursor).order('id',{ascending:true}).limit(250);if(resp.error)throw resp.error;if(active!==ctx)return;
 for(const s of resp.data||[]){ctx.cursor=String(s.id);if(!handleSignal(ctx,s))ctx.pendingSignals.push(s);}
 ctx.pendingSignals=ctx.pendingSignals.filter(s=>!handleSignal(ctx,s)).slice(-500);updateCallCount(ctx);
 }catch{if(active===ctx)callInfo(ctx,'Reconnecting to group…');}finally{ctx.syncing=false;}
}
async function heartbeat(ctx){if(active!==ctx||ctx.heartbeatBusy)return;ctx.heartbeatBusy=true;try{const {data,error}=await ctx.client.rpc('geti_group_heartbeat',{p_join:ctx.join_id});if(!error&&data===true)ctx.lastHeartbeat=performance.now();else if(!error&&data===false)void leaveCall('Group call ended.');}catch{}finally{ctx.heartbeatBusy=false;if(active===ctx&&performance.now()-ctx.lastHeartbeat>70000)void leaveCall('Group call connection lost.');}}
async function joinCall(kind,callId){
 if(!owner||joining||active)return;if(hooks.busy?.()){say('Finish your private call first.');return;}
 if(!navigator.mediaDevices?.getUserMedia||!window.RTCPeerConnection){say('Audio and video calls require a secure, supported browser.');return;}
 const token=epoch,jt=++joinEpoch,client=sb;joining=true;renderInvite();let stream=null,joined=null;
 try{
 stream=await navigator.mediaDevices.getUserMedia({audio:true,video:kind==='video'?{width:{ideal:640},height:{ideal:480},facingMode:'user'}:false});
 if(epoch!==token||joinEpoch!==jt||hooks.busy?.())throw Error('Another call is active.');
 const {data,error}=await client.rpc('geti_group_join',{p_kind:kind,p_call_id:callId});if(error)throw error;joined=Array.isArray(data)?data[0]:data;if(!joined?.join_id)throw Error('Unable to join call.');
 if(epoch!==token||joinEpoch!==jt||hooks.busy?.())throw Error('Another call is active.');
 const ctx={...joined,client,stream,peers:new Map(),pendingSignals:[],cursor:'0',syncing:false,started:performance.now(),heartbeatBusy:false,lastHeartbeat:performance.now()};active=ctx;showCall(ctx);
 ctx.poll=setInterval(()=>void syncCall(ctx),1800);ctx.beat=setInterval(()=>void heartbeat(ctx),20000);void syncCall(ctx);void refreshCurrent();
 }catch(e){stopTracks(stream);if(active?.join_id===joined?.join_id)await leaveCall();else if(joined?.join_id)void client.rpc('geti_group_leave',{p_join:joined.join_id}).catch(()=>{});if(epoch===token&&joinEpoch===jt){const detail=String(e?.message||'');const reason=/full|already in|already active|already connected|Finish your private|wait before|has ended|No active group|Another call/i.test(detail)?detail:e?.name==='NotAllowedError'?'Microphone or camera permission was denied.':'Unable to join group call. Check your connection and device.';say(reason);if(!group?.open)alert(reason);void refreshCurrent();}}
 finally{if(epoch===token&&joinEpoch===jt){joining=false;renderInvite();}}
}
function toggleTracks(kind){
 const ctx=active;if(!ctx)return;const tracks=kind==='audio'?ctx.stream.getAudioTracks():ctx.stream.getVideoTracks();const enabled=tracks.some(t=>t.enabled);tracks.forEach(t=>t.enabled=!enabled);
 const b=$(kind==='audio'?'ggMute':'ggCamera');b.setAttribute('aria-pressed',String(enabled));b.textContent=kind==='audio'?(enabled?'Unmute':'Mute'):(enabled?'Camera on':'Camera off');ctx.selfTile?.refresh();
}
async function leaveCall(reason=''){
 ++joinEpoch;joining=false;const ctx=active;active=null;
 if(ctx){clearInterval(ctx.poll);clearInterval(ctx.beat);clearInterval(ctx.clock);for(const id of ctx.peers.keys())dropPeer(ctx,id);ctx.selfTile?.remove();stopTracks(ctx.stream);}
 close(callWindow);$('ggGrid')?.replaceChildren();if(reason)say(reason);if(ctx){ignored=ctx.call_id;try{await ctx.client.rpc('geti_group_leave',{p_join:ctx.join_id});}catch{}}
 renderInvite();void refreshCurrent();
}
function attach(client,uid,callbacks){
 if(!client||!uid)return;if(owner===uid&&sb===client){hooks=callbacks||hooks;makePin();return;}
 detach();sb=client;owner=uid;hooks=callbacks||{};const token=++epoch;makeUI();makePin();notifyBadge();
 channel=client.channel('geti-group-'+uid+'-'+Math.random().toString(36).slice(2))
  .on('postgres_changes',{event:'INSERT',schema:'public',table:'geti_group_messages'},p=>{if(epoch===token)receive(p.new);})
  .on('postgres_changes',{event:'*',schema:'public',table:'geti_group_calls'},()=>{if(epoch===token)void refreshCurrent();})
  .on('postgres_changes',{event:'INSERT',schema:'public',table:'geti_group_signals',filter:'recipient_id=eq.'+uid},()=>{if(epoch===token&&active)void syncCall(active);})
  .subscribe(()=>{if(epoch===token)void refreshCurrent();});
 let ticks=0;refreshTimer=setInterval(()=>{if(document.hidden)return;const listOpen=!!$('gtRoot')?.open;const regular=++ticks%5===0;if(listOpen||group?.open||regular)void refreshCurrent();if(regular&&group?.open&&!active)void loadHistory();},4000);void refreshCurrent();
}
function detach(){
 ++epoch;const oldClient=sb,oldChannel=channel;channel=null;owner=null;void leaveCall();clearInterval(refreshTimer);refreshTimer=null;if(oldChannel&&oldClient)void oldClient.removeChannel(oldChannel).catch(()=>{});sb=null;current=null;ignored=null;history.clear();seen.clear();unread=0;loading=refreshing=sending=false;close(group);if(invite)invite.hidden=true;if(pin)pin.hidden=true;if($('ggPinJoin'))$('ggPinJoin').hidden=true;if($('ggThread'))$('ggThread').replaceChildren();if($('ggMessage'))$('ggMessage').value='';if($('ggSend'))$('ggSend').disabled=false;notifyBadge();
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&owner){void refreshCurrent();if(group?.open)void loadHistory();if(active){void heartbeat(active);void syncCall(active);}}});
window.addEventListener('online',()=>{if(owner){void refreshCurrent();if(active){void heartbeat(active);void syncCall(active);}}});
window.addEventListener('pagehide',()=>{if(active)void leaveCall();});
window.GETIGroup={attach,detach,open:openGroup,unread:()=>unread,inCall:()=>!!active||joining,leaveForPrivate:()=>leaveCall()};
})();
