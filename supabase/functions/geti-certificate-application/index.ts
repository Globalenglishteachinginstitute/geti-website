import {createClient} from "https://esm.sh/@supabase/supabase-js@2.95.0";
const sb=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,{auth:{persistSession:false}});
const bucket="geti-certificate-share-proof", table="geti_certificate_applications";
const origins=new Set(["https://getienglish.com","https://www.getienglish.com"]);
const purposes=new Set(["Employment","Further Studies","Professional Development","Personal Use","Other"]);
const platforms=new Set(["Facebook","LinkedIn","Instagram","WhatsApp","TikTok","X","Other"]);
const clean=(v:unknown,n:number)=>String(v??"").trim().slice(0,n);
const hasCertificate=(r:any)=>/^GETI-CERT\d{5,12}$/i.test(clean(r?.certificate_id,80));
const resultFields="id,user_id,candidate_id,name,email,nationality,country,program,exam_hours,percentage,status,certificate_id,created_at";
function fileMime(b:Uint8Array){if(b.length>=8&&[137,80,78,71,13,10,26,10].every((v,i)=>b[i]===v))return "image/png";if(b.length>=3&&b[0]===255&&b[1]===216&&b[2]===255)return "image/jpeg";if(b.length>=12&&String.fromCharCode(...b.slice(0,4))==="RIFF"&&String.fromCharCode(...b.slice(8,12))==="WEBP")return "image/webp";return "";}
function publicApp(a:any){return a?{id:a.id,status:a.status,purpose:a.purpose,platform:a.platform,post_url:a.post_url,has_screenshot:!!a.screenshot_path,review_note:a.review_note,created_at:a.created_at,updated_at:a.updated_at,submitted_at:a.submitted_at||a.created_at,available_at:new Date(Date.parse(a.submitted_at||a.created_at)+10800000).toISOString()}:null;}

async function issueAfterApplication(result:any,token:string,application:any){
 if(hasCertificate(result)){queueDocumentEmail(result.candidate_id);return result;}
 if(!application||Date.now()<Math.max(Date.parse(application.submitted_at||application.created_at),Date.parse(result.created_at))+10800000)return result;
 const nation=clean(result.nationality||result.country,100).normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
 if(/^(malagasy|malgache|madagascar|madagasikara)$/.test(nation))return result;
 try{
  const url=Deno.env.get("SUPABASE_URL")!,key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const response=await fetch(url+"/functions/v1/geti-exam",{method:"POST",headers:{"Content-Type":"application/json","apikey":key,"Authorization":"Bearer "+token},body:JSON.stringify({action:"attach_certificate_id",candidate_id:result.candidate_id}),signal:AbortSignal.timeout(22000)});
  const data=await response.json();
  if(response.ok&&data.success===true&&hasCertificate(data))return {...result,certificate_id:data.certificate_id};
 }catch(error){console.warn("GETI certificate issuance pending after application",error instanceof Error?error.name:"unknown");}
 return result;
}
function queueDocumentEmail(candidateId:string){
 const secret=Deno.env.get("GOOGLE_SHEETS_SHARED_SECRET")||"",url=Deno.env.get("SUPABASE_URL")||"",key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||"";
 if(secret.length<16||!url||!key||!candidateId)return;
 const task=fetch(url+"/functions/v1/geti-certificate-documents-mail",{method:"POST",headers:{"Content-Type":"application/json","apikey":key,"Authorization":"Bearer "+key,"x-geti-internal":secret},body:JSON.stringify({candidate_id:candidateId})}).then(async r=>{await r.text();if(!r.ok)console.warn("GETI documents delivery not confirmed",r.status);}).catch(()=>console.warn("GETI documents delivery connection failed"));
 const runtime=(globalThis as any).EdgeRuntime;if(runtime?.waitUntil)runtime.waitUntil(task);
}

function queueApplicationReceipt(candidateId:string){
 const secret=Deno.env.get("GOOGLE_SHEETS_SHARED_SECRET")||"",url=Deno.env.get("SUPABASE_URL")||"",key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||"";
 if(secret.length<16||!url||!key||!candidateId)return;
 const task=fetch(url+"/functions/v1/geti-certificate-application-received",{method:"POST",headers:{"Content-Type":"application/json","apikey":key,"Authorization":"Bearer "+key,"x-geti-internal":secret},body:JSON.stringify({candidate_id:candidateId}),signal:AbortSignal.timeout(30000)}).then(async r=>{await r.text();if(!r.ok)console.warn("GETI receipt delivery pending",r.status);}).catch(()=>console.warn("GETI receipt will be retried by scheduler"));
 const runtime=(globalThis as any).EdgeRuntime;if(runtime?.waitUntil)runtime.waitUntil(task);
}

