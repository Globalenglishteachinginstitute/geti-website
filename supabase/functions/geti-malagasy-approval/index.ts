import { createClient } from "https://esm.sh/@supabase/supabase-js@2.112.4";
const cors={ "Access-Control-Allow-Origin":"*", "Access-Control-Allow-Headers":"authorization,x-client-info,apikey,content-type,x-admin-token", "Access-Control-Allow-Methods":"POST,OPTIONS" };
const json=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{...cors,"Content-Type":"application/json"}});
const clean=(v:unknown,n=250)=>String(v??"").trim().slice(0,n);
function isMalagasy(row:any){return /^(malagasy|malgache|madagascar|madagasikara)$/.test((clean(row.nationality,100)||clean(row.country,100)).normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase());}
function passMark(program:unknown){const kind=String(program||"").normalize("NFKC").toLowerCase().replace(/[–—−]/g,"-").replace(/\b\d{1,4}\s*[- ]?\s*(?:hours?|hrs?|h)\b/g," ").replace(/\bexam(?:ination)?\b/g," ").replace(/[^a-z0-9]+/g," ").trim();return ["expert","english proficiency"].includes(kind)?60:90;}
function eligible(row:any){return isMalagasy(row)&&String(row.status||"").toUpperCase()==="PASSED"&&Number(row.percentage)>=passMark(row.program);}

const registryClean=(v:unknown)=>String(v??"").trim().replace(/\s+/g," ");
const registryNorm=(v:unknown)=>registryClean(v).normalize("NFKC").toUpperCase();
const registryNation=(v:unknown)=>/^(MALAGASY|MALGACHE|MADAGASCAR|MADAGASIKARA)$/.test(registryNorm(v))?"MADAGASCAR":registryNorm(v);
const registryProgramTitle=(v:unknown)=>String(v??"").split(/this\s+certificate\s+confirms/i)[0].trim();
const registryHours=(v:unknown)=>{const t=registryNorm(registryProgramTitle(v)),m=t.match(/(?:^|\D)(\d{1,4})\s*[-–—]?\s*(?:HOURS?|HRS?|H)\b/);return m?Number(m[1]):/^\d{1,4}$/.test(t)?Number(t):0;};
function registryFamily(v:unknown){
 const t=registryNorm(registryProgramTitle(v)).replace(/\b\d{1,4}\s*[-–—]?\s*(?:HOURS?|HRS?|H)\b/g," ").replace(/[^A-Z0-9]+/g," ").replace(/\b(?:GETI|OFFICIAL|CERTIFICATE|EXAMINATION|EXAM|PROGRAMME|PROGRAM|COURSE|TRAINING|CERTIFICATION|QUALIFICATION|PASSED|COMPLETION|ACHIEVEMENT)\b/g," ").replace(/\b(?:CEFR|LEVEL|[ABC][12])\b/g," ").trim().replace(/\s+/g," ");
 if(/\bTEFL\b|TEACHING ENGLISH AS A FOREIGN LANGUAGE/.test(t)&&!/\b(TESOL|TESL|TEYL|TEAL|TOEFL)\b/.test(t))return "TEFL";
 if(/\bTESOL\b|TEACHING ENGLISH TO SPEAKERS OF OTHER LANGUAGES/.test(t)&&!/\b(TEFL|TESL|TEYL|TEAL|TOEFL)\b/.test(t))return "TESOL";
 const aliases:Record<string,string>={"TEACHING ENGLISH AS A SECOND LANGUAGE":"TESL","TESL TEACHING ENGLISH AS A SECOND LANGUAGE":"TESL","TEACHING ENGLISH AS A SECOND LANGUAGE TESL":"TESL","TEACHING ENGLISH AS AN ADDITIONAL LANGUAGE":"TEAL","TEAL TEACHING ENGLISH AS AN ADDITIONAL LANGUAGE":"TEAL","TEACHING ENGLISH AS AN ADDITIONAL LANGUAGE TEAL":"TEAL","TEACHING ENGLISH TO YOUNG LEARNERS":"TEYL","TEYL TEACHING ENGLISH TO YOUNG LEARNERS":"TEYL","TEACHING ENGLISH TO YOUNG LEARNERS TEYL":"TEYL","ENGLISH LANGUAGE PROFICIENCY":"ENGLISH PROFICIENCY","ENGLISH LANGUAGE PROFICIENCY IN":"ENGLISH PROFICIENCY","ENGLISH PROFICIENCY IN":"ENGLISH PROFICIENCY","INTERNATIONAL ENGLISH LANGUAGE PROFICIENCY":"ENGLISH PROFICIENCY","INTERNATIONAL ENGLISH LANGUAGE PROFICIENCY IN":"ENGLISH PROFICIENCY","INTERNATIONAL ENGLISH PROFICIENCY":"ENGLISH PROFICIENCY","EXPERT IN":"EXPERT","ENGLISH EXPERT IN":"EXPERT","EXPERT ENGLISH IN":"EXPERT","PROFICIENCY OF ENGLISH":"ENGLISH PROFICIENCY","ENGLISH PROFICIENCY ASSESSMENT":"ENGLISH PROFICIENCY","EXPERT ENGLISH":"EXPERT","ENGLISH EXPERT":"EXPERT","CALL CENTRE ENGLISH":"CALL CENTER ENGLISH","TOUR GUIDE":"TOUR GUIDE FORMATION","TOUR GUIDING":"TOUR GUIDE FORMATION"};
 return aliases[t]||t;
}
function registryMatches(r:any,id:string,body:any){
 if(body?.success!==true||!Array.isArray(body.results))return false;
 const duration=registryHours(r.exam_hours)||registryHours(r.program),f=registryFamily(r.program);
 const matches=body.results.filter((x:any)=>{const ds=[...new Set([x.hours,x.program,x.certificate].map(registryHours).filter(Boolean))];return registryNorm(x.id)===id&&registryNorm(x.name)===registryNorm(r.name)&&!!registryNation(r.nationality||r.country)&&registryNation(x.nationality)===registryNation(r.nationality||r.country)&&!!f&&[x.program,x.certificate,x.type].some(v=>registryFamily(v)===f)&&ds.length<=1&&(!duration||(ds.length===1&&ds[0]===duration));});
 return matches.length===1;
}
async function verifyNewRegistryId(r:any,id:string,url:string){
 if(!/^GETI-CERT\d{5,12}$/.test(id))return false;
 const response=await fetch(url+"/functions/v1/geti-verify-certificate?type=id&value="+encodeURIComponent(id),{signal:AbortSignal.timeout(20000),headers:{"Accept":"application/json"}});
 if(!response.ok)throw Error("Official Google Sheets register temporarily unavailable; issuance remains pending.");
 return registryMatches(r,id,await response.json());
}

function queueDocumentEmail(candidateId:string){
 const secret=Deno.env.get("GOOGLE_SHEETS_SHARED_SECRET")||"",url=Deno.env.get("SUPABASE_URL")||"",key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||"";
 if(secret.length<16||!url||!key||!candidateId)return;
 const task=fetch(url+"/functions/v1/geti-certificate-documents-mail",{method:"POST",headers:{"Content-Type":"application/json","apikey":key,"Authorization":"Bearer "+key,"x-geti-internal":secret},body:JSON.stringify({candidate_id:candidateId})}).then(async r=>{await r.text();if(!r.ok)console.warn("GETI documents delivery not confirmed",r.status);}).catch(()=>console.warn("GETI documents delivery connection failed"));
 const runtime=(globalThis as any).EdgeRuntime;if(runtime?.waitUntil)runtime.waitUntil(task);
}

Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
 if(req.method!=="POST")return json({error:"Method not allowed"},405);
 const token=(req.headers.get("authorization")||"").replace(/^Bearer\s+/i,"").trim();
 if(!token)return json({error:"Verified administrator sign-in required"},401);
 try{
  const body=await req.json();const candidateId=clean(body?.candidate_id,120);
  const url=Deno.env.get("SUPABASE_URL")||"",key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||"";
  if(!url||!key)return json({error:"Server configuration missing"},503);
  const sb=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:auth,error:authError}=await sb.auth.getUser(token);
  if(authError||!auth?.user?.email_confirmed_at||auth.user.email?.toLowerCase()!=="admin@getienglish.com")return json({error:"Verified administrator sign-in required"},403);
  const shared=Deno.env.get("GOOGLE_SHEETS_SHARED_SECRET")||"";
  if(body?.action==="list_pending"||body?.action==="list_all"){
   const results:any[]=[];
   const pageSize=500;
   // Stable pagination: no programme or score filter on visibility.
   for(let offset=0;;offset+=pageSize){
    const {data,error}=await sb.from("exam_results").select("id,candidate_id,name,email,nationality,country,program,exam_hours,percentage,status,certificate_id,user_id,geti_certificate_applications(status,user_id,submitted_at)").eq("status","PASSED").order("id",{ascending:false}).range(offset,offset+pageSize-1);
    if(error||!Array.isArray(data))return json({error:"Unable to retrieve approval queue"},503);
    for(const r of data){
     if(!isMalagasy(r))continue;
     const issued=/^GETI-CERT\d+$/i.test(clean(r.certificate_id,80));
     if(issued&&body.action==="list_pending")continue;
     const apps=Array.isArray(r.geti_certificate_applications)?r.geti_certificate_applications:[r.geti_certificate_applications];
     const app=apps.find((a:any)=>a&&r.user_id&&a.user_id===r.user_id);
     const applicationStatus=app?.status||"NOT_SUBMITTED";
     const scoreValid=eligible(r);
     const ready=!issued&&scoreValid&&!!r.user_id&&["SUBMITTED","APPROVED"].includes(applicationStatus);
     const approvalStatus=issued?"ISSUED":!scoreValid?"REVIEW_REQUIRED":ready&&applicationStatus==="APPROVED"&&Date.now()<Date.parse(app.submitted_at)+10800000?"APPROVED_WAITING_3H":ready?"READY":applicationStatus==="NOT_SUBMITTED"?"AWAITING_APPLICATION":"APPLICATION_REVIEW";
     results.push({candidate_id:r.candidate_id,name:r.name,email:r.email,program:r.program,exam_hours:r.exam_hours,percentage:r.percentage,application_status:applicationStatus,approval_status:approvalStatus,certificate_id:issued?clean(r.certificate_id,80):null,ready:ready&&approvalStatus!=="APPROVED_WAITING_3H"});
    }
    if(data.length<pageSize)break;
   }
   return json({success:true,results});
  }
  if(!candidateId)return json({error:"Candidate ID required"},400);
  if(shared.length<16)return json({error:"Server configuration missing"},503);
  const {data:row,error}=await sb.from("exam_results").select("id,user_id,candidate_id,name,email,nationality,country,phone,institution,program,percentage,status,subjects,exam_hours,certificate_id,created_at").eq("candidate_id",candidateId).maybeSingle();
  if(error)return json({error:error.message},500);if(!row)return json({error:"Exam result not found"},404);
  if(!isMalagasy(row))return json({error:"Only Malagasy candidates can use this approval action"},403);
  if(!eligible(row))return json({error:"Only verified PASSED results meeting the examination pass mark qualify"},409);
  if(/^GETI-CERT\d+$/i.test(clean(row.certificate_id,80))){queueDocumentEmail(candidateId);return json({success:true,already_issued:true,certificate_id:row.certificate_id});}
  if(!row.user_id)return json({error:"A completed TAKE MY CERTIFICATE application is required"},409);
  const {data:application,error:applicationError}=await sb.from("geti_certificate_applications").select("status,submitted_at").eq("exam_result_id",row.id).eq("user_id",row.user_id).maybeSingle();
  if(applicationError)return json({error:"Unable to verify certificate application"},503);
  if(!application||!["SUBMITTED","APPROVED"].includes(application.status))return json({error:"The student must complete TAKE MY CERTIFICATE before approval and issuance."},409);
  const availableAt=new Date(Math.max(Date.parse(application.submitted_at),Date.parse(row.created_at))+10800000).toISOString();
  if(Date.now()<Date.parse(availableAt)){
   const {error:approvalError}=await sb.from("geti_certificate_applications").update({status:"APPROVED",review_note:null,reviewed_at:new Date().toISOString(),updated_at:new Date().toISOString()}).eq("exam_result_id",row.id).eq("user_id",row.user_id).in("status",["SUBMITTED","APPROVED"]);
   if(approvalError)return json({error:"Unable to record approval"},503);
   return json({success:true,approved:true,pending:true,certificate_id:null,available_at:availableAt,message:"Approval recorded. Certificate issuance is scheduled after the three-hour waiting period."});
  }
  const subjects=Array.isArray(row.subjects)?row.subjects:[];
  const totals=subjects.reduce((a:any,x:any)=>{const score=Number(x?.score),total=Number(x?.totalQuestions??x?.total??x?.questions??15);if(Number.isFinite(score)&&Number.isFinite(total)&&total>0){a.score+=score;a.questions+=total;}return a;},{score:0,questions:0});
  const payload={action:"issue_passed_certificate",token:shared,candidate_id:candidateId,name:clean(row.name,160),email:clean(row.email,254).toLowerCase(),nationality:clean(row.nationality,100)||clean(row.country,100),country:clean(row.country,100),phone:clean(row.phone,60),institution:clean(row.institution,180),program:clean(row.program,240),percentage:Number(row.percentage),totalScore:totals.score,totalQuestions:totals.questions,status:"PASSED",subjects,exam_hours:clean(row.exam_hours,80),passed_at:row.created_at?new Date(row.created_at).toISOString():new Date().toISOString()};
  if(!payload.name||!payload.email||!payload.nationality||!payload.program)return json({error:"Candidate details incomplete"},409);
  const sheetUrl="https://script.google.com/macros/s/AKfycbzQ_YczGnSdh4GJZ73XTt8LfrUtdjJFAlUZGUx3Chhlk-0Es3rskQkun5LgrZYhkKRF/exec";
  const response=await fetch(sheetUrl,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload),redirect:"follow",signal:AbortSignal.timeout(25000)});
  const raw=await response.text();let result:any;try{result=JSON.parse(raw)}catch{return json({error:"Google Sheets returned non-JSON response"},502)}
  if(!response.ok||result?.success!==true||result?.synced!==true)return json({error:clean(result?.message||result?.error||"Google Sheets did not confirm issuance",300)},502);
  const ids:string[]=[];const scan=(x:any,d=0)=>{if(d>5||x==null)return;if(typeof x==="string"){const z=x.trim().toUpperCase();if(/^GETI-CERT\d{5,12}$/.test(z))ids.push(z);return}if(Array.isArray(x)){x.forEach(y=>scan(y,d+1));return}if(typeof x==="object")for(const [k,y] of Object.entries(x))if(/^(certificate_?id|certificateId|certificateID|cert_?id|id)$/i.test(k)||/^(data|result|record|certificate)$/i.test(k))scan(y,d+1)};
  scan(result);const unique=[...new Set(ids)];if(unique.length!==1)return json({error:"Google Sheets did not return one valid Certificate ID"},502);
  const certificateId=unique[0];
  if(!await verifyNewRegistryId(row,certificateId,url))return json({error:"Official register data does not match the verified examination; administrative reconciliation required."},409);
  const {data:other,error:duplicateError}=await sb.from("exam_results").select("id").eq("certificate_id",certificateId).neq("candidate_id",candidateId).limit(1);
  if(duplicateError)return json({error:"Cannot confirm unique certificate assignment. Please retry."},503);
  if(other?.length)return json({error:"Certificate ID already assigned to a different examination. Administrative reconciliation required."},409);
  // One transaction: record approval, then store the verified Sheet ID. No ID is saved if approval fails.
  const {data:saved,error:saveError}=await sb.rpc("geti_finalize_malagasy_approval",{p_candidate_id:candidateId,p_certificate_id:certificateId});
  if(saveError||String(saved||"").toUpperCase()!==certificateId)return json({error:"Google Sheets confirmed issuance but Supabase approval could not be finalized; retry is safe"},500);
  queueDocumentEmail(candidateId);
  return json({success:true,approved:true,certificate_id:certificateId,google_sheets_synced:true});
 }catch(e){return json({error:e instanceof Error?e.message:"Approval failed"},500)}
});