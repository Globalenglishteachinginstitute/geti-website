// GETI Premium certificate: original TEFL/TESOL landscape paper artwork
// (base, logo overlays, and original signatures) from the current index.html.
// Only verified database and official-register values are rendered.
import {PDFDocument,StandardFonts,rgb} from "npm:pdf-lib@1.17.1";
import QRCode from "npm:qrcode@1.5.4";
import {TEFL_ART} from "./premium-tefl-art.ts";
import {TESOL_ART} from "./premium-tesol-art.ts";
const W=297*72/25.4,H=210*72/25.4,black=rgb(.04,.04,.04),blue=rgb(0,.329,.769),tesolBlue=rgb(.149,.224,.639),white=rgb(1,1,1);
const decode=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const clean=v=>String(v??"").replace(/\s+/g," ").trim();
function hours(r,o){
 for(const v of [o.hours,o.course_hours,o.training_hours,o.duration_hours,o.program_hours]){const m=String(v??'').match(/\d{1,4}/);if(m&&Number(m[0])>0)return Number(m[0]);}
 for(const v of [o.certificate,o.type,o.program,o.course,r.program]){const m=String(v??'').match(/\b(\d{1,4})\s*[- ]?\s*HOURS?\b/i)||String(v??'').match(/\b(?:TEFL|TESOL)\s*[-:]?\s*(\d{1,4})\b/i)||String(v??'').match(/\b(\d{1,4})\s*[-:]?\s*(?:TEFL|TESOL)\b/i);if(m&&Number(m[1])>0)return Number(m[1]);}
 const m=String(o.exam_hours||r.exam_hours||'').match(/\d{1,4}/);return m&&Number(m[0])>0?Number(m[0]):0;
}
function date(o){const v=o.issue_date||o.date_of_issue||o.issueDate||o.issued_date||o.issued_at||o.created_at||o.date||'';if(!v)return '—';const d=new Date(v);return Number.isFinite(d.getTime())?d.toLocaleDateString('en-US',{year:'numeric',month:'long',day:'2-digit',timeZone:'UTC'}):clean(v);}
export async function makePremiumCertificatePdf(r,o,family){
 if(family!=='TEFL'&&family!=='TESOL')throw Error('Premium certificate is not offered for this examination');
 const id=clean(o.id).toUpperCase(),name=clean(o.name||r.name).toUpperCase(),h=hours(r,o);
 if(!/^GETI-CERT\d{5,12}$/.test(id)||!name||!h)throw Error('Official premium certificate data is incomplete');
 const doc=await PDFDocument.create(),page=doc.addPage([W,H]);
 const [sans,bold,italic,serif,serifBold]=await Promise.all([StandardFonts.Helvetica,StandardFonts.HelveticaBold,StandardFonts.HelveticaBoldOblique,StandardFonts.TimesRoman,StandardFonts.TimesRomanBold].map(f=>doc.embedFont(f)));
 const bg=family==='TEFL'?await doc.embedPng(decode(TEFL_ART)):await doc.embedJpg(decode(TESOL_ART));page.drawImage(bg,{x:0,y:0,width:W,height:H});
 const px=n=>n/100*W,py=n=>n/100*H;
 function center(s,x,y,size,f=sans,c=black,max=98){s=clean(s);size=px(size);let w=f.widthOfTextAtSize(s,size);if(w>px(max)){size*=px(max)/w;w=f.widthOfTextAtSize(s,size);}page.drawText(s,{x:px(x)-w/2,y:H-py(y)-size*.36,size,font:f,color:c});}
 function rich(parts,x,top,width,size,leading=1.3,align='center',colour=black,centerY=null){
  size=px(size);width=px(width);let rows=[],row=[],used=0;
  const flush=()=>{if(row.length){rows.push({row,w:used});row=[];used=0;}};
  for(const part of parts){if(part.break){flush();continue;}let f=part.f||sans;
   for(const word of clean(part.text).split(' ').filter(Boolean)){const w=f.widthOfTextAtSize(word,size),punct=/^[.,;:!?]/.test(word),space=row.length&&!punct?sans.widthOfTextAtSize(' ',size):0;
    if(row.length&&used+space+w>width)flush();
    const q=row.length&&!punct?sans.widthOfTextAtSize(' ',size):0;row.push({word,f,x:used+q});used+=q+w;
   }
  }flush();
  let yy=centerY===null?py(top):py(centerY)-rows.length*size*leading/2;
  for(const {row,w} of rows){const left=px(x)+(align==='center'?(width-w)/2:0);for(const v of row)page.drawText(v.word,{x:left+v.x,y:H-yy-size,size,font:v.f,color:colour});yy+=size*leading;}
  return yy;
 }
 function qr(x,y,width){const side=px(width),left=px(x),top=py(y),m=QRCode.create("https://getienglish.com/?verify="+encodeURIComponent(id),{errorCorrectionLevel:'M'}).modules,k=side/(m.size+8);
 page.drawRectangle({x:left,y:H-top-side,width:side,height:side,color:white});for(let r=0;r<m.size;r++)for(let c=0;c<m.size;c++)if(m.get(r,c))page.drawRectangle({x:left+(c+4)*k,y:H-top-(r+5)*k,width:k+.01,height:k+.01,color:black});}
 if(family==='TEFL'){
  center('GLOBAL',77.55525,8.39844,1.9337,bold,white,12);
  center('ENGLISH',89.01934,10.83984,1.86464,bold,white,10);
  center('TEACHING ENGLISH AS A FOREIGN',51.86464,17.77344,3.24586,bold,blue,73);
  center('LANGUAGE',50.82873,22.07031,3.24586,bold,blue,52);
  center('GLOBAL ENGLISH TEACHING INSTITUTE',51.38122,26.95312,1.65746,bold,blue,70);
  center('THIS CERTIFICATE IS PROUDLY PRESENTED TO',50,31.34766,1.86464,bold,black,78);
  center(name,50.34530,39.84375,3.93646,serifBold,blue,51);
  rich([{text:'has successfully completed the'},{text:h+'-HOUR TEFL (Teaching English as a Foreign Language) Teacher Training Program',f:bold},{text:', including comprehensive theoretical training, supervised teaching practicum, practical classroom experience, and final assessment.'},{break:true},{text:'The program covered English language proficiency, modern teaching methodologies, lesson planning, classroom management, language assessment, and effective teaching strategies, demonstrating the recipient’s knowledge, professional competence, and practical skills in teaching English as a foreign language.'}],9.27624,0,82,1.34,1.35,'center',black,52);
  [['Moushi Amzara',21.33978,82.91016],['Academic Director',21.33978,84.27734],['Global English Teaching Institute (GETI)',21.33978,85.64453],['White Amzhou',80.65,83.14826],['Head of Certificate',80.65,84.51544],['Global English Teaching Institute (GETI)',80.65,85.88263]].forEach(([s,x,y])=>center(s,x,y,.82873,bold,black,28));
  center('DATE OF ISSUE: '+date(o),24.17127,90.52734,.75967,serifBold,black,31);
  center('www.getienglish.com',79.83425,89.94141,1.03591,sans,black,25);
  qr(47.3,68.5,9.6);
  center('Scan QR Code to Verify Authenticity',54.90331,83.98438,.89779,bold,white,28);
  center('Certificate ID',43.30110,87.40234,1.24309,bold,white,12);
  center(id,55.73204,87.59766,1.51934,bold,black,15);
  rich([{text:'THIS CERTIFICATE ATTESTS THAT THE HOLDER HAS SUCCESSFULLY COMPLETED THE '+h+'-HOUR TEFL PROFESSIONAL TRAINING PROGRAM OFFERED BY THE GLOBAL ENGLISH TEACHING INSTITUTE (GETI). THE PROGRAM PROVIDED COMPREHENSIVE TRAINING IN ENGLISH LANGUAGE TEACHING METHODOLOGY, LESSON PLANNING, CLASSROOM MANAGEMENT, LANGUAGE SKILLS, ASSESSMENT, PRONUNCIATION, AND PROFESSIONAL DEVELOPMENT. THIS CERTIFICATE RECOGNIZES THE HOLDER’S SUCCESSFUL COMPLETION OF THE REQUIRED TRAINING AND ASSESSMENT REQUIREMENTS. ITS AUTHENTICITY AND VALIDITY MAY BE VERIFIED THROUGH THE OFFICIAL GETI CERTIFICATE VERIFICATION SYSTEM USING THE UNIQUE CERTIFICATE ID INDICATED ON THIS DOCUMENT.',f:serif}],6,0,88,.62155,1.25,'left',white,95.21484);
 }else{
  // TESOL header is deliberately larger, its QR and academic details are on the left.
  rich([{text:'TEACHING ENGLISH TO',f:bold},{break:true},{text:'SPEAKERS OF OTHER LANGUAGES',f:bold}],19,16.55,69,3.1,1.38,'center',tesolBlue);
  rich([{text:'This certificate is proudly presented to'}],25,31.25,50,1.45,1,'center');
  center(name,49.5,37.75,3.45,bold,black,51);
  rich([{text:'has fulfilled all the academic and practical requirements of the'},{text:h+'-HOUR TESOL (Teaching English to Speakers of Other Languages) Certification Program',f:bold},{text:'.'},{break:true},{text:'Through specialized pedagogical training, supervised teaching practice, professional development activities, and competency-based assessments, the recipient has demonstrated the essential knowledge, instructional abilities, and practical competencies required to teach English effectively to learners from diverse linguistic and cultural backgrounds.'}],12,44.8,76,1.42536,1.30,'center',black);
  qr(9.6,59.2,8.8);
  const details=['Total Training Hours: '+h+' Hours','Certificate Level: Professional TESOL Training','Completion Date: '+date(o),'Certificate ID: '+id];
  details.forEach((v,i)=>{const sz=px(1.25);page.drawText('• '+v,{x:px(6.45),y:H-py(73.1)-sz-i*sz*1.35,size:Math.min(sz,px(40)/Math.max(1,bold.widthOfTextAtSize('• '+v,1))),font:bold,color:black});});
  for(const [x,v] of [[54.95,['Moushi Amzara','Academic Director','Global English Teaching Institute','(GETI)']],[82.05,['White Amzhou','Head of Certificate','Global English Teaching Institute','(GETI)']]])v.forEach((str,i)=>center(str,x,81.05+(i+.45)*1.22/100*W/H*100,1,italic,black,23));
  center('www.getienglish.com',68.5,89.0,1,italic,black,19);
  rich([{text:'Presented by Global English Teaching Institute (GETI) to recognize achievement, dedication, and commitment to professional English teaching development through the TESOL Training Program. This certificate reflects the recipient’s effort, progress, and dedication toward becoming a qualified English language educator. It represents a commitment to continuous learning, professional growth, and the pursuit of excellence in the field of English language education.'}],11.3,91.65,79,.76,1.25,'left',white);
 }
 doc.setTitle('GETI '+family+' Premium Certificate - '+id);doc.setAuthor('Global English Teaching Institute');doc.setProducer('GETI Official Documents');
 const ts=new Date(r.created_at||'2000-01-01T00:00:00Z');if(Number.isFinite(ts.getTime())){doc.setCreationDate(ts);doc.setModificationDate(ts);}
 return doc.save();
}
