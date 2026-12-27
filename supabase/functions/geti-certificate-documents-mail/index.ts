
import {createClient} from "https://esm.sh/@supabase/supabase-js@2.112.4";
import {makeOfficialCertificatePdf} from "./official-certificate.ts";
import {makeAcademicTranscriptPdf,makeRecommendationPdf} from "./academic-documents.ts";
import {makePremiumCertificatePdf} from "./premium-certificate.ts";
const url=Deno.env.get("SUPABASE_URL")!,key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const sb=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
const tab="exam_email_notifications",kind="CERTIFICATE_DOCUMENTS",sender="certificate@getienglish.com";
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
const documentLabels={certificate:"Certificate",transcript:"Academic-Transcript",recommendation:"Letter-of-Recommendation",premium:"Premium-Certificate"};
function premiumFamily(r:any){const f=family(r.program);return f==="TEFL"||f==="TESOL"?f:null;}
function documentTypes(r:any){return premiumFamily(r)?["certificate","transcript","recommendation","premium"]:["certificate","transcript","recommendation"];}
async function makePdf(r:any,official:any,type:string){
 if(type==="certificate")return makeOfficialCertificatePdf(r,official);
 if(type==="transcript")return makeAcademicTranscriptPdf(r,official);
 if(type==="recommendation")return makeRecommendationPdf(r,official);
 if(type==="premium"){const f=premiumFamily(r);if(!f)throw Error("Premium certificate not available for this examination");return makePremiumCertificatePdf(r,official,f);}
 throw Error("Unknown document type");
}
// An issued PDF is immutable. The official preview, download, and mail all read
// this same object from the existing private PDF-only bucket. Never overwrite it.
const issuedBucket="geti-certificates";
function missingObject(error:any){
 const status=String(error?.statusCode??error?.status??"");
 return status==="404"||/^(?:not_found|no_such_key|object_not_found)$/i.test(String(error?.code??""))||/object not found|no such key|not found/i.test(String(error?.message??""));
}
async function exactDocument(r:any,official:any,type:string){
 if(!documentTypes(r).includes(type))throw Error("Document unavailable for this examination");
 const id=norm(official.id),owner=String(r.user_id??""),resultId=String(r.id??"");
 if(!/^[a-f0-9-]{36}$/i.test(owner)||!/^\d+$/.test(resultId)||!/^GETI-CERT\d{5,12}$/.test(id))throw Error("Invalid issued document identity");
 const path="official-pdf-v1/"+owner+"/"+resultId+"/"+id+"/"+type+".pdf";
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
  if(!app||!["SUBMITTED","APPROVED"].includes(app.status))return pdfJson({error:"Certificate application required"},403);
  const official=await verify(r);if(!official)return pdfJson({error:"Official certificate issuance pending"},409);
  const pdf=await exactDocument(r,official,type);
  return new Response(pdf,{headers:{...cors,"Content-Type":"application/pdf","Content-Disposition":'attachment; filename="GETI-'+documentLabels[type as keyof typeof documentLabels]+'-'+official.id+'.pdf"',"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});
 }catch(e){console.error("GETI official PDF download failed",e instanceof Error?e.name:"database error");return pdfJson({error:"Certificate temporarily unavailable. Please retry."},503);}
}
Deno.serve(async(req:Request)=>{
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors});
 if(req.method==="POST"&&["certificate_pdf","document_pdf"].includes(new URL(req.url).searchParams.get("action")||""))return downloadOfficialCertificate(req);
 if(req.method!=="POST")return json({error:"Not allowed"},405);
 const secret=Deno.env.get("GOOGLE_SHEETS_SHARED_SECRET")||"";
 if(secret.length<16||req.headers.get("x-geti-internal")!==secret)return json({error:"Unauthorized"},401);
 let body:any;try{body=await req.json();}catch{return json({error:"Invalid request"},400);}
 const candidate=clean(body.candidate_id);if(!candidate||candidate.length>120)return json({error:"Invalid candidate"},400);
 let job:any=null,providerStarted=false;
 try{
  const {data:r,error}=await sb.from("exam_results").select("id,user_id,candidate_id,name,email,nationality,country,program,exam_hours,percentage,status,certificate_id,subjects,created_at").eq("candidate_id",candidate).eq("status","PASSED").maybeSingle();
  if(error)throw error;if(!r?.user_id||!r.email||!r.name||!Number.isFinite(Number(r.percentage)))return json({status:"NOT_ELIGIBLE"});
  const {data:app,error:ae}=await sb.from("geti_certificate_applications").select("id,status").eq("exam_result_id",r.id).eq("user_id",r.user_id).maybeSingle();if(ae)throw ae;
  if(!app||!["SUBMITTED","APPROVED"].includes(app.status))return json({status:"APPLICATION_REQUIRED"});
  const existing=await sb.from(tab).select("id,status,attempts,sent_at,updated_at").eq("candidate_id",candidate).eq("notification_type",kind).maybeSingle();
  if(existing.error)throw existing.error;if(existing.data?.sent_at||existing.data?.status==="SENT")return json({status:"ALREADY_SENT"});
  if(existing.data?.status==="SENDING")return json({status:"SENDING"});
  const official=await verify(r);if(!official)return json({status:"ISSUANCE_PENDING"});
  const apiKey=Deno.env.get("BREVO_API_KEY")||Deno.env.get("SENDINBLUE_API_KEY");if(!apiKey)throw Error("Mail provider configuration missing");
  const subject="GETI Official Documents - PASSED - "+r.program;
  const stamp=new Date().toISOString();
  const payload={candidate_id:candidate,email:r.email,recipient_name:r.name,program:r.program,percentage:r.percentage,notification_type:kind,sender_email:sender,subject,status:"SENDING",attempts:(existing.data?.attempts||0)+1,updated_at:stamp};
  const claim=existing.data?await sb.from(tab).update(payload).eq("id",existing.data.id).eq("status",existing.data.status).select("id").maybeSingle():await sb.from(tab).insert(payload).select("id").maybeSingle();
  if(claim.error){if(claim.error.code==="23505")return json({status:"SENDING"});throw claim.error;}if(!claim.data)return json({status:"SENDING"});job=claim.data;
  const id=official.id;
  const attachment=[];for(const type of documentTypes(r)){const label=documentLabels[type as keyof typeof documentLabels];attachment.push({name:"GETI-"+label+"-"+id+".pdf",content:base64(await exactDocument(r,official,type))});}
  const textContent="Dear "+r.name+",\n\nCongratulations! You have successfully passed your "+r.program+" examination with "+r.percentage+"%. Your certificate application is complete and the official certificate has been verified.\n\nAttached are your Official Certificate, Academic Transcript, "+(premiumFamily(r)?"Letter of Recommendation, and Premium Certificate":"and Letter of Recommendation")+" (PDF).\n\nCandidate ID: "+candidate+"\nCertificate ID: "+id+"\nVerify: https://getienglish.com/?verify="+encodeURIComponent(id)+"\n\nBest regards,\nGETI Examination Department\nGlobal English Teaching Institute";
  providerStarted=true;
  const res=await fetch("https://api.brevo.com/v3/smtp/email",{method:"POST",headers:{"api-key":apiKey,"Content-Type":"application/json","Accept":"application/json"},body:JSON.stringify({sender:{name:"Global English Teaching Institute (GETI)",email:sender},to:[{email:r.email,name:r.name}],subject,textContent,attachment}),signal:AbortSignal.timeout(30000)});
  if(!res.ok){await sb.from(tab).update({status:"FAILED",error:"Mail provider HTTP "+res.status,updated_at:new Date().toISOString()}).eq("id",job.id);return json({status:"FAILED"},502);}
  const logged=await sb.from(tab).update({status:"SENT",provider:"brevo",sent_at:new Date().toISOString(),error:null,updated_at:new Date().toISOString()}).eq("id",job.id);if(logged.error)throw logged.error;
  return json({status:"SENT"});
 }catch(e){console.error("GETI document delivery failed",e instanceof Error?e.name:"database error");if(job)await sb.from(tab).update({status:providerStarted?"SENDING":"FAILED",error:providerStarted?"Provider outcome unconfirmed; check Brevo before retrying":"Document generation failed",updated_at:new Date().toISOString()}).eq("id",job.id);return json({status:"FAILED"},503);}
});
