import { createClient } from "https://esm.sh/@supabase/supabase-js@2.112.4";
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization,x-client-info,apikey,content-type,x-admin-token","Access-Control-Allow-Methods":"POST,OPTIONS"};
const url=Deno.env.get("SUPABASE_URL") || "";
function getServerKey(){
  try {
    const parsed=JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}");
    if(parsed?.default) return String(parsed.default);
    const first=Object.values(parsed || {})[0];
    if(first) return String(first);
  } catch {}
  return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
}
const service=getServerKey();
if(!url || !service) throw new Error("Supabase server configuration is missing");
const sb=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false},global:{
  fetch:async(input,init)=>{
    const headers=new Headers(input instanceof Request ? input.headers : undefined);
    new Headers(init?.headers).forEach((value,key)=>headers.set(key,value));
    if(service.startsWith("sb_secret_") && headers.get("authorization")==="Bearer "+service) headers.delete("authorization");
    return fetch(input,{...init,headers});
  }
}});
const bucket="geti-certificates";
const maxBytes=10*1024*1024;
const maxPdfs=2;
const issued=(r:any)=>/^GETI-CERT\d{5,12}$/i.test(c(r?.certificate_id,80));
const j=(x:unknown,s=200)=>new Response(JSON.stringify(x),{status:s,headers:{...cors,"Content-Type":"application/json"}});
const c=(v:unknown,m=250)=>String(v||"").trim().slice(0,m);
function b64(x:string){const p=x.indexOf(","),raw=p>=0?x.slice(p+1):x,bin=atob(raw),a=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)a[i]=bin.charCodeAt(i);return a}
function pdf(a:Uint8Array){return a.length>=5&&a[0]===37&&a[1]===80&&a[2]===68&&a[3]===70&&a[4]===45}
function fname(n:string){const s=n.replace(/[^a-zA-Z0-9._-]/g,"_").slice(0,120);return s.toLowerCase().endsWith(".pdf")?s:(s||"GETI-Certificate")+".pdf"}
async function adminOK(req:Request){
  const t=req.headers.get("x-admin-token")||"";if(!t)return false;
  const r=await fetch(url+"/functions/v1/geti-admin",{method:"POST",headers:{"Content-Type":"application/json","apikey":service,"x-admin-token":t},body:JSON.stringify({action:"list_users"})});
  return r.ok;
}
async function sign(path:string){const {data,error}=await sb.storage.from(bucket).createSignedUrl(path,3600);if(error)throw error;return data?.signedUrl||null}
async function latestPassed(uid:string|null,email:string){
  const rows:any[]=[];
  if(uid){const {data,error}=await sb.from("exam_results").select("candidate_id,created_at,certificate_id").eq("status","PASSED").eq("user_id",uid).order("created_at",{ascending:false}).limit(50);if(error)throw error;rows.push(...(data||[]))}
  const {data,error}=await sb.from("exam_results").select("candidate_id,created_at,certificate_id").eq("status","PASSED").eq("email",email).is("user_id",null).order("created_at",{ascending:false}).limit(50);if(error)throw error;rows.push(...(data||[]));
  const m=new Map<string,any>();rows.filter(issued).forEach(r=>m.set(String(r.candidate_id),r));
  return Array.from(m.values()).sort((a:any,b:any)=>new Date(b.created_at||0).getTime()-new Date(a.created_at||0).getTime())[0]?.candidate_id||null;
}
Deno.serve(async req=>{
  try {
  if(req.method==="OPTIONS")return new Response("ok",{headers:cors});if(req.method!=="POST")return j({error:"Method not allowed"},405);
  let b:any;try{b=await req.json()}catch{return j({error:"Invalid JSON"},400)}const a=String(b.action||"");
  if(a==="admin_list_passed"){
    if(!(await adminOK(req)))return j({error:"Unauthorized"},401);
    const {data,error}=await sb.from("exam_results").select("id,candidate_id,user_id,name,email,program,percentage,status,certificate_id,created_at").eq("status","PASSED").order("created_at",{ascending:false}).limit(5000);if(error)return j({error:error.message},500);
    const {data:files,error:fe}=await sb.from("student_certificate_files").select("id,candidate_id,file_name,file_size,uploaded_at,updated_at").order("uploaded_at",{ascending:true});if(fe)return j({error:fe.message},500);
    const map=new Map<string,any[]>();for(const f of files||[]){const k=String((f as any).candidate_id),arr=map.get(k)||[];arr.push(f);map.set(k,arr)}
    return j({success:true,results:(data||[]).map((r:any)=>({...r,certificate_pdfs:(map.get(String(r.candidate_id))||[]).slice(0,maxPdfs)}))});
  }
  if(a==="admin_upload_pdf"){
    if(!(await adminOK(req)))return j({error:"Unauthorized"},401);const cid=c(b.candidate_id,120),f=b.file||{};if(!cid||!f.data)return j({error:"Candidate ID and PDF are required"},400);
    const {data:r,error:re}=await sb.from("exam_results").select("candidate_id,user_id,name,email,program,status,certificate_id").eq("candidate_id",cid).maybeSingle();if(re)return j({error:re.message},500);if(!r)return j({error:"Examination result not found"},404);if(String(r.status)!=="PASSED")return j({error:"PDF certificate can only be sent to a PASSED examination"},409);
    if(!issued(r))return j({error:"Official certificate issuance must be confirmed before sending PDF certificates"},409);
    const {count,error:ce}=await sb.from("student_certificate_files").select("id",{count:"exact",head:true}).eq("candidate_id",cid);if(ce)return j({error:ce.message},500);if((count||0)>=maxPdfs)return j({error:"Maximum 2 PDF certificates are allowed for this PASSED examination."},409);
    let bytes:Uint8Array;try{bytes=b64(String(f.data))}catch{return j({error:"Invalid PDF data"},400)}if(bytes.byteLength>maxBytes)return j({error:"PDF exceeds 10 MB"},400);if(!pdf(bytes))return j({error:"Only a valid PDF file is allowed"},400);
    const name=fname(c(f.name,160)||`GETI-${cid}-Certificate.pdf`),path=`${cid}/${Date.now()}-${crypto.randomUUID()}-${name}`;
    const {error:ue}=await sb.storage.from(bucket).upload(path,bytes,{contentType:"application/pdf",cacheControl:"3600",upsert:false});if(ue)return j({error:ue.message},500);
    let uid=r.user_id||null;if(!uid){const {data:p}=await sb.from("profiles").select("id").eq("email",String(r.email||"").toLowerCase()).maybeSingle();uid=p?.id||null}
    const now=new Date().toISOString(),row={candidate_id:cid,user_id:uid,email:String(r.email||"").toLowerCase(),program:String(r.program||""),file_path:path,file_name:name,mime_type:"application/pdf",file_size:bytes.byteLength,uploaded_at:now,updated_at:now};
    const {data:saved,error:se}=await sb.from("student_certificate_files").insert(row).select("id,candidate_id,file_name,file_size,uploaded_at,updated_at").single();if(se){await sb.storage.from(bucket).remove([path]);return j({error:se.message},500)}
    if(uid){const msg=`Congratulations for passing ${r.program}.`;try{await sb.from("messages").insert({user_id:uid,sender_role:"admin",message:msg})}catch{}}
    return j({success:true,certificate_pdf:saved,max_pdfs:maxPdfs});
  }
  if(a==="admin_delete_pdf"){
    if(!(await adminOK(req)))return j({error:"Unauthorized"},401);const id=Number(b.file_id||0),cid=c(b.candidate_id,120);if(!Number.isSafeInteger(id)||id<=0||!cid)return j({error:"PDF file ID and Candidate ID are required"},400);
    const {data:r,error:e}=await sb.from("student_certificate_files").select("id,file_path").eq("id",id).eq("candidate_id",cid).maybeSingle();if(e)return j({error:e.message},500);if(!r)return j({success:true,already_absent:true});
    const {error:de}=await sb.from("student_certificate_files").delete().eq("id",id).eq("candidate_id",cid);if(de)return j({error:de.message},500);try{await sb.storage.from(bucket).remove([r.file_path])}catch{}return j({success:true});
  }
  if(a==="get_my_certificates"){
    const h=req.headers.get("Authorization")||"";if(!h.startsWith("Bearer "))return j({error:"Authentication required"},401);const tok=h.slice(7).trim();const {data:ad,error:ae}=await sb.auth.getUser(tok),u=ad?.user;if(ae||!u||!u.email||!u.email_confirmed_at)return j({error:"Invalid or expired session"},401);const email=String(u.email).toLowerCase();
    let latest:string|null=null;try{latest=await latestPassed(u.id,email)}catch(e:any){return j({error:e?.message||"Unable to update certificate files"},500)}if(!latest)return j({success:true,certificates:[]});
    const {data,error}=await sb.from("student_certificate_files").select("id,candidate_id,program,file_path,file_name,file_size,uploaded_at,updated_at").eq("candidate_id",latest).order("uploaded_at",{ascending:true}).limit(maxPdfs);if(error)return j({error:error.message},500);
    const out=[];for(const r of data||[]){try{out.push({...r,download_url:await sign(r.file_path)})}catch{}}return j({success:true,certificates:out,max_pdfs:maxPdfs,latest_candidate_id:latest});
  }
  return j({error:"Unknown action"},400);
  } catch (error:any) {
    console.error("GETI certificate files unexpected failure:", error?.message || error?.stack || String(error));
    return j({error:"Certificate file service failed", detail:String(error?.message || error || "Unknown error")},500);
  }
});