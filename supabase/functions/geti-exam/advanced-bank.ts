import {teachingInfo} from "./teaching-config.ts";
export const STEP_NAMES=["Foundations & accuracy","Operational communication","Education & training","Research & analysis","Professional correspondence","Policy & institutions","Technical communication","Cross-cultural communication","Academic argument","Integrated mastery"];
export const DOMAINS=[
 ["Word formation",1],["Collocation & phraseology",2],["Grammar & usage",3],["Lexical precision",4],["Sentence transformation",5],["Editing & cohesion",6],["Reading comprehension",7],["Pragmatics & register",8],["Critical reasoning",9],["Professional written communication",10]
];
function domains(kind){const info=teachingInfo(kind);return info?info.subjects.map((subject,i)=>[subject,i+1]):DOMAINS;}
function rng(seed){let x=2166136261;for(let i=0;i<seed.length;i++)x=Math.imul(x^seed.charCodeAt(i),16777619);return ()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/4294967296;};}
function shuffle(a,r){for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}

export function advancedQuestions(kind,step,candidate,raw){
 if(!Array.isArray(raw)||raw.length!==150)throw Error("Question set is unavailable");
 const r=rng(candidate+"|"+kind+"|"+step+"|v1");
 return domains(kind).flatMap(([subject,coefficient],s)=>{
  const items=raw.filter(q=>q.subject===subject&&q.coefficient===coefficient);
  if(items.length!==15)throw Error("Invalid subject question count");
  const qs=items.map(q=>{
   const opts=shuffle(q.options.map((text,i)=>({text,correct:i===q.correct})),r);
   return {...q,options:opts.map(v=>v.text),correct:opts.findIndex(v=>v.correct)};
  });
  return shuffle(qs,r);
 });
}
const grade=p=>p>=98?"A+":p>=95?"A":p>=90?"A-":p>=85?"B+":p>=80?"B":p>=75?"B-":p>=60?"C":"F";
export function scoreAdvancedStep(step,qs,answers,kind=""){
 if(qs.some(q=>!Number.isInteger(answers[q.id])||answers[q.id]<0||answers[q.id]>3))throw Error("All 150 answers must be saved");
 const details=domains(kind).map(([subject,coefficient])=>{
  const items=qs.filter(q=>q.subject===subject),score=items.filter(q=>answers[q.id]===q.correct).length;
  return {subject,coefficient,score,totalQuestions:15,percentage:score/15*100,grade:grade(score/15*100),weightedScore:score*coefficient,weightedMax:15*coefficient};
 });
 const weightedScore=details.reduce((n,s)=>n+s.weightedScore,0),weightedMax=details.reduce((n,s)=>n+s.weightedMax,0);
 const score=details.reduce((n,s)=>n+s.score,0),percentage=weightedScore/weightedMax*100;
 return {step,subject:"Step "+step+" — "+(teachingInfo(kind)?.stepNames||STEP_NAMES)[step-1],...(teachingInfo(kind)?{assessment:"teaching-ten-step-v1"}:{}),score,totalQuestions:150,weightedScore,weightedMax,percentage,grade:grade(percentage),details};
}
export function finalAdvanced(steps,kind=""){
 if(!Array.isArray(steps)||steps.length!==10||steps.some((s,i)=>s.step!==i+1))throw Error("All ten steps must be completed");
 const weightedScore=steps.reduce((n,s)=>n+s.weightedScore,0),weightedMax=steps.reduce((n,s)=>n+s.weightedMax,0);
 const percentage=weightedScore/weightedMax*100;
 return {weightedScore,weightedMax,percentage,grade:grade(percentage),status:percentage>=(teachingInfo(kind)?.passMark||60)?"PASSED":"FAILED"};
}

// Each step's grade and final overall result are released exactly 24 hours after submission.
export const ADVANCED_RELEASE_MS=24*60*60*1000;
export function advancedReleaseAt(timestamp){const t=new Date(timestamp).getTime();if(!Number.isFinite(t))throw Error("Invalid step submission time");return t+ADVANCED_RELEASE_MS;}
export function releasedAdvancedSteps(steps,now,alreadyPublished=false){
 const clock=new Date(now).getTime();
 return steps.map(s=>alreadyPublished||clock>=advancedReleaseAt(s.submitted_at)?s:{step:s.step,subject:s.subject,submitted_at:s.submitted_at,available_at:new Date(advancedReleaseAt(s.submitted_at)).toISOString(),pending:true});
}
