import { createClient } from "https://esm.sh/@supabase/supabase-js@2.112.4";

const cors={
  "Access-Control-Allow-Origin":"*",
  "Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type, x-admin-token",
  "Access-Control-Allow-Methods":"POST, OPTIONS"
};
const sb=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,{auth:{persistSession:false,autoRefreshToken:false}});
const ADMIN_PASSWORD="global";
const ADMIN_TOKEN_SEED="GETI-BAAM-ADMIN-2026-v2";
const BUCKET="geti-certificates";
const MAX_BYTES=10*1024*1024;

function json(data:unknown,status=200){return new Response(JSON.stringify(data),{status,headers:{...cors,"Content-Type":"application/json"}})}
function clean(v:unknown,max=250){return String(v||"").trim().slice(0,max)}
async function sha256(s:string){const b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s));return Array.from(new Uint8Array(b)).map(x=>x.toString(16).padStart(2,"0")).join("")}
async function validAdmin(req:Request){const t=req.headers.get("x-admin-token")||"";return !!t&&t===await sha256(ADMIN_TOKEN_SEED+"|"+ADMIN_PASSWORD)}
function decodeBase64(dataUrl:string){const p=dataUrl.indexOf(",");const raw=p>=0?dataUrl.slice(p+1):dataUrl;const bin=atob(raw);const bytes=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);return bytes}
function safeName(name:string){const s=name.replace(/[^a-zA-Z0-9._-]/g,"_").slice(0,120);return s.toLowerCase().endsWith(".pdf")?s:(s||"GETI-Certificate")+".pdf"}
function isPdf(bytes:Uint8Array){return bytes.length>=5&&bytes[0]===0x25&&bytes[1]===0x50&&bytes[2]===0x44&&bytes[3]===0x46&&bytes[4]===0x2d}
async function signed(path:string){const {data,error}=await sb.storage.from(BUCKET).createSignedUrl(path,3600);if(error)throw error;return data?.signedUrl||null}

Deno.serve(async(req)=>{
  if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
  if(req.method!=="POST")return json({error:"Method not allowed"},405);
  let body:any;try{body=await req.json()}catch{return json({error:"Invalid JSON"},400)}
  const action=String(body?.action||"");

  if(action==="admin_list_passed"){
    if(!(await validAdmin(req)))return json({error:"Unauthorized"},401);
    const {data,error}=await sb.from("exam_results").select("id,candidate_id,user_id,name,email,program,percentage,status,certificate_id,created_at").eq("status","PASSED").order("created_at",{ascending:false}).limit(5000);
    if(error)return json({error:error.message},500);
    const {data:files,error:fileErr}=await sb.from("student_certificate_files").select("candidate_id,file_name,file_size,uploaded_at,updated_at");
    if(fileErr)return json({error:fileErr.message},500);
    const fileMap=new Map((files||[]).map((f:any)=>[String(f.candidate_id),f]));
    return json({success:true,results:(data||[]).map((r:any)=>({...r,certificate_pdf:fileMap.get(String(r.candidate_id))||null}))});
  }

  if(action==="admin_upload_pdf"){
    if(!(await validAdmin(req)))return json({error:"Unauthorized"},401);
    const candidateId=clean(body?.candidate_id,120);
    const file=body?.file||{};
    if(!candidateId)return json({error:"Candidate ID is required"},400);
    if(!file?.data)return json({error:"PDF file is required"},400);

    const {data:result,error:resultErr}=await sb.from("exam_results").select("candidate_id,user_id,name,email,program,status,certificate_id").eq("candidate_id",candidateId).maybeSingle();
    if(resultErr)return json({error:resultErr.message},500);
    if(!result)return json({error:"Examination result not found"},404);
    if(String(result.status)!=="PASSED")return json({error:"PDF certificate can only be sent to a PASSED examination"},409);
    if(!/^GETI-CERT\d{5,12}$/i.test(String(result.certificate_id||"").trim()))return json({error:"Official certificate release must be confirmed before sending PDFs"},409);

    let bytes:Uint8Array;try{bytes=decodeBase64(String(file.data))}catch{return json({error:"Invalid PDF data"},400)}
    if(bytes.byteLength>MAX_BYTES)return json({error:"PDF exceeds 10 MB"},400);
    if(!isPdf(bytes))return json({error:"Only a valid PDF file is allowed"},400);

    const fileName=safeName(clean(file.name,160)||`GETI-${candidateId}-Certificate.pdf`);
    const path=`${candidateId}/${Date.now()}-${crypto.randomUUID()}-${fileName}`;

    const {data:old}=await sb.from("student_certificate_files").select("file_path").eq("candidate_id",candidateId).maybeSingle();
    const {error:uploadErr}=await sb.storage.from(BUCKET).upload(path,bytes,{contentType:"application/pdf",cacheControl:"3600",upsert:false});
    if(uploadErr)return json({error:uploadErr.message},500);

    let userId=result.user_id||null;
    if(!userId){const {data:p}=await sb.from("profiles").select("id").eq("email",String(result.email||"").toLowerCase()).maybeSingle();userId=p?.id||null}
    const row={candidate_id:candidateId,user_id:userId,email:String(result.email||"").toLowerCase(),program:String(result.program||""),file_path:path,file_name:fileName,mime_type:"application/pdf",file_size:bytes.byteLength,uploaded_at:new Date().toISOString(),updated_at:new Date().toISOString()};
    const {data:saved,error:saveErr}=await sb.from("student_certificate_files").upsert(row,{onConflict:"candidate_id"}).select("id,candidate_id,file_name,file_size,uploaded_at,updated_at").single();
    if(saveErr){await sb.storage.from(BUCKET).remove([path]);return json({error:saveErr.message},500)}
    if(old?.file_path&&old.file_path!==path){try{await sb.storage.from(BUCKET).remove([old.file_path])}catch{}}

    if(userId){
      const message=`Your GETI certificate PDF for ${result.program} is now available in your Student Area. You can view and download it directly.`;
      try{await sb.from("messages").insert({user_id:userId,sender_role:"admin",message})}catch{}
    }
    return json({success:true,certificate_pdf:saved});
  }

  if(action==="admin_delete_pdf"){
    if(!(await validAdmin(req)))return json({error:"Unauthorized"},401);
    const candidateId=clean(body?.candidate_id,120);
    if(!candidateId)return json({error:"Candidate ID is required"},400);
    const {data:row,error:readErr}=await sb.from("student_certificate_files").select("file_path").eq("candidate_id",candidateId).maybeSingle();
    if(readErr)return json({error:readErr.message},500);
    if(!row)return json({success:true,already_absent:true});
    const {error:delErr}=await sb.from("student_certificate_files").delete().eq("candidate_id",candidateId);
    if(delErr)return json({error:delErr.message},500);
    try{await sb.storage.from(BUCKET).remove([row.file_path])}catch{}
    return json({success:true});
  }

  if(action==="get_my_certificates"){
    const authHeader=req.headers.get("Authorization")||"";
    if(!authHeader.startsWith("Bearer "))return json({error:"Authentication required"},401);
    const accessToken=authHeader.slice(7).trim();
    const {data:authData,error:authErr}=await sb.auth.getUser(accessToken);
    const user=authData?.user;
    if(authErr||!user||!user.email)return json({error:"Invalid or expired session"},401);
    const email=String(user.email).trim().toLowerCase();

    const {data,error}=await sb.from("student_certificate_files").select("id,candidate_id,program,file_path,file_name,file_size,uploaded_at,updated_at").or(`user_id.eq.${user.id},and(user_id.is.null,email.eq.${email})`).order("uploaded_at",{ascending:false});
    if(error)return json({error:error.message},500);
    const certs=[];
    for(const row of data||[]){
      try{const {data:result,error:lookupError}=await sb.from("exam_results").select("certificate_id").eq("status","PASSED").eq("candidate_id",row.candidate_id).maybeSingle();if(lookupError||!/^GETI-CERT\d{5,12}$/i.test(String(result?.certificate_id||"").trim()))continue;const url=await signed(row.file_path);certs.push({...row,download_url:url})}catch{}
    }
    return json({success:true,certificates:certs});
  }

  return json({error:"Unknown action"},400);
});