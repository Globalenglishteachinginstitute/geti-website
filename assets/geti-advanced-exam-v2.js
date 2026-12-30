(function(){
"use strict";
const names=["Foundations & accuracy","Operational communication","Education & training","Research & analysis","Professional correspondence","Policy & institutions","Technical communication","Cross-cultural communication","Academic argument","Integrated mastery"];
const subjects=["Word formation","Collocation & phraseology","Grammar & usage","Lexical precision","Sentence transformation","Editing & cohesion","Reading comprehension","Pragmatics & register","Critical reasoning","Professional written communication"];
const teachingPrograms={"tefl":"TEFL","tesol":"TESOL","teyl":"TEYL","tesl teaching english as a second language":"TESL – Teaching English as a Second Language","teal teaching english as an additional language":"TEAL – Teaching English as an Additional Language","toefl preparation teaching certificate":"TOEFL Preparation Teaching Certificate","classroom management certificate":"Classroom Management Certificate","teaching english to adults certificate":"Teaching English to Adults Certificate","early childhood education":"Early Childhood Education","teaching methodology":"Teaching Methodology","educational psychology":"Educational Psychology","applied linguistics":"Applied Linguistics","online course creation":"Online Course Creation","instructional design":"Instructional Design","learning management systems":"Learning Management Systems"};
const teachingHours=[200,250,300,420];
function teachingSelection(exam,title,hours){
 const candidates=[title,exam].filter(Boolean);
 for(const candidate of candidates){
  const key=getiPassedExamKey(candidate,hours),i=key.lastIndexOf("|"),base=key.slice(0,i),h=Number(key.slice(i+1));
  if(Object.prototype.hasOwnProperty.call(teachingPrograms,base)&&teachingHours.includes(h))return {title:h+"-Hour "+teachingPrograms[base],hours:h,exam:teachingPrograms[base]+" Exam",key};
 }
 return null;
}
// Static HTML owns the visible question text and choices. The authenticated
// server still supplies the assigned question IDs, answer order and grading.
const htmlBankCache=new Map();
let htmlBankManifest=null;
function htmlBankKind(exam){
 if(exam==="English Proficiency Exam")return "english proficiency";
 if(exam==="Expert Exam")return "expert";
 const teaching=teachingSelection(exam,exam);
 return teaching?"teaching:"+teaching.key.split("|")[0]:null;
}
function getHtmlBankManifest(){
 if(htmlBankManifest)return htmlBankManifest;
 try{
  const item=document.getElementById("geti-html-exam-bank-manifest"),manifest=JSON.parse(item?.textContent||"null");
  if(manifest?.version===1&&manifest.banks&&typeof manifest.banks==="object")htmlBankManifest=manifest;
 }catch{}
 return htmlBankManifest;
}
function prefetchHtmlBank(exam){
 const kind=htmlBankKind(exam),entry=kind&&getHtmlBankManifest()?.banks[kind];
 if(!entry||entry.steps!==10||entry.questions!==1500||!/^\/assets\/exam-banks-v1\/[a-z0-9-]+\.html$/.test(entry.path)||typeof fetch!=="function")return;
 const existing=htmlBankCache.get(kind);
 if(existing&&(existing.steps||existing.loading||Date.now()-existing.failedAt<60000))return;
 const bank={steps:null,loading:true,failedAt:0};htmlBankCache.set(kind,bank);
 (async()=>{
  try{
   const options={cache:"force-cache",credentials:"same-origin"};
   if(typeof AbortSignal!=="undefined"&&typeof AbortSignal.timeout==="function")options.signal=AbortSignal.timeout(10000);
   const response=await fetch(entry.path,options);
   if(!response.ok)throw Error("HTML question bank unavailable");
   const html=await response.text(),marker='<script type="application/json" id="geti-exam-bank">',start=html.indexOf(marker),end=html.indexOf("</script>",start+marker.length);
   if(start<0||end<0)throw Error("Invalid HTML question bank");
   const data=JSON.parse(html.slice(start+marker.length,end));
   if(data.version!==1||data.kind!==kind||!Array.isArray(data.steps)||data.steps.length!==10)throw Error("Mismatched question bank");
   const ids=new Set(),steps=data.steps.map(items=>{
    if(!Array.isArray(items)||items.length!==150)throw Error("Incomplete step");
    const map=new Map();
    for(const row of items){
     if(!Array.isArray(row)||row.length!==4||typeof row[0]!=="string"||ids.has(row[0])||typeof row[1]!=="string"||typeof row[2]!=="string"||!Array.isArray(row[3])||row[3].length!==4||row[3].some(v=>typeof v!=="string")||new Set(row[3]).size!==4)throw Error("Invalid question");
     ids.add(row[0]);map.set(row[0],row);
    }
    return map;
   });
   bank.steps=steps;
  }catch{bank.failedAt=Date.now();}
  finally{bank.loading=false;}
 })();
}
function htmlDisplayQuestion(remote,exam,step){
 const kind=htmlBankKind(exam),row=htmlBankCache.get(kind)?.steps?.[step-1]?.get(remote.id);
 // Match the server-assigned version before selecting the static text. A stale
 // or missing HTML file can never change an answer choice or its index.
 if(!row||row[1]!==remote.subject||row[2]!==remote.question||!Array.isArray(remote.options)||remote.options.length!==4||new Set(remote.options).size!==4||remote.options.some(v=>!row[3].includes(v)))return {question:remote,source:"server"};
 return {question:{id:remote.id,subject:row[1],question:row[2],options:remote.options.map(v=>row[3].find(choice=>choice===v))},source:"html"};
}
let generation=0,timer=null,program="",state=null,position=0,busy=false,sessionUser=null,classicResume=null;
const stepNames=()=>state?.step_names||names;
const subjectNames=()=>state?.subject_names||subjects;
const panel=()=>document.getElementById("geti30ExamPanel");
const dedicatedExam=()=>program==="English Proficiency Exam"||program==="Expert Exam";
const pct=n=>Number(n).toFixed(2)+"%";
function stopTimer(){if(timer!==null){clearInterval(timer);timer=null;}}
function alive(g){return generation===g&&panel()?.classList.contains("active")&&!!panel()?.querySelector(".geti-advanced-screen");}
function el(tag,value,parent,cls){const e=document.createElement(tag);if(value!=null)e.textContent=value;if(cls)e.className=cls;if(parent)parent.appendChild(e);return e;}
function button(label,parent,fn,cls="btn btn-gold"){const b=el("button",label,parent,cls);b.type="button";b.onclick=fn;return b;}
function returnToSelection(){
 requestAnswerFlush(activeAnswerSync);
 const selected=teachingSelection(program,program,state?.exam_hours);
 ++generation;stopTimer();busy=false;state=null;activeAnswerSync=null;
 if(selected){
  const base=selected.key.split("|")[0];
  const select=({tefl:window.openTeflCourseSelector,tesol:window.openTesolCourseSelector,teyl:window.openTeylCourseSelector})[base];
  if(typeof select==="function")return select();
  return window.openGeneralExamHourSelector?.(selected.exam);
 }
 window.getiExamStepBack?.();
}
function shell(title,subtitle,phase="steps"){
 stopTimer();const p=panel();p.classList.add("active");p.replaceChildren();const box=el("div",null,p,"geti-advanced-screen"+(["registration","question","loading","subject-complete"].includes(phase)?"":" result-box"));
 box.dataset.getiAdvancedPhase=phase;
 if(phase==="registration"||phase==="loading"||phase==="steps"){
  const nav=el("nav",null,box,"geti-exam-progress");
  nav.setAttribute("aria-label","Examination steps");
  const direct=dedicatedExam();
  const labels=direct?["1. EXAMS","2. "+(phase==="steps"?"EXAM STEPS":"REGISTRATION")]:["1. EXAMS","2. HOURS","3. "+(phase==="steps"?"EXAM STEPS":"REGISTRATION")];
  labels.forEach((label,i)=>{if(i)el("em","›",nav);el("span",label,nav,i===labels.length-1?"active":"");});
  button(direct?"← BACK TO EXAMS":"← BACK TO HOURS",box,returnToSelection,"geti-exam-inline-back geti-advanced-back");
 }
 if(title)el("h2",title,box,"exam-title");if(subtitle)el("p",subtitle,box,"exam-subtitle");return box;
}
function error(box,err){let n=box.querySelector(".geti-advanced-error");if(!n)n=el("p",null,box,"geti-advanced-error");n.setAttribute("role","alert");n.textContent=String(err?.message||err||"Unable to connect. Please retry.");}
async function api(action,data={}){
 const requestedProgram=program,requestGeneration=generation;const session=await getiRegistrationSession(action==="advanced_start"?data.registration?.email:undefined);
 if(requestGeneration===generation&&requestedProgram===program)sessionUser=session.user;
 return await getiFetchJson(GETI_EXAM_FUNCTION,{method:"POST",headers:{"Content-Type":"application/json","apikey":GETI_SUPABASE_KEY,"Authorization":"Bearer "+session.access_token},body:JSON.stringify({action,program:requestedProgram,...data})});
}
// Classic-style question navigation. Answers are stored locally and sent in one batch per subject.
// Each key is scoped to the authenticated account, candidate, step and question.
const answerSyncs=new Map();
let activeAnswerSync=null,answerSerial=0;

function answerFingerprint(q){
 const str=JSON.stringify([q.id,q.subject,q.question,q.options]);let n=2166136261;
 for(let i=0;i<str.length;i++)n=Math.imul(n^str.charCodeAt(i),16777619);
 return (n>>>0).toString(36);
}
function answerKey(ctx,id){return ctx.key+":"+encodeURIComponent(id);}
function storeAnswer(ctx,item){
 try{localStorage.setItem(answerKey(ctx,item.id),JSON.stringify({token:item.token,answer:item.answer,fingerprint:item.fingerprint}));item.durable=true;}
 catch{item.durable=false;}
}
function clearStoredAnswer(ctx,item){
 try{
  const key=answerKey(ctx,item.id),stored=JSON.parse(localStorage.getItem(key)||"null");
  if(stored?.token===item.token)localStorage.removeItem(key);
 }catch{}
}
function pendingAnswers(ctx){return !!ctx&&(ctx.pending.size>0||ctx.inFlight.size>0);}
function refreshAnswerSyncUI(ctx){
 const view=ctx?.view;if(activeAnswerSync!==ctx||!view?.box.isConnected)return;
 const count=ctx.pending.size;
 const volatile=[...ctx.pending.values()].some(item=>!item.durable);
 const visible=!!ctx.warning||!!(ctx.error&&count)||volatile||(view.showPending&&pendingAnswers(ctx));
 view.status.hidden=!visible;view.status.style.display=visible?"":"none";
 view.message.textContent=ctx.error&&count?"Connection interrupted. Your answers are retained.":volatile?"Keep this page open until your answers are saved.":ctx.warning||((view.showPending&&pendingAnswers(ctx))?"Synchronizing subject answers…":"");
 view.retry.hidden=!(ctx.error&&count);view.retry.disabled=ctx.inFlight.size>0;
 if(view.submit)view.submit.disabled=busy||Object.keys(ctx.state.answers||{}).length!==ctx.state.questions.length||pendingAnswers(ctx);
}
function mountAnswerSync(box,parent,ctx,submit=null,showPending=false){
 if(!ctx)return;
 const status=el("div",null,parent,"geti-advanced-sync-status"),message=el("small",null,status,"geti-advanced-saving");
 status.setAttribute("role","status");
 const retry=button("RETRY SAVE",status,()=>retryAnswerSync(ctx),"btn");
 ctx.view={box,status,message,retry,submit,showPending};refreshAnswerSyncUI(ctx);
}
function requestAnswerFlush(ctx){
 if(!ctx||!ctx.pending.size)return;
 ctx.flushRequested=true;flushAnswers(ctx);
}
function retryAnswerSync(ctx){
 if(!ctx)return;ctx.error=null;ctx.retryCount=0;
 if(ctx.retryTimer!==null){clearTimeout(ctx.retryTimer);ctx.retryTimer=null;}
 requestAnswerFlush(ctx);refreshAnswerSyncUI(ctx);
}
function flushAnswers(ctx){
 if(!ctx||ctx.error||ctx.inFlight.size||!ctx.flushRequested||!ctx.pending.size)return;
 ctx.flushRequested=false;
 const batch=[...ctx.pending.values()].slice(0,150);
 for(const item of batch)ctx.inFlight.add(item.id);
 (async()=>{
  try{
   const session=await getiRegistrationSession(ctx.email);
   if(String(session.user?.id)!==ctx.owner)throw Error("Sign in with the account that started this examination.");
   const data=await getiFetchJson(GETI_EXAM_FUNCTION,{method:"POST",headers:{"Content-Type":"application/json","apikey":GETI_SUPABASE_KEY,"Authorization":"Bearer "+session.access_token},body:JSON.stringify({action:"advanced_answers",program:ctx.program,candidate_id:ctx.candidate,step:ctx.step,answers:batch.map(item=>({question_id:item.id,answer:item.answer}))})});
   if(!data.saved||!Array.isArray(data.answers)||data.answers.length!==batch.length)throw Error("Subject answers not saved");
   const accepted=new Map(data.answers.map(item=>[item.question_id,item.answer]));
   if(batch.some(item=>accepted.get(item.id)!==item.answer))throw Error("Subject answers not saved");
   for(const item of batch){
    if(ctx.pending.get(item.id)===item){ctx.pending.delete(item.id);clearStoredAnswer(ctx,item);}
   }
   ctx.retryCount=0;
  }catch(e){
   ctx.error=e;ctx.flushRequested=true;
   if(ctx.retryCount<2&&ctx.retryTimer===null){
    const delay=800*(2**ctx.retryCount++);
    ctx.retryTimer=setTimeout(()=>{ctx.retryTimer=null;ctx.error=null;flushAnswers(ctx);refreshAnswerSyncUI(ctx);},delay);
   }
  }finally{
   ctx.inFlight.clear();
   if(!ctx.pending.size){ctx.error=null;ctx.flushRequested=false;ctx.retryCount=0;if(ctx.retryTimer!==null){clearTimeout(ctx.retryTimer);ctx.retryTimer=null;}}
   refreshAnswerSyncUI(ctx);if(ctx.flushRequested&&!ctx.error)flushAnswers(ctx);
  }
 })();
 refreshAnswerSyncUI(ctx);
}
function ensureAnswerSync(){
 if(!state?.exists||state.locked||state.finished||!state.questions?.length||!sessionUser?.id||!sessionUser?.email){activeAnswerSync=null;return null;}
 const owner=String(sessionUser.id),candidate=String(state.candidate_id),step=Number(state.step);
 const key="GETI_ANSWER_OUTBOX_V1:"+encodeURIComponent(owner)+":"+encodeURIComponent(candidate)+":"+step;
 let ctx=answerSyncs.get(key);const recovered=!ctx;
 if(!ctx){
  ctx={key,owner,email:sessionUser.email,program,candidate,step,pending:new Map(),inFlight:new Set(),flushRequested:false,error:null,retryCount:0,retryTimer:null,warning:"",view:null,state:null};
  answerSyncs.set(key,ctx);
  state.answers=state.answers||{};
  for(const q of state.questions){
   try{
    const saved=JSON.parse(localStorage.getItem(answerKey(ctx,q.id))||"null");
    if(!saved||!Number.isInteger(saved.answer)||saved.answer<0||saved.answer>3||typeof saved.token!=="string")continue;
    const item={...saved,id:q.id,durable:true};
    if(saved.fingerprint!==answerFingerprint(q)){ctx.warning="A question changed. Please answer it again.";clearStoredAnswer(ctx,item);continue;}
    if(state.answers[q.id]===item.answer){clearStoredAnswer(ctx,item);continue;}
    ctx.pending.set(q.id,item);
   }catch{}
  }
 }
 if(ctx.state!==state){
  ctx.state=state;ctx.email=sessionUser.email;
  state.answers=state.answers||{};
  for(const item of ctx.pending.values())state.answers[item.id]=item.answer;
 }
 activeAnswerSync=ctx;if(recovered&&ctx.pending.size)requestAnswerFlush(ctx);return ctx;
}
function queueAnswer(ctx,remote,answer){
 if(!ctx||!Number.isInteger(answer)||answer<0||answer>3)return false;
 const existing=ctx.pending.get(remote.id);
 if(existing?.answer===answer||(!existing&&ctx.state.answers[remote.id]===answer)){return true;}
 const item={id:remote.id,answer,fingerprint:answerFingerprint(remote),token:Date.now().toString(36)+"-"+(++answerSerial)+"-"+Math.random().toString(36).slice(2),durable:false};
 ctx.pending.set(item.id,item);storeAnswer(ctx,item);
 ctx.state.answers[item.id]=answer;
 return true;
}
if(typeof window.addEventListener==="function"){
 window.addEventListener("online",()=>{for(const ctx of answerSyncs.values())if(pendingAnswers(ctx))retryAnswerSync(ctx);});
 window.addEventListener("beforeunload",event=>{if([...answerSyncs.values()].some(ctx=>[...ctx.pending.values()].some(item=>!item.durable))){event.preventDefault();event.returnValue="";}});
}

function completedSteps(s){return Array.isArray(s.completed)?s.completed:[];}
function details(parent,steps){
 for(const step of steps){if(!step?.details)continue;
  const d=el("details",null,parent,"geti-advanced-step-result");el("summary",step.subject+"  •  "+pct(step.percentage),d);
  el("p",step.score+" / 150 correct",d);
  const scroll=el("div",null,d,"geti-advanced-table-wrap"),t=el("table",null,scroll),head=el("thead",null,t),hr=el("tr",null,head);
  ["Subject","Correct / 15","Score"].forEach(v=>el("th",v,hr));
  const b=el("tbody",null,t);
  step.details.forEach(s=>{const tr=el("tr",null,b);[s.subject,s.score+" / 15",pct(s.percentage)].forEach(v=>el("td",String(v),tr));});
 }
}
function progress(box,s){
 const done=completedSteps(s).length,group=el("div",null,box,"geti-stage-progress geti-advanced-overall-progress");
 const label=el("div",null,group,"geti-stage-label");el("span","Examination progress",label);el("strong",done+" / 10 steps",label);
 const bar=el("progress",null,group);bar.max=10;bar.value=done;bar.setAttribute("aria-label","Examination progress");
 const grid=el("div",null,box,"geti-advanced-step-grid");
 stepNames().forEach((name,i)=>{const current=i+1===s.step&&!s.finished,finished=i<done;const item=el("div",null,grid,"geti-advanced-step"+(finished?" completed":current&&!s.locked?" current":" locked"));el("strong","Step "+(i+1),item);el("small",finished?(s.completed[i].pending?"Pending":pct(s.completed[i].percentage)):current?(s.locked?"Waiting":"Available"):"Locked",item);});
}
async function open(exam,classicFallback=null,prefill={}){
 requestAnswerFlush(activeAnswerSync);
 program=exam;classicResume=classicFallback;if(typeof getiPassedSelectionSequence!=="undefined")++getiPassedSelectionSequence;
 const g=++generation;busy=false;state=null;activeAnswerSync=null;
 const cached=typeof getiUsableSession==="function"?getiUsableSession():null;
 sessionUser=cached?.user?.email_confirmed_at?cached.user:null;
 // Render the usable registration form synchronously, before starting the network check.
 // The action is still guarded until the server confirms this is a new attempt.
 const view=form(false,true,prefill);let checking=false;prefetchHtmlBank(exam);
 async function verify(){
  if(checking||!alive(g)||!view.box.isConnected)return;
  checking=true;view.pending();
  try{
   const data=await api("advanced_status");
   if(!alive(g)||!view.box.isConnected)return;
   if(data.legacy&&classicFallback){classicFallback();return;}
   if(data.legacy)throw Error("Reopen your original examination selection.");
   if(data.not_enabled)throw Error("The ten-step examination is temporarily unavailable. Please try again later.");
   state=data;
   if(state.exists)renderState();else view.ready();
  }catch(e){
   if(alive(g)&&view.box.isConnected)view.failed(e,verify);
  }finally{checking=false;}
 }
 await verify();
}
function form(restart=false,initiallyPending=false,prefill={}){
 const passMark=()=>state?.pass_mark??(dedicatedExam()?60:90);
 const caption=()=>"10 steps · 24 hours between steps · Pass mark "+passMark()+"%";
 const box=shell(program,caption(),"registration");
 const chips=el("div",null,box,"geti-advanced-subjects");
 function renderChips(){
  const selected=teachingSelection(program,program,state?.exam_hours);
  const bank=htmlBankCache.get(htmlBankKind(program))?.steps?.[0];
  const bankSubjects=bank?[...new Set([...bank.values()].map(row=>row[1]))]:[];
  const classic=typeof GETI_30_EXAM_SUBJECTS!=="undefined"&&selected?GETI_30_EXAM_SUBJECTS[selected.exam]:null;
  const list=state?.subject_names?.length?state.subject_names:bankSubjects.length?bankSubjects:dedicatedExam()?subjects:classic||[];
  chips.replaceChildren();list.forEach(subject=>el("span",subject,chips,"exam30-subject-chip"));chips.hidden=!list.length;
 }
 renderChips();
 const f=el("form",null,box,"registration-form geti-complete-registration-form");
 el("div","Personal Information",f,"geti-reg-section-title");
 let identityOwner=sessionUser?.id||"";
 const fields=[["full_name","Full Name","text",prefill.full_name||"","name"],["email","Email Address","email",sessionUser?.email||"","email"],["country","Country of Residence","text",prefill.country||"","off"],["nationality","Nationality","text",prefill.nationality||"","off"]];
 const inputs={};
 fields.forEach(([key,label,type,value,autocomplete])=>{const l=el("label",null,f,"geti-reg-field");el("span",label+" *",l);const i=el("input",null,l);i.name=key;i.type=type;i.value=value;i.placeholder=label;i.required=true;i.autocomplete=autocomplete;if(key==="email")i.readOnly=true;inputs[key]=i;});
 if(typeof getiBindExamCountryNationality==="function")getiBindExamCountryNationality(inputs.country,inputs.nationality);
 const hours=Number(state?.exam_hours)||Number(getiPassedExamKey(program).split("|").pop());let hourInput=null,hourOption=null;
 if(hours&&!dedicatedExam()){const l=el("label",null,f,"geti-reg-field geti-reg-hours");el("span","Exam Hours *",l);hourInput=el("select",null,l);hourOption=el("option",hours+" Hours",hourInput);hourOption.value=String(hours);hourInput.value=String(hours);hourInput.setAttribute("aria-label","Exam Hours");}
 const notice=el("div",null,f,"geti-sync-note geti-advanced-registration-status");notice.setAttribute("role","status");
 const b=el("button","REGISTER & START EXAM",f,"btn btn-gold");b.type="submit";
 let verified=!initiallyPending;
 function pending(){
  verified=false;b.disabled=true;b.setAttribute("aria-busy","true");notice.hidden=false;notice.textContent="Checking account…";
 }
 function ready(){
  const text=box.querySelector(".exam-subtitle");if(text)text.textContent=caption();
  const owner=sessionUser;
  if(owner?.id&&identityOwner&&owner.id!==identityOwner){for(const key of ["full_name","country","nationality"])inputs[key].value="";}
  identityOwner=owner?.id||"";
  if(owner?.email)inputs.email.value=owner.email;
  if(hourInput&&state?.exam_hours){hourOption.value=String(state.exam_hours);hourOption.textContent=state.exam_hours+" Hours";hourInput.value=String(state.exam_hours);}
  renderChips();
  verified=true;b.disabled=false;b.setAttribute("aria-busy","false");notice.hidden=true;notice.textContent="";
 }
 function failed(err,retry){
  verified=false;b.disabled=true;b.setAttribute("aria-busy","false");notice.hidden=false;notice.textContent=String(err?.message||"Unable to verify account.");
  button("TRY AGAIN",notice,retry,"btn btn-gold");
 }
 if(initiallyPending)pending();else ready();
 f.onsubmit=async e=>{e.preventDefault();if(busy||!verified||b.disabled)return;const g=generation;busy=true;b.disabled=true;b.textContent="Registering…";try{const registration=Object.fromEntries(new FormData(f));registration.email=inputs.email.value;registration.confirmed=true;const data=await api("advanced_start",{registration,restart});if(alive(g)){state=data;busy=false;if(state.exists&&!state.locked&&!state.finished&&state.questions?.length)startCurrentStep();else renderState();}}catch(e){if(alive(g))error(box,e);}finally{if(g===generation){busy=false;b.disabled=false;b.textContent="REGISTER & START EXAM";}}};
 return {box,pending,ready,failed};
}
function renderState(){
 const ctx=ensureAnswerSync();
 if(!state.exists){form();return;}
 if(state.finished&&!state.locked){if(state.result)finalScreen();else finalize();return;}
 const title=program.toUpperCase(),box=shell(title,"Candidate ID: "+state.candidate_id);
 progress(box,state);const complete=completedSteps(state);if(complete.length)details(box,complete);
 if(state.locked){
  const submittedStep=state.finished?10:state.step-1;
  el("h3","Step "+submittedStep+" submitted successfully",box);
  el("p",state.finished?"Final result available in 24 hours.":"Step "+state.step+" opens in 24 hours.",box);
  const next=el("p",null,box,"geti-advanced-countdown");const offset=Date.parse(state.server_now)-Date.now(),unlock=Date.parse(state.unlock_at);
  el("p",(state.finished?"Final result available: ":"Next access: ")+new Date(unlock).toLocaleString(),box);
  const g=generation,refresh=button("CHECK AVAILABILITY",box,()=>refreshCurrent(box,refresh));
  const tick=()=>{if(!alive(g)){stopTimer();return;}const ms=Math.max(0,unlock-(Date.now()+offset)),n=Math.ceil(ms/1000);next.textContent=ms>0?String(Math.floor(n/3600)).padStart(2,"0")+":"+String(Math.floor(n/60)%60).padStart(2,"0")+":"+String(n%60).padStart(2,"0"):(state.finished?"Your final result is ready to check":"Step "+state.step+" is ready to check");if(!ms){stopTimer();refresh.textContent=state.finished?"VIEW FINAL RESULT":"OPEN STEP "+state.step;}};
  tick();if(unlock>Date.now()+offset)timer=setInterval(tick,1000);
 }else{
  el("h3","Step "+state.step,box);
  const count=Object.keys(state.answers||{}).length;el("p",count+" / 150 answered",box);
  mountAnswerSync(box,box,ctx,null,true);
  button(count?"RESUME STEP "+state.step:"START STEP "+state.step,box,startCurrentStep);
 }
}
async function refreshCurrent(box,control){
 if(busy||!control.isConnected)return;
 const g=generation,original=control.textContent;busy=true;control.disabled=true;control.textContent="Checking…";
 try{
  const data=await api("advanced_status");
  if(alive(g)&&box.isConnected){state=data;busy=false;renderState();}
 }catch(e){if(alive(g)&&box.isConnected)error(box,e);}
 finally{if(g===generation){busy=false;control.disabled=false;control.textContent=original;}}
}
function startCurrentStep(){
 ensureAnswerSync();
 const unanswered=state.questions.findIndex(q=>state.answers[q.id]===undefined);
 if(unanswered<0)return review();
 position=unanswered;question();
}
function question(){
 const ctx=ensureAnswerSync();
 const remote=state.questions[position];if(!remote)return review();
 const display=htmlDisplayQuestion(remote,program,state.step),q=display.question;
 const box=shell(null,null,"question"),total=Object.keys(state.answers).length;box.dataset.getiQuestionSource=display.source;
 box.classList.add("geti-advanced-question-screen");
 const header=el("div",null,box,"exam-progress geti-advanced-question-header");
 [program,"Step "+state.step+" / 10","Subject "+(Math.floor(position/15)+1)+" / 10","Question "+(position%15+1)+" / 15"].forEach(label=>el("span",label,header));
 el("h2",q.subject,box,"exam-title");
 const status=el("div",null,box,"geti-stage-progress");
 const label=el("div",null,status,"geti-stage-label");el("span",total+" / 150 answered",label);el("strong",Math.round(total/150*100)+"%",label);
 const bar=el("progress",null,status);bar.max=150;bar.value=total;bar.setAttribute("aria-label","Step progress");
 mountAnswerSync(box,status,ctx);
 const questionPanel=el("div",null,box,"exam-question");
 el("div",(position%15+1)+". "+q.question,questionPanel,"question-text");
 const options=el("div",null,questionPanel,"geti-advanced-options"),selection=state.answers[q.id];
 q.options.forEach((v,i)=>{const b=button(null,options,()=>save(i),"option geti-advanced-option"+(selection===i?" selected":""));el("strong",String.fromCharCode(65+i)+". ",b);b.append(document.createTextNode(v));b.setAttribute("aria-pressed",String(selection===i));b.disabled=busy;});
 const nav=el("div",null,questionPanel,"exam-controls geti-advanced-nav");
 const back=button("BACK TO STEPS",nav,()=>{requestAnswerFlush(ctx);renderState();},"btn");back.disabled=busy;
 let picked=false;
 function save(i){
  if(picked||busy||!box.isConnected)return;
  picked=true;
  if(!ctx||!queueAnswer(ctx,remote,i)){picked=false;error(box,"Unable to verify this examination. Please reopen it.");return;}
  // Render the very next question immediately; never wait for the network.
  const subject=Math.floor(position/15),start=subject*15,end=Math.min(start+15,state.questions.length);
  if(position+1===end){
   const missing=state.questions.findIndex((item,index)=>index>=start&&index<end&&state.answers[item.id]===undefined);
   if(missing>=0){position=missing;question();return;}
   requestAnswerFlush(ctx);subjectComplete(subject);return;
  }
  position++;question();
 }
}
function subjectComplete(subject){
 const ctx=ensureAnswerSync(),start=subject*15,end=Math.min(start+15,state.questions.length);
 const box=shell(null,null,"subject-complete"),card=el("div",null,box,"result-box");
 el("h2",state.questions[start].subject,card,"exam-title");
 el("h3","COMPLETED",card,"pass");
 el("p",(end-start)+" / "+(end-start)+" questions answered",card);
 // Like the classic exam, NEXT SUBJECT appears only after completing a subject.
 const remaining=state.questions.findIndex((q,i)=>i>=end&&state.answers[q.id]===undefined);
 const earlier=state.questions.findIndex(q=>state.answers[q.id]===undefined);
 if(remaining>=0||earlier>=0){
  button("NEXT SUBJECT",card,()=>{position=remaining>=0?remaining:earlier;question();});mountAnswerSync(box,card,ctx);
 }else submitStepScreen(card,box,ctx);
}
function review(){
 const ctx=ensureAnswerSync(),missing=state.questions.findIndex(q=>state.answers[q.id]===undefined);
 if(missing>=0){position=missing;question();return;}
 subjectComplete(Math.floor((state.questions.length-1)/15));
}
function submitStepScreen(card,box,ctx){
 requestAnswerFlush(ctx);
 const submit=button("SUBMIT STEP "+state.step,card,async()=>{
  if(busy||!ctx||pendingAnswers(ctx)||Object.keys(state.answers).length!==state.questions.length)return;
  const g=generation;busy=true;box.querySelectorAll("button").forEach(b=>b.disabled=true);
  try{const data=await api("advanced_submit",{candidate_id:state.candidate_id,step:state.step});if(alive(g)){state=data;busy=false;renderState();}}
  catch(e){if(alive(g)){busy=false;review();const fresh=panel().querySelector(".geti-advanced-screen");error(fresh,e);button("RELOAD SAVED PROGRESS",fresh,()=>open(program,classicResume),"btn");}}
  finally{if(g===generation)busy=false;}
 });
 submit.disabled=busy||!ctx||pendingAnswers(ctx)||Object.keys(state.answers).length!==state.questions.length;
 mountAnswerSync(box,card,ctx,submit,true);
}
async function finalize(){
 const box=shell("FINAL EXAMINATION RESULT","Preparing your result…","final");
 const g=generation;try{const data=await api("advanced_finalize",{candidate_id:state.candidate_id});if(!data.result)throw Error("The final result has not yet been saved.");if(alive(g)){state.result=data.result;finalScreen();}}catch(e){if(alive(g)){error(box,e);button("RETRY FINAL RESULT",box,finalize);}}
}
function finalScreen(){
 const r=state.result,steps=Array.isArray(r.subjects)&&r.subjects.length===10&&r.subjects.every(s=>s.step&&Array.isArray(s.details))?r.subjects:completedSteps(state);
 if(!steps.length&&state.already_passed){const selected=teachingSelection(program,program,r.exam_hours);getiShowPassedHistory({record:r,user:sessionUser},selected?.exam||program,program,selected?.hours||0,panel().id);return;}
 const box=shell("FINAL EXAMINATION RESULT",r.name+" · "+program+" · "+r.candidate_id,"final");
 const max=steps.reduce((n,s)=>n+Number(s.weightedMax||0),0),points=steps.reduce((n,s)=>n+Number(s.weightedScore||0),0),value=max?points/max*100:Number(r.percentage);
 el("div",pct(value),box,"final-score");el("h2",r.status,box,r.status==="PASSED"?"pass":"fail");
 if(max)el("p","Final grade: "+(value/5).toFixed(2)+" / 20",box);
 details(box,steps);
 if(r.status==="PASSED"){el("p","Your examination is complete.",box);button("GET MY CERTIFICATE",box,()=>window.openMyResult());}
 else{el("p","Pass mark: "+(state.pass_mark||60)+"%",box);button("START A NEW ATTEMPT",box,()=>form(true));}
 button("MY RESULT",box,()=>window.openMyResult(),"btn");
}
// Route selected teaching courses through the authenticated, server-graded engine.
const classicOpen=window.openGeti30Registration,classicSubmit=window.submitGeti30Registration;
if(typeof classicOpen==="function")window.openGeti30Registration=function(exam,course){
 const selected=teachingSelection(exam,course?.title,course?.hours);
 if(!selected)return classicOpen.apply(this,arguments);
 const args=arguments,that=this;
 return open(selected.title,()=>{classicOpen.apply(that,args);});
};
if(typeof classicSubmit==="function")window.submitGeti30Registration=async function(){
 const hours=Number(document.getElementById("g30Hours")?.value||0),exam=geti30State.exam;
 const selected=teachingSelection(exam,"",hours);
 if(!selected)return classicSubmit.apply(this,arguments);
 // An existing registration form can select a different duration. Carry over
 // its entered fields and open the same verified form immediately, without two status requests.
 const before=panel()?.querySelector(".registration-form"),args=arguments,that=this;
 if(!before)return classicSubmit.apply(this,args);
 const prefill={full_name:document.getElementById("g30Name")?.value||"",country:document.getElementById("g30Country")?.value||"",nationality:document.getElementById("g30Nationality")?.value||""};
 return open(selected.title,()=>classicOpen.call(that,selected.exam,{title:selected.title,hours:selected.hours}),prefill);
};
if(typeof GETI_TEYL_COURSES!=="undefined")for(const hours of teachingHours){
 if(!GETI_TEYL_COURSES.some(c=>c.hours===hours))GETI_TEYL_COURSES.push({hours,title:hours+"-Hour TEYL",description:"Advanced young learner teaching programme",level:hours>=300?"C2":"C1"});
}
window.openEnglishAchievementSelector=()=>open("English Proficiency Exam");
window.openExpertExamRegistration=()=>open("Expert Exam");
// Dedicated exams have no duration selection in the student interface.
window.getiOpenProficiencyHoursInside=()=>window.openEnglishAchievementSelector();
window.getiOpenExpertHoursInside=()=>window.openExpertExamRegistration();
window.getiChooseExpertHoursInside=()=>window.openExpertExamRegistration();
// Add weighted details to saved history without modifying the certificate application renderer.
const previous=window.renderMyResults;
if(typeof previous==="function")window.renderMyResults=function(results,user){
 const res=previous.apply(this,arguments);
 const rows=Array.isArray(results)?results.slice().sort((a,b)=>(Date.parse(b.created_at||b.completed_at||b.date)||0)-(Date.parse(a.created_at||a.completed_at||a.date)||0)):[];
 const cards=document.querySelectorAll("#myResultBody .myresult-card");
 rows.forEach((r,i)=>{const steps=r.subjects;if(!cards[i]||!Array.isArray(steps)||steps.length!==10||!steps.every(s=>s.step&&Array.isArray(s.details)))return;const node=el("section",null,cards[i],"geti-advanced-history");const max=steps.reduce((n,s)=>n+s.weightedMax,0),points=steps.reduce((n,s)=>n+s.weightedScore,0);el("h3","Examination result — "+pct(points/max*100),node);el("p","Final grade: "+(points/max*20).toFixed(2)+" / 20",node);details(node,steps);});
 return res;
};
})();






