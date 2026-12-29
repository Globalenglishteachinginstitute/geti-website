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
 const selected=teachingSelection(program,program,state?.exam_hours);
 ++generation;stopTimer();busy=false;state=null;
 if(selected){
  const base=selected.key.split("|")[0];
  const select=({tefl:window.openTeflCourseSelector,tesol:window.openTesolCourseSelector,teyl:window.openTeylCourseSelector})[base];
  if(typeof select==="function")return select();
  return window.openGeneralExamHourSelector?.(selected.exam);
 }
 window.getiExamStepBack?.();
}
function shell(title,subtitle,phase="steps"){
 stopTimer();const p=panel();p.classList.add("active");p.replaceChildren();const box=el("div",null,p,"geti-advanced-screen"+(["registration","question","loading"].includes(phase)?"":" result-box"));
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
 program=exam;classicResume=classicFallback;if(typeof getiPassedSelectionSequence!=="undefined")++getiPassedSelectionSequence;
 const g=++generation;busy=false;state=null;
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
 const initialProfile=typeof getiRegistrationIdentity==="function"?getiRegistrationIdentity(sessionUser):{};
 let identityOwner=sessionUser?.id||"";
 const fields=[["full_name","Full Name","text",prefill.full_name||initialProfile.full_name||sessionUser?.user_metadata?.full_name||"","name"],["email","Email Address","email",initialProfile.email||sessionUser?.email||"","email"],["country","Country of Residence","text",prefill.country||initialProfile.country||"","country-name"],["nationality","Nationality","text",prefill.nationality||initialProfile.nationality||"","off"]];
 const inputs={};
 fields.forEach(([key,label,type,value,autocomplete])=>{const l=el("label",null,f,"geti-reg-field");el("span",label+" *",l);const i=el("input",null,l);i.name=key;i.type=type;i.value=value;i.placeholder=label;i.required=true;i.autocomplete=autocomplete;if(key==="email")i.readOnly=true;inputs[key]=i;});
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
  function fill(profile){
   if(!box.isConnected||sessionUser?.id!==owner?.id)return;
   if(owner?.email)inputs.email.value=owner.email;
   for(const key of ["full_name","country","nationality"])if(!inputs[key].value.trim()&&profile?.[key])inputs[key].value=profile[key];
  }
  fill(typeof getiRegistrationIdentity==="function"?getiRegistrationIdentity(owner):{full_name:owner?.user_metadata?.full_name});
  if(typeof getiLoadRegistrationIdentity==="function"&&owner?.id&&(!inputs.country.value||!inputs.nationality.value))getiLoadRegistrationIdentity(owner).then(fill).catch(()=>{});
  if(hourInput&&state?.exam_hours){hourOption.value=String(state.exam_hours);hourOption.textContent=state.exam_hours+" Hours";hourInput.value=String(state.exam_hours);}
  renderChips();
  verified=true;b.disabled=false;b.setAttribute("aria-busy","false");notice.hidden=true;notice.textContent="";
 }
 function failed(err,retry){
  verified=false;b.disabled=true;b.setAttribute("aria-busy","false");notice.hidden=false;notice.textContent=String(err?.message||"Unable to verify account.");
  button("TRY AGAIN",notice,retry,"btn btn-gold");
 }
 if(initiallyPending)pending();else ready();
 f.onsubmit=async e=>{e.preventDefault();if(busy||!verified||b.disabled)return;const g=generation;busy=true;b.disabled=true;b.textContent="Registering…";try{const registration=Object.fromEntries(new FormData(f));registration.email=inputs.email.value;registration.confirmed=true;const data=await api("advanced_start",{registration,restart});if(alive(g)){if(data?.exists&&data.candidate_id&&typeof getiRememberRegistrationIdentity==="function")getiRememberRegistrationIdentity(sessionUser,registration);state=data;busy=false;if(state.exists&&!state.locked&&!state.finished&&state.questions?.length)startCurrentStep();else renderState();}}catch(e){if(alive(g))error(box,e);}finally{if(g===generation){busy=false;b.disabled=false;b.textContent="REGISTER & START EXAM";}}};
 return {box,pending,ready,failed};
}
function renderState(){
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
  const count=Object.keys(state.answers||{}).length;el("p",count+" / 150 answers saved",box);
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
 const unanswered=state.questions.findIndex(q=>state.answers[q.id]===undefined);
 if(unanswered<0)return review();
 position=unanswered;question();
}
function question(){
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
 const questionPanel=el("div",null,box,"exam-question");
 el("div",(position%15+1)+". "+q.question,questionPanel,"question-text");
 const options=el("div",null,questionPanel,"geti-advanced-options"),selection=state.answers[q.id];
 q.options.forEach((v,i)=>{const b=button(null,options,()=>save(i),"option geti-advanced-option"+(selection===i?" selected":""));el("strong",String.fromCharCode(65+i)+". ",b);b.append(document.createTextNode(v));b.setAttribute("aria-pressed",String(selection===i));b.disabled=busy;});
 const nav=el("div",null,questionPanel,"exam-controls geti-advanced-nav");const prev=button("PREVIOUS",nav,()=>{position--;question();},"btn");prev.disabled=position===0||busy;
 // Like 120-hour exams, selecting an answer is the only forward action.
 const jump=button("REVIEW ANSWERS",nav,review,"btn");jump.disabled=busy;
 const back=button("BACK TO STEPS",nav,renderState,"btn");back.disabled=busy;
 async function save(i){
  if(busy)return;const g=generation;busy=true;for(const b of box.querySelectorAll("button"))b.disabled=true;
  const choices=box.querySelectorAll(".geti-advanced-option");choices.forEach((b,index)=>{b.classList.toggle("selected",index===i);b.setAttribute("aria-pressed",String(index===i));});
  const saving=el("small","Saving answer…",status,"geti-advanced-saving");saving.setAttribute("role","status");
  try{const result=await api("advanced_answer",{candidate_id:state.candidate_id,step:state.step,question_id:q.id,answer:i});if(!result.saved)throw Error("Answer not saved");if(alive(g)){state.answers[q.id]=result.answer;busy=false;if(position<state.questions.length-1){position++;question();}else review();}}
  catch(e){if(alive(g)){busy=false;question();error(panel().querySelector(".geti-advanced-screen"),e);}}
  finally{if(g===generation)busy=false;}
 }
}
function review(){
 const box=shell("REVIEW STEP "+state.step,null,"review");box.classList.add("exam-question");
 const count=Object.keys(state.answers).length;el("h3",count+" / 150 questions answered",box);
 const grid=el("div",null,box,"geti-advanced-review");
 state.questions.forEach((q,i)=>{const answered=state.answers[q.id]!==undefined,b=button(String(i+1),grid,()=>{position=i;question();},"geti-advanced-jump"+(answered?" answered":""));b.setAttribute("aria-label","Question "+(i+1)+(answered?", answered":", unanswered"));});
 el("p",state.step===10?"Final result in 24 hours.":"Submitted steps cannot be changed. Next step opens in 24 hours.",box);
 const submit=button("SUBMIT STEP "+state.step,box,async()=>{
  if(busy||!confirm("Submit Step "+state.step+"? Submitted answers cannot be changed."))return;
  const g=generation;busy=true;box.querySelectorAll("button").forEach(b=>b.disabled=true);try{const data=await api("advanced_submit",{candidate_id:state.candidate_id,step:state.step});if(alive(g)){state=data;busy=false;renderState();}}catch(e){if(alive(g)){busy=false;review();const fresh=panel().querySelector(".geti-advanced-screen");error(fresh,e);button("RELOAD SAVED PROGRESS",fresh,()=>open(program,classicResume),"btn");}}finally{if(g===generation){busy=false;submit.disabled=false;}}
 });submit.disabled=count!==150||busy;
 button("BACK TO QUESTIONS",box,()=>{position=Math.max(0,state.questions.findIndex(q=>state.answers[q.id]===undefined));question();},"btn");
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






