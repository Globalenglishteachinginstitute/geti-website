/* GETI isolated responsive views — presentation only; existing actions remain authoritative. */
(() => {
  'use strict';
  if (window.getiFullscreenInstalled) return;
  window.getiFullscreenInstalled = true;
  const $ = id => document.getElementById(id);
  const isAdmin = !!($('app') && $('login') && $('content') && $('nav'));
  const isIndex = !!($('getiSecondArea') && $('home'));
  if (!isIndex && !isAdmin) return;
  const css = document.createElement('style');
  css.id = 'geti-fullscreen-isolation-style';
  css.textContent = `
@media screen {
 html:has(body[data-geti-fs]),body[data-geti-fs]{overflow:hidden!important;overscroll-behavior:none!important;max-width:100%!important}
 body[data-geti-fs] [data-geti-fs-away],body[data-geti-fs] [data-geti-fs-away] *{visibility:hidden!important;pointer-events:none!important}
 body[data-geti-fs] [data-geti-fs-path]{overflow:visible!important;transform:none!important;filter:none!important;backdrop-filter:none!important;perspective:none!important;contain:none!important;clip-path:none!important;isolation:auto!important;z-index:auto!important}
 body[data-geti-fs] :is(#geti-fs-a#geti-fs-b#geti-fs-c,[data-geti-fs-layer]){
   position:fixed!important;inset:0!important;top:0!important;left:0!important;right:0!important;bottom:0!important;
   width:100%!important;max-width:100%!important;min-width:0!important;height:100vh!important;height:100dvh!important;min-height:0!important;max-height:none!important;
   box-sizing:border-box!important;margin:0!important;border-radius:0!important;transform:none!important;translate:none!important;
   z-index:2147483000!important;overflow-x:hidden!important;overflow-y:auto!important;overscroll-behavior:contain!important;
   -webkit-overflow-scrolling:touch;visibility:visible!important;background-color:var(--geti-fs-background,#f4f7fb)!important;
   scroll-padding-top:64px;scroll-padding-bottom:24px;isolation:isolate!important;align-content:start;
 }
 [data-geti-fs-layer] :where(.container,.registration-form,.geti-exam-stage-shell,.geti-first-auth-form,.geti-home-v2-wrap,.geti-home-v2-account-form-shell,.geti-cert-info-shell,.myresult-shell,.getcert-modal,.geti-student-tools-shell,.geti-cert-request-box,.geti-accreditation-admin-modal,.geti-tools-card,.geti-tools-profile,.geti-tools-summary-grid,.tefl-course-grid,.geti-exam-result-actions){min-width:0!important;max-width:100%!important;box-sizing:border-box!important}
 [data-geti-fs-layer] :where(button,a,input,select,textarea,fieldset,form,iframe,video,img,canvas){max-width:100%;min-width:0;box-sizing:border-box;overflow-wrap:anywhere}
 [data-geti-fs-layer] :where(button,a[role=button]){white-space:normal;word-break:normal;max-width:100%;}
 [data-geti-fs-layer] :where(p,h1,h2,h3,h4,label,li,td,th,small,code,pre){overflow-wrap:anywhere;word-break:normal;min-width:0}
 [data-geti-fs-layer] :where(pre){white-space:pre-wrap}
 [data-geti-fs-layer] :where(.geti-qr-panel,.geti-qr-actions,.geti-verify-search-row,.geti-first-account-links,.geti-tools-actions,.geti-exam-progress,.geti-social-share-actions){flex-wrap:wrap;min-width:0;max-width:100%}
 [data-geti-fs-layer] :where(.geti-qr-panel,.geti-qr-actions,.geti-tools-actions) > *{min-width:0;max-width:100%}
 [data-geti-fs-layer] :where(.myresult-shell,.getcert-modal,.geti-student-tools-shell,.geti-cert-request-box,#geti-edit-reg-dialog){width:100%!important;max-width:none!important;min-height:100%!important;max-height:none!important;height:auto!important;margin:0!important;border-radius:0!important;box-shadow:none!important;overflow:visible!important}
 [data-geti-fs-layer] :where(.myresult-body,.getcert-body,.geti-student-tools-body){max-height:none!important;min-width:0!important;overflow:visible!important}
 [data-geti-fs-layer].geti-student-tools-menu,[data-geti-fs-layer]#navMenu{padding:clamp(14px,3vw,32px)!important;gap:10px!important;align-items:stretch!important;align-content:start!important;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr))!important;flex-direction:column!important;box-shadow:none!important;}
 [data-geti-fs-layer]#navMenu > li{width:100%;max-width:100%}
 [data-geti-fs-layer]#navMenu > li > button,[data-geti-fs-layer].geti-student-tools-menu > button{width:100%!important;min-height:44px;white-space:normal!important}
 [data-geti-fs-layer].geti-home-v2-account-form-shell{padding:clamp(14px,4vw,46px)!important;display:block!important;}
 [data-geti-fs-layer].geti-home-v2-account-form-shell :where(.geti-first-auth-pane,.geti-first-auth-form){width:100%;max-width:800px!important;margin-inline:auto!important}
 [data-geti-fs-layer]#getiQrOptions,[data-geti-fs-layer]#getiSocialSharePanel,[data-geti-fs-layer]#getiCertificateRequestInfo{padding:clamp(12px,3vw,32px)!important;color:#082e5d}
 [data-geti-fs-layer]#getiQrOptions :where(.geti-qr-btn,.geti-qr-tip,.geti-qr-status){color:inherit;}
 [data-geti-fs-layer]#getiRobotPanel{display:flex!important;flex-direction:column!important;padding:0!important}
 [data-geti-fs-layer]#getiRobotPanel #getiRobotMessages{flex:1 1 auto!important;min-height:0!important;max-height:none!important;overflow-y:auto!important}
 [data-geti-fs-layer]#getiRobotPanel :where(.geti-robot-head,.geti-robot-quick,.geti-robot-form){flex-shrink:0;max-width:100%}
 .geti-fs-backbar{position:sticky!important;top:0!important;z-index:100!important;display:flex!important;align-items:center!important;justify-content:flex-start!important;min-width:0!important;list-style:none!important;padding:8px 12px!important;margin:0 0 12px!important;background:#f4f7fb!important;border-bottom:1px solid #d6e1ec!important;box-sizing:border-box!important;}
 .geti-fs-backbar button,.geti-fs-admin-back{background:#082e5d!important;color:white!important;border:1px solid #082e5d!important;border-radius:9px!important;min-height:44px!important;padding:9px 15px!important;font:inherit;font-size:14px;font-weight:700;line-height:1.3;white-space:normal!important;cursor:pointer!important;}
 .geti-fs-backbar button:focus-visible,.geti-fs-admin-back:focus-visible{outline:3px solid #e8b841!important;outline-offset:2px}
 #geti-30-exams[data-geti-fs-layer]>.container{width:100%!important;max-width:100%!important;padding-inline:clamp(10px,3vw,32px)!important}
 #geti-30-exams[data-geti-fs-layer] #geti30ExamPanel.active{width:100%!important;max-width:100%!important;min-width:0!important}
 #geti-30-exams.geti-stage-detail #geti30ExamList{display:none!important}
 #geti-30-exams.geti-stage-list #geti30ExamPanel{display:none!important}
 #getiSecondArea[data-geti-fs-layer]{min-height:0!important}
 /* Keep the help launcher above every isolated view except an ongoing examination.
    Notification visibility remains limited to the student dashboard. */
 body[data-geti-fs]:not([data-geti-exam-in-progress]) #getiRobotLaunch{z-index:2147483100!important}
 body[data-geti-exam-in-progress] #getiRobotLaunch{display:none!important;visibility:hidden!important;pointer-events:none!important}
 body[data-geti-fs]:has(#getiSecondArea[data-geti-fs-layer]) #geti-cloud-bell{z-index:2147483646!important}

 [data-geti-fs-layer] :where(.geti-first-quick-grid,.geti-home-v2-program-list,.geti-live-stats-grid,.geti-tools-summary-grid,.geti-exam-progress){max-width:100%;min-width:0}
 @media(max-width:760px){
   [data-geti-fs-layer] :where(.geti-verify-search-row,.geti-qr-actions,.geti-tools-actions,.geti-first-auth-form,.geti-tools-profile,.tefl-course-grid,.geti-first-quick-grid){grid-template-columns:minmax(0,1fr)!important}
   [data-geti-fs-layer] :where(.geti-verify-search-row,.geti-qr-actions){flex-direction:column;align-items:stretch}
   [data-geti-fs-layer] :where(.geti-verify-search-row,.geti-qr-actions)>*{width:100%!important}
   [data-geti-fs-layer] :where(input:not([type=checkbox]):not([type=radio]),textarea,select){max-width:100%!important;font-size:16px;}
   [data-geti-fs-layer] :where(.geti-robot-quick){flex-wrap:wrap;overflow-y:auto;max-height:30dvh}
   [data-geti-fs-layer] :where(.geti-inside-portal-head,.geti-second-area-entrybar-inner,.myresult-head,.getcert-head){flex-wrap:wrap;max-width:100%;min-width:0}
 }
 /* The admin already routes all modules through #content. Only the menu OR active module is shown. */
 body[data-geti-admin-view] #app:not(.hidden){height:100vh!important;height:100dvh!important;display:flex!important;flex-direction:column!important;max-width:100%!important;overflow:hidden!important}
 body[data-geti-admin-view] #app .topbar{position:relative!important;flex:0 0 auto;min-width:0!important;max-width:100%!important;flex-wrap:wrap!important;height:auto!important}
 body[data-geti-admin-view] #app .shell{display:flex!important;flex:1 1 0!important;min-height:0!important;min-width:0!important;max-width:100%!important;overflow:hidden!important}
 body[data-geti-admin-view=module] #app .sidebar,body[data-geti-admin-view=menu] #app .main{display:none!important}
 body[data-geti-admin-view=menu] #app .sidebar{display:block!important;flex:1!important;width:100%!important;max-width:none!important;min-height:0!important;overflow-y:auto!important;overflow-x:hidden!important;padding:clamp(12px,3vw,30px)!important}
 body[data-geti-admin-view=menu] #app #nav{display:grid!important;grid-template-columns:repeat(auto-fit,minmax(min(100%,235px),1fr))!important;gap:10px!important;width:100%!important;max-width:100%!important;}
 body[data-geti-admin-view=menu] #app #nav button{width:100%!important;min-width:0!important;max-width:100%!important;min-height:52px!important;white-space:normal!important}
 body[data-geti-admin-view=module] #app .main{display:flex!important;flex:1 1 0!important;flex-direction:column!important;width:100%!important;max-width:none!important;min-width:0!important;min-height:0!important;overflow:hidden!important}
 body[data-geti-admin-view=module] #app .toolbar{display:flex!important;flex-wrap:wrap!important;flex:0 0 auto!important;height:auto!important;gap:8px!important}
 body[data-geti-admin-view=module] #app #content{flex:1 1 0!important;width:100%!important;max-width:none!important;min-width:0!important;min-height:0!important;overflow-y:auto!important;overflow-x:hidden!important;overscroll-behavior:contain!important}
 body[data-geti-admin-view] #app :where(.top-actions,.page-head,.panel-head,.geti-action-row,.cert-row,.geti-admin-pdf-file){max-width:100%!important;min-width:0!important;flex-wrap:wrap!important}
 body[data-geti-admin-view] #app :where(button,a,input,select,textarea,img,video,iframe,fieldset,.card,.geti-admin-pdf-send,.geti-admin-pdf-existing){max-width:100%!important;min-width:0!important;overflow-wrap:anywhere;box-sizing:border-box!important}
 body[data-geti-admin-view] #app :where(button,a,th,td){white-space:normal!important;overflow-wrap:anywhere!important}
 body[data-geti-admin-view] #app .table-wrap{max-width:100%!important;overflow-x:hidden!important}
 body[data-geti-admin-view] #app .table-wrap table{width:100%!important;min-width:0!important;max-width:100%!important;table-layout:fixed;}
 body[data-geti-admin-view=menu] .geti-fs-admin-back{display:none!important}
 @media(max-width:1000px){
   body[data-geti-admin-view] #app .table-wrap table[data-geti-record-table],body[data-geti-admin-view] #app .table-wrap table[data-geti-record-table] tbody,body[data-geti-admin-view] #app .table-wrap table[data-geti-record-table] tr,body[data-geti-admin-view] #app .table-wrap table[data-geti-record-table] td{display:block!important;width:100%!important;max-width:100%!important;min-width:0!important;box-sizing:border-box!important}
   body[data-geti-admin-view] #app .table-wrap table[data-geti-record-table] thead{position:absolute!important;width:1px!important;height:1px!important;overflow:hidden!important;clip-path:inset(50%)!important;white-space:nowrap!important;}
   body[data-geti-admin-view] #app .table-wrap table[data-geti-record-table] tbody tr{border-bottom:2px solid #cbd9e7;padding:5px 0;}
   body[data-geti-admin-view] #app .table-wrap table[data-geti-record-table] td[data-geti-cell-label]::before{content:attr(data-geti-cell-label);display:block;color:#082e5d;font-weight:800;margin-bottom:4px;}
   body[data-geti-admin-view] #app :where(.two-col,.grid4,.geti-admin-pdf-send,.geti-admin-pdf-existing){grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr))!important;}
 }
}
`;
  document.head.append(css);

  let current = null, marked = [], inerted = [], previousFocus = null;
  let publicView = null, publicHistory = [], detailView = null, queued = false;
  let modalOrder = [];
  const ignored = el => /^(SCRIPT|STYLE|LINK|TEMPLATE|NOSCRIPT|META)$/.test(el.tagName);
  const persistentControl = (root,el) =>
    // Calls are independently modal. Never hide or inert them while another view is isolated.
    (['gtCall','gtTalkBubble','gtGroupCall','gtGroupInvite'].includes(el.id)) ||
    (el.id==='getiRobotLaunch' && root.id!=='getiRobotPanel' && !document.body.hasAttribute('data-geti-exam-in-progress')) ||
    (el.id==='geti-cloud-bell' && root.id==='getiSecondArea');
  const modalSelector = 'dialog[open],#myResultOverlay.show,#getCertOverlay.show,#baamOverlay.show,#getiCertificateRequestOverlay.open,#getiStudentToolsOverlay.open,#getiPartnerModal,#getiAccreditationAdminModal,#geti-edit-reg-backdrop,.geti-qr-modal,[role="dialog"][aria-modal="true"]';
  const visibleState = el => {
    if (!el || !el.isConnected || el.hidden || el.getAttribute('aria-hidden') === 'true') return false;
    for (let e=el;e && e!==document.body;e=e.parentElement) {
      if (e.hidden || e.getAttribute('aria-hidden')==='true' || getComputedStyle(e).display==='none') return false;
    }
    return el.tagName!=='DIALOG' || el.open;
  };
  function examInProgress(){
    // Only live exam questions, speaking tests and between-subject steps count.
    // Registration, exam lists, final scores and certificate applications are not exams.
    const classic=$('examPanel'), modern=$('geti30ExamPanel');
    const active=(panel,selector)=>!!(panel?.classList.contains('active') && visibleState(panel) && panel.querySelector(selector));
    return active(classic,'.exam-question,#examTimer,button[onclick="continueExam()"]') ||
      active(modern,'.exam-question,#geti30Timer,.geti-voice-exam,.expert-exam-panel,button[onclick="continueGeti30Exam()"]');
  }
  function syncRobotVisibility(){
    const running=examInProgress();
    document.body.toggleAttribute('data-geti-exam-in-progress',running);
    if(running && $('getiRobotPanel')?.open)$('getiRobotClose')?.click();
  }
  function clearMarks(){
    for (const el of marked) {el.removeAttribute('data-geti-fs-away');el.removeAttribute('data-geti-fs-path');}
    for (const el of inerted) el.inert = false;
    marked=[];inerted=[];
  }
  function markBranches(root){
    const path=new Set(), away=new Set();
    for(let el=root;el&&el!==document.body;el=el.parentElement){
      const parent=el.parentElement;if(!parent)break;
      if(parent!==document.body)path.add(parent);
      for(const sib of parent.children)if(sib!==el&&!ignored(sib)&&!persistentControl(root,sib))away.add(sib);
    }
    for(const el of marked){if(!away.has(el))el.removeAttribute('data-geti-fs-away');if(!path.has(el))el.removeAttribute('data-geti-fs-path');}
    inerted=inerted.filter(el=>{if(away.has(el))return true;el.inert=false;return false;});
    for(const el of path)if(!el.hasAttribute('data-geti-fs-path'))el.setAttribute('data-geti-fs-path','');
    for(const el of away){if(!el.hasAttribute('data-geti-fs-away'))el.setAttribute('data-geti-fs-away','');if(!el.inert){el.inert=true;inerted.push(el);}}
    marked=[...path,...away];
  }
  function activate(root){
    if(root===current){if(root)markBranches(root);return;}
    const old=current;
    if(old){old.removeAttribute('data-geti-fs-layer');old.style.removeProperty('--geti-fs-background');}
    clearMarks(); current=root;
    if(!root){document.body.removeAttribute('data-geti-fs');if(previousFocus?.isConnected&&!previousFocus.closest('[inert]'))previousFocus.focus({preventScroll:true});previousFocus=null;return;}
    if(!old)previousFocus=document.activeElement;
    const bg=getComputedStyle(root).backgroundColor;
    if(bg && bg!=='transparent' && !/rgba\([^)]*,\s*(?:0|0\.\d+)\)$/.test(bg))root.style.setProperty('--geti-fs-background',bg);
    document.body.setAttribute('data-geti-fs','');root.setAttribute('data-geti-fs-layer','');markBranches(root);root.scrollTop=0;root.scrollLeft=0;
    // Never steal focus from a field deliberately focused by the original action.
    if(!root.contains(document.activeElement)){
      const b=root.querySelector('.geti-fs-backbar button, .geti-navigation-back, [aria-label="Close"], .geti-inside-portal-back');
      if(b)b.focus({preventScroll:true});
    }
  }
  function addBack(root,action,label='Back'){
    if(!root||root.querySelector(':scope > .geti-fs-backbar'))return;
    const bar=document.createElement(root.tagName==='UL'?'li':'div');bar.className='geti-fs-backbar';
    const b=document.createElement('button');b.type='button';b.textContent='← '+label;b.setAttribute('aria-label',label);b.addEventListener('click',action);bar.append(b);root.prepend(bar);
  }
  function publicBack(){
    const old=publicView;publicView=publicHistory.pop()||null;
    if(old?.id==='getiQrOptions'&&typeof window.getiQrToggleOptions==='function')window.getiQrToggleOptions();
    if(old?.id==='getiSocialSharePanel'&&typeof window.getiToggleSocialShare==='function')window.getiToggleSocialShare();
    schedule();
  }
  function selectPublic(root){
    if(!root||document.body.classList.contains('geti-second-area-open'))return;
    if(publicView!==root){publicHistory.push(publicView);publicView=root;}
    addBack(root,publicBack);schedule();
  }
  function resetPublic(){publicView=null;publicHistory=[];detailView=null;schedule();}
  function selectDetail(root,close){
    if(!root||!visibleState(root))return;detailView=root;
    addBack(root,()=>{detailView=null;close();schedule();});schedule();
  }
  function wrap(name,after){const old=window[name];if(typeof old!=='function')return;window[name]=function(...args){const ret=old.apply(this,args);after(args,ret);return ret;};}
  function modalRoot(el){
    if(el.tagName==='DIALOG')return el;
    const known=el.closest('#myResultOverlay,#getCertOverlay,#baamOverlay,#getiCertificateRequestOverlay,#getiStudentToolsOverlay,#geti-edit-reg-backdrop,#getiPartnerModal,#getiAccreditationAdminModal,.geti-qr-modal');
    if(known)return known;
    const parent=el.parentElement;
    if(parent&&parent!==document.body&&/overlay|backdrop|modal/i.test(parent.className||parent.id||'')&&getComputedStyle(parent).position==='fixed')return parent;
    return el;
  }
  function findModal(){
    const found=[...new Set(Array.from(document.querySelectorAll(modalSelector)).map(modalRoot).filter(el=>!['gtCall','gtGroupCall'].includes(el.id)&&visibleState(el)))];
    modalOrder=modalOrder.filter(el=>found.includes(el));
    found.forEach(el=>{if(!modalOrder.includes(el))modalOrder.push(el);});
    // Native dialogs are in the top layer and must take precedence over regular overlays.
    return modalOrder.filter(el=>el.tagName==='DIALOG').at(-1)||modalOrder.at(-1)||null;
  }
  function sync(){
    queued=false;
    if(isIndex){
      syncRobotVisibility();
      const second=document.body.classList.contains('geti-second-area-open');
      if(second&&publicView){publicView=null;publicHistory=[];}
      const modal=findModal();
      if(modal){activate(modal);return;}
      const nav=$('navMenu');if(!second&&nav?.classList.contains('show')){addBack(nav,()=>{window.getiCloseNavigationMenu?.();schedule();},'Close menu');activate(nav);return;}
      const tools=$('getiStudentToolsMenu');if(second&&tools?.classList.contains('open')){addBack(tools,()=>{$('getiStudentToolsBtn')?.click();schedule();},'Close menu');activate(tools);return;}
      if(detailView&&!visibleState(detailView))detailView=null;
      if(detailView){activate(detailView);return;}
      const cert=$('getiCertificateInfoView');if(cert?.classList.contains('geti-cert-info-open')){activate(cert);return;}
      const exam=$('geti-30-exams');if(second&&exam?.classList.contains('geti-portal-active')){activate(exam);return;}
      if(second){const active=$('getiSecondArea')?.querySelector(':scope > .geti-exclusive-function-active');if(active&&visibleState(active)&&active!==exam){addBack(active,()=>{window.getiResetExclusiveFunctions?.();schedule();});activate(active);return;}activate($('getiSecondArea'));return;}
      while(publicView&&!visibleState(publicView))publicView=publicHistory.pop()||null;
      activate(publicView);return;
    }
    const modal=findModal();activate(modal);
    if(!$('app')?.classList.contains('hidden'))labelTables();
  }
  function schedule(){if(!queued){queued=true;requestAnimationFrame(sync);}}
  function labelTables(){
    document.querySelectorAll('#content .table-wrap table').forEach(table=>{
      const headers=Array.from(table.tHead?.rows[0]?.cells||[]);if(!headers.length||headers.some(c=>c.colSpan!==1))return;
      table.setAttribute('data-geti-record-table','');
      for(const body of table.tBodies)for(const row of body.rows){if(row.cells.length!==headers.length)continue;Array.from(row.cells).forEach((cell,i)=>{const label=headers[i].textContent.trim();if(cell.colSpan===1&&cell.getAttribute('data-geti-cell-label')!==label)cell.setAttribute('data-geti-cell-label',label);});}
    });
  }
  function adminSetup(){
    const toolbar=$('app')?.querySelector('.toolbar');
    const b=document.createElement('button');b.className='geti-fs-admin-back';b.type='button';b.textContent='← Back to administration menu';
    b.onclick=()=>{document.body.dataset.getiAdminView='menu';$('nav')?.querySelector('button.active')?.focus({preventScroll:true});};toolbar?.prepend(b);
    const old=window.openPage;if(typeof old==='function')window.openPage=function(id,...args){const ret=old.call(this,id,...args);document.body.dataset.getiAdminView='module';$('content').scrollTop=0;schedule();return ret;};
    document.body.dataset.getiAdminView='module';
  }
  function indexSetup(){
    wrap('getiGoToPublicSection',([id])=>{let el=$(id);if(el?.tagName==='BUTTON')el=el.closest('section');selectPublic(el);});
    wrap('getiShowFirstArea',(_a,ret)=>{if(ret!==false)resetPublic();});
    wrap('getiFocusFirstAccount',()=>selectPublic(document.querySelector('.geti-home-v2-account-form-shell')));
    wrap('getiSwitchFirstAccount',()=>{if(publicView===document.querySelector('.geti-home-v2-account-form-shell')||document.activeElement?.closest('.geti-home-v2-account-form-shell'))selectPublic(document.querySelector('.geti-home-v2-account-form-shell'));});
    wrap('getiQrToggleOptions',()=>{const p=$('getiQrOptions');if(p&&!p.hidden)selectPublic(p);else if(publicView===p){publicView=publicHistory.pop()||null;schedule();}});
    wrap('getiToggleSocialShare',()=>{const p=$('getiSocialSharePanel');if(p&&!p.hidden)selectPublic(p);else if(publicView===p){publicView=publicHistory.pop()||null;schedule();}});
    wrap('openGetiQuickLink',([id])=>{if(id==='verify')selectPublic($('verify'));});
    wrap('getiOpenCertificateVerification',()=>selectPublic($('verify')));
    wrap('getiChooseCertificatePathway',()=>{const p=$('getiCertificatePathwayDetails');selectDetail(p,()=>{p.hidden=true;});});
    for(const name of ['openGetiPersonalCertificateInfo','openGetiBulkCertificateInfo'])wrap(name,()=>{const p=$('getiCertificateRequestInfo');selectDetail(p,()=>{p.style.display='none';});});
    // Local anchors open their own public section, but external URLs and action buttons remain unchanged.
    document.addEventListener('click',e=>{const a=e.target.closest?.('a[href^="#"]');if(!a||e.defaultPrevented||document.body.classList.contains('geti-second-area-open'))return;const id=a.getAttribute('href').slice(1);if(!id)return;if(id==='home'){resetPublic();return;}const el=$(id);if(el&&$('home')?.contains(el)&&el.matches('section,footer'))selectPublic(el);});
  }
  function boot(){
    if(isIndex)indexSetup();else adminSetup();
    const observer=new MutationObserver(records=>{if(records.some(r=>r.type==='attributes'||(r.type==='childList'&&(r.addedNodes.length||r.removedNodes.length))))schedule();});
    observer.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['class','hidden','open','aria-hidden','style']});
    document.addEventListener('click',schedule);document.addEventListener('close',schedule,true);document.addEventListener('cancel',schedule,true);
    // A native browser back/escape is not used to bypass the protected exam/result flows.
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&isIndex&&current&&current===publicView){e.preventDefault();publicBack();}});
    window.addEventListener('pageshow',schedule);window.addEventListener('resize',schedule,{passive:true});schedule();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(boot,0),{once:true});else setTimeout(boot,0);
})();
