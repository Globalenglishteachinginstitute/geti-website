import {createClient} from "https://esm.sh/@supabase/supabase-js@2.112.4";
const sb=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,{auth:{persistSession:false,autoRefreshToken:false}});
const table="exam_email_notifications";
const json=(x:unknown,status=200)=>new Response(JSON.stringify(x),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
const norm=(v:unknown)=>String(v??"").trim().toLowerCase();
const messageId=(v:unknown)=>String(v??"").trim().replace(/^<|>$/g,"");
async function authorized(req:Request){
 const token=req.headers.get("x-geti-job-key")||"";if(!token)return false;
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(token)))).map(x=>x.toString(16).padStart(2,"0")).join("");
 const {data,error}=await sb.from("geti_daily_dispatch_auth").select("secret_sha256").eq("id",1).single();
 return !error&&data?.secret_sha256===digest;
}
function eventState(value:unknown){
 const e=norm(value).replace(/[^a-z]/g,"");
 if(e==="delivered")return "DELIVERED";
 if(e==="hardbounce"||e==="bounce")return "BOUNCED";
 if(e==="blocked"||e==="invalid"||e==="invalidemail")return "BLOCKED";
 if(e==="softbounce"||e==="deferred")return "DEFERRED";
 if(e==="request"||e==="sent"||e==="accepted")return "ACCEPTED";
 return null;
}
Deno.serve(async req=>{
 if(req.method!=="POST")return json({error:"Not allowed"},405);
 if(!await authorized(req))return json({error:"Unauthorized"},401);
 let body:any;try{body=await req.json()}catch{return json({error:"Invalid request"},400)}
 const apiKey=Deno.env.get("BREVO_API_KEY")||Deno.env.get("SENDINBLUE_API_KEY");if(!apiKey)return json({error:"Provider unavailable"},503);
 const base="https://api.brevo.com/v3/smtp/statistics/events";
 const headers={"api-key":apiKey,"Accept":"application/json"};
 if(body.action==="probe"){
   try{const r=await fetch(base+"?days=1&limit=1",{headers,signal:AbortSignal.timeout(8000)});return json({provider_http:r.status,available:r.ok},r.ok?200:503)}catch{return json({available:false},503)}
 }
 // Recover exact message identifiers from historical provider logs, without sending email.
 // Match recipient, subject, sent timestamp AND certificate ID in the original message.
 if(body.action==="backfill"){
  const {data:old,error}=await sb.from(table).select("id,candidate_id,email,sender_email,subject,sent_at").like("notification_type","CERTIFICATE_DOCUMENTS%").eq("status","SENT").is("provider_message_id",null).is("delivery_checked_at",null).not("sent_at","is",null).order("sent_at",{ascending:false}).limit(5);
  if(error)return json({error:"Legacy query failed"},503);
  let scanned=0,matched=0,delivered=0,unmatched=0,errors=0,attachmentsConfirmed=0;const http:Record<string,number>={};const note=(x:number)=>{http[x]=(http[x]||0)+1;};
  for(const n of old||[]){
   try{
    const {data:r,error:re}=await sb.from("exam_results").select("certificate_id,program").eq("candidate_id",n.candidate_id).eq("status","PASSED").maybeSingle();
    if(re){errors++;continue;}
    if(!r?.certificate_id||!/^GETI-CERT[0-9]{5,12}$/i.test(r.certificate_id)){unmatched++;continue;}
    const at=Date.parse(n.sent_at),day=(x:number)=>new Date(x).toISOString().slice(0,10);
    const p=new URLSearchParams({email:n.email,startDate:day(at-86400000),endDate:day(Math.min(at+86400000,Date.now())),limit:"100"});
    const list=await fetch("https://api.brevo.com/v3/smtp/emails?"+p.toString(),{headers,signal:AbortSignal.timeout(6000)});
    note(list.status);if(!list.ok){errors++;if(list.status===429||list.status===401||list.status===403)break;continue;}
    const listing=await list.json();
    if(!Array.isArray(listing.transactionalEmails)){if(Number(listing.count)===0){listing.transactionalEmails=[];}else{errors++;continue;}}
    const candidates=listing.transactionalEmails.filter((e:any)=>norm(e.email)===norm(n.email)&&norm(e.subject)===norm(n.subject)&&Math.abs(Date.parse(e.date)-at)<120000&&typeof e.uuid==="string"&&messageId(e.messageId));
    const exact:any[]=[];
    for(const m of candidates.slice(0,4)){
     const detail=await fetch("https://api.brevo.com/v3/smtp/emails/"+encodeURIComponent(m.uuid),{headers,signal:AbortSignal.timeout(6000)});
     note(detail.status);if(!detail.ok)continue;const d=await detail.json();
     const ids=String(d.body||"").match(/GETI-CERT[0-9]{5,12}/gi)||[];
     if(norm(d.email)===norm(n.email)&&norm(d.subject)===norm(n.subject)&&ids.some((id:string)=>norm(id)===norm(r.certificate_id))){
      exact.push({m,d});
     }
    }
    const patch:Record<string,unknown>={delivery_checked_at:new Date().toISOString()};
    if(exact.length===1){
     const {m,d}=exact[0],events=Array.isArray(d.events)?d.events.filter((e:any)=>Number.isFinite(Date.parse(e.time))&&eventState(e.name)).sort((a:any,b:any)=>Date.parse(b.time)-Date.parse(a.time)):[];
     const latest=events.find((e:any)=>eventState(e.name)!=="ACCEPTED")||events[0];
     patch.provider_message_id=m.messageId;patch.delivery_status=latest?eventState(latest.name):"ACCEPTED";
     if(latest)patch.delivery_event_at=new Date(latest.time).toISOString();
     matched++;if(patch.delivery_status==="DELIVERED")delivered++;
     if(Number(d.attachmentCount)>=(/\b(?:TEFL|TESOL)\b/i.test(r.program)?4:3))attachmentsConfirmed++;
    }else{patch.delivery_status="ACCEPTED_UNTRACKED";unmatched++;}
    const {error:we}=await sb.from(table).update(patch).eq("id",n.id).is("provider_message_id",null).eq("status","SENT");
    if(we)errors++;else scanned++;
   }catch{errors++;}
  }
  return json({scanned,matched,delivered,unmatched,errors,attachmentsConfirmed,http},errors?503:200);
 }
 const now=Date.now(),cutoff=new Date(now-15*60000).toISOString();
 const {data:rows,error}=await sb.from(table).select("id,email,sender_email,status,updated_at,provider_message_id,delivery_status,sent_at").like("notification_type","CERTIFICATE_DOCUMENTS%").in("status",["SENT","SENDING"]).in("delivery_status",["ACCEPTED","UNCONFIRMED","DEFERRED"]).gte("created_at",new Date(now-14*86400000).toISOString()).lt("updated_at",new Date(now-2*60000).toISOString()).or("delivery_checked_at.is.null,delivery_checked_at.lt."+cutoff).order("delivery_checked_at",{ascending:true,nullsFirst:true}).limit(3);
 if(error)return json({error:"Tracking query failed"},503);
 let checked=0,confirmed=0,errors=0,unmatched=0,fallbacks=0,networkErrors=0;
 const http:Record<string,number>={};
 let lastRequest=0;
 // Respect the provider's per-second and per-minute lookup limits.
 async function lookup(url:string,kind:string){
   const pause=Math.max(0,550-(Date.now()-lastRequest));
   if(pause)await new Promise(resolve=>setTimeout(resolve,pause));
   lastRequest=Date.now();
   try{
     const r=await fetch(url,{headers,signal:AbortSignal.timeout(4000)});
     const key=kind+":"+r.status;http[key]=(http[key]||0)+1;
     if(!r.ok)return {ok:false,status:r.status,data:null};
     const data=await r.json();
     if(!data||typeof data!=="object"||Array.isArray(data))return {ok:false,status:r.status,data:null};
     return {ok:true,status:r.status,data};
   }catch{networkErrors++;return {ok:false,status:0,data:null};}
 }
 // Exact ID + recipient lookup is the alternate documented provider API.
 // No email is sent; no uncertain historical result is marked as delivered.
 async function exactDetail(row:any){
   if(!row.provider_message_id)return {ok:false,status:0,event:null};
   const q=new URLSearchParams({messageId:row.provider_message_id,limit:"20"});
   const list=await lookup("https://api.brevo.com/v3/smtp/emails?"+q.toString(),"list");
   if(!list.ok)return {ok:false,status:list.status,event:null};
   const emails=list.data.transactionalEmails;
   if(!Array.isArray(emails)&&Number(list.data.count)!==0)return {ok:false,status:list.status,event:null};
   const matches=(emails||[]).filter((e:any)=>norm(e.email)===norm(row.email)&&messageId(e.messageId)===messageId(row.provider_message_id)&&typeof e.uuid==="string"&&e.uuid);
   if(matches.length!==1)return {ok:true,status:list.status,event:null};
   const m=matches[0];
   const detail=await lookup("https://api.brevo.com/v3/smtp/emails/"+encodeURIComponent(m.uuid),"detail");
   if(!detail.ok)return {ok:false,status:detail.status,event:null};
   const d=detail.data;
   if(norm(d.email)!==norm(row.email)||norm(d.subject)!==norm(m.subject))return {ok:true,status:detail.status,event:null};
   const events=(Array.isArray(d.events)?d.events:[]).filter((e:any)=>eventState(e.name)&&Number.isFinite(Date.parse(e.time))).sort((a:any,b:any)=>Date.parse(b.time)-Date.parse(a.time));
   const latest=events.find((e:any)=>eventState(e.name)!=="ACCEPTED")||events[0];
   return {ok:true,status:detail.status,event:latest?{state:eventState(latest.name),date:latest.time,messageId:m.messageId}:null};
 }
 for(const row of rows||[]){
   if(Date.now()-now>33000)break;
   const tag="geti-certificate-"+row.id,params=new URLSearchParams({days:"14",limit:"100",email:row.email});
   if(row.provider_message_id)params.set("messageId",row.provider_message_id);
   else params.set("tags",JSON.stringify([tag]));
   try{
     const eventReport=await lookup(base+"?"+params.toString(),"events");
     let available=eventReport.ok,matchedEvent:any=null,firstDate:string|null=null;
     // Brevo's events field is optional. An empty object is a valid empty report.
     if(eventReport.ok){
       const events=eventReport.data.events;
       if(events!=null&&!Array.isArray(events)){available=false;}
       else{
         const matched=(events||[]).filter((x:any)=>norm(x.email)===norm(row.email)&&(!x.from||norm(x.from)===norm(row.sender_email))&&(
           row.provider_message_id?messageId(x.messageId)===messageId(row.provider_message_id):x.tag===tag||(Array.isArray(x.tags)&&x.tags.includes(tag))
         )&&messageId(x.messageId)&&Number.isFinite(Date.parse(x.date))&&eventState(x.event));
         const distinct=new Set(matched.map((x:any)=>messageId(x.messageId)));
         if(distinct.size===1){
           const sorted=matched.sort((a:any,b:any)=>Date.parse(b.date)-Date.parse(a.date));
           const latest=sorted.find((x:any)=>eventState(x.event)!=="ACCEPTED")||sorted[0];
           matchedEvent={state:eventState(latest.event),date:latest.date,messageId:latest.messageId};
           firstDate=sorted[sorted.length-1].date;
         }
       }
     }
     // A message-specific statistics failure or an inconclusive report is
     // checked against the transactional message's own event history.
     if(row.provider_message_id&&(!matchedEvent||matchedEvent.state==="ACCEPTED")){
       if(eventReport.status!==429){
         fallbacks++;
         const detail=await exactDetail(row);
         available=available||detail.ok;
         if(detail.event&&(!matchedEvent||Date.parse(detail.event.date)>=Date.parse(matchedEvent.date)||matchedEvent.state==="ACCEPTED"&&detail.event.state!=="ACCEPTED"))matchedEvent=detail.event;
         if(!available&&(detail.status===429||detail.status===401||detail.status===403)){errors++;break;}
       }
     }
     if(!available){errors++;if([401,403,429].includes(eventReport.status))break;continue;}
     const patch:Record<string,unknown>={delivery_checked_at:new Date().toISOString()};
     if(matchedEvent){
       patch.delivery_status=matchedEvent.state;patch.delivery_event_at=new Date(matchedEvent.date).toISOString();
       if(!row.provider_message_id)patch.provider_message_id=matchedEvent.messageId;
       if(row.status==="SENDING"){patch.status="SENT";patch.sent_at=new Date(firstDate||matchedEvent.date).toISOString();patch.error=null;}
       confirmed++;
     }else{unmatched++;}
     const {error:writeError}=await sb.from(table).update(patch).eq("id",row.id).eq("status",row.status).eq("updated_at",row.updated_at);
     if(writeError)errors++;else checked++;
   }catch{errors++;}
 }
 return json({checked,confirmed,unmatched,errors,fallbacks,networkErrors,http},errors?503:200);
});