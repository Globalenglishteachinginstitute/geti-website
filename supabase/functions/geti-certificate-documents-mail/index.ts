
import {createClient} from "https://esm.sh/@supabase/supabase-js@2.112.4";
import {makeOfficialCertificatePdf} from "./official-certificate.ts";
import {makeAcademicTranscriptPdf,makeRecommendationPdf,getiExamCertificateFamily,isAdvancedStepTranscript} from "./academic-documents.ts";
import {makePremiumCertificatePdf} from "./premium-certificate.ts";
const url=Deno.env.get("SUPABASE_URL")!,key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const sb=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
const tab="exam_email_notifications",sender="certificate@getienglish.com";
const clean=(v:unknown)=>String(v??"").trim().replace(/\s+/g," ");
const norm=(v:unknown)=>clean(v).normalize("NFKC").toUpperCase();
const nation=(v:unknown)=>/^(MALAGASY|MALGACHE|MADAGASCAR|MADAGASIKARA)$/.test(norm(v))?"MADAGASCAR":norm(v);
const programTitle=(v:unknown)=>String(v??"").split(/this\s+certificate\s+confirms/i)[0].trim();
const hours=(v:unknown)=>{const t=norm(programTitle(v)),m=t.match(/(?:^|\D)(\d{1,4})\s*[-–—]?\s*(?:HOURS?|HRS?|H)\b/);return m?Number(m[1]):/^\d{1,4}$/.test(t)?Number(t):0;};
function family(v:unknown){
 const raw=norm(programTitle(v)).replace(/\b\d{1,4}\s*[-–—]?\s*(?:HOURS?|HRS?|H)\b/g," ").replace(/[^A-Z0-9]+/g," ").replace(/\b(?:GETI|OFFICIAL|CERTIFICATE|EXAMINATION|EXAM|PROGRAMME|PROGRAM|COURSE|TRAINING|CERTIFICATION|QUALIFICATION|PASSED|COMPLETION|ACHIEVEMENT)\b/g," ").trim().replace(/\s+/g," ");
 if(/^(?:(?:CEFR|LEVEL|ENGLISH|LANGUAGE)\s+)*A2(?:\s+(?:CEFR|LEVEL|ENGLISH|LANGUAGE))*$/.test(raw))return "A2";
 const t=raw.replace(/\b(?:CEFR|LEVEL|[ABC][12])\b/g," ").trim().replace(/\s+/g," ");
 if(/\bTEFL\b|TEACHING ENGLISH AS A FOREIGN LANGUAGE/.test(t)&&!/\b(TESOL|TESL|TEYL|TEAL|TOEFL)\b/.test(t))return "TEFL";
 if(/\bTESOL\b|TEACHING ENGLISH TO SPEAKERS OF OTHER LANGUAGES/.test(t)&&!/\b(TEFL|TESL|TEYL|TEAL|TOEFL)\b/.test(t))return "TESOL";
 const aliases:Record<string,string>={"TEACHING ENGLISH AS A SECOND LANGUAGE":"TESL","TESL TEACHING ENGLISH AS A SECOND LANGUAGE":"TESL","TEACHING ENGLISH AS A SECOND LANGUAGE TESL":"TESL","TEACHING ENGLISH AS AN ADDITIONAL LANGUAGE":"TEAL","TEAL TEACHING ENGLISH AS AN ADDITIONAL LANGUAGE":"TEAL","TEACHING ENGLISH AS AN ADDITIONAL LANGUAGE TEAL":"TEAL","TEACHING ENGLISH TO YOUNG LEARNERS":"TEYL","TEYL TEACHING ENGLISH TO YOUNG LEARNERS":"TEYL","TEACHING ENGLISH TO YOUNG LEARNERS TEYL":"TEYL","ENGLISH LANGUAGE PROFICIENCY":"ENGLISH PROFICIENCY","ENGLISH LANGUAGE PROFICIENCY IN":"ENGLISH PROFICIENCY","ENGLISH PROFICIENCY IN":"ENGLISH PROFICIENCY","INTERNATIONAL ENGLISH LANGUAGE PROFICIENCY":"ENGLISH PROFICIENCY","INTERNATIONAL ENGLISH LANGUAGE PROFICIENCY IN":"ENGLISH PROFICIENCY","INTERNATIONAL ENGLISH PROFICIENCY":"ENGLISH PROFICIENCY","EXPERT IN":"EXPERT","ENGLISH EXPERT IN":"EXPERT","EXPERT ENGLISH IN":"EXPERT","PROFICIENCY OF ENGLISH":"ENGLISH PROFICIENCY","ENGLISH PROFICIENCY ASSESSMENT":"ENGLISH PROFICIENCY","EXPERT ENGLISH":"EXPERT","ENGLISH EXPERT":"EXPERT","CALL CENTRE ENGLISH":"CALL CENTER ENGLISH","TOUR GUIDE":"TOUR GUIDE FORMATION","TOUR GUIDING":"TOUR GUIDE FORMATION"};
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
// Regenerate revised Official Certificates and non-TEFL/TESOL transcripts; preserve other document paths.
function documentFileName(type:string,r:any){if(type==="certificate"&&["ENGLISH PROFICIENCY","EXPERT"].includes(getiExamCertificateFamily(r.program)))return "certificate-cefr-verification-v7.pdf";if(type==="certificate")return "certificate-verification-v6.pdf";if(type==="transcript"&&!["TEFL","TESOL"].includes(getiExamCertificateFamily(r.program)))return "transcript-v5.pdf";if(isAdvancedStepTranscript(r)){if(type==="transcript")return "transcript-v4.pdf";if(type==="recommendation")return "recommendation-v2.pdf";}return type==="premium"?(premiumFamily(r)==="TESOL"?"premium-tesol-quality-v3.pdf":"premium-tefl-logo-v3.pdf"):type+".pdf";}
function missingObject(error:any){
 const status=String(error?.statusCode??error?.status??"");
 return status==="404"||/^(?:not_found|no_such_key|object_not_found)$/i.test(String(error?.code??""))||/object not found|no such key|not found/i.test(String(error?.message??""));
}
// Verify the server-created administration provenance before allowing accountless documents.
async function manualDocumentOwner(r:any){
 if(!Array.isArray(r?.subjects)||!r.subjects.length||!r.subjects.every((s:any)=>s.assessment_basis==="VERIFIED_PERCENTAGE"))return null;
 const {data,error}=await sb.from("exam_registrations").select("candidate_id,metadata,full_name,email,exam_name,exam_hours,status,deleted_at").eq("candidate_id",r.candidate_id).maybeSingle();
 if(error)throw error;
 const meta=data?.metadata;
 if(!data||data.deleted_at||data.status!=="COMPLETED"||meta?.source!=="ADMIN_VERIFIED_ASSESSMENT"||meta.verified!==true||String(meta.evidence_reference||"").length<3||! /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(String(meta.request_id||""))||clean(data.email).toLowerCase()!==clean(r.email).toLowerCase()||data.full_name!==r.name||data.exam_name!==r.program||data.exam_hours!==r.exam_hours)return null;
 return "manual-"+String(meta.request_id);
}
function documentFolder(r:any,official:any){
 const id=norm(official.id),owner=String(r._manualOwner??r.user_id??''),resultId=String(r.id??'');
 if(!/^(?:manual-)?[a-f0-9-]{36}$/i.test(owner)||!/^\d+$/.test(resultId)||!/^GETI-CERT\d{5,12}$/.test(id))throw Error('Invalid issued document identity');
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
 const matches=body.results.filter((x:any)=>{const ds=[...new Set([x.hours,x.program,x.certificate].map(hours).filter(Boolean))];return norm(x.id)===id&&norm(x.name)===norm(r.name)&&!!nation(r.nationality||r.country)&&nation(x.nationality)===nation(r.nationality||r.country)&&!!f&&[x.program,x.certificate,x.type].some(v=>family(v)===f)&&ds.length<=1&&(!duration||(ds.length===1&&ds[0]===duration));});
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
  const manualOwner=await manualDocumentOwner(r);if(manualOwner)(r as any)._manualOwner=manualOwner;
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
function certificateEmail(r:any,official:any,links:Record<string,string>={}){
 const name=clean(r.name), program=clean(r.program),candidate=clean(r.candidate_id),id=clean(official.id),score=String(r.percentage)+"%",duration=hours(r.exam_hours)||hours(r.program);
 const verifyUrl="https://getienglish.com/?verify="+encodeURIComponent(id);
 const documentInfo={
  certificate:["Official Certificate","Your official GETI certificate records your successful completion of the examination and the certificate reference available through the GETI verification page."],
  transcript:["Academic Transcript","A detailed academic record of your examination performance and the results recorded for your programme."],
  recommendation:["Letter of Recommendation","A supporting letter from GETI that you may include with your professional or academic documentation."],
  premium:["Premium Certificate","Your additional premium-format certificate for the TEFL or TESOL programme."]
 };
 const types=documentTypes(r), docs=types.map(type=>documentInfo[type as keyof typeof documentInfo]);
 const fields=[["Candidate name",name],["Programme / examination",program],...(duration&&!(r._manualOwner&&/^(expert|english proficiency)(?: exam)?$/i.test(program))?[["Training hours",duration+" hours"]]:[]),["Final score",score],["Examination result","PASSED"],["Candidate ID",candidate],["Certificate ID",id]];
 const rows=fields.map(([label,value],i)=>'<tr><td style="padding:12px 14px;border-bottom:1px solid #e2e8f0;color:#475569;font-size:13px;width:42%;background:'+(i%2?"#f8fafc":"#ffffff")+'">'+escapeEmail(label)+'</td><td style="padding:12px 14px;border-bottom:1px solid #e2e8f0;font-weight:bold;color:#142a4e;font-size:14px;overflow-wrap:anywhere;background:'+(i%2?"#f8fafc":"#ffffff")+'">'+escapeEmail(value)+'</td></tr>').join("");
 const colors:Record<string,{accent:string,soft:string}>={certificate:{accent:"#194a82",soft:"#edf4fd"},transcript:{accent:"#08786d",soft:"#e9faf7"},recommendation:{accent:"#71529b",soft:"#f4effb"},premium:{accent:"#996812",soft:"#fff6e1"}};
 const documentRows=docs.map(([title,description],i)=>{
  const type=types[i],palette=colors[type],filename=issuedFilename(r,official,type),link=links[type];
  return '<tr><td style="padding:0 0 13px;"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border:1px solid #dce5f0;background:#ffffff;border-radius:10px;"><tr><td style="padding:17px 17px 0;"><table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td width="48" valign="top"><table role="presentation" cellpadding="0" cellspacing="0"><tr><td align="center" bgcolor="'+palette.soft+'" style="width:42px;height:46px;border-radius:8px;font-size:12px;font-weight:bold;color:'+palette.accent+';">PDF</td></tr></table></td><td valign="top" style="padding-left:10px;"><p style="margin:0;color:#142a4e;font-size:17px;line-height:23px;font-weight:bold;">'+escapeEmail(title)+'</p><p style="margin:4px 0 7px;color:#475569;font-size:13px;line-height:20px;">'+escapeEmail(description)+'</p><p style="margin:0;color:#64748b;font-size:11px;line-height:17px;overflow-wrap:anywhere;word-break:break-word;">'+escapeEmail(filename)+'</p></td></tr></table></td></tr><tr><td align="center" style="padding:14px 17px 16px;">'+(link?'<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" bgcolor="'+palette.accent+'" style="border-radius:7px;"><a href="'+escapeEmail(link)+'" style="display:block;padding:12px 15px;color:#ffffff!important;font-size:14px;line-height:20px;font-weight:bold;text-decoration:none;border-radius:7px;">Download '+escapeEmail(title)+' (PDF) &#8595;</a></td></tr></table>':'<p style="margin:0;color:#475569;font-size:13px;">Available as a PDF attachment</p>')+'</td></tr></table></td></tr>';
 }).join("");
 const htmlContent='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>GETI Official Documents</title><style>@media only screen and (max-width:480px){.pad{padding-left:16px!important;padding-right:16px!important}.hero{font-size:24px!important;line-height:30px!important}}</style></head><body style="margin:0;padding:0;background:#edf2f7;font-family:Arial,Helvetica,sans-serif;color:#25354c;"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" bgcolor="#edf2f7"><tr><td align="center" style="padding:20px 8px;"><!--[if mso]><table role="presentation" width="620"><tr><td><![endif]--><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:620px;background:#fff;border:1px solid #dce5f0;border-radius:14px;overflow:hidden;"><tr><td class="pad" style="background:#142a4e;padding:24px 28px;text-align:center;border-top:5px solid #d4ae5c;"><img src="https://getienglish.com/geti-logo.png" alt="GETI" width="65" style="display:block;margin:0 auto 12px;width:65px;height:auto;background:#fff;border:3px solid #fff;border-radius:9px;"><p style="margin:0 0 5px;color:#e9c877;font-size:28px;font-weight:bold;letter-spacing:3px;">GETI</p><p style="margin:0;color:#ffffff;font-size:18px;font-weight:bold;line-height:24px;">Global English Teaching Institute</p><p style="margin:8px 0 0;color:#cbd9ed;font-size:11px;line-height:17px;letter-spacing:1px;">EXAMINATION AND CERTIFICATION DEPARTMENT</p></td></tr><tr><td class="pad" style="padding:25px 26px;text-align:center;background:#f3f7fc;border-bottom:1px solid #dce5f0;"><span style="display:inline-block;padding:7px 16px;color:#166534;background:#dcfce7;border:1px solid #86efac;border-radius:20px;font-size:12px;font-weight:bold;">PASSED</span><h1 class="hero" style="margin:13px 0 6px;font-size:29px;line-height:36px;color:#142a4e;">Congratulations, '+escapeEmail(name)+'!</h1><p style="margin:0;color:#475569;font-size:15px;line-height:23px;">'+escapeEmail(program)+'</p><p style="margin:12px 0 2px;font-size:38px;line-height:44px;color:#166534;font-weight:bold;">'+escapeEmail(score)+'</p><p style="margin:0;color:#64748b;font-size:12px;">FINAL EXAMINATION SCORE</p></td></tr><tr><td class="pad" style="padding:23px 26px 0;"><p style="margin:0 0 19px;color:#334155;font-size:15px;line-height:24px;">Your certificate application is complete and your official certificate has been verified in the GETI certificate register. Your issued documents are available below.</p><h2 style="margin:0 0 11px;font-size:19px;color:#142a4e;">Examination and certificate details</h2><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border:1px solid #dce5f0;border-radius:7px;overflow:hidden;">'+rows+'</table></td></tr><tr><td class="pad" style="padding:23px 26px 12px;"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f0f4f9;border:1px solid #dce5f0;border-radius:12px;"><tr><td class="pad" align="center" style="padding:20px 16px 10px;"><h2 style="margin:0 0 7px;font-size:22px;line-height:28px;color:#142a4e;">Your official documents</h2><p style="margin:0;color:#475569;font-size:14px;line-height:22px;">'+docs.length+' PDF documents — download individually</p></td></tr><tr><td style="padding:8px 12px 0;"><table role="presentation" width="100%" cellspacing="0" cellpadding="0">'+documentRows+'</table></td></tr><tr><td align="center" style="padding:0 15px 16px;"><p style="margin:0;font-size:12px;line-height:19px;color:#475569;">Download links, where available, expire after 7 days. The same files are also attached to this email. Keep your documents securely and do not share private download links.</p></td></tr></table></td></tr><tr><td class="pad" style="padding:10px 26px 24px;"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#edf4fd;border:1px solid #d4e3f5;border-radius:9px;"><tr><td align="center" style="padding:19px 16px;"><h2 style="margin:0 0 8px;color:#142a4e;font-size:19px;">Verify your certificate</h2><p style="margin:0 0 13px;color:#475569;font-size:14px;line-height:21px;">Use your official certificate reference to confirm authenticity.</p><a href="'+escapeEmail(verifyUrl)+'" style="display:inline-block;background:#194a82;color:#ffffff!important;border-radius:7px;padding:12px 21px;text-decoration:none;font-size:14px;font-weight:bold;">Verify Certificate</a></td></tr></table><h2 style="margin:23px 0 8px;color:#142a4e;font-size:18px;">What to do next</h2><ol style="margin:0 0 18px;padding-left:22px;color:#334155;font-size:14px;line-height:23px;"><li>Download and securely keep your documents.</li><li>Review your name, programme, score and certificate details.</li><li>Use your certificate ID or verification link when sharing your documents with employers or educational institutions.</li><li>If corrections are needed, contact the certificate department with your candidate and certificate IDs.</li></ol><p style="margin:0 0 13px;color:#334155;font-size:15px;line-height:24px;">Congratulations on your achievement. Thank you for choosing GETI as part of your learning journey.</p><p style="margin:0;font-size:14px;line-height:22px;">Warm regards,<br><strong style="color:#142a4e;">GETI Examination Department</strong><br>Global English Teaching Institute</p></td></tr><tr><td style="background:#142a4e;padding:23px 20px;text-align:center;border-top:4px solid #d4ae5c;color:#dbe7f5;font-size:12px;line-height:20px;"><strong style="color:#fff;font-size:14px;">Global English Teaching Institute (GETI)</strong><br>Certificate support: <a href="mailto:certificate@getienglish.com" style="color:#e9c877;">certificate@getienglish.com</a><br><a href="https://getienglish.com/" style="color:#e9c877;">getienglish.com</a></td></tr></table><!--[if mso]></td></tr></table><![endif]--></td></tr></table></body></html>';
 const textContent="Dear "+name+",\n\nCongratulations! You have successfully passed your "+program+" examination with "+score+". On behalf of the Global English Teaching Institute (GETI), we congratulate you on this important milestone in your learning journey. Your certificate application is complete and the official certificate has been verified in the GETI certificate register.\n\nEXAMINATION AND CERTIFICATE DETAILS\n"+fields.map(([k,v])=>k+": "+v).join("\n")+"\n\nYOUR ATTACHED DOCUMENTS ("+docs.length+" PDFs)\n"+docs.map(([k,v],i)=>k+" — "+v+(links[types[i]]?"\nDownload PDF (expires after 7 days): "+links[types[i]]:"")).join("\n")+"\n\nVERIFY YOUR CERTIFICATE\n"+verifyUrl+"\n\nWHAT TO DO NEXT\n1. Download and securely keep your attached documents.\n2. Review your personal and examination details.\n3. Share the verification link when your documents need to be checked.\n4. Contact certificate@getienglish.com for corrections or questions, including your candidate and certificate IDs.\n\nThank you for choosing GETI. We wish you continued success in your future studies and professional endeavours.\n\nWarm regards,\nGETI Examination Department\nGlobal English Teaching Institute\nhttps://getienglish.com/";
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
  if(error)throw error;if(!r?.email||!r.name||!Number.isFinite(Number(r.percentage)))return json({status:"NOT_ELIGIBLE"});
  const manualOwner=await manualDocumentOwner(r);if(manualOwner)(r as any)._manualOwner=manualOwner;
  if(!r.user_id&&!manualOwner)return json({status:"NOT_ELIGIBLE"});
  if(!manualOwner){
    const {data:app,error:ae}=await sb.from("geti_certificate_applications").select("id,status").eq("exam_result_id",r.id).eq("user_id",r.user_id).maybeSingle();if(ae)throw ae;
    if((!app||!["SUBMITTED","APPROVED"].includes(app.status))&&!/^GETI-CERT\d{5,12}$/i.test(clean(r.certificate_id)))return json({status:"APPLICATION_REQUIRED"});
  }
  if(!/^GETI-CERT\d{5,12}$/i.test(clean(r.certificate_id)))return json({status:"ISSUANCE_PENDING"});
  const existing=await sb.from(tab).select("id,status,attempts,sent_at,updated_at,error").eq("candidate_id",candidate).eq("notification_type",kind).maybeSingle();
  if(existing.error)throw existing.error;
  const prev=existing.data;
  if(prev?.sent_at||prev?.status==="SENT")return json({status:"ALREADY_SENT"});
  // Never automatically retry an ambiguous provider outcome.
  if(prev?.status==="SENDING")return json({status:"SENDING"});
  if(prev?.status==="FAILED")return json({status:"FAILED_NEEDS_REVIEW"});
  if(prev?.status==="GENERATING"&&Date.now()-Date.parse(prev.updated_at)<STALE_GENERATION_MS)return json({status:"GENERATING"});
  let verifiedPending:any=null;
  if(prev?.status==="PREPARING"&&prev.error==="Official issuance pending"){
    // Registry mismatches must never produce official documents. Back off the
    // persistent check so one unresolved register row cannot starve other mail.
    let verificationUnavailable=false;
    try{verifiedPending=await verify(r);}catch{verificationUnavailable=true;}
    if(!verifiedPending){
     const {error:waitError}=await sb.from(tab).update({updated_at:new Date().toISOString()}).eq("id",prev.id).eq("status",prev.status).eq("attempts",prev.attempts).eq("updated_at",prev.updated_at).is("sent_at",null);
     if(waitError)throw waitError;
     return json({status:verificationUnavailable?"REGISTER_UNAVAILABLE":"ISSUANCE_PENDING"},verificationUnavailable?503:200);
    }
   }
  if(prev&&!verifiedPending&&Number(prev.attempts||0)>=MAX_PREP_FAILURES)return json({status:"RETRY_LIMIT"});
  const subject="GETI Official Documents - PASSED - "+r.program;
  const stamp=new Date().toISOString();
  const payload={candidate_id:candidate,email:r.email,recipient_name:r.name,program:r.program,percentage:r.percentage,notification_type:kind,sender_email:sender,subject,status:"GENERATING",attempts:(verifiedPending?0:Number(prev?.attempts||0))+1,updated_at:stamp,error:null};
  const claim=prev?await sb.from(tab).update(payload).eq("id",prev.id).eq("status",prev.status).eq("attempts",prev.attempts).eq("updated_at",prev.updated_at).is("sent_at",null).select("id,status,attempts,updated_at").maybeSingle():await sb.from(tab).insert(payload).select("id,status,attempts,updated_at").maybeSingle();
  if(claim.error){if(claim.error.code==="23505")return json({status:"GENERATING"});throw claim.error;}if(!claim.data)return json({status:"GENERATING"});job=claim.data;
  // A current verified account must own the registered online recipient.
  // Admin-entered offline assessments use the separately verified registration.
  if(!manualOwner){
   const {data:owner,error:ownerError}=await sb.auth.admin.getUserById(r.user_id);
   if(ownerError)throw Error("Recipient account verification unavailable");
   if(!owner?.user?.email_confirmed_at||!owner.user.email||clean(owner.user.email).toLowerCase()!==clean(r.email).toLowerCase()){
    await save("FAILED",{error:"Recipient review required: registered email does not match a verified account"});
    return json({status:"RECIPIENT_REVIEW_REQUIRED"},409);
   }
  }
  // A transient outage of the authoritative Google Sheets registry must not
  // consume all PDF rendering attempts. Reuse the existing durable registry
  // backoff: the cron rechecks this state without incrementing attempts.
  let official=verifiedPending;
  if(!official){
   try{official=await verify(r);}
   catch{
    await save("PREPARING",{error:"Official issuance pending"});
    return json({status:"REGISTER_UNAVAILABLE"},503);
   }
  }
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
  // Sign only the same immutable, private PDFs already attached to this authorized email.
  // Link creation is optional: a storage signing error must not prevent attachment delivery.
  const links:Record<string,string>={};
  await Promise.all(types.map(async type=>{
   try{
    const path=documentFolder(r,official)+"/"+documentFileName(type,r);
    const {data,error}=await sb.storage.from(issuedBucket).createSignedUrl(path,7*24*60*60,{download:issuedFilename(r,official,type)});
    if(!error&&data?.signedUrl)links[type]=data.signedUrl;
   }catch{console.warn("GETI document download link unavailable");}
  }));
  const {htmlContent,textContent}=certificateEmail(r,official,links);
  const requestBody=JSON.stringify({headers:{idempotencyKey:job.id},tags:["geti-certificate-"+job.id],sender:{name:"Global English Teaching Institute (GETI)",email:sender},to:[{email:r.email,name:r.name}],subject,htmlContent,textContent,attachment});
  // Commit the irreversible send boundary before contacting the provider.
  await save("SENDING",{provider:"brevo",delivery_status:"UNCONFIRMED",delivery_checked_at:null,error:"Provider outcome not yet confirmed"});
  providerStarted=true;
  const res=await fetch("https://api.brevo.com/v3/smtp/email",{method:"POST",headers:{"api-key":apiKey,"Content-Type":"application/json","Accept":"application/json"},body:requestBody,signal:AbortSignal.timeout(30000)});
  if(!res.ok){
   if(res.status===429){await save("PREPARING",{delivery_status:null,error:"Mail provider rate limited"});return json({status:"RETRY",reason:"RATE_LIMIT"},429);}
   if(res.status>=400&&res.status<500){await save("FAILED",{delivery_status:"REJECTED",error:"Mail provider HTTP "+res.status});return json({status:"FAILED"},502);}
   await save("SENDING",{error:"Provider outcome unconfirmed; HTTP "+res.status});return json({status:"SENDING"},502);
  }
  const accepted=await res.json().catch(()=>null);
  const messageId=typeof accepted?.messageId==="string"?accepted.messageId.slice(0,500):null;
  await save("SENT",{provider:"brevo",provider_message_id:messageId,delivery_status:"ACCEPTED",sent_at:new Date().toISOString(),error:null});
  return json({status:"SENT"});
 }catch(e){
  console.error("GETI document delivery failed",e instanceof Error?e.name:"database error");
  if(job)try{await save(providerStarted?"SENDING":"PREPARING",{error:providerStarted?"Provider outcome unconfirmed; check Brevo before retrying":"Document preparation failed; will retry"});}catch{}
  return json({status:"FAILED"},503);
 }
});
