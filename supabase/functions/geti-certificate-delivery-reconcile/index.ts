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
 if(e==="delivered"||e==="opened"||e==="click"||e==="clicked"||e==="uniqueopened")return "DELIVERED";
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
 const now=Date.now(),cutoff=new Date(now-15*60000).toISOString();
 const {data:rows,error}=await sb.from(table).select("id,email,sender_email,status,updated_at,provider_message_id,delivery_status,sent_at").like("notification_type","CERTIFICATE_DOCUMENTS%").in("status",["SENT","SENDING"]).in("delivery_status",["ACCEPTED","UNCONFIRMED","DEFERRED"]).gte("created_at",new Date(now-14*86400000).toISOString()).lt("updated_at",new Date(now-2*60000).toISOString()).or("delivery_checked_at.is.null,delivery_checked_at.lt."+cutoff).order("delivery_checked_at",{ascending:true,nullsFirst:true}).limit(6);
 if(error)return json({error:"Tracking query failed"},503);
 let checked=0,confirmed=0,errors=0;
 for(const row of rows||[]){
   const tag="geti-certificate-"+row.id,params=new URLSearchParams({days:"14",limit:"100",email:row.email});
   if(row.provider_message_id)params.set("messageId",row.provider_message_id);
   else params.set("tags",JSON.stringify([tag]));
   try{
     const response=await fetch(base+"?"+params.toString(),{headers,signal:AbortSignal.timeout(6000)});
     if(!response.ok){errors++;if(response.status===429||response.status===401||response.status===403)break;continue}
     const payload=await response.json();
     if(!Array.isArray(payload.events)){errors++;continue;}
     const matched=payload.events.filter((x:any)=>norm(x.email)===norm(row.email)&&(!x.from||norm(x.from)===norm(row.sender_email))&&(
       row.provider_message_id?messageId(x.messageId)===messageId(row.provider_message_id):x.tag===tag||(Array.isArray(x.tags)&&x.tags.includes(tag))
     )&&messageId(x.messageId)&&Number.isFinite(Date.parse(x.date))&&eventState(x.event));
     const distinct=new Set(matched.map((x:any)=>messageId(x.messageId)));
     const patch:Record<string,unknown>={delivery_checked_at:new Date().toISOString()};
     if(distinct.size===1){
       const sorted=matched.sort((a:any,b:any)=>Date.parse(b.date)-Date.parse(a.date));
       const latest=sorted.find((x:any)=>eventState(x.event)!=="ACCEPTED")||sorted[0];
       patch.delivery_status=eventState(latest.event);patch.delivery_event_at=new Date(latest.date).toISOString();
       if(!row.provider_message_id)patch.provider_message_id=latest.messageId;
       if(row.status==="SENDING"){patch.status="SENT";patch.sent_at=new Date(sorted[sorted.length-1].date).toISOString();patch.error=null;}
       confirmed++;
     }
     const {error:writeError}=await sb.from(table).update(patch).eq("id",row.id).eq("status",row.status).eq("updated_at",row.updated_at);
     if(writeError)errors++;else checked++;
   }catch{errors++;}
 }
 return json({checked,confirmed,errors},errors?503:200);
});