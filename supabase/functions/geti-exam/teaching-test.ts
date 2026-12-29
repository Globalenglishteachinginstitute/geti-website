import {TEACHING_PROGRAMS,teachingKindFromKey,teachingInfo,validateTeachingBank} from "./teaching-config.ts";
import {advancedQuestions,scoreAdvancedStep,finalAdvanced,advancedReleaseAt,releasedAdvancedSteps} from "./advanced-bank.ts";
 
const results=[];for(const base of Object.keys(TEACHING_PROGRAMS)){let keys=[200,250,300,420].map(h=>teachingKindFromKey(base+"|"+h));if(new Set(keys).size!==4||keys.some(k=>!k))throw Error(base);const kind=keys[0],info=teachingInfo(kind);
let sets=Array.from({length:10},(_,i)=>({step:i+1,questions:info.subjects.flatMap((subject,j)=>Array.from({length:15},(_,k)=>({id:"test-"+i+"-"+j+"-"+k,question:"Synthetic test fixture "+i+" "+j+" "+k,subject,coefficient:j+1,options:["fixture a","fixture b","fixture c","fixture d"],correct:(i+j+k)%4})))}));if(!validateTeachingBank(kind,sets))throw Error("validation failed");
let scores=sets.map((set,i)=>{let q=advancedQuestions(kind,i+1,"test-only",set.questions);let ans=Object.fromEntries(q.map(v=>[v.id,v.correct]));const result=scoreAdvancedStep(i+1,q,ans,kind);if(result.score!==150||result.weightedScore!==825||result.details.length!==10)throw Error("score invalid");return result;});
if(finalAdvanced(scores,kind).status!=="PASSED"||finalAdvanced(scores.map(s=>({...s,weightedScore:700})),kind).status!=="FAILED"||finalAdvanced(scores.map(s=>({...s,weightedScore:700})),"expert").status!=="PASSED")throw Error("threshold");
let duplicate=JSON.parse(JSON.stringify(sets));duplicate[9].questions[0].question=duplicate[0].questions[0].question;let rejected=false;try{validateTeachingBank(kind,duplicate)}catch{rejected=true}if(!rejected)throw Error("duplicate accepted");results.push(base);}
if(teachingKindFromKey("tefl|180")||teachingKindFromKey("expert|420")||teachingKindFromKey("tourism|420"))throw Error("scope");
const submitted="2026-12-29T00:00:00Z";
if(advancedReleaseAt(submitted)-Date.parse(submitted)!==86400000||!releasedAdvancedSteps([{step:1,submitted_at:submitted,score:10}], "2026-12-29T23:59:59Z")[0].pending||releasedAdvancedSteps([{step:1,submitted_at:submitted,score:10}], "2026-12-30T00:00:00Z")[0].pending)throw Error("24 hour release"); 
console.log("PASS: "+results.length+" programmes / "+results.length*4+" exam variants; 10 steps, 150 questions, 825 weighted points per step, 90% teaching, 60% expert, 24h release, duplicate rejection and scope.");
// A candidate must answer all questions; the release clock is server-based.
const k=teachingKindFromKey("tefl|200");
const exact=Array.from({length:10},(_,i)=>({step:i+1,weightedScore:i<5?743:742,weightedMax:825}));
if(finalAdvanced(exact,k).percentage!==90||finalAdvanced(exact,k).status!=="PASSED")throw Error("Exact 90% boundary");
exact[0].weightedScore--;if(finalAdvanced(exact,k).status!=="FAILED")throw Error("Below 90% boundary");
let incompleteRejected=false;try{finalAdvanced(exact.slice(0,9),k)}catch{incompleteRejected=true}if(!incompleteRejected)throw Error("Missing final step accepted");
console.log("PASS: exact passing boundary and mandatory ten completed steps.");