Deno.serve(async(req:Request)=>{
 const origin=req.headers.get("origin")||"";
 const headers={"Access-Control-Allow-Origin":origins.has(origin)?origin:"https://getienglish.com","Access-Control-Allow-Headers":"authorization, apikey, content-type, x-client-info","Access-Control-Allow-Methods":"POST, OPTIONS","Cache-Control":"no-store","Vary":"Origin"};
 const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...headers,"Content-Type":"application/json"}});
 if(req.method==="OPTIONS")return new Response(null,{status:origins.has(origin)?204:403,headers});
 if(req.method!=="POST"||!origins.has(origin))return json({error:"Request not allowed."},403);
 const token=(req.headers.get("authorization")||"").replace(/^Bearer\s+/i,"").trim();
 if(!token)return json({error:"Sign in to GETI first."},401);
 const {data:auth,error:authError}=await sb.auth.getUser(token);
 const user=auth?.user;
 if(authError||!user?.email||!user.email_confirmed_at)return json({error:"A verified GETI account is required."},401);
 const admin=user.email.toLowerCase()==="admin@getienglish.com";
 if(Number(req.headers.get("content-length")||0)>12*1024*1024)return json({error:"Request too large."},413);
 let body:any,form:FormData|null=null;
 try{if((req.headers.get("content-type")||"").includes("multipart/form-data")){form=await req.formData();body=Object.fromEntries(form.entries());}else body=await req.json();}catch{return json({error:"Invalid request."},400);}
 const action=clean(body?.action,40);
 try{
  if(action.startsWith("admin_")){
   if(!admin)return json({error:"Administrator access required."},403);
   if(action==="admin_list"){
    const {data,error}=await sb.from(table).select("id,status,purpose,platform,post_url,screenshot_path,review_note,created_at,updated_at,submitted_at,exam_results("+resultFields+")").order("created_at",{ascending:false}).limit(200);
    if(error)throw error;return json({applications:(data||[]).map((a:any)=>({...publicApp(a),result:a.exam_results}))});
   }
   const id=clean(body.id,60);
   const {data:a,error}=await sb.from(table).select("*").eq("id",id).maybeSingle();
   if(error)throw error;if(!a)return json({error:"Application not found."},404);
   if(action==="admin_screenshot"){
    if(!a.screenshot_path)return json({error:"No screenshot."},404);
    const {data:url,error}=await sb.storage.from(bucket).createSignedUrl(a.screenshot_path,60);
    if(error)throw error;return json({url:url.signedUrl});
   }
   if(action==="admin_review"){
    const status=clean(body.status,40),note=clean(body.note,500);
    if(!["APPROVED","CORRECTION_REQUESTED"].includes(status)||status==="CORRECTION_REQUESTED"&&!note)return json({error:"Provide a valid review and correction note."},400);
    const {error:err}=await sb.from(table).update({status,review_note:note||null,reviewed_at:new Date().toISOString(),updated_at:new Date().toISOString()}).eq("id",id);if(err)throw err;
    if(status==="APPROVED"){const {data:exam}=await sb.from("exam_results").select("candidate_id").eq("id",a.exam_result_id).maybeSingle();if(exam?.candidate_id)queueDocumentEmail(exam.candidate_id);}
    // Application review never issues, modifies, or validates a certificate or score.
    return json({success:true});
   }
   return json({error:"Unknown administrator action."},400);
  }
  const drafts="geti_certificate_application_drafts";
  if(action==="resume"){
   const {data:draft,error}=await sb.from(drafts).select("*").eq("user_id",user.id).maybeSingle();if(error)throw error;
   if(!draft)return json({draft:null});
   const {data:result,error:re}=await sb.from("exam_results").select(resultFields).eq("id",draft.exam_result_id).eq("user_id",user.id).eq("status","PASSED").maybeSingle();if(re)throw re;
   const {data:app,error:ae}=await sb.from(table).select("status").eq("exam_result_id",draft.exam_result_id).eq("user_id",user.id).maybeSingle();if(ae)throw ae;
   if(!result||hasCertificate(result)||app&&app.status!=="CORRECTION_REQUESTED"){await sb.from(drafts).delete().eq("user_id",user.id).eq("exam_result_id",draft.exam_result_id);return json({draft:null});}
   return json({draft:{stage:draft.stage,purpose:draft.purpose,confirmed:draft.confirmed,platform:draft.platform,post_url:draft.post_url,candidate_id:result.candidate_id,updated_at:draft.updated_at}});
  }
  if(!["status","start","save_draft","submit"].includes(action))return json({error:"Unknown action."},400);
  const candidate=clean(body.candidate_id,120);
  if(!candidate)return json({error:"Candidate ID is required."},400);
  const {data:result,error:resultError}=await sb.from("exam_results").select(resultFields).eq("user_id",user.id).eq("candidate_id",candidate).eq("status","PASSED").order("created_at",{ascending:false}).limit(1).maybeSingle();
  if(resultError)throw resultError;if(!result)return json({error:"A confirmed PASSED result belonging to your account is required."},404);
  const {data:existing,error:existingError}=await sb.from(table).select("*").eq("exam_result_id",result.id).eq("user_id",user.id).maybeSingle();
  if(existingError)throw existingError;
  if(hasCertificate(result)){
   if(action!=="status")await sb.from(drafts).delete().eq("user_id",user.id).eq("exam_result_id",result.id);
   return json({result,application:publicApp(existing),application_required:false,draft:null});
  }
  if(existing&&existing.status!=="CORRECTION_REQUESTED"){
   if(action!=="status"){
    await sb.from(drafts).delete().eq("user_id",user.id).eq("exam_result_id",result.id);
    const issued=await issueAfterApplication(result,token,existing);
    return json({result:issued,application:publicApp(existing),draft:null});
   }
   const issued=await issueAfterApplication(result,token,existing);
   return json({result:issued,application:publicApp(existing),draft:null});
  }
  const {data:prior,error:de}=await sb.from(drafts).select("*").eq("user_id",user.id).maybeSingle();if(de)throw de;
  const viewDraft=(d:any)=>d?{stage:d.stage,purpose:d.purpose,confirmed:d.confirmed,platform:d.platform,post_url:d.post_url,updated_at:d.updated_at,candidate_id:result.candidate_id}:null;
  const matching=prior&&String(prior.exam_result_id)===String(result.id);
  if(action==="status")return json({result,application:publicApp(existing),draft:matching?viewDraft(prior):null});
  if(action==="start"||action==="save_draft"){
   if(prior&&!matching)return json({error:"Finish your previous certificate application first."},409);
   if(action==="start"&&matching)return json({result,application:publicApp(existing),draft:viewDraft(prior)});
   const purpose=clean(body.purpose,100),platform=clean(body.platform,40),post=clean(body.post_url,2000);
   const confirmed=body.confirmed===true||body.confirmed==="true";
   const stage=body.stage==="share"&&confirmed&&purposes.has(purpose)?"share":"details";
   const value={user_id:user.id,exam_result_id:result.id,stage,purpose:purposes.has(purpose)?purpose:null,confirmed,platform:platforms.has(platform)?platform:null,post_url:post||null,updated_at:new Date().toISOString()};
   const query=matching?sb.from(drafts).update(value).eq("user_id",user.id).eq("exam_result_id",result.id):sb.from(drafts).insert(value);
   const {data:saved,error}=await query.select("*").single();if(error)throw error;
   return json({result,application:publicApp(existing),draft:viewDraft(saved)});
  }
  const purpose=clean(body.purpose,100),platform=clean(body.platform,40),post=clean(body.post_url,2000);
  if(body.confirmed!=="true"&&body.confirmed!==true||!purposes.has(purpose)||platform&&!platforms.has(platform))return json({error:"Confirm your information and select a valid purpose."},400);
  if(post){try{if(!["https:","http:"].includes(new URL(post).protocol))throw Error();}catch{return json({error:"Enter a valid public post link."},400);}}
  let newPath:string|null=null;
  const file=form?.get("screenshot");
  if(file instanceof File&&file.size>0){
   if(file.size>10*1024*1024)return json({error:"Screenshot must be no larger than 10 MB."},400);
   const bytes=new Uint8Array(await file.arrayBuffer()),mime=fileMime(bytes);
   if(!mime||mime!==file.type)return json({error:"Use a valid JPG, PNG or WEBP screenshot."},400);
   newPath=user.id+"/"+result.id+"/"+crypto.randomUUID()+"."+({"image/png":"png","image/webp":"webp","image/jpeg":"jpg"} as Record<string,string>)[mime];
   const {error}=await sb.storage.from(bucket).upload(newPath,bytes,{contentType:mime,upsert:false});if(error)throw error;
  }
  const data={exam_result_id:result.id,user_id:user.id,purpose,platform:platform||null,post_url:post||null,screenshot_path:newPath||existing?.screenshot_path||null,status:"SUBMITTED",review_note:null,reviewed_at:null,updated_at:new Date().toISOString()};
  const query=existing?sb.from(table).update(data).eq("id",existing.id).eq("status","CORRECTION_REQUESTED").eq("user_id",user.id):sb.from(table).insert(data);
  const {data:saved,error:saveError}=await query.select("*").maybeSingle();
  if(saveError||!saved){if(newPath)await sb.storage.from(bucket).remove([newPath]);const {data:current}=await sb.from(table).select("*").eq("exam_result_id",result.id).eq("user_id",user.id).maybeSingle();if(current)return json({result,application:publicApp(current)});throw saveError||Error("Unable to save application");}
  if(newPath&&existing?.screenshot_path&&existing.screenshot_path!==newPath)await sb.storage.from(bucket).remove([existing.screenshot_path]);
  await sb.from(drafts).delete().eq("user_id",user.id).eq("exam_result_id",result.id);
  queueApplicationReceipt(result.candidate_id);
  const issued=await issueAfterApplication(result,token,saved);
  return json({result:issued,application:publicApp(saved)});
 }catch(err){console.error("GETI certificate application failure",err?.code||err?.name||"unknown");return json({error:"Certificate application service temporarily unavailable. Please retry."},503);}
});