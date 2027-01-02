import {createClient} from "https://esm.sh/@supabase/supabase-js@2.112.4";
const db=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,{auth:{persistSession:false,autoRefreshToken:false}});
const sender={name:"Global English Teaching Institute (GETI)",email:"certificate@getienglish.com"};
const tab="exam_email_notifications",prefix="CERTIFICATE_APPLICATION_RECEIVED:";
const esc=(value:unknown)=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]||c));
const respond=(data:unknown,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store"}});
const hasId=(r:any)=>/^GETI-CERT\d{5,12}$/i.test(String(r?.certificate_id||"").trim());
const typeOf=(a:any)=>prefix+a.id+":"+Date.parse(a.submitted_at);
async function authorized(req:Request){
 const secret=Deno.env.get("GOOGLE_SHEETS_SHARED_SECRET")||"";
 const internal=req.headers.get("x-geti-internal")||"";
 if(secret.length>=16&&internal===secret)return true;
 const token=req.headers.get("x-geti-job-key")||"";
 if(token.length<32)return false;
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(token)))).map(x=>x.toString(16).padStart(2,"0")).join("");
 const {data,error}=await db.from("geti_daily_dispatch_auth").select("secret_sha256").eq("id",1).single();
 return !error&&data?.secret_sha256===digest;
}
function buildMessage(r:any){
 const name=String(r.name||"GETI Student"),program=String(r.program||"GETI Examination"),candidate=String(r.candidate_id);
 const subject="GETI | Certificate Application Under Verification";
 const htmlContent='<!DOCTYPE html><html lang="en"><body style="margin:0;background:#eef3f9;font:15px Arial,sans-serif;color:#24384e"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#eef3f9"><tr><td align="center" style="padding:24px 10px"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:640px;background:#fff;border:1px solid #d9e2ed;border-radius:14px;overflow:hidden"><tr><td style="background:#102c4d;color:#fff;padding:27px 24px;border-bottom:4px solid #d8b565"><div style="font-size:12px;letter-spacing:.06em;font-weight:bold;color:#e7edf6">GLOBAL ENGLISH TEACHING INSTITUTE</div><div style="font-size:13px;margin-top:5px;color:#d3e2f1">Certification Department</div><div style="margin:20px 0 12px"><span style="background:#e4f6eb;border-radius:24px;padding:6px 12px;color:#1b653e;font-size:12px;font-weight:bold">APPLICATION SUCCESSFULLY RECEIVED</span></div><h1 style="font-size:26px;line-height:1.2;margin:0;color:#fff">Certificate Application Under Verification</h1><p style="font-size:15px;color:#e1eaf5;line-height:1.5;margin:12px 0 0">Congratulations on successfully passing your GETI examination.</p></td></tr><tr><td style="padding:24px;line-height:1.7"><p>Dear <strong>'+esc(name)+'</strong>,</p><p>Thank you for completing and submitting your official certificate application. Your request has been successfully received and is now being processed by the GETI Certification Department.</p><p>As part of our commitment to academic integrity, professional standards and the authenticity of GETI qualifications, the information submitted with your application and your examination result will undergo verification. This process helps ensure that your official documents are accurate, complete and issued in accordance with GETI certification requirements.</p><table role="presentation" width="100%" style="background:#f5f8fc;border:1px solid #dde6ed;border-radius:8px" cellpadding="10" cellspacing="0"><tr><td style="font-size:13px;color:#52647b">Examination</td><td style="font-weight:bold;color:#102c4d">'+esc(program)+'</td></tr><tr><td style="font-size:13px;color:#52647b">Candidate ID</td><td style="font-weight:bold;color:#102c4d">'+esc(candidate)+'</td></tr></table><h2 style="font-size:18px;color:#102c4d;margin:24px 0 10px">What happens next?</h2><ol style="padding-left:22px;line-height:1.6"><li style="margin:0 0 10px"><strong>Application received</strong><br>Your certificate request has been successfully recorded.</li><li style="margin:0 0 10px"><strong>Verification in progress</strong><br>GETI will review your examination result and the information provided, including any approval required for issuance.</li><li><strong>Official document release</strong><br>When the three-hour minimum waiting period has elapsed and all requirements are satisfied, your official documents will be made available in My Result.</li></ol><table role="presentation" width="100%" cellpadding="16" cellspacing="0" style="margin:24px 0;background:#fff9eb;border:1px solid #e2ca8a;border-radius:10px;color:#563f13"><tr><td><strong style="font-size:13px">ESTIMATED RELEASE PERIOD</strong><div style="font-size:26px;font-weight:bold;margin:5px 0">3 hours minimum</div><p style="margin:8px 0 0;line-height:1.55">Official documents cannot be issued before this waiting period ends. If additional verification or administrative approval is required, issuance may take longer.</p></td></tr></table><p>You do not need to remain connected during verification. You may return to <strong>My Result</strong> to check your application status. No further action is required unless GETI requests additional information or a correction.</p><p style="text-align:center;margin:28px 0"><a href="https://getienglish.com/" style="display:inline-block;background:#102c4d;color:#fff;padding:13px 22px;border-radius:8px;font-weight:bold;text-decoration:none">CHECK CERTIFICATE STATUS</a></p><p>Thank you for your patience and for choosing the Global English Teaching Institute as part of your professional development journey.</p><p style="border-top:1px solid #d9e2ed;padding-top:16px">Kind regards,<br><strong>GETI Certification Department</strong><br>Global English Teaching Institute<br><a href="mailto:certificate@getienglish.com" style="color:#102c4d">certificate@getienglish.com</a></p></td></tr><tr><td style="padding:15px 24px;background:#e7edf5;color:#526780;font-size:12px;line-height:1.5">This is an automated confirmation of your certificate application, not a certificate or confirmation of issuance.</td></tr></table></td></tr></table></body></html>';
 const textContent="Dear "+name+",\n\nCongratulations on passing your GETI examination. Your official certificate application has been successfully received and is now being processed by the GETI Certification Department.\n\nOur team will verify your examination result and application to ensure that your official documents meet GETI certification requirements.\n\nExamination: "+program+"\nCandidate ID: "+candidate+"\n\nWhat happens next?\n1. Application received.\n2. Verification in progress, including any required approval.\n3. Official document release after a minimum of 3 hours following submission, provided that all requirements are satisfied. Additional verification or approval may take longer.\n\nYou may leave the website and return to My Result later at https://getienglish.com/. No further action is required unless GETI requests additional information or corrections.\n\nThank you for your patience.\n\nKind regards,\nGETI Certification Department\nGlobal English Teaching Institute\ncertificate@getienglish.com";
 return {subject,htmlContent,textContent};
}
async function deliver(row:any){
 // Re-read canonical data; queued information alone is never authority for delivery.
 const {data:r,error:re}=await db.from("exam_results").select("id,user_id,candidate_id,name,email,program,status,certificate_id").eq("candidate_id",row.candidate_id).eq("status","PASSED").maybeSingle();
 if(re)throw re;
 const {data:a,error:ae}=r?.user_id?await db.from("geti_certificate_applications").select("id,status,submitted_at").eq("exam_result_id",r.id).eq("user_id",r.user_id).maybeSingle():{data:null,error:null};
 if(ae)throw ae;
 const valid=r?.email&&r?.name&&a&&["SUBMITTED","APPROVED"].includes(a.status)&&!hasId(r)&&typeOf(a)===row.notification_type;
 const stamp=new Date().toISOString();
 const claim=await db.from(tab).update({status:valid?"SENDING":"CANCELLED",attempts:Number(row.attempts)+1,updated_at:stamp,error:valid?"Provider outcome not yet confirmed":"Application no longer awaiting issuance",provider:valid?"brevo":null}).eq("id",row.id).eq("status","PENDING").eq("attempts",row.attempts).eq("updated_at",row.updated_at).is("sent_at",null).select("id,attempts").maybeSingle();
 if(claim.error)throw claim.error;
 if(!claim.data||!valid)return "SKIPPED";
 const finish=async(status:string,error:string|null,sent_at:string|null=null,message_id:string|null=null)=>{
  const {error:e}=await db.from(tab).update({status,error,sent_at,updated_at:new Date().toISOString(),...(status==="SENT"?{provider_message_id:message_id,delivery_status:message_id?"ACCEPTED":"ACCEPTED_UNTRACKED",delivery_checked_at:null}:{})}).eq("id",row.id).eq("status","SENDING").eq("attempts",claim.data.attempts).is("sent_at",null);
  if(e)throw e;
 };
 try{
  const apiKey=Deno.env.get("BREVO_API_KEY")||Deno.env.get("SENDINBLUE_API_KEY");
  if(!apiKey){await finish("PENDING","Mail provider unavailable");return "RETRY";}
  const message=buildMessage(r);
  const response=await fetch("https://api.brevo.com/v3/smtp/email",{method:"POST",headers:{"api-key":apiKey,"Content-Type":"application/json","Accept":"application/json"},body:JSON.stringify({sender,to:[{email:r.email,name:r.name}],replyTo:sender,headers:{idempotencyKey:row.id},...message}),signal:AbortSignal.timeout(20000)});
  if(response.ok){const receipt=await response.json().catch(()=>null);const message_id=typeof receipt?.messageId==="string"&&receipt.messageId.trim()?receipt.messageId.trim().slice(0,500):null;await finish("SENT",null,new Date().toISOString(),message_id);return "SENT";}
  if(response.status===429){await finish("PENDING","Provider rate limited");return "RETRY";}
  if(response.status>=400&&response.status<500){await finish("FAILED","Provider HTTP "+response.status);return "FAILED";}
  // Do not retry an ambiguous provider outcome automatically.
  await finish("SENDING","Provider outcome unconfirmed; HTTP "+response.status);return "REVIEW";
 }catch{console.warn("GETI application confirmation outcome needs review");return "REVIEW";}
}
Deno.serve(async(req:Request)=>{
 if(req.method!=="POST")return respond({error:"Method not allowed"},405);
 if(!await authorized(req))return respond({error:"Forbidden"},403);
 let body:any;try{body=await req.json();}catch{return respond({error:"Invalid request"},400);}
 const candidate=typeof body?.candidate_id==="string"?body.candidate_id.trim().slice(0,120):"";
 try{
  let query=db.from(tab).select("id,candidate_id,notification_type,attempts,updated_at").like("notification_type",prefix+"%").eq("status","PENDING").is("sent_at",null).lt("attempts",8).or("attempts.eq.0,updated_at.lte."+new Date(Date.now()-60000).toISOString()).order("updated_at",{ascending:true}).limit(8);
  if(candidate)query=query.eq("candidate_id",candidate);
  const {data:rows,error}=await query;if(error)throw error;
  const outcomes=await Promise.allSettled((rows||[]).map(deliver));
  return respond({success:true,attempted:outcomes.length,sent:outcomes.filter(o=>o.status==="fulfilled"&&o.value==="SENT").length,retry_or_review:outcomes.filter(o=>o.status==="rejected"||o.value==="RETRY"||o.value==="REVIEW").length});
 }catch{console.warn("GETI application confirmation queue unavailable");return respond({error:"Queue unavailable"},503);}
});