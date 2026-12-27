import { createClient } from "https://esm.sh/@supabase/supabase-js@2.112.4";
const cors={ "Access-Control-Allow-Origin":"*", "Access-Control-Allow-Headers":"authorization,x-client-info,apikey,content-type,x-admin-token", "Access-Control-Allow-Methods":"POST,OPTIONS" };
const json=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{...cors,"Content-Type":"application/json"}});
const clean=(v:unknown,n=250)=>String(v??"").trim().slice(0,n);
async function sha256(s:string){const b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s));return Array.from(new Uint8Array(b)).map(x=>x.toString(16).padStart(2,"0")).join("")}

function queueDocumentEmail(candidateId:string){
 const secret=Deno.env.get("GOOGLE_SHEETS_SHARED_SECRET")||"",url=Deno.env.get("SUPABASE_URL")||"",key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||"";
 if(secret.length<16||!url||!key||!candidateId)return;
 const task=fetch(url+"/functions/v1/geti-certificate-documents-mail",{method:"POST",headers:{"Content-Type":"application/json","apikey":key,"Authorization":"Bearer "+key,"x-geti-internal":secret},body:JSON.stringify({candidate_id:candidateId})}).then(async r=>{await r.text();if(!r.ok)console.warn("GETI documents delivery not confirmed",r.status);}).catch(()=>console.warn("GETI documents delivery connection failed"));
 const runtime=(globalThis as any).EdgeRuntime;if(runtime?.waitUntil)runtime.waitUntil(task);
}

Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
 if(req.method!=="POST")return json({error:"Method not allowed"},405);
 const password=Deno.env.get("GETI_ADMIN_PASSWORD")||"global";
 const seed=Deno.env.get("GETI_ADMIN_TOKEN_SEED")||"GETI-BAAM-ADMIN-2026-v2";
 const token=req.headers.get("x-admin-token")||"";
 if(!token||token!==await sha256(seed+"|"+password))return json({error:"Unauthorized"},401);
 try{
  const body=await req.json();const candidateId=clean(body?.candidate_id,120);
  if(!candidateId)return json({error:"Candidate ID required"},400);
  const url=Deno.env.get("SUPABASE_URL")||"",key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||"";
  const shared=Deno.env.get("GOOGLE_SHEETS_SHARED_SECRET")||"";
  if(!url||!key||shared.length<16)return json({error:"Server configuration missing"},503);
  const sb=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:row,error}=await sb.from("exam_results").select("candidate_id,name,email,nationality,country,phone,institution,program,percentage,status,subjects,exam_hours,certificate_id,created_at").eq("candidate_id",candidateId).maybeSingle();
  if(error)return json({error:error.message},500);if(!row)return json({error:"Exam result not found"},404);
  const nationality=clean(row.nationality||row.country,100).normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
  if(!/^(malagasy|malgache|madagascar|madagasikara)$/.test(nationality))return json({error:"Only Malagasy candidates can use this approval action"},403);
  const examKind=String(row.program||"").trim().toLowerCase().replace(/\s+exam(?:ination)?$/i,"");
  const passMark=["expert","english proficiency"].includes(examKind)?60:90;
  if(String(row.status||"").toUpperCase()!=="PASSED"||Number(row.percentage)<passMark)return json({error:"Only verified PASSED results meeting the examination pass mark qualify"},409);
  if(/^GETI-CERT\d+$/i.test(clean(row.certificate_id,80))){queueDocumentEmail(candidateId);return json({success:true,already_issued:true,certificate_id:row.certificate_id});}
  const subjects=Array.isArray(row.subjects)?row.subjects:[];
  const totals=subjects.reduce((a:any,x:any)=>{const score=Number(x?.score),total=Number(x?.totalQuestions??x?.total??x?.questions??15);if(Number.isFinite(score)&&Number.isFinite(total)&&total>0){a.score+=score;a.questions+=total;}return a;},{score:0,questions:0});
  const payload={action:"issue_passed_certificate",token:shared,candidate_id:candidateId,name:clean(row.name,160),email:clean(row.email,254).toLowerCase(),nationality:clean(row.nationality||row.country,100),country:clean(row.country,100),phone:clean(row.phone,60),institution:clean(row.institution,180),program:clean(row.program,240),percentage:Number(row.percentage),totalScore:totals.score,totalQuestions:totals.questions,status:"PASSED",subjects,exam_hours:clean(row.exam_hours,80),passed_at:row.created_at?new Date(row.created_at).toISOString():new Date().toISOString()};
  if(!payload.name||!payload.email||!payload.nationality||!payload.program)return json({error:"Candidate details incomplete"},409);
  const sheetUrl="https://script.google.com/macros/s/AKfycbzQ_YczGnSdh4GJZ73XTt8LfrUtdjJFAlUZGUx3Chhlk-0Es3rskQkun5LgrZYhkKRF/exec";
  const response=await fetch(sheetUrl,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload),redirect:"follow"});
  const raw=await response.text();let result:any;try{result=JSON.parse(raw)}catch{return json({error:"Google Sheets returned non-JSON response"},502)}
  if(!response.ok||result?.success!==true||result?.synced!==true)return json({error:clean(result?.message||result?.error||"Google Sheets did not confirm issuance",300)},502);
  const ids:string[]=[];const scan=(x:any,d=0)=>{if(d>5||x==null)return;if(typeof x==="string"){const z=x.trim().toUpperCase();if(/^GETI-CERT\d+$/.test(z))ids.push(z);return}if(Array.isArray(x)){x.forEach(y=>scan(y,d+1));return}if(typeof x==="object")for(const [k,y] of Object.entries(x))if(/^(certificate_?id|certificateId|certificateID|cert_?id|id)$/i.test(k)||/^(data|result|record|certificate)$/i.test(k))scan(y,d+1)};
  scan(result);const unique=[...new Set(ids)];if(unique.length!==1)return json({error:"Google Sheets did not return one valid Certificate ID"},502);
  const certificateId=unique[0];
  const {data:saved,error:saveError}=await sb.from("exam_results").update({certificate_id:certificateId}).eq("candidate_id",candidateId).eq("status","PASSED").select("candidate_id,certificate_id").maybeSingle();
  if(saveError||!saved||String(saved.certificate_id).toUpperCase()!==certificateId)return json({error:"Sheet issued certificate but Supabase could not save its ID; retry is safe"},500);
  queueDocumentEmail(candidateId);
  return json({success:true,approved:true,certificate_id:certificateId,google_sheets_synced:true});
 }catch(e){return json({error:e instanceof Error?e.message:"Approval failed"},500)}
});