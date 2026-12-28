
import {createClient} from "https://esm.sh/@supabase/supabase-js@2.112.4";
import {makeOfficialCertificatePdf} from "./official-certificate.ts";
import {makeAcademicTranscriptPdf,makeRecommendationPdf} from "./academic-documents.ts";
import {makePremiumCertificatePdf} from "./premium-certificate.ts";
const url=Deno.env.get("SUPABASE_URL")!,key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const sb=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
const tab="exam_email_notifications",sender="certificate@getienglish.com";
const clean=(v:unknown)=>String(v??"").trim().replace(/\s+/g," ");
const norm=(v:unknown)=>clean(v).normalize("NFKC").toUpperCase();
const nation=(v:unknown)=>/^(MALAGASY|MALGACHE|MADAGASCAR|MADAGASIKARA)$/.test(norm(v))?"MADAGASCAR":norm(v);
const hours=(v:unknown)=>{const t=norm(v),m=t.match(/(\d{1,4})\s*[-–—]?\s*(?:HOURS?|HRS?|H)\b/);return m?Number(m[1]):/^\d{1,4}$/.test(t)?Number(t):0;};
function family(v:unknown){
 const t=norm(v).replace(/\b\d{1,4}\s*[-–—]?\s*(?:HOURS?|HRS?|H)\b/g," ").replace(/[^A-Z0-9]+/g," ").replace(/\b(?:GETI|OFFICIAL|CERTIFICATE|EXAMINATION|EXAM|PROGRAMME|PROGRAM|COURSE|TRAINING|CERTIFICATION|QUALIFICATION|PASSED|COMPLETION|ACHIEVEMENT)\b/g," ").replace(/\b(?:CEFR|LEVEL|[ABC][12])\b/g," ").trim().replace(/\s+/g," ");
 if(/\bTEFL\b|TEACHING ENGLISH AS A FOREIGN LANGUAGE/.test(t)&&!/\b(TESOL|TESL|TEYL|TEAL|TOEFL)\b/.test(t))return "TEFL";
 if(/\bTESOL\b|TEACHING ENGLISH TO SPEAKERS OF OTHER LANGUAGES/.test(t)&&!/\b(TEFL|TESL|TEYL|TEAL|TOEFL)\b/.test(t))return "TESOL";
 const aliases:Record<string,string>={"TEACHING ENGLISH AS A SECOND LANGUAGE":"TESL","TEACHING ENGLISH AS AN ADDITIONAL LANGUAGE":"TEAL","TEACHING ENGLISH TO YOUNG LEARNERS":"TEYL","ENGLISH LANGUAGE PROFICIENCY":"ENGLISH PROFICIENCY","PROFICIENCY OF ENGLISH":"ENGLISH PROFICIENCY","ENGLISH PROFICIENCY ASSESSMENT":"ENGLISH PROFICIENCY","EXPERT ENGLISH":"EXPERT","ENGLISH EXPERT":"EXPERT","CALL CENTRE ENGLISH":"CALL CENTER ENGLISH","TOUR GUIDE":"TOUR GUIDE FORMATION","TOUR GUIDING":"TOUR GUIDE FORMATION"};
 return aliases[t]||t;
}
const json=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
function base64(b:Uint8Array){let s="";for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode(...b.subarray(i,i+8192));return btoa(s);}
// One trusted renderer per official document, reused by email and download.
const documentLabels={certificate:"Official-Certificate",transcript:"Academic-Transcript",recommendation:"Letter-of-Recommendation",premium:"Premium-Certificate"};
function issuedFilename(r:any,official:any,type:string){
 const owner=Array.from(clean(r.name).normalize("NFC").replace(/[<>:"/\\|?*\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g," ").replace(/\s+/g,"-").replace(/^[.\-]+|[.\-]+$/g,"")).slice(0,80).join("")||"GETI-Student";
 const id=norm(official.id),label=documentLabels[type as keyof typeof documentLabels];
 return owner+"-"+id+"-"+label+".pdf";
}
function attachmentDisposition(filename:string){
 const fallback=filename.normalize("NFKD").replace(/\p{M}/gu,"").replace(/[^A-Za-z0-9._-]/g,"-");
 const encoded=encodeURIComponent(filename).replace(/['()*]/g,c=>"%"+c.charCodeAt(0).toString(16).toUpperCase());
 return 'attachment; filename="'+fallback+'"; filename*=UTF-8\'\''+encoded;
}
function premiumFamily(r:any){const f=family(r.program);return f==="TEFL"||f==="TESOL"?f:null;}
function documentTypes(r:any){return premiumFamily(r)?["certificate","transcript","recommendation","premium"]:["certificate","transcript","recommendation"];}
async function makePdf(r:any,official:any,type:string){
 if(type==="certificate")return makeOfficialCertificatePdf(r,official);
 if(type==="transcript")return makeAcademicTranscriptPdf(r,official);
 if(type==="recommendation")return makeRecommendationPdf(r,official);
 if(type==="premium"){const f=premiumFamily(r);if(!f)throw Error("Premium certificate not available for this examination");return makePremiumCertificatePdf(r,official,f);}
 throw Error("Unknown document type");
}
// Each issued PDF revision is immutable; keep earlier originals in private storage.
// Preview, download and future mail all resolve the same current revision.
const issuedBucket="geti-certificates";
// Layout v2: uppercase holder, no candidate ID, matching TEFL/TESOL header.
// Only the Official Certificate has changed; preserve other document paths.
function documentFileName(type:string,r:any){return type==="certificate"?"certificate-v3.pdf":type==="premium"&&premiumFamily(r)==="TESOL"?"premium-tesol-v2.pdf":type+".pdf";}
function missingObject(error:any){
 const status=String(error?.statusCode??error?.status??"");
 return status==="404"||/^(?:not_found|no_such_key|object_not_found)$/i.test(String(error?.code??""))||/object not found|no such key|not found/i.test(String(error?.message??""));
}
function documentFolder(r:any,official:any){
 const id=norm(official.id),owner=String(r.user_id??''),resultId=String(r.id??'');
 if(!/^[a-f0-9-]{36}$/i.test(owner)||!/^\d+$/.test(resultId)||!/^GETI-CERT\d{5,12}$/.test(id))throw Error('Invalid issued document identity');
 return 'official-pdf-v1/'+owner+'/'+resultId+'/'+id;
}
async function exactDocument(r:any,official:any,type:string,allowGenerate=true){
 if(!documentTypes(r).includes(type))throw Error("Document unavailable for this examination");
 const path=documentFolder(r,official)+"/"+documentFileName(type,r);
 const bucket=sb.storage.from(issuedBucket);
 async function read(){
  const {data,error}=await bucket.download(path,{}, {cache:"no-store"});
  if(error){if(missingObject(error))return null;throw error;}
  if(!data)throw Error("Issued document storage returned no file");
  const bytes=new Uint8Array(await data.arrayBuffer());
  if(bytes.length<8||new TextDecoder().decode(bytes.subarray(0,5))!=="%PDF-")throw Error("Invalid stored PDF");
  return bytes;
 }
 const existing=await read();if(existing)return existing;
 if(!allowGenerate)throw Error('Stored PDF unavailable');
 const generated=await makePdf(r,official,type);
 const uploaded=await bucket.upload(path,generated,{contentType:"application/pdf",cacheControl:"0",upsert:false});
 if(!uploaded.error)return generated;
 // Concurrent email or preview may have created the file first. In every case
 // return the stored winner, never a second rendering.
 const winner=await read();if(winner)return winner;
 throw uploaded.error;
}
async function verify(r:any){
 const id=norm(r.certificate_id);if(!/^GETI-CERT\d{5,12}$/.test(id))return null;
 const link=url+"/functions/v1/geti-verify-certificate?type=id&value="+encodeURIComponent(id);
 const response=await fetch(link,{headers:{apikey:key,Authorization:"Bearer "+key},signal:AbortSignal.timeout(25000)});
 if(!response.ok)throw Error("Official register unavailable");
 const body=await response.json();if(body.success!==true||!Array.isArray(body.results))throw Error("Invalid official register response");
 const duration=hours(r.exam_hours)||hours(r.program),f=family(r.program);
 const matches=body.results.filter((x:any)=>{const ds=[...new Set([x.hours,x.program,x.certificate].map(hours).filter(Boolean))];return norm(x.id)===id&&norm(x.name)===norm(r.name)&&!!nation(r.nationality||r.country)&&nation(x.nationality)===nation(r.nationality||r.country)&&!!f&&[x.program,x.certificate,x.type].some(v=>family(v)===f)&&ds.length<=1&&(!duration||!ds.length||ds[0]===duration);});
 return matches.length===1?matches[0]:null;
}
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Methods":"POST, OPTIONS","Access-Control-Allow-Headers":"authorization, apikey, content-type, x-client-info","Access-Control-Max-Age":"600"};
const pdfJson=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{...cors,"Content-Type":"application/json","Cache-Control":"no-store"}});
async function downloadOfficialCertificate(req:Request){
 try{
  const auth=req.headers.get("Authorization")||"";if(!auth.startsWith("Bearer "))return pdfJson({error:"Sign in required"},401);
  const {data:{user},error:authError}=await sb.auth.getUser(auth.slice(7));
  if(authError||!user?.id||!user.email_confirmed_at)return pdfJson({error:"Sign in required"},401);
  const body=await req.json(),candidate=clean(body.candidate_id),type=String(body.document_type||"certificate");
  if(!Object.hasOwn(documentLabels,type))return pdfJson({error:"Invalid document type"},400);
  if(!candidate||candidate.length>120)return pdfJson({error:"Invalid candidate"},400);
  const {data:r,error}=await sb.from("exam_results").select("id,user_id,candidate_id,name,email,nationality,country,program,exam_hours,percentage,status,certificate_id,subjects,created_at").eq("candidate_id",candidate).eq("user_id",user.id).eq("status","PASSED").maybeSingle();
  if(error)throw error;if(!r)return pdfJson({error:"Certificate not available"},404);
  if(type==="premium"&&!premiumFamily(r))return pdfJson({error:"Premium certificate is available only for TEFL and TESOL examinations"},404);
  const {data:app,error:ae}=await sb.from("geti_certificate_applications").select("id,status").eq("exam_result_id",r.id).eq("user_id",user.id).maybeSingle();if(ae)throw ae;
  if((!app||!["SUBMITTED","APPROVED"].includes(app.status))&&!/^GETI-CERT\d{5,12}$/i.test(clean(r.certificate_id)))return pdfJson({error:"Certificate application required"},403);
  const official=await verify(r);if(!official)return pdfJson({error:"Official certificate issuance pending"},409);
  const pdf=await exactDocument(r,official,type);
  return new Response(pdf,{headers:{...cors,"Content-Type":"application/pdf","Content-Disposition":attachmentDisposition(issuedFilename(r,official,type)),"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff","Access-Control-Expose-Headers":"Content-Disposition"}});
 }catch(e){console.error("GETI official PDF download failed",e instanceof Error?e.name:"database error");return pdfJson({error:"Certificate temporarily unavailable. Please retry."},503);}
}
function escapeEmail(value:unknown){
 return String(value??"").replace(/[&<>"']/g,(c)=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]||c));
}
function certificateEmail(r:any,official:any){
 const name=clean(r.name), program=clean(r.program),candidate=clean(r.candidate_id),id=clean(official.id),score=String(r.percentage)+"%",duration=hours(r.exam_hours)||hours(r.program);
 const verifyUrl="https://getienglish.com/?verify="+encodeURIComponent(id);
 const documentInfo={
  certificate:["Official Certificate","Your official GETI certificate records your successful completion of the examination and the certificate reference available through the GETI verification page."],
  transcript:["Academic Transcript","A detailed academic record of your examination performance and the results recorded for your programme."],
  recommendation:["Letter of Recommendation","A supporting letter from GETI that you may include with your professional or academic documentation."],
  premium:["Premium Certificate","Your additional premium-format certificate for the TEFL or TESOL programme."]
 };
 const types=documentTypes(r), docs=types.map(type=>documentInfo[type as keyof typeof documentInfo]);
 const fields=[["Candidate name",name],["Programme / examination",program],...(duration?[["Training hours",duration+" hours"]]:[]),["Final score",score],["Examination result","PASSED"],["Candidate ID",candidate],["Certificate ID",id]];
 const rows=fields.map(([label,value],i)=>'<tr><td style="padding:12px 14px;border-bottom:1px solid #e2e8f0;color:#475569;font-size:13px;width:42%;background:'+(i%2?"#f8fafc":"#ffffff")+'">'+escapeEmail(label)+'</td><td style="padding:12px 14px;border-bottom:1px solid #e2e8f0;font-weight:bold;color:#142a4e;font-size:14px;overflow-wrap:anywhere;background:'+(i%2?"#f8fafc":"#ffffff")+'">'+escapeEmail(value)+'</td></tr>').join("");
 const documentRows=docs.map(([title,description],i)=>'<tr><td style="padding:16px 0;border-bottom:1px solid #e2e8f0;"><table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td width="46" valign="top"><span style="display:inline-block;background:#eaf1fa;color:#194a82;font-weight:bold;font-size:11px;border-radius:6px;padding:10px 7px;">PDF</span></td><td style="padding-left:8px;"><strong style="color:#142a4e;font-size:15px;">'+escapeEmail(title)+'</strong><p style="margin:5px 0 4px;color:#475569;font-size:14px;line-height:1.6;">'+escapeEmail(description)+'</p><p style="margin:0;color:#64748b;font-size:11px;overflow-wrap:anywhere;">'+escapeEmail(issuedFilename(r,official,types[i]))+'</p></td></tr></table></td></tr>').join("");
 const htmlContent='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>GETI Official Documents</title></head><body style="margin:0;padding:0;background:#edf2f7;font-family:Arial,Helvetica,sans-serif;color:#25354c;"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#edf2f7;"><tr><td align="center" style="padding:24px 10px;"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:660px;background:#ffffff;border:1px solid #dce5f0;border-radius:12px;overflow:hidden;"><tr><td style="background:#142a4e;padding:30px 28px;text-align:center;border-bottom:5px solid #d4ae5c;"><p style="margin:0 0 9px;color:#e9c877;font-size:29px;font-weight:bold;letter-spacing:3px;">GETI</p><p style="margin:0;color:#ffffff;font-size:19px;font-weight:bold;line-height:1.4;">Global English Teaching Institute</p><p style="margin:8px 0 0;color:#cbd9ed;font-size:12px;letter-spacing:1px;">EXAMINATION &amp; CERTIFICATION DEPARTMENT</p></td></tr><tr><td style="padding:32px 26px 24px;text-align:center;background:#f3f7fc;"><span style="display:inline-block;padding:8px 18px;color:#166534;background:#dcfce7;border:1px solid #86efac;border-radius:20px;font-size:12px;font-weight:bold;letter-spacing:1px;">PASSED</span><h1 style="margin:16px 0 9px;font-size:29px;line-height:1.25;color:#142a4e;">Congratulations, '+escapeEmail(name)+'!</h1><p style="margin:0;color:#475569;font-size:15px;line-height:1.6;">You have successfully passed your '+escapeEmail(program)+' examination.</p><p style="margin:18px 0 3px;font-size:42px;color:#166534;font-weight:bold;">'+escapeEmail(score)+'</p><p style="margin:0;color:#64748b;font-size:12px;">FINAL EXAMINATION SCORE</p></td></tr><tr><td style="padding:28px 26px;font-size:15px;line-height:1.75;"><p style="margin:0 0 16px;">Dear '+escapeEmail(name)+',</p><p style="margin:0 0 16px;">On behalf of the Global English Teaching Institute (GETI), we are pleased to congratulate you on your successful examination result. This achievement marks an important milestone in your learning journey and reflects the work you have invested in developing your knowledge and skills.</p><p style="margin:0 0 22px;">Your certificate application is complete and your official certificate has been verified in the GETI certificate register. We are pleased to provide your official documents electronically for your personal records and future professional or academic use.</p><h2 style="margin:0 0 12px;font-size:19px;color:#142a4e;">Examination and certificate details</h2><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border:1px solid #dce5f0;border-radius:7px;overflow:hidden;">'+rows+'</table><h2 style="margin:28px 0 4px;color:#142a4e;font-size:19px;">Your attached documents</h2><p style="margin:0;color:#475569;">The following '+docs.length+' PDF documents are attached to this email:</p><table role="presentation" width="100%" cellspacing="0" cellpadding="0">'+documentRows+'</table><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-top:26px;background:#edf4fd;border:1px solid #d4e3f5;border-radius:8px;"><tr><td align="center" style="padding:24px 17px;"><h2 style="margin:0 0 10px;color:#142a4e;font-size:19px;">Verify your certificate</h2><p style="margin:0 0 18px;color:#475569;font-size:14px;">Access the GETI online verification page using your certificate reference.</p><a href="'+escapeEmail(verifyUrl)+'" style="display:inline-block;background:#194a82;color:#ffffff!important;border-radius:6px;padding:13px 24px;text-decoration:none;font-size:15px;font-weight:bold;">Verify Certificate</a><p style="margin:15px 0 0;color:#475569;font-size:12px;overflow-wrap:anywhere;word-break:break-word;"><a href="'+escapeEmail(verifyUrl)+'" style="color:#194a82;">'+escapeEmail(verifyUrl)+'</a></p></td></tr></table><h2 style="margin:26px 0 10px;color:#142a4e;font-size:19px;">What to do next</h2><ol style="margin:0 0 20px;padding-left:22px;color:#25354c;"><li>Download and securely keep all attached PDF documents.</li><li>Review your name, programme, examination score and certificate details.</li><li>Use your certificate ID or verification link when sharing your documents with employers or educational institutions.</li><li>If any information needs correction, contact our certificate department and include your candidate and certificate IDs.</li></ol><p style="margin:0 0 16px;">We encourage you to continue strengthening your English and professional skills. Thank you for choosing GETI as part of your learning journey. We wish you continued success in your future studies and professional endeavours.</p><p style="margin:0;">Warm regards,<br><strong style="color:#142a4e;">GETI Examination Department</strong><br>Global English Teaching Institute</p></td></tr><tr><td style="background:#142a4e;padding:24px 22px;text-align:center;border-top:4px solid #d4ae5c;color:#dbe7f5;font-size:12px;line-height:1.8;"><strong style="color:#ffffff;font-size:14px;">Global English Teaching Institute (GETI)</strong><br>Certificate support: <a href="mailto:certificate@getienglish.com" style="color:#e9c877;">certificate@getienglish.com</a><br><a href="https://getienglish.com/" style="color:#e9c877;">getienglish.com</a><p style="margin:12px 0 0;color:#b9c9dd;font-size:11px;">This notification concerns your completed GETI certificate application. Please retain it for your records.</p></td></tr></table></td></tr></table></body></html>';
 const textContent="Dear "+name+",\n\nCongratulations! You have successfully passed your "+program+" examination with "+score+". On behalf of the Global English Teaching Institute (GETI), we congratulate you on this important milestone in your learning journey. Your certificate application is complete and the official certificate has been verified in the GETI certificate register.\n\nEXAMINATION AND CERTIFICATE DETAILS\n"+fields.map(([k,v])=>k+": "+v).join("\n")+"\n\nYOUR ATTACHED DOCUMENTS ("+docs.length+" PDFs)\n"+docs.map(([k,v])=>k+" — "+v).join("\n")+"\n\nVERIFY YOUR CERTIFICATE\n"+verifyUrl+"\n\nWHAT TO DO NEXT\n1. Download and securely keep your attached documents.\n2. Review your personal and examination details.\n3. Share the verification link when your documents need to be checked.\n4. Contact certificate@getienglish.com for corrections or questions, including your candidate and certificate IDs.\n\nThank you for choosing GETI. We wish you continued success in your future studies and professional endeavours.\n\nWarm regards,\nGETI Examination Department\nGlobal English Teaching Institute\nhttps://getienglish.com/";
 return {htmlContent,textContent};
}


const MAX_PREP_FAILURES=12;
const STALE_GENERATION_MS=180000;
async function authorizedJob(req:Request){
 const internal=Deno.env.get("GOOGLE_SHEETS_SHARED_SECRET")||"";
 if(internal.length>=16&&req.headers.get("x-geti-internal")===internal)return true;
 const token=req.headers.get("x-geti-job-key")||"";
 if(token.length<32)return false;
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(token)))).map(x=>x.toString(16).padStart(2,"0")).join("");
 const {data,error}=await sb.from("geti_daily_dispatch_auth").select("secret_sha256").eq("id",1).single();
 return !error&&data?.secret_sha256===digest;
}
Deno.serve(async(req:Request)=>{
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors});
 if(req.method==="POST"&&["certificate_pdf","document_pdf"].includes(new URL(req.url).searchParams.get("action")||""))return downloadOfficialCertificate(req);
 if(req.method!=="POST")return json({error:"Not allowed"},405);
 if(!await authorizedJob(req))return json({error:"Unauthorized"},401);
 let body:any;try{body=await req.json();}catch{return json({error:"Invalid request"},400);}
 const candidate=clean(body.candidate_id);if(!candidate||candidate.length>120)return json({error:"Invalid candidate"},400);
 const resendId=body.resend_request_id==null?"":String(body.resend_request_id).toLowerCase();
 if(resendId&&!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(resendId))return json({error:"Invalid resend request"},400);
 const kind=resendId?"CERTIFICATE_DOCUMENTS_RESEND:"+resendId:"CERTIFICATE_DOCUMENTS";
 let job:any=null,providerStarted=false;
 async function save(status:string,extra:Record<string,unknown>={}){
  if(!job)return;
  const {data,error}=await sb.from(tab).update({status,updated_at:new Date().toISOString(),...extra}).eq("id",job.id).eq("status",job.status).eq("attempts",job.attempts).eq("updated_at",job.updated_at).is("sent_at",null).select("id,status,attempts,updated_at").maybeSingle();
  if(error||!data)throw Error("Notification state changed");job=data;
 }
 try{
  const {data:r,error}=await sb.from("exam_results").select("id,user_id,candidate_id,name,email,nationality,country,program,exam_hours,percentage,status,certificate_id,subjects,created_at").eq("candidate_id",candidate).eq("status","PASSED").maybeSingle();
  if(error)throw error;if(!r?.user_id||!r.email||!r.name||!Number.isFinite(Number(r.percentage)))return json({status:"NOT_ELIGIBLE"});
  const {data:app,error:ae}=await sb.from("geti_certificate_applications").select("id,status").eq("exam_result_id",r.id).eq("user_id",r.user_id).maybeSingle();if(ae)throw ae;
  if((!app||!["SUBMITTED","APPROVED"].includes(app.status))&&!/^GETI-CERT\d{5,12}$/i.test(clean(r.certificate_id)))return json({status:"APPLICATION_REQUIRED"});
  const existing=await sb.from(tab).select("id,status,attempts,sent_at,updated_at,error").eq("candidate_id",candidate).eq("notification_type",kind).maybeSingle();
  if(existing.error)throw existing.error;
  const prev=existing.data;
  if(prev?.sent_at||prev?.status==="SENT")return json({status:"ALREADY_SENT"});
  // Never automatically retry an ambiguous provider outcome.
  if(prev?.status==="SENDING")return json({status:"SENDING"});
  if(prev?.status==="FAILED")return json({status:"FAILED_NEEDS_REVIEW"});
  if(prev?.status==="GENERATING"&&Date.now()-Date.parse(prev.updated_at)<STALE_GENERATION_MS)return json({status:"GENERATING"});
  if(prev&&Number(prev.attempts||0)>=MAX_PREP_FAILURES)return json({status:"RETRY_LIMIT"});
  const subject="GETI Official Documents - PASSED - "+r.program;
  const stamp=new Date().toISOString();
  const payload={candidate_id:candidate,email:r.email,recipient_name:r.name,program:r.program,percentage:r.percentage,notification_type:kind,sender_email:sender,subject,status:"GENERATING",attempts:Number(prev?.attempts||0)+1,updated_at:stamp,error:null};
  const claim=prev?await sb.from(tab).update(payload).eq("id",prev.id).eq("status",prev.status).eq("attempts",prev.attempts).eq("updated_at",prev.updated_at).is("sent_at",null).select("id,status,attempts,updated_at").maybeSingle():await sb.from(tab).insert(payload).select("id,status,attempts,updated_at").maybeSingle();
  if(claim.error){if(claim.error.code==="23505")return json({status:"GENERATING"});throw claim.error;}if(!claim.data)return json({status:"GENERATING"});job=claim.data;
  const official=await verify(r);
  if(!official){await save("PREPARING",{error:"Official issuance pending"});return json({status:"ISSUANCE_PENDING"});}
  const id=official.id,types=documentTypes(r);
  const {data:stored,error:storageError}=await sb.storage.from(issuedBucket).list(documentFolder(r,official),{limit:100});
  if(storageError)throw storageError;
  const available=new Set((stored||[]).map(x=>x.name));
  const missing=types.find(type=>!available.has(documentFileName(type,r)));
  // Exactly one heavy renderer per invocation. A durable object is the checkpoint.
  if(missing){
   await exactDocument(r,official,missing);
   await save("PREPARING",{attempts:0,error:null});
   return json({status:"PREPARING",completed:missing,remaining:types.filter(t=>t!==missing&&!available.has(documentFileName(t,r))).length});
  }
  const apiKey=Deno.env.get("BREVO_API_KEY")||Deno.env.get("SENDINBLUE_API_KEY");if(!apiKey)throw Error("Mail provider configuration missing");
  // This invocation only reads already-issued files. No PDF renderer here.
  const attachment=[];
  for(const type of types){attachment.push({name:issuedFilename(r,official,type),content:base64(await exactDocument(r,official,type,false))});}
  const {htmlContent,textContent}=certificateEmail(r,official);
  const requestBody=JSON.stringify({headers:{idempotencyKey:job.id},sender:{name:"Global English Teaching Institute (GETI)",email:sender},to:[{email:r.email,name:r.name}],subject,htmlContent,textContent,attachment});
  // Commit the irreversible send boundary before contacting the provider.
  await save("SENDING",{provider:"brevo",error:"Provider outcome not yet confirmed"});
  providerStarted=true;
  const res=await fetch("https://api.brevo.com/v3/smtp/email",{method:"POST",headers:{"api-key":apiKey,"Content-Type":"application/json","Accept":"application/json"},body:requestBody,signal:AbortSignal.timeout(30000)});
  if(!res.ok){
   if(res.status===429){await save("PREPARING",{error:"Mail provider rate limited"});return json({status:"RETRY",reason:"RATE_LIMIT"},429);}
   if(res.status>=400&&res.status<500){await save("FAILED",{error:"Mail provider HTTP "+res.status});return json({status:"FAILED"},502);}
   await save("SENDING",{error:"Provider outcome unconfirmed; HTTP "+res.status});return json({status:"SENDING"},502);
  }
  await save("SENT",{provider:"brevo",sent_at:new Date().toISOString(),error:null});
  return json({status:"SENT"});
 }catch(e){
  console.error("GETI document delivery failed",e instanceof Error?e.name:"database error");
  if(job)try{await save(providerStarted?"SENDING":"PREPARING",{error:providerStarted?"Provider outcome unconfirmed; check Brevo before retrying":"Document preparation failed; will retry"});}catch{}
  return json({status:"FAILED"},503);
 }
});
