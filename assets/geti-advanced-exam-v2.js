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
let generation=0,timer=null,program="",state=null,position=0,busy=false,sessionUser=null,classicResume=null;
const stepNames=()=>state?.step_names||names;
const subjectNames=()=>state?.subject_names||subjects;
const panel=()=>document.getElementById("geti30ExamPanel");
const pct=n=>Number(n).toFixed(2)+"%";
function stopTimer(){if(timer!==null){clearInterval(timer);timer=null;}}
function alive(g){return generation===g&&panel()?.classList.contains("active")&&!!panel()?.querySelector(".geti-advanced-screen");}
function el(tag,value,parent,cls){const e=document.createElement(tag);if(value!=null)e.textContent=value;if(cls)e.className=cls;if(parent)parent.appendChild(e);return e;}
function button(label,parent,fn,cls="btn btn-gold"){const b=el("button",label,parent,cls);b.type="button";b.onclick=fn;return b;}
function returnToHours(){
 const selected=teachingSelection(program,program,state?.exam_hours);
 ++generation;stopTimer();busy=false;state=null;
 if(selected){
  const base=selected.key.split("|")[0];
  const select=({tefl:window.openTeflCourseSelector,tesol:window.openTesolCourseSelector,teyl:window.openTeylCourseSelector})[base];
  if(typeof select==="function")return select();
  return window.openGeneralExamHourSelector?.(selected.exam);
 }
 if(program==="English Proficiency Exam")return window.getiOpenProficiencyHoursInside?.();
 if(program==="Expert Exam")return window.getiOpenExpertHoursInside?.();
 window.getiExamStepBack?.();
}
function shell(title,subtitle,phase="steps"){
 stopTimer();const p=panel();p.classList.add("active");p.replaceChildren();const box=el("div",null,p,"geti-advanced-screen result-box");
 box.dataset.getiAdvancedPhase=phase;
 if(phase==="registration"||phase==="loading"||phase==="steps"){
  const nav=el("div",null,box,"geti-advanced-entry");
  nav.setAttribute("aria-label","Examination navigation");
  button("← BACK TO HOURS",nav,returnToHours,"btn geti-advanced-back");
  el("p","EXAMS  ›  HOURS  ›  "+(phase==="steps"?"EXAM STEPS":"REGISTRATION"),nav,"geti-advanced-entry-label");
 }
 if(title)el("h2",title,box,"exam-title");if(subtitle)el("p",subtitle,box,"exam-subtitle");return box;
}
function error(box,err){let n=box.querySelector(".geti-advanced-error");if(!n)n=el("p",null,box,"geti-advanced-error");n.setAttribute("role","alert");n.textContent=String(err?.message||err||"Unable to connect. Please retry.");}
async function api(action,data={}){
 const requestedProgram=program;const session=await getiRegistrationSession();
 sessionUser=session.user;
 return await getiFetchJson(GETI_EXAM_FUNCTION,{method:"POST",headers:{"Content-Type":"application/json","apikey":GETI_SUPABASE_KEY,"Authorization":"Bearer "+session.access_token},body:JSON.stringify({action,program:requestedProgram,...data})});
}
function completedSteps(s){return Array.isArray(s.completed)?s.completed:[];}
function details(parent,steps){
 for(const step of steps){if(!step?.details)continue;
  const d=el("details",null,parent,"geti-advanced-step-result");el("summary",step.subject+"  •  "+pct(step.percentage),d);
  el("p",step.score+" / 150 correct · Weighted points: "+step.weightedScore+" / "+step.weightedMax,d);
  const scroll=el("div",null,d,"geti-advanced-table-wrap"),t=el("table",null,scroll),head=el("thead",null,t),hr=el("tr",null,head);
  ["Subject","Coefficient","Correct / 15","Score","Weighted"].forEach(v=>el("th",v,hr));
  const b=el("tbody",null,t);
  step.details.forEach(s=>{const tr=el("tr",null,b);[s.subject,s.coefficient,s.score+" / 15",pct(s.percentage),s.weightedScore+" / "+s.weightedMax].forEach(v=>el("td",String(v),tr));});
 }
}
function progress(box,s){
 const done=completedSteps(s).length,grid=el("div",null,box,"geti-advanced-step-grid");
 stepNames().forEach((name,i)=>{const current=i+1===s.step&&!s.finished,finished=i<done;const item=el("div",null,grid,"geti-advanced-step"+(finished?" completed":current&&!s.locked?" current":" locked"));el("strong","Step "+(i+1),item);el("span",name,item);el("small",finished?(s.completed[i].pending?"Result pending":pct(s.completed[i].percentage)):current?(s.locked?"Waiting":"Available"):"Locked",item);});
}
async function open(exam,classicFallback=null){
 program=exam;classicResume=classicFallback;if(typeof getiPassedSelectionSequence!=="undefined")++getiPassedSelectionSequence;const g=++generation;busy=false;state=null;const box=shell(exam.toUpperCase(),"10 steps · 10 subjects per step · 15 questions per subject","loading");
 el("p","Checking your secure registration…",box);
 try{
  const data=await api("advanced_status");
  if(!alive(g))return;
  if(data.legacy&&classicFallback){classicFallback();return;}
  if(data.legacy)throw Error("Reopen your original examination selection.");
  if(data.not_enabled)throw Error("The ten-step examination is temporarily unavailable. Please try again later.");
  state=data;renderState();
 }catch(e){if(alive(g)){box.lastElementChild?.remove();error(box,e);button("TRY AGAIN",box,()=>open(exam,classicFallback));}}
}
function form(restart=false){
 const box=shell(program.toUpperCase(),"10 steps · 100 weighted subject assessments · 1,500 questions","registration");
 el("p","Complete one step at a time. The next step opens 24 hours after submission. Your result for each step is available 24 hours after submission. The final weighted result is released 24 hours after Step 10. Minimum overall passing mark: "+(state?.pass_mark||60)+"%.",box);
 const f=el("form",null,box,"registration-form geti-complete-registration-form");
 el("div","Personal Information",f,"geti-reg-section-title");
 const fields=[["full_name","Full name","text",sessionUser?.user_metadata?.full_name||""],["email","Verified email address","email",sessionUser?.email||""],["country","Country of residence","text",""],["nationality","Nationality","text",""]];
 fields.forEach(([key,label,type,value])=>{const l=el("label",null,f,"geti-reg-field");el("span",label+" *",l);const i=el("input",null,l);i.name=key;i.type=type;i.value=value;i.required=true;i.autocomplete=key==="full_name"?"name":key==="email"?"email":"off";if(key==="email")i.readOnly=true;});
 const l=el("label",null,f,"geti-reg-consent"),check=el("input",null,l);check.type="checkbox";check.required=true;check.name="confirmed";el("span"," I confirm that these details are accurate and belong to me.",l);
 const b=el("button","REGISTER AND START STEP 1",f,"btn btn-gold");b.type="submit";
 f.onsubmit=async e=>{e.preventDefault();if(busy)return;const g=generation;busy=true;b.disabled=true;b.textContent="Registering…";try{const registration=Object.fromEntries(new FormData(f));registration.confirmed=check.checked;const data=await api("advanced_start",{registration,restart});if(alive(g)){state=data;renderState();}}catch(e){if(alive(g))error(box,e);}finally{if(g===generation){busy=false;b.disabled=false;b.textContent="REGISTER AND START STEP 1";}}};
 const ledger=el("details",null,box,"geti-advanced-step-result");el("summary","Subjects and coefficients (each step)",ledger);subjectNames().forEach((s,i)=>el("p",s+" — coefficient "+(i+1),ledger));
 el("h3","Examination steps",box);progress(box,{step:1,completed:[],locked:false,finished:false});
}
function renderState(){
 if(!state.exists){form();return;}
 if(state.finished&&!state.locked){if(state.result)finalScreen();else finalize();return;}
 const title=program.toUpperCase(),box=shell(title,"Candidate ID: "+state.candidate_id);
 progress(box,state);const complete=completedSteps(state);if(complete.length)details(box,complete);
 if(state.locked){
  const submittedStep=state.finished?10:state.step-1;
  el("h3","Step "+submittedStep+" submitted successfully",box);
  el("p",state.finished?"Your final examination result is under verification and will be available 24 hours after Step 10.":"Your Step "+submittedStep+" result is under verification. The result and access to Step "+state.step+" will be available 24 hours after submission.",box);
  const next=el("p",null,box,"geti-advanced-countdown");const offset=Date.parse(state.server_now)-Date.now(),unlock=Date.parse(state.unlock_at);
  el("p",(state.finished?"Final result available: ":"Next access: ")+new Date(unlock).toLocaleString(),box);
  const g=generation,refresh=button("CHECK AVAILABILITY",box,()=>open(program,classicResume));
  const tick=()=>{if(!alive(g)){stopTimer();return;}const ms=Math.max(0,unlock-(Date.now()+offset)),n=Math.ceil(ms/1000);next.textContent=ms>0?String(Math.floor(n/3600)).padStart(2,"0")+":"+String(Math.floor(n/60)%60).padStart(2,"0")+":"+String(n%60).padStart(2,"0"):(state.finished?"Your final result is ready to check":"Step "+state.step+" is ready to check");if(!ms){stopTimer();refresh.textContent=state.finished?"VIEW FINAL RESULT":"OPEN STEP "+state.step;}};
  tick();if(unlock>Date.now()+offset)timer=setInterval(tick,1000);
 }else{
  el("h3","Step "+state.step+" — "+stepNames()[state.step-1],box);
  const count=Object.keys(state.answers||{}).length;el("p",count+" / 150 answers saved. You can leave and return without losing saved progress.",box);
  button(count?"RESUME STEP "+state.step:"START STEP "+state.step,box,()=>{position=state.questions.findIndex(q=>state.answers[q.id]===undefined);if(position<0)position=state.questions.length-1;question();});
 }
}
function question(){
 const q=state.questions[position];if(!q)return review();
 const box=shell(null,null,"question"),total=Object.keys(state.answers).length;
 box.classList.add("exam-question","geti-advanced-question-screen");
 const header=el("div",null,box,"exam-progress geti-advanced-question-header");
 [program.toUpperCase(),"Step "+state.step+" / 10","Subject "+(Math.floor(position/15)+1)+" / 10","Question "+(position%15+1)+" / 15"].forEach(label=>el("span",label,header));
 el("h2",q.subject,box,"exam-title");
 el("p",stepNames()[state.step-1]+" · Coefficient "+q.coefficient,box,"geti-advanced-meta");
 const status=el("div",null,box,"geti-stage-progress");
 const label=el("div",null,status,"geti-stage-label");el("span","Step "+state.step+" progression",label);el("strong",Math.round(total/150*100)+"% completed",label);
 const bar=el("progress",null,status);bar.max=150;bar.value=total;bar.setAttribute("aria-label","Step progress");
 el("small",total+" of 150 answers saved",status);
 el("div",(position%15+1)+". "+q.question,box,"question-text geti-advanced-question");
 const options=el("div",null,box,"geti-advanced-options geti-special-options"),selection=state.answers[q.id];
 q.options.forEach((v,i)=>{const b=button(null,options,()=>save(i),"option expert-option geti-advanced-option"+(selection===i?" selected":""));el("strong",String.fromCharCode(65+i)+". ",b);b.append(document.createTextNode(v));b.setAttribute("aria-pressed",String(selection===i));b.disabled=busy;});
 const nav=el("div",null,box,"geti-advanced-nav");const prev=button("PREVIOUS",nav,()=>{position--;question();},"btn");prev.disabled=position===0||busy;
 const next=button(position===149?"REVIEW STEP":"NEXT",nav,()=>{if(position===149)review();else{position++;question();}});next.disabled=selection===undefined||busy;
 const jump=button("REVIEW ANSWERS",nav,review,"btn");jump.disabled=busy;
 const back=button("BACK TO STEPS",nav,renderState,"btn");back.disabled=busy;
 async function save(i){
  if(busy)return;const g=generation;busy=true;for(const b of box.querySelectorAll("button"))b.disabled=true;
  try{const result=await api("advanced_answer",{candidate_id:state.candidate_id,step:state.step,question_id:q.id,answer:i});if(!result.saved)throw Error("Answer not saved");if(alive(g)){state.answers[q.id]=result.answer;busy=false;if(position<state.questions.length-1){position++;question();}else review();}}
  catch(e){if(alive(g)){busy=false;question();error(panel().querySelector(".geti-advanced-screen"),e);}}
  finally{if(g===generation)busy=false;}
 }
}
function review(){
 const box=shell("REVIEW STEP "+state.step,"Confirm all your answers before final submission.","review");box.classList.add("exam-question");
 const count=Object.keys(state.answers).length;el("h3",count+" / 150 questions answered",box);
 const grid=el("div",null,box,"geti-advanced-review");
 state.questions.forEach((q,i)=>{const answered=state.answers[q.id]!==undefined,b=button(String(i+1),grid,()=>{position=i;question();},"geti-advanced-jump"+(answered?" answered":""));b.setAttribute("aria-label","Question "+(i+1)+(answered?", answered":", unanswered"));});
 el("p",state.step===10?"After submission, your final weighted result will be available in 24 hours.":"After submission, this step is permanently closed. Your result and the next step are available in 24 hours.",box);
 const submit=button("SUBMIT STEP "+state.step,box,async()=>{
  if(busy||!confirm("Submit Step "+state.step+"? Submitted answers cannot be changed."))return;
  const g=generation;busy=true;box.querySelectorAll("button").forEach(b=>b.disabled=true);try{const data=await api("advanced_submit",{candidate_id:state.candidate_id,step:state.step});if(alive(g)){state=data;busy=false;renderState();}}catch(e){if(alive(g)){busy=false;review();const fresh=panel().querySelector(".geti-advanced-screen");error(fresh,e);button("RELOAD SAVED PROGRESS",fresh,()=>open(program,classicResume),"btn");}}finally{if(g===generation){busy=false;submit.disabled=false;}}
 });submit.disabled=count!==150||busy;
 button("BACK TO QUESTIONS",box,()=>{position=Math.max(0,state.questions.findIndex(q=>state.answers[q.id]===undefined));question();},"btn");
}
async function finalize(){
 const box=shell("FINAL EXAMINATION RESULT","All ten steps have been submitted. Finalising your official result…","final");
 const g=generation;try{const data=await api("advanced_finalize",{candidate_id:state.candidate_id});if(!data.result)throw Error("The final result has not yet been saved.");if(alive(g)){state.result=data.result;finalScreen();}}catch(e){if(alive(g)){error(box,e);button("RETRY FINAL RESULT",box,finalize);}}
}
function finalScreen(){
 const r=state.result,steps=Array.isArray(r.subjects)&&r.subjects.length===10&&r.subjects.every(s=>s.step&&Array.isArray(s.details))?r.subjects:completedSteps(state);
 if(!steps.length&&state.already_passed){const selected=teachingSelection(program,program,r.exam_hours);getiShowPassedHistory({record:r,user:sessionUser},selected?.exam||program,program,selected?.hours||0,panel().id);return;}
 const box=shell("FINAL EXAMINATION RESULT",r.name+" · "+program+" · "+r.candidate_id,"final");
 const max=steps.reduce((n,s)=>n+Number(s.weightedMax||0),0),points=steps.reduce((n,s)=>n+Number(s.weightedScore||0),0),value=max?points/max*100:Number(r.percentage);
 el("div",pct(value),box,"final-score");el("h2",r.status,box,r.status==="PASSED"?"pass":"fail");
 if(max){el("p","Total weighted points: "+points+" / "+max+" · Final grade / 20: "+(value/5).toFixed(2),box);el("p","Final score = sum of weighted subject points ÷ sum of maximum weighted points × 100.",box);}
 details(box,steps);
 if(r.status==="PASSED"){el("p","Your examination is complete. Open My Result to submit your certificate application. The existing verification and three-hour release rules apply.",box);button("GET MY CERTIFICATE",box,()=>window.openMyResult());}
 else{el("p","The required "+(state.pass_mark||60)+"% overall passing mark was not reached. You may register for a new ten-step attempt.",box);button("START A NEW ATTEMPT",box,()=>form(true));}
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
 // An existing low-hour registration form also has an hours dropdown. Check eligibility
 // without destroying that form, and only route when the server confirms availability.
 const before=panel()?.querySelector(".registration-form"),args=arguments,that=this;
 if(!before)return classicSubmit.apply(this,args);
 const btn=before.querySelector("button");if(btn?.disabled)return;if(btn)btn.disabled=true;
 try{
  program=selected.title;const data=await api("advanced_status");
  if(!before.isConnected)return;
  if(data.legacy){if(btn)btn.disabled=false;return classicSubmit.apply(that,args);}
  if(data.not_enabled)throw Error("The ten-step examination is temporarily unavailable. Please try again later.");
  return open(selected.title,()=>{classicOpen.call(that,selected.exam,{title:selected.title,hours:selected.hours});});
 }catch(e){if(before.isConnected){let err=before.querySelector(".geti-advanced-error");if(!err)err=el("p",null,before,"geti-advanced-error");err.textContent=String(e?.message||e);err.setAttribute("role","alert");}}
 finally{if(btn?.isConnected)btn.disabled=false;}
};
if(typeof GETI_TEYL_COURSES!=="undefined")for(const hours of teachingHours){
 if(!GETI_TEYL_COURSES.some(c=>c.hours===hours))GETI_TEYL_COURSES.push({hours,title:hours+"-Hour TEYL",description:"Advanced young learner teaching programme",level:hours>=300?"C2":"C1"});
}
window.openEnglishAchievementSelector=()=>open("English Proficiency Exam");
window.openExpertExamRegistration=()=>open("Expert Exam");
// Add weighted details to saved history without modifying the certificate application renderer.
const previous=window.renderMyResults;
if(typeof previous==="function")window.renderMyResults=function(results,user){
 const res=previous.apply(this,arguments);
 const rows=Array.isArray(results)?results.slice().sort((a,b)=>(Date.parse(b.created_at||b.completed_at||b.date)||0)-(Date.parse(a.created_at||a.completed_at||a.date)||0)):[];
 const cards=document.querySelectorAll("#myResultBody .myresult-card");
 rows.forEach((r,i)=>{const steps=r.subjects;if(!cards[i]||!Array.isArray(steps)||steps.length!==10||!steps.every(s=>s.step&&Array.isArray(s.details)))return;const node=el("section",null,cards[i],"geti-advanced-history");const max=steps.reduce((n,s)=>n+s.weightedMax,0),points=steps.reduce((n,s)=>n+s.weightedScore,0);el("h3","Detailed weighted result — "+pct(points/max*100),node);el("p",points+" / "+max+" weighted points · "+(points/max*20).toFixed(2)+" / 20",node);details(node,steps);});
 return res;
};
})();

