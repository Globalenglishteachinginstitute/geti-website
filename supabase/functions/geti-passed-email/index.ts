import {createClient} from "https://esm.sh/@supabase/supabase-js@2.112.4";
import {needsMalagasyNotice,malagasyNotice} from "./malagasy-payment-notice.ts";
const db=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const ADMIN="admin@getienglish.com";
const FROM="certificate@getienglish.com";
const FROM_NAME="Global English Teaching Institute (GETI)";
const MAX=6;
const html=(v:unknown)=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]||c));
function addressOk(x:string){return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x);}
function duplicate(detail:string){try{const d=JSON.parse(detail);return d.code==="duplicate_parameter"&&/idempotenc/i.test(String(d.message||""));}catch{return false;}}
async function deliver(exam:any,admin:boolean,id:string){
 const name=String(exam.name||"GETI Student"),program=String(exam.program||"GETI examination"),score=String(Math.round(Number(exam.percentage)))+"%";
 const certificate=String(exam.certificate_id||"Pending issuance");
 const subject=admin?"GETI — Student passed: "+program:"GETI Examination Result — PASSED — "+program;
 const lines=admin?[
 ["Student",name],["Email",String(exam.email)],["Examination",program],["Final score",score],["Result","PASSED"],["Candidate ID",String(exam.candidate_id)],["Certificate ID",certificate]
 ]:[["Examination",program],["Final score",score],["Result","PASSED"],["Candidate ID",String(exam.candidate_id)],["Certificate ID",certificate]];
 const paymentNotice=!admin&&await needsMalagasyNotice(db,{candidateId:exam.candidate_id,email:exam.email,nationality:exam.nationality,country:exam.country,certificateId:exam.certificate_id})?malagasyNotice():null;
 const body=(admin?"<h2>GETI — New PASSED examination</h2><p>A student has passed an official GETI examination.</p>":"<h2>Congratulations!</h2><p>Dear "+html(name)+", you have successfully passed your GETI examination.</p>")+
 "<table>"+lines.map(([k,v])=>"<tr><th align='left'>"+html(k)+"</th><td>"+html(v)+"</td></tr>").join("")+"</table>"+(paymentNotice?paymentNotice.html:"")+
 (admin?"<p>Review the saved result in GETI Administration.</p>":"<p>Your result is available in My Result. If you have not yet received a Certificate ID, complete Take My Certificate. The GETI team will review your application; your official documents will be available no earlier than 3 hours after submission, provided you meet the requirements. For certificate assistance, contact certificate@getienglish.com.</p><p>Best regards,<br>GETI Administration Team</p>");
 const text=(admin?"GETI — New PASSED examination":"Dear "+name+", congratulations! You passed your GETI examination.")+"\n"+lines.map(([k,v])=>k+": "+v).join("\n")+(admin?"":"\nIf you do not yet have a Certificate ID, complete Take My Certificate. The GETI team will review your application. Official documents are released after at least 3 hours if all requirements are met.")+(paymentNotice?"\n\n"+paymentNotice.text:"");
 const res=await fetch("https://api.brevo.com/v3/smtp/email",{method:"POST",signal:AbortSignal.timeout(10000),headers:{"api-key":Deno.env.get("BREVO_API_KEY")||Deno.env.get("SENDINBLUE_API_KEY")||"","Content-Type":"application/json","Accept":"application/json"},body:JSON.stringify({
  headers:{idempotencyKey:id},sender:{name:FROM_NAME,email:FROM},to:[{email:admin?ADMIN:String(exam.email),name:admin?"GETI Administration":name}],subject,htmlContent:body,textContent:text,...(paymentNotice?{attachment:paymentNotice.attachment}:{})
 })});
 if(!res.ok){const detail=(await res.text()).slice(0,500);if(duplicate(detail))return {sent:true};return {sent:false,error:"Brevo "+res.status};}
 const receipt=await res.json().catch(()=>null);
 const message_id=typeof receipt?.messageId==="string"&&receipt.messageId.trim()?receipt.messageId.trim().slice(0,500):null;
 return {sent:true,message_id};
}
// Use the existing exam notification ledger. Student's original official-exam
// sender remains responsible for immediate notification; this worker is its delayed fallback.
async function tracked(exam:any,admin:boolean,queuedAt:string):Promise<any>{
 const type=admin?"EXAM_PASSED_ADMIN":"EXAM_PASSED";
 const email=admin?ADMIN:String(exam.email||"").trim();
 if(!addressOk(email))return {sent:false,error:"Invalid recipient email"};
 const {data:old,error:readError}=await db.from("exam_email_notifications").select("id,status,sent_at,attempts,updated_at").eq("candidate_id",exam.candidate_id).eq("notification_type",type).maybeSingle();
 if(readError)return {sent:false,pending:true};
 if(old?.sent_at||old?.status==="SENT")return {sent:true,already_sent:true};
 const age=Date.now()-Date.parse(queuedAt);
 // Give the original student-delivery path time to finish before attempting a fallback.
 if(!admin&&(!Number.isFinite(age)||age<180000))return {sent:false,pending:true};
 if(!admin&&old?.status==="PENDING"&&Date.now()-Date.parse(old.updated_at||queuedAt)<600000)return {sent:false,pending:true};
 if(Number(old?.attempts||0)>=MAX)return {sent:false,error:"Retry limit reached"};
 let claim:any;
 const now=new Date().toISOString();
 if(!old){
  const {data,error}=await db.from("exam_email_notifications").insert({
   candidate_id:exam.candidate_id,email,recipient_name:admin?"GETI Administration":exam.name||null,
   program:exam.program,percentage:Math.round(Number(exam.percentage)),notification_type:type,
   sender_email:FROM,subject:admin?"GETI — Student passed: "+exam.program:"GETI Examination Result — PASSED — "+exam.program,
   status:"SENDING",attempts:1,updated_at:now
  }).select("id,attempts").maybeSingle();
  if(error||!data)return {sent:false,pending:true};claim=data;
 }else{
  if(old.status==="SENDING"){
   const elapsed=Date.now()-Date.parse(String(old.updated_at||""));
   if(!Number.isFinite(elapsed)||elapsed<180000)return {sent:false,pending:true};
   if(elapsed>14*60*1000)return {sent:false,error:"Unconfirmed delivery needs review"};
  }else if(!["FAILED","PENDING"].includes(old.status))return {sent:false,error:"Notification needs review"};
  const {data,error}=await db.from("exam_email_notifications").update({status:"SENDING",attempts:Number(old.attempts||0)+1,error:null,updated_at:now})
    .eq("id",old.id).eq("status",old.status).eq("attempts",old.attempts).is("sent_at",null).select("id,attempts").maybeSingle();
  if(error||!data)return {sent:false,pending:true};claim=data;
 }
 let outcome:any;
 try{outcome=await deliver(exam,admin,claim.id);}catch{return {sent:false,pending:true};}
 const {error:saveError}=await db.from("exam_email_notifications").update({
  status:outcome.sent?"SENT":"FAILED",provider:"brevo",error:outcome.error||null,sent_at:outcome.sent?new Date().toISOString():null,updated_at:new Date().toISOString(),
  ...(outcome.sent?{provider_message_id:outcome.message_id||null,delivery_status:outcome.message_id?"ACCEPTED":"ACCEPTED_UNTRACKED",delivery_checked_at:null}:{} )
 }).eq("id",claim.id).eq("status","SENDING").eq("attempts",claim.attempts);
 if(saveError)return {sent:false,pending:true};
 return outcome;
}
Deno.serve(async req=>{
 if(req.method!=="POST")return new Response("Method not allowed",{status:405});
 const token=req.headers.get("x-geti-job-key")||"";
 if(token.length<32)return new Response("Forbidden",{status:403});
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(token)))).map(x=>x.toString(16).padStart(2,"0")).join("");
 const {data:auth,error:authError}=await db.from("geti_daily_dispatch_auth").select("secret_sha256").eq("id",1).single();
 if(authError||!auth||auth.secret_sha256!==digest)return new Response("Forbidden",{status:403});
 if(!(Deno.env.get("BREVO_API_KEY")||Deno.env.get("SENDINBLUE_API_KEY")))return Response.json({error:"Email provider not configured"},{status:503});
 const {data:items,error}=await db.from("geti_exam_result_mail_queue").select("result_id,candidate_id,attempts,created_at").in("state",["PENDING","ERROR"]).lt("attempts",MAX).order("created_at").limit(4);
 if(error)return Response.json({error:"Queue unavailable"},{status:503});
 let sent=0,failed=0,pending=0,skipped=0;
 for(const item of items||[]){
  const {data:e,error:examError}=await db.from("exam_results").select("candidate_id,name,email,program,status,percentage,certificate_id,nationality,country").eq("id",item.result_id).maybeSingle();
  if(examError){pending++;continue;}
  if(!e||e.status!=="PASSED"||!e.email||!Number.isFinite(Number(e.percentage))){
   await db.from("geti_exam_result_mail_queue").update({state:"ERROR",attempts:MAX,last_attempt:new Date().toISOString(),error_summary:"No current PASSED result"}).eq("result_id",item.result_id).neq("state","SENT");
   skipped++;continue;
  }
  // Separate mail for each recipient. One failure never rolls back the other success.
  const [student,admin]=await Promise.allSettled([tracked(e,false,item.created_at),tracked(e,true,item.created_at)]);
  const s=student.status==="fulfilled"?student.value:{sent:false,pending:true};
  const a=admin.status==="fulfilled"?admin.value:{sent:false,pending:true};
  if(s.sent&&a.sent){
   await db.from("geti_exam_result_mail_queue").update({state:"SENT",sent_at:new Date().toISOString(),last_attempt:new Date().toISOString(),error_summary:null}).eq("result_id",item.result_id).neq("state","SENT");
   sent++;
  }else if(s.pending||a.pending){pending++;}
  else{
   await db.from("geti_exam_result_mail_queue").update({state:"ERROR",attempts:Number(item.attempts||0)+1,last_attempt:new Date().toISOString(),error_summary:"One or both recipient notifications not yet confirmed"}).eq("result_id",item.result_id).eq("attempts",item.attempts).neq("state","SENT");
   failed++;
  }
 }
 return Response.json({processed:(items||[]).length,sent,failed,pending,skipped});
});