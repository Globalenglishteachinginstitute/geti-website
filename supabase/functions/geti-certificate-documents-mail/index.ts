
import {createClient} from "https://esm.sh/@supabase/supabase-js@2.112.4";
import {PDFDocument,StandardFonts,rgb} from "npm:pdf-lib@1.17.1";
import QRCode from "npm:qrcode@1.5.4";
import {LEFT,RIGHT} from "./signatures.ts";
import {makeOfficialCertificatePdf} from "./official-certificate.ts";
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
function bytes(b:string){return Uint8Array.from(atob(b),c=>c.charCodeAt(0));}
function formatDate(v:unknown){const d=new Date(String(v||""));return Number.isFinite(d.getTime())?d.toISOString().slice(0,10):"Not recorded";}
const blue=rgb(.07,.18,.34),gold=rgb(.68,.48,.20),gray=rgb(.28,.33,.4),black=rgb(.08,.09,.11);
async function makePdf(r:any,official:any,type:string){
 if(type==="certificate")return makeOfficialCertificatePdf(r,official);
 const doc=await PDFDocument.create();const font=await doc.embedFont(StandardFonts.Helvetica),bold=await doc.embedFont(StandardFonts.HelveticaBold),serif=await doc.embedFont(StandardFonts.TimesRomanBold);
 const [left,right]=await Promise.all([doc.embedPng(bytes(LEFT)),doc.embedPng(bytes(RIGHT))]);
 const W=595.28,H=841.89,margin=48;let page:any,y=0;
 const id=String(official.id),link="https://getienglish.com/?verify="+encodeURIComponent(id);
 const title=type==="certificate"?"OFFICIAL CERTIFICATE":type==="transcript"?"ACADEMIC TRANSCRIPT":"LETTER OF RECOMMENDATION";
 function line(s:string,x:number,yy:number,size=11,f=font,color=black){page.drawText(s,{x,y:yy,size,font:f,color});}
 function centered(s:string,yy:number,size=12,f=bold,color=blue){while(size>7&&f.widthOfTextAtSize(s,size)>W-2*margin)size-=.5;line(s,(W-f.widthOfTextAtSize(s,size))/2,yy,size,f,color);}
 function rule(yy:number){page.drawLine({start:{x:margin,y:yy},end:{x:W-margin,y:yy},thickness:1,color:gold});}
 function newPage(){page=doc.addPage([W,H]);page.drawRectangle({x:21,y:21,width:W-42,height:H-42,borderWidth:1.2,borderColor:blue});page.drawRectangle({x:26,y:26,width:W-52,height:H-52,borderWidth:.5,borderColor:gold});centered("GLOBAL ENGLISH TEACHING INSTITUTE",H-65,17,bold);centered("Office of Academic Affairs and Certification",H-87,10,font,gray);rule(H-101);centered(title,H-137,22,serif);y=H-173;}
 function wrap(s:string,size=11,f=font,width=W-2*margin){const lines:string[]=[];let current="";for(const word of clean(s).split(" ")){const next=current?current+" "+word:word;if(current&&f.widthOfTextAtSize(next,size)>width){lines.push(current);current=word;}else current=next;if(f.widthOfTextAtSize(current,size)>width){throw Error("Document field exceeds page width");}}if(current)lines.push(current);return lines;}
 function para(s:string,size=11,f=font){const rows=wrap(s,size,f);for(const row of rows){if(y<180){finish(false);newPage();}line(row,margin,y,size,f);y-=size*1.5;}y-=12;}
 function field(label:string,value:unknown){para(label+": "+(clean(value)||"Not recorded"),11);}
 function finish(sign=true){
  rule(115);
  if(sign){for(const [im,x,n,role] of [[left,57,"Moushi Amzara","Academic Director"],[right,W-190,"White Amzhou","Head of Certification"]] as const){const dims=im.scaleToFit(120,43);page.drawImage(im,{x:x+(120-dims.width)/2,y:70,width:dims.width,height:dims.height});line(n,x,61,10,bold);line(role,x,47,9,font,gray);}}
  const matrix=QRCode.create(link,{errorCorrectionLevel:"M"}).modules;const side=63,cell=side/(matrix.size+8),startX=(W-side)/2,startY=44;page.drawRectangle({x:startX,y:startY,width:side,height:side,color:rgb(1,1,1)});
  for(let row=0;row<matrix.size;row++)for(let col=0;col<matrix.size;col++)if(matrix.get(row,col))page.drawRectangle({x:startX+(col+4)*cell,y:startY+(matrix.size-row+3)*cell,width:cell+.01,height:cell+.01,color:black});
  centered("Verify: "+id,32,8,font,gray);
 }
 doc.setTitle(title+" - "+id);doc.setAuthor("Global English Teaching Institute");newPage();
 const program=clean(official.certificate||official.program||r.program),duration=hours(r.exam_hours)||hours(r.program)||hours(official.hours),score=Number(r.percentage);
 if(type==="certificate"){
  centered("This is to certify that",y-20,15,font,gray);centered(clean(r.name),y-73,27,serif);centered("has successfully passed the GETI examination",y-108,13,font,gray);
  let cy=y-155;for(const row of wrap(program,18,bold)){centered(row,cy,18,bold);cy-=27;}
  centered("FINAL RESULT: PASSED  |  "+score+"%",cy-15,15,bold);y=cy-58;
  field("Training hours",duration||"Not recorded");field("Candidate ID",r.candidate_id);field("Certificate ID",id);field("Issue date",formatDate(official.date_of_issue||official.date));field("Nationality",r.nationality||r.country);
 }else if(type==="transcript"){
  field("Student",r.name);field("Examination",r.program);field("Training hours",duration||"Not recorded");field("Exam date",formatDate(r.created_at));field("Candidate / Certificate ID",r.candidate_id+" / "+id);field("Overall result","PASSED - "+score+"%");
  const subjects=Array.isArray(r.subjects)?r.subjects:[];if(!subjects.length)para("No individual subject results recorded.");
  for(const s of subjects){const raw=s?.percentage;const points=Number(s?.score),total=Number(s?.totalQuestions??s?.total??s?.questions);const p=raw!==null&&raw!==undefined&&raw!==""?Number(raw):Number.isFinite(points)&&total>0?100*points/total:NaN;para(clean(s?.subject||s?.name||"Subject")+"  |  "+(Number.isFinite(p)?Math.round(p)+"%":"Not recorded")+(s?.grade?"  |  "+clean(s.grade):""),10);}
 }else{
  field("Date",formatDate(r.created_at));para("To Whom It May Concern:",12,bold);
  para("On behalf of the Global English Teaching Institute (GETI), we are pleased to recommend "+clean(r.name)+" for academic and professional opportunities relevant to the competencies documented in the examination record.");
  para("The candidate successfully passed the "+clean(r.program)+" examination"+(duration?" ("+duration+" training hours)":"")+" with a final score of "+score+"%.");
  para("This academic achievement represents a foundation for continued learning and professional development. We recommend the candidate for appropriate educational, training and employment opportunities, alongside each institution's own admission or recruitment requirements.");
  para("Candidate ID: "+r.candidate_id+" | Official Certificate ID: "+id);
  para("For verification, please use the official certificate register at getienglish.com. We extend our best wishes to the candidate.");
 }
 finish();return doc.save();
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
  const body=await req.json(),candidate=clean(body.candidate_id);
  if(!candidate||candidate.length>120)return pdfJson({error:"Invalid candidate"},400);
  const {data:r,error}=await sb.from("exam_results").select("id,user_id,candidate_id,name,email,nationality,country,program,exam_hours,percentage,status,certificate_id,subjects,created_at").eq("candidate_id",candidate).eq("user_id",user.id).eq("status","PASSED").maybeSingle();
  if(error)throw error;if(!r)return pdfJson({error:"Certificate not available"},404);
  const {data:app,error:ae}=await sb.from("geti_certificate_applications").select("id,status").eq("exam_result_id",r.id).eq("user_id",user.id).maybeSingle();if(ae)throw ae;
  if(!app||!["SUBMITTED","APPROVED"].includes(app.status))return pdfJson({error:"Certificate application required"},403);
  const official=await verify(r);if(!official)return pdfJson({error:"Official certificate issuance pending"},409);
  const pdf=await makeOfficialCertificatePdf(r,official);
  return new Response(pdf,{headers:{...cors,"Content-Type":"application/pdf","Content-Disposition":'attachment; filename="GETI-Certificate-'+official.id+'.pdf"',"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});
 }catch(e){console.error("GETI official PDF download failed",e instanceof Error?e.name:"database error");return pdfJson({error:"Certificate temporarily unavailable. Please retry."},503);}
}
Deno.serve(async(req:Request)=>{
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors});
 if(req.method==="POST"&&new URL(req.url).searchParams.get("action")==="certificate_pdf")return downloadOfficialCertificate(req);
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
  const attachment=[];for(const [type,label] of [["certificate","Certificate"],["transcript","Academic-Transcript"],["recommendation","Letter-of-Recommendation"]])attachment.push({name:"GETI-"+label+"-"+id+".pdf",content:base64(await makePdf(r,official,type))});
  const textContent="Dear "+r.name+",\n\nCongratulations! You have successfully passed your "+r.program+" examination with "+r.percentage+"%. Your certificate application is complete and the official certificate has been verified.\n\nAttached are your Official Certificate, Academic Transcript, and Letter of Recommendation (PDF).\n\nCandidate ID: "+candidate+"\nCertificate ID: "+id+"\nVerify: https://getienglish.com/?verify="+encodeURIComponent(id)+"\n\nBest regards,\nGETI Examination Department\nGlobal English Teaching Institute";
  providerStarted=true;
  const res=await fetch("https://api.brevo.com/v3/smtp/email",{method:"POST",headers:{"api-key":apiKey,"Content-Type":"application/json","Accept":"application/json"},body:JSON.stringify({sender:{name:"Global English Teaching Institute (GETI)",email:sender},to:[{email:r.email,name:r.name}],subject,textContent,attachment}),signal:AbortSignal.timeout(30000)});
  if(!res.ok){await sb.from(tab).update({status:"FAILED",error:"Mail provider HTTP "+res.status,updated_at:new Date().toISOString()}).eq("id",job.id);return json({status:"FAILED"},502);}
  const logged=await sb.from(tab).update({status:"SENT",provider:"brevo",sent_at:new Date().toISOString(),error:null,updated_at:new Date().toISOString()}).eq("id",job.id);if(logged.error)throw logged.error;
  return json({status:"SENT"});
 }catch(e){console.error("GETI document delivery failed",e instanceof Error?e.name:"database error");if(job)await sb.from(tab).update({status:providerStarted?"SENDING":"FAILED",error:providerStarted?"Provider outcome unconfirmed; check Brevo before retrying":"Document generation failed",updated_at:new Date().toISOString()}).eq("id",job.id);return json({status:"FAILED"},503);}
});
