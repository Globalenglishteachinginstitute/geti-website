import {createClient} from "https://esm.sh/@supabase/supabase-js@2.112.4";
const db=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,{auth:{persistSession:false,autoRefreshToken:false}});
const sender={name:"Global English Teaching Institute (GETI)",email:"certificate@getienglish.com"};
const esc=(value:unknown)=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]||c));
const respond=(data:unknown,status=200)=>Response.json(data,{status});
function buildMessage(name:string,programs:string[]){
 const list=programs.map(p=>"<li style='margin:6px 0'>"+esc(p)+"</li>").join("");
 const subject="GETI | Complete your certificate application";
 const htmlContent=`<!DOCTYPE html><html><body style="margin:0;background:#edf2f8;font-family:Arial,sans-serif;color:#17334f"><table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" style="padding:24px 10px"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background:#fff;border-radius:12px;overflow:hidden"><tr><td style="background:#0b3e78;color:#fff;padding:24px"><div style="font-size:13px;font-weight:bold">GLOBAL ENGLISH TEACHING INSTITUTE</div><h1 style="font-size:24px;margin:10px 0 0;color:#fff">Your certificate application</h1></td></tr><tr><td style="padding:24px;line-height:1.65"><p>Dear ${esc(name)},</p><p>Congratulations on passing your GETI examination. Our records show that your <strong>Take My Certificate</strong> form has not yet been submitted for:</p><ul style="background:#eff6fd;padding:12px 12px 12px 32px;border-radius:8px">${list}</ul><p>Sign in to your GETI student account, open <strong>My Results</strong>, select the examination and complete <strong>Take My Certificate</strong>.</p><p style="margin:24px 0"><a href="https://getienglish.com/" style="display:inline-block;background:#0b3e78;color:white;text-decoration:none;font-weight:bold;padding:13px 22px;border-radius:8px">Open GETI Student Area</a></p><p>Once your application is submitted, reminders for that examination will stop. Certificate issuance remains subject to GETI requirements.</p><p>Kind regards,<br><strong>GETI Certification Team</strong><br><a href="mailto:certificate@getienglish.com">certificate@getienglish.com</a></p></td></tr><tr><td style="background:#e8eff7;padding:14px 24px;font-size:12px;color:#526780">This is an automated reminder concerning your examination result.</td></tr></table></td></tr></table></body></html>`;
 const textContent="Dear "+name+",\n\nCongratulations on passing your GETI examination. Please complete your Take My Certificate form for:\n"+programs.map(p=>"- "+p).join("\n")+"\n\nSign in at https://getienglish.com/, open My Results, choose the examination and complete Take My Certificate. Reminders for that examination will stop after submission. Certificate issuance remains subject to GETI requirements.\n\nGETI Certification Team\ncertificate@getienglish.com";
 return {subject,htmlContent,textContent};
}
Deno.serve(async(req)=>{
 if(req.method!=="POST")return respond({error:"Method not allowed"},405);
 const token=req.headers.get("x-geti-job-key")||"";
 if(token.length<32)return respond({error:"Forbidden"},403);
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(token)))).map(x=>x.toString(16).padStart(2,"0")).join("");
 const {data:auth,error:authError}=await db.from("geti_daily_dispatch_auth").select("secret_sha256").eq("id",1).single();
 if(authError||auth?.secret_sha256!==digest)return respond({error:"Forbidden"},403);
 const apiKey=Deno.env.get("BREVO_API_KEY")||Deno.env.get("SENDINBLUE_API_KEY");
 if(!apiKey)return respond({error:"Email provider not configured"},503);
 const {data:claims,error}=await db.rpc("geti_claim_certificate_reminders",{p_limit:5});
 if(error)return respond({error:"Reminder claim unavailable"},503);
 let sent=0,skipped=0,failed=0,logErrors=0;
 for(const c of claims||[]){
  let state="FAILED",errorCode:string|null=null;
  try{
   // Recheck live results immediately before any provider call. Closed applications and existing IDs disappear from this view.
   const {data:rows,error:readError}=await db.from("geti_pending_certificate_reminders").select("recipient_name,program").eq("recipient_email",c.recipient_email).order("passed_at").limit(100);
   if(readError){errorCode="ELIGIBILITY_READ_FAILED";}
   else if(!rows?.length){state="SKIPPED";skipped++;}
   else{
    const name=String(rows[0].recipient_name||"GETI Student");
    const programs=[...new Set(rows.map((r:{program:string})=>String(r.program)))];
    const message=buildMessage(name,programs);
    const response=await fetch("https://api.brevo.com/v3/smtp/email",{method:"POST",signal:AbortSignal.timeout(10000),headers:{"api-key":apiKey,"Content-Type":"application/json","Accept":"application/json"},body:JSON.stringify({sender,to:[{email:c.recipient_email,name}],replyTo:sender,headers:{idempotencyKey:c.attempt_id},...message})});
    if(response.ok){state="SENT";sent++;}
    else{
     let duplicate=false;
     try{const detail=await response.json();duplicate=detail.code==="duplicate_parameter"&&/idempotenc/i.test(String(detail.message||""));}catch{}
     if(duplicate){state="SENT";sent++;}else{errorCode="BREVO_"+response.status;}
    }
   }
  }catch{errorCode="DELIVERY_UNCERTAIN";}
  if(state==="FAILED")failed++;
  const update:Record<string,unknown>={state,error_code:errorCode};
  if(state==="SENT")update.last_sent_at=new Date().toISOString();
  const {error:saveError}=await db.from("geti_certificate_reminder_delivery").update(update).eq("recipient_email",c.recipient_email).eq("attempt_id",c.attempt_id);
  if(saveError)logErrors++;
 }
 return respond({processed:(claims||[]).length,sent,skipped,failed,logErrors});
});