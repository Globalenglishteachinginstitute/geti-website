// Original GETI exam certificate PDF layout, derived from getiClassicTeflDocument.
// Server-side data only: no student-generated certificate content is accepted.
import {PDFDocument,StandardFonts,rgb,PDFName,PDFOperator,pushGraphicsState,popGraphicsState,rectangle,clip,endPath,PDFBool,PDFHexString,concatTransformationMatrix,drawObject} from "npm:pdf-lib@1.17.1";
import QRCode from "npm:qrcode@1.5.4";
import {LEFT,RIGHT} from "./signatures.ts";
import {LOGO} from "./logo.ts";
import {AEC} from "./aec.ts";
import {PRIME} from "./prime.ts";
import {GEAB} from "./geab.ts";
import {ITAC} from "./itac.ts";
import {GRAY,ALPHA,WM_WIDTH,WM_HEIGHT} from "./watermark.ts";
function getiDisplayWording(value){
  return String(value==null?'':value)
    .replace(/\bCPD Accreditation International\b/gi,'CPDAI')
    .replace(/\bInternational Teacher Accreditation Council(?:\s*\(ITAC\))?/gi,'ITAC')
    .replace(/\binternational[- ]style\b/gi,'professionally formatted')
    .replace(/\binternational(?:ly)?\b/gi,function(word){
      var replacement=/ly$/i.test(word)?'globally':'global';
      return word===word.toUpperCase()?replacement.toUpperCase():word.charAt(0)===word.charAt(0).toUpperCase()?replacement.charAt(0).toUpperCase()+replacement.slice(1):replacement;
    });
}
function splitCertificateVerificationText(value){
var text=String(value||"").replace(/\s+/g," ").trim();
var markers=["This certificate confirms","This certificate certifies","This is to certify","The recipient has"];
var position=-1;
for(var i=0;i<markers.length;i++){
var found=text.toLowerCase().indexOf(markers[i].toLowerCase());
if(found>0&&(position<0||found<position))position=found;
}
if(position>0){return{title:text.slice(0,position).trim(),description:text.slice(position).trim()};}
return{title:text||"GETI Certificate",description:""};
}
function getiExamCertificateFamily(value){
 let t=String(value??'').normalize('NFKC').toUpperCase().replace(/&/g,' AND ');
 t=splitCertificateVerificationText(t).title.replace(/\b\d{1,4}\s*[-–—]?\s*(?:HOURS?|HRS?)\b/g,' ').replace(/[^A-Z0-9]+/g,' ').trim();
 const standalone=t.replace(/\b\d{1,4}\s*H\b/g,' ').replace(/\b(?:HOURS?|HRS?)\b/g,' ').replace(/\b(?:OFFICIAL|GETI|CERTIFICATE|EXAMINATION|EXAM|PROGRAMME|PROGRAM|COURSE|PASSED)\b/g,' ').replace(/\s+/g,' ').trim();
 if(/^(?:(?:CEFR|LEVEL|ENGLISH|LANGUAGE)\s+)*A2(?:\s+(?:CEFR|LEVEL|ENGLISH|LANGUAGE))*$/.test(standalone))return 'A2';
 t=t.replace(/\b(?:CEFR\s*)?(?:LEVEL\s*)?[ABC][12]\b/g, m=>/^(?:A2)$/i.test(t.trim())?m:' ').replace(/\b\d{1,4}\s*H\b/g,' ').replace(/\b(?:HOURS?|HRS?)\b/g,' ').replace(/\b(?:OFFICIAL|GETI|CERTIFICATE|EXAMINATION|EXAM|PROGRAMME|PROGRAM|COURSE|PASSED)\b/g,' ').replace(/\s+/g,' ').trim();
 const aliases={
 'TEFL':'TEFL','TEACHING ENGLISH AS A FOREIGN LANGUAGE':'TEFL','TEACHING ENGLISH AS A FOREIGN LANGUAGE TEFL':'TEFL','TEFL TEACHING ENGLISH AS A FOREIGN LANGUAGE':'TEFL',
 'TESOL':'TESOL','TEACHING ENGLISH TO SPEAKERS OF OTHER LANGUAGES':'TESOL','TEACHING ENGLISH TO SPEAKERS OF OTHER LANGUAGES TESOL':'TESOL','TESOL TEACHING ENGLISH TO SPEAKERS OF OTHER LANGUAGES':'TESOL',
 'TEYL':'TEYL','TEACHING ENGLISH TO YOUNG LEARNERS':'TEYL','TEYL TEACHING ENGLISH TO YOUNG LEARNERS':'TEYL','TEACHING ENGLISH TO YOUNG LEARNERS TEYL':'TEYL',
 'TESL':'TESL','TEACHING ENGLISH AS A SECOND LANGUAGE':'TESL','TESL TEACHING ENGLISH AS A SECOND LANGUAGE':'TESL','TEACHING ENGLISH AS A SECOND LANGUAGE TESL':'TESL',
 'TEAL':'TEAL','TEACHING ENGLISH AS AN ADDITIONAL LANGUAGE':'TEAL','TEAL TEACHING ENGLISH AS AN ADDITIONAL LANGUAGE':'TEAL','TEACHING ENGLISH AS AN ADDITIONAL LANGUAGE TEAL':'TEAL',
 'TOUR GUIDE':'TOUR GUIDE FORMATION','TOUR GUIDING':'TOUR GUIDE FORMATION','TOUR GUIDE TRAINING':'TOUR GUIDE FORMATION',
 'CALL CENTRE ENGLISH':'CALL CENTER ENGLISH','ENGLISH LANGUAGE PROFICIENCY':'ENGLISH PROFICIENCY','ENGLISH LANGUAGE PROFICIENCY IN':'ENGLISH PROFICIENCY','GLOBAL ENGLISH LANGUAGE PROFICIENCY':'ENGLISH PROFICIENCY','GLOBAL ENGLISH LANGUAGE PROFICIENCY IN':'ENGLISH PROFICIENCY','PROFICIENCY OF ENGLISH':'ENGLISH PROFICIENCY','OF ENGLISH PROFICIENCY':'ENGLISH PROFICIENCY','OF PROFICIENCY':'ENGLISH PROFICIENCY',
 'ENGLISH PROFICIENCY ASSESSMENT':'ENGLISH PROFICIENCY','EXPERT ENGLISH':'EXPERT','ENGLISH EXPERT':'EXPERT'};
 const legacy=t.replace(/\b(?:CERTIFICATION|CERTIFICATIONS|TRAINING|QUALIFICATION|OF COMPLETION|OF ACHIEVEMENT|OF PROFICIENCY)\b/g,' ').replace(/\s+/g,' ').trim().replace(/\bSPEAKERS OF OTHER LANGUAGE\b/g,'SPEAKERS OF OTHER LANGUAGES');
 const teaching=aliases[legacy];
 if(teaching)return teaching;
 // Recognize legacy TEFL/TESOL certificate headings without conflating the two programmes.
 const label=legacy.replace(/\b(?:IN|FOR|OF|COMPLETION|ACHIEVEMENT|PROFESSIONAL|ADVANCED|ACCREDITED|LEVEL|BASIC|FOUNDATION|STANDARD|MASTER|DIPLOMA|ONLINE|INTENSIVE|COMPREHENSIVE|CERTIFIED)\b/g,' ').replace(/\s+/g,' ').trim();
 const tefl=/\bTEFL\b|\bTEACHING ENGLISH AS (?:A )?FOREIGN LANGUAGE\b/.test(label);
 const tesol=/\bTESOL\b|\bTEACHING ENGLISH TO SPEAKERS (?:OF )?OTHER LANGUAGES?\b|\bTEACHING ENGLISH TO NON NATIVE SPEAKERS\b/.test(label);
 if(tefl!==tesol && !/\b(?:TESL|TEAL|TEYL|TOEFL)\b/.test(label))return tefl?'TEFL':'TESOL';
 return aliases[t]||legacy||t;
}

 const paletteRules = [
   {name:"HUMAN RESOURCES MANAGEMENT", re:/\b(?:HUMAN RESOURCES(?: MANAGEMENT)?)\b/i, hue:244},
   {name:"HOSPITALITY MANAGEMENT", re:/\b(?:HOSPITALITY(?: MANAGEMENT)?)\b/i, hue:345},
   {name:"HOTEL MANAGEMENT", re:/\b(?:HOTEL MANAGEMENT)\b/i, hue:37},
   {name:"PROJECT MANAGEMENT", re:/\b(?:PROJECT MANAGEMENT)\b/i, hue:28},
   {name:"CLASSROOM MANAGEMENT", re:/\b(?:CLASSROOM MANAGEMENT)\b/i, hue:85},
   {name:"TOUR GUIDE FORMATION", re:/\b(?:TOUR GUIDE(?: FORMATION)?|TOUR GUIDING)\b/i, hue:168},
   {name:"TEACHING ENGLISH TO ADULTS", re:/\b(?:TEACHING ENGLISH TO ADULTS)\b/i, hue:102},
   {name:"WAITER & WAITRESS FUNDAMENTALS", re:/\b(?:WAITER (?:AND )?WAITRESS(?: FUNDAMENTALS)?)\b/i, hue:12},
   {name:"LOGISTICS & SUPPLY CHAIN", re:/\b(?:LOGISTICS(?: AND SUPPLY CHAIN)?|SUPPLY CHAIN)\b/i, hue:46},
   {name:"INTERNATIONAL BUSINESS", re:/\b(?:INTERNATIONAL BUSINESS)\b/i, hue:232},
   {name:"INTERNATIONAL CUISINE", re:/\b(?:INTERNATIONAL CUISINE)\b/i, hue:17},
   {name:"BUSINESS COMMUNICATION", re:/\b(?:BUSINESS COMMUNICATION)\b/i, hue:236},
   {name:"DIGITAL COMMUNICATION", re:/\b(?:DIGITAL COMMUNICATION)\b/i, hue:193},
   {name:"BUSINESS ENGLISH", re:/\b(?:BUSINESS ENGLISH)\b/i, hue:287},
   {name:"CALL CENTER ENGLISH", re:/\b(?:CALL CENT(?:ER|RE)(?: ENGLISH)?)\b/i, hue:202},
   {name:"ENGLISH PROFICIENCY", re:/\b(?:ENGLISH (?:PROFICIENCY|ACHIEVEMENT))\b/i, hue:270},
   {name:"TOEFL PREPARATION", re:/\b(?:TOEFL(?: PREPARATION)?)\b/i, hue:214},
   {name:"TESOL", re:/\b(?:TESOL|TEACHING ENGLISH TO SPEAKERS OF OTHER LANGUAGES)\b/i, hue:151},
   {name:"TESL", re:/\b(?:TESL|TEACHING ENGLISH AS A SECOND LANGUAGE)\b/i, hue:338},
   {name:"TEAL", re:/\b(?:TEAL|TEACHING ENGLISH AS AN ADDITIONAL LANGUAGE)\b/i, hue:253},
   {name:"TEYL", re:/\b(?:TEYL|TEACHING ENGLISH TO YOUNG LEARNERS)\b/i, hue:185},
   {name:"TEFL", re:/\b(?:TEFL|TEACHING ENGLISH AS (?:A )?FOREIGN LANGUAGE)\b/i, hue:218},
   {name:"COMPUTER SCIENCE", re:/\b(?:COMPUTER SCIENCE)\b/i, hue:50},
   {name:"MICROSOFT OFFICE", re:/\b(?:MICROSOFT OFFICE)\b/i, hue:3},
   {name:"LEADERSHIP", re:/\b(?:LEADERSHIP)\b/i, hue:321},
   {name:"ENTREPRENEURSHIP", re:/\b(?:ENTREPRENEURSHIP)\b/i, hue:68},
   {name:"TOURISM", re:/\b(?:TOURISM)\b/i, hue:135},
   {name:"DIGITAL MARKETING", re:/\b(?:DIGITAL MARKETING)\b/i, hue:304},
   {name:"MARKETING", re:/\b(?:MARKETING)\b/i, hue:311},
   {name:"CUSTOMER SERVICE", re:/\b(?:CUSTOMER SERVICE)\b/i, hue:167},
   {name:"PUBLIC RELATIONS", re:/\b(?:PUBLIC RELATIONS)\b/i, hue:294},
   {name:"FINANCE", re:/\b(?:FINANCE)\b/i, hue:135},
   {name:"ACCOUNTING", re:/\b(?:ACCOUNTING)\b/i, hue:56},
   {name:"ADMINISTRATIVE LAW", re:/\b(?:ADMINISTRATIVE LAW)\b/i, hue:105},
   {name:"OFFICE ADMINISTRATION", re:/\b(?:OFFICE ADMINISTRATION)\b/i, hue:67},
   {name:"EDUCATIONAL PSYCHOLOGY", re:/\b(?:EDUCATIONAL PSYCHOLOGY)\b/i, hue:119},
   {name:"ENVIRONMENTAL SCIENCE", re:/\b(?:ENVIRONMENTAL SCIENCE)\b/i, hue:120},
   {name:"MANAGEMENT", re:/\b(?:MANAGEMENT)\b/i, hue:0},
   {name:"EXPERT", re:/\b(?:EXPERT)\b/i, hue:34},
   {name:"A2", re:/\b(?:A2)\b/i, hue:303},
 ];

 const wordingByExam={"DIGITAL MARKETING":["Digital Marketing","digital marketing"],"EDUCATIONAL PSYCHOLOGY":["Educational Psychology","educational psychology"],"HUMAN RESOURCES MANAGEMENT": ["Human Resources Management", "human resources management"], "HOSPITALITY MANAGEMENT": ["Hospitality Management", "hospitality operations and management"], "HOTEL MANAGEMENT": ["Hotel Management", "hotel operations and management"], "TOUR GUIDE FORMATION": ["Tour Guide Formation", "tour guiding"], "WAITER & WAITRESS FUNDAMENTALS": ["Waiter and Waitress Fundamentals", "food and beverage service fundamentals"], "LOGISTICS & SUPPLY CHAIN": ["Logistics and Supply Chain", "logistics and supply chain management"], "INTERNATIONAL BUSINESS": ["Global Business", "global business"], "INTERNATIONAL CUISINE": ["Global Cuisine", "global culinary knowledge"], "BUSINESS COMMUNICATION": ["Business Communication", "business communication"], "DIGITAL COMMUNICATION": ["Digital Communication", "digital communication"], "BUSINESS ENGLISH": ["Business English", "English for professional and business contexts"], "CALL CENTER ENGLISH": ["Call Center English", "English communication in call center contexts"], "ENGLISH PROFICIENCY": ["English Proficiency", "English language skills"], "COMPUTER SCIENCE": ["Computer Science", "computer science"], "MICROSOFT OFFICE": ["Microsoft Office", "Microsoft Office applications"], "LEADERSHIP": ["Leadership", "leadership principles"], "ENTREPRENEURSHIP": ["Entrepreneurship", "entrepreneurship"], "TOURISM": ["Tourism", "tourism"], "MARKETING": ["Marketing", "marketing principles"], "CUSTOMER SERVICE": ["Customer Service", "customer service"], "PUBLIC RELATIONS": ["Public Relations", "public relations"], "FINANCE": ["Finance", "finance"], "ACCOUNTING": ["Accounting", "accounting"], "ADMINISTRATIVE LAW": ["Administrative Law", "administrative law"], "OFFICE ADMINISTRATION": ["Office Administration", "office administration"], "ENVIRONMENTAL SCIENCE": ["Environmental Science", "environmental science"], "MANAGEMENT": ["Management", "management principles"], "PROJECT MANAGEMENT": ["Project Management", "project management"], "EXPERT": ["Expert", "English language skills assessed in the Expert examination"], "A2": ["A2 English", "English language skills assessed at A2 level"]};

     const headerByExam={
       'HUMAN RESOURCES MANAGEMENT':'Human Resources and Personnel Management',
       'HOSPITALITY MANAGEMENT':'Hospitality Operations and Services',
       'HOTEL MANAGEMENT':'Hotel Operations and Services',
       'TOUR GUIDE FORMATION':'Tour Guiding Knowledge and Skills',
       'WAITER & WAITRESS FUNDAMENTALS':'Food and Beverage Service Fundamentals',
       'LOGISTICS & SUPPLY CHAIN':'Logistics and Supply Chain Operations',
       'INTERNATIONAL BUSINESS':'Global Business Principles',
       'INTERNATIONAL CUISINE':'Global Culinary Knowledge',
       'BUSINESS COMMUNICATION':'Workplace Communication Skills',
       'DIGITAL COMMUNICATION':'Digital Communication Skills',
       'BUSINESS ENGLISH':'English for Business Communication',
       'CALL CENTER ENGLISH':'English for Call Center Communication',
       'ENGLISH PROFICIENCY':'English Language Proficiency Assessment',
       'COMPUTER SCIENCE':'Computing Knowledge and Principles',
       'MICROSOFT OFFICE':'Office Productivity Applications',
       'LEADERSHIP':'Leadership Knowledge and Principles',
       'ENTREPRENEURSHIP':'Business Creation and Entrepreneurship',
       'TOURISM':'Tourism Knowledge and Services',
       'MARKETING':'Marketing Knowledge and Principles',
       'CUSTOMER SERVICE':'Customer Service Knowledge and Skills',
       'PUBLIC RELATIONS':'Public Relations and Communication',
       'FINANCE':'Financial Knowledge and Principles',
       'ACCOUNTING':'Accounting Knowledge and Principles',
       'ADMINISTRATIVE LAW':'Administrative Law Knowledge',
       'OFFICE ADMINISTRATION':'Office Administration and Operations',
       'ENVIRONMENTAL SCIENCE':'Environmental Knowledge and Principles',
       'MANAGEMENT':'Management Knowledge and Principles',
       'PROJECT MANAGEMENT':'Project Planning and Management',
       'EXPERT':'Expert English Language Assessment',
       'A2':'A2 English Language Assessment'
     };

const black=rgb(0,0,0), mm=n=>n*72/25.4;
const decode=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const color=(s)=>{
 if(s[0]==="#")return rgb(...[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)/255));
 const [h,sat,l]=s.match(/[\d.]+/g).map(Number), S=sat/100,L=l/100;
 const a=S*Math.min(L,1-L),f=n=>{let k=(n+h/30)%12;return L-a*Math.max(-1,Math.min(k-3,9-k,1));};
 return rgb(f(0),f(8),f(4));
};
// Keep the existing GETI dedicated-exam score bands (not the training duration).
function getiCertificateCefrLevel(value){
 const p=Number(value);
 if(value==null||String(value).trim()===''||!Number.isFinite(p)||p<25||p>100)return '';
 return p>=90?'C2':p>=80?'C1':p>=70?'B2':p>=60?'B1':'A2';
}
function certificateContent(r,official){
 const family=getiExamCertificateFamily(r.program);
 const raw=family==='ENGLISH PROFICIENCY'?'English Proficiency Exam':family==='EXPERT'?'Expert Exam':String(official.program||official.certificate||r.program||"GETI Examination").trim();
 const program=raw.replace(/\s+(?:EXAM(?:INATION)?|CERTIFICATE)$/i,'').trim()||'GETI Examination';
 const display=getiDisplayWording(program.replace(/\b\d{1,4}\s*[- ]?\s*hours?\b/gi,'').replace(/^[\s–—-]+|[\s–—-]+$/g,'').replace(/\s+/g,' ').trim()||program);
 const key=getiExamCertificateFamily(program)||program.normalize('NFKC').toUpperCase().replace(/&/g,' AND ').replace(/[^A-Z0-9]+/g,' ').trim();
 const rule=paletteRules.find(p=>p.name===key)||paletteRules.find(p=>p.re.test(key)), exam=rule?.name||'';
 const tefl=exam==='TEFL',tesol=exam==='TESOL',teaching=['TEFL','TESOL','TESL','TEAL','TEYL','TOEFL PREPARATION','CLASSROOM MANAGEMENT','TEACHING ENGLISH TO ADULTS'].includes(exam);
 const language=['EXPERT','ENGLISH PROFICIENCY','A2','BUSINESS ENGLISH','CALL CENTER ENGLISH'].includes(exam);
 let course=tefl?'Teaching English as a Foreign Language (TEFL)':tesol?'Teaching English to Speakers of Other Languages (TESOL)':exam==='TEYL'?'Teaching English to Young Learners (TEYL)':exam==='TESL'?'Teaching English as a Second Language (TESL)':exam==='TEAL'?'Teaching English as an Additional Language (TEAL)':display;
 let subtitle=course.replace(/\s*\([^)]*\)$/,''), officialTitle='OFFICIAL '+(tefl?'TEFL':tesol?'TESOL':display.toUpperCase())+' CERTIFICATE';
 let title=tefl?'TEFL Certificate':tesol?'TESOL Certificate':'Professional Certificate';
 let first='Professional Teacher Training and Certification',last='Excellence in English Language Teaching and Professional Development';
 let desc=tefl?'This certificate is awarded in recognition of the successful fulfillment of all prescribed course requirements and assessments, demonstrating professional knowledge and competence in English language teaching.':'This certificate is awarded in recognition of the successful fulfillment of the prescribed training requirements and assessments, demonstrating professional knowledge and competence in the stated field.';
 if(!teaching){
  const label=display.replace(/\b(?:exam(?:ination)?|certificate)\b/gi,'').replace(/\s+/g,' ').trim()||'GETI Examination';
  const [name,field]=wordingByExam[exam]||[label,label];course=subtitle=name;officialTitle='OFFICIAL '+name.toUpperCase()+' CERTIFICATE';
  title=language?'English Language Certificate':'Professional Certificate';
  first=language?'English Language Assessment and Certification':'Professional Examination and Certification';last=headerByExam[exam]||'Assessment of Knowledge and Skills';
  desc='This certificate is awarded in recognition of successful completion of the prescribed examination requirements and attainment of the required passing standard in '+field+'.';
 }
 const hue=rule?rule.hue:([...key].reduce((n,ch)=>(n*31+ch.charCodeAt(0))>>>0,7)%360),sat=exam==='EXPERT'?48:exam==='MANAGEMENT'?34:64;
 const palette=tefl?['#102b59','#2364ce','#164ca4','#123b7c','#2364ce','#edf4ff','#174ca4','#9db2d0','#2364ce']:tesol?['#064b3b','#15966b','#087b58','#075b46','#15966b','#e8f7ef','#087b58','#9acbb2','#15966b']:[`hsl(${hue} ${sat}% 23%)`,`hsl(${hue} ${sat}% 47%)`,`hsl(${hue} ${sat}% 33%)`,`hsl(${hue} ${sat}% 25%)`,`hsl(${hue} ${sat}% 47%)`,`hsl(${hue} 42% 91%)`,`hsl(${hue} ${sat}% 34%)`,`hsl(${hue} 32% 72%)`,`hsl(${hue} ${sat}% 41%)`];
 const dedicated=['ENGLISH PROFICIENCY','EXPERT'].includes(getiExamCertificateFamily(r.program||raw));
 const cefr=dedicated?getiCertificateCefrLevel(r.percentage):'';
 const dur=dedicated?0:[r.exam_hours,r.hours,official.hours,official.exam_hours].map(v=>Number(String(v??'').match(/^\s*(\d{1,4})(?:\s*[-–—]?\s*(?:hours?|hrs?|h))?\s*$/i)?.[1])).find(n=>n>0)||Number(raw.match(/\b(\d{1,4})\s*[-–—]?\s*(?:hours?|hrs?|h)\b/i)?.[1])||0;
 const d=official.issue_date||official.date_of_issue||official.issueDate||official.issued_date||official.issued_at||official.date||r.created_at||"";
 const dt=new Date(d),date=Number.isFinite(dt.getTime())?dt.toLocaleDateString("en-US",{year:"numeric",month:"long",day:"2-digit",timeZone:"UTC"}):String(d);
 return {palette,tefl,hue,title,officialTitle,subtitle,first,last,course,desc,dur,cefr,date,eyebrow:teaching?'PROFESSIONAL TRAINING':language?'ENGLISH LANGUAGE ASSESSMENT':'PROFESSIONAL EXAMINATION',intro:teaching?'has successfully completed the professional training program in':'has successfully completed and passed the examination in'};
}
// The source logo is identical to the verification HTML. Reproduce its CSS
// grayscale/sepia/hue-rotate/saturate filter as an indexed PDF colour palette.
// A pre-compressed grayscale plane and 7% alpha mask preserve the original
// logo pixels without a new image-decoding dependency or a rasterized page.
function verificationWatermark(doc,page,hue,x,y,w,h){
 const limit=n=>Math.max(0,Math.min(1,n));
 const matrix=(a,m)=>m.map(row=>limit(row.reduce((sum,v,i)=>sum+v*a[i],0)));
 const angle=(hue-45)*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle),sat=2.4;
 const sepia=[[.393,.769,.189],[.349,.686,.168],[.272,.534,.131]];
 const rotate=[
  [.213+.787*c-.213*s,.715-.715*c-.715*s,.072-.072*c+.928*s],
  [.213-.213*c+.143*s,.715+.285*c+.140*s,.072-.072*c-.283*s],
  [.213-.213*c-.787*s,.715-.715*c+.715*s,.072+.928*c+.072*s]];
 const saturate=[[.213+.787*sat,.715-.715*sat,.072-.072*sat],[.213-.213*sat,.715+.285*sat,.072-.072*sat],[.213-.213*sat,.715-.715*sat,.072+.928*sat]];
 const table=Array.from({length:256},(_,i)=>matrix(matrix(matrix([i/255,i/255,i/255],sepia),rotate),saturate).map(n=>Math.round(n*255).toString(16).padStart(2,'0')).join('')).join('');
 const imageSpec={Type:'XObject',Subtype:'Image',Width:WM_WIDTH,Height:WM_HEIGHT,BitsPerComponent:8,Filter:'FlateDecode',Interpolate:true};
 const mask=doc.context.register(doc.context.stream(decode(ALPHA),{...imageSpec,ColorSpace:'DeviceGray'}));
 const image=doc.context.register(doc.context.stream(decode(GRAY),{...imageSpec,ColorSpace:[PDFName.of('Indexed'),PDFName.of('DeviceRGB'),255,PDFHexString.of(table)],SMask:mask}));
 const key=page.node.newXObject('GETIVerificationWatermark',image);
 const scale=Math.min(w/WM_WIDTH,h/WM_HEIGHT),iw=scale*WM_WIDTH,ih=scale*WM_HEIGHT;
 page.pushOperators(pushGraphicsState(),concatTransformationMatrix(iw,0,0,ih,x+(w-iw)/2,page.getHeight()-y-(h+ih)/2),drawObject(key),popGraphicsState());
}
function useOriginalImageInterpolation(doc,images){
 for(const image of images){
  const stream=doc.context.lookup(image.ref);
  if(!stream?.dict)continue;
  stream.dict.set(PDFName.of('Interpolate'),PDFBool.True);
  const mask=stream.dict.get(PDFName.of('SMask'));
  if(mask){const alpha=doc.context.lookup(mask);alpha?.dict?.set(PDFName.of('Interpolate'),PDFBool.True);}
 }
}
export async function makeOfficialCertificatePdf(r,official){
 const c=certificateContent(r,official),doc=await PDFDocument.create();
 const [sans,bold,italic,serif,serifBold]=await Promise.all([StandardFonts.Helvetica,StandardFonts.HelveticaBold,StandardFonts.HelveticaOblique,StandardFonts.TimesRoman,StandardFonts.TimesRomanBold].map(f=>doc.embedFont(f)));
 const [logo,aec,left,right,prime,geab,itac]=await Promise.all([LOGO,AEC,LEFT,RIGHT,PRIME,GEAB,ITAC].map(v=>doc.embedPng(decode(v))));
 const W=mm(210),H=mm(297), X=mm(29),R=W-mm(19),B=R-X;
 const [railA,railB,,,accent,hoursBg,hoursBorder,ruleColor]=c.palette.map(color);
 const page=doc.addPage([W,H]);
 const rect=(x,y,w,h,fill)=>page.drawRectangle({x,y:H-y-h,width:w,height:h,color:fill});
 rect(0,0,W,H,color('#faf8f0'));rect(W*.61,0,W*.39,H,c.tefl?color('#e1e9f8'):hoursBg);
 // A single vector axial shading avoids rasterization seams between stacked rectangles.
 const railShading=doc.context.register(doc.context.obj({ShadingType:2,ColorSpace:"DeviceRGB",Coords:[0,H,0,0],Function:{FunctionType:2,Domain:[0,1],C0:[railA.red,railA.green,railA.blue],C1:[railB.red,railB.green,railB.blue],N:1},Extend:[true,true]}));
 page.node.normalizedEntries().Resources.set(PDFName.of("Shading"),doc.context.obj({GETIRail:railShading}));
 page.pushOperators(pushGraphicsState(),rectangle(0,0,mm(15),H),clip(),endPath(),PDFOperator.of("sh",[PDFName.of("GETIRail")]),popGraphicsState());
 const drawImage=(im,x,y,w,h,opacity=1)=>{const z=im.scaleToFit(w,h);page.drawImage(im,{x:x+(w-z.width)/2,y:H-y-(h+z.height)/2,width:z.width,height:z.height,opacity});};
 if(c.tefl)drawImage(logo,mm(23),mm(92),mm(175),mm(155),.07);
 else verificationWatermark(doc,page,c.hue,mm(23),mm(92),mm(175),mm(155));
 const rule=(x,y,w,col=ruleColor)=>page.drawLine({start:{x,y:H-y},end:{x:x+w,y:H-y},color:col,thickness:.75});
 const clean=s=>String(s??'').replace(/\s+/g,' ').trim();
 const wrap=(s,f,size,width)=>{let lines=[],row='';for(const word of clean(s).split(' ')){const next=row?row+' '+word:word;if(row&&f.widthOfTextAtSize(next,size)>width){lines.push(row);row=word;}else row=next;while(row&&f.widthOfTextAtSize(row,size)>width){let k=1;while(k<row.length&&f.widthOfTextAtSize(row.slice(0,k+1),size)<=width)k++;lines.push(row.slice(0,k));row=row.slice(k);}}if(row)lines.push(row);return lines;};
 const text=(s,x,y,width,size,f,align='left',leading=1.2)=>{for(const row of wrap(s,f,size,width)){const w=f.widthOfTextAtSize(row,size);page.drawText(row,{x:x+(align==='center'?(width-w)/2:0),y:H-y-size,size,font:f,color:black});y+=size*leading;}return y;};
 // Match the official A4 HTML header: 22 mm logos, 4 mm gutters, 110 mm text, 38 mm content height.
 let y=mm(15), headX=X+mm(26),headW=B-mm(52),headH=mm(38);
 const headerEntries=[
  ['GLOBAL ENGLISH TEACHING INSTITUTE (GETI)',bold,12,1],
  [c.first,italic,10,1],
  [c.officialTitle,bold,13,2],
  [c.subtitle,sans,10.5,2],
  [c.last,italic,9.5,2],
  ['www.getienglish.com',bold,9.5,1]
 ].map(([str,font,base,maxLines])=>{
  let size=base,rows=wrap(str,font,size,headW-mm(1.5));
  while(rows.length>maxLines&&size>5){size-=.25;rows=wrap(str,font,size,headW-mm(1.5));}
  return {font,size,rows};
 });
 const gap=mm(.5),gaps=(headerEntries.length-1)*gap;
 const naturalHeight=headerEntries.reduce((n,e)=>n+e.rows.length*e.size*1.15,0);
 const headScale=Math.min(1,(mm(37)-gaps)/Math.max(1,naturalHeight));
 const actualHeight=naturalHeight*headScale+gaps;
 let headY=y+(headH-actualHeight)/2;
 for(const e of headerEntries){
  const size=e.size*headScale;
  for(const row of e.rows){
   const w=e.font.widthOfTextAtSize(row,size);
   page.drawText(row,{x:headX+(headW-w)/2,y:H-headY-size,size,font:e.font,color:black});
   headY+=size*1.15;
  }
  headY+=gap;
 }
 drawImage(logo,X,y+(headH-mm(24))/2,mm(22),mm(24));
 drawImage(aec,R-mm(22),y+(headH-mm(24))/2,mm(22),mm(24));
 y+=headH+mm(4);rule(X,y,B);y+=mm(4);
 // Keep all content within the original one-page A4 proportions. Shrink only
 // unusually long content, never stretch the artwork or overlap the signatures.
 const student=clean(official.name||r.name).toUpperCase();
 const nameSize=Math.max(16,Math.min(29,29*B/Math.max(1,serifBold.widthOfTextAtSize(student,29))));
 let contentScale=1;
 const renderBody=(draw)=>{let t=y;const block=(s,f,size,after=0,leading=1.2)=>{size*=contentScale;if(draw)t=text(s,X,t,B,size,f,'left',leading);else t+=wrap(s,f,size,B).length*size*leading;t+=mm(after)*contentScale;};
  block(c.eyebrow,bold,10,3);block(c.title,bold,28,4,1.15);block('This is to certify that',serif,12,3,1.25);
  block(student,serifBold,nameSize,5,1.15);block(c.intro,serif,12,3,1.25);block(c.course,serifBold,22,3,1.12);block(c.desc,serif,12,3,1.25);
  if(c.cefr||c.dur){const str=c.cefr?'CEFR LEVEL '+c.cefr:c.dur+' HOURS · PASSED',hh=mm(4)+11*1.2*contentScale;if(draw){rect(X,t,bold.widthOfTextAtSize(str,11*contentScale)+mm(6),hh,hoursBg);rect(X,t,2.25,hh,hoursBorder);text(str,X+mm(3),t+mm(2),B-mm(3),11*contentScale,bold);}t+=hh;}
  return t+mm(4);
 };
 const signatureFloor=H-mm(45), detailsHeight=mm(30), signHeight=mm(38);
 while(renderBody(false)+detailsHeight+signHeight>signatureFloor&&contentScale>.74)contentScale-=.035;
 y=renderBody(true);rule(X,y,B);y+=mm(4);
 const col=(B-mm(6))/2;
 const field=(label,val,x,yy)=>{let t=text(label,x,yy,col,11,serif);return text(clean(val),x,t+mm(1),col,11,serifBold);};
 const a=field('Certificate ID',official.id,X,y),b=field('Issue date',c.date,X+col+mm(6),y);
 y=Math.max(a,b)+mm(4);rule(X,y,B);y+=mm(5);
 const signW=(B-mm(9))/2;
 for(const [im,xx,n,role,w,h,off] of [[left,X,'Moushi Amzara','Academic Director',34.538,17.269,-2.468],[right,X+signW+mm(9),'White Amzhou','Head of Certificate',36.402,24.594,-4.807]]){
   const baseline=y+mm(16);drawImage(im,xx+signW/2-mm(w)*(n==='White Amzhou'?.468218:.500710),baseline-mm(h)-mm(off),mm(w),mm(h));rule(xx,baseline,signW,accent);
   let q=text(n,xx,baseline+mm(2),signW,12,serifBold,'center');q=text(role,xx,q+mm(1),signW,10,sans,'center');text('Global English Teaching Institute',xx,q,signW,10,sans,'center');
 }
 const qrSide=mm(25),qrX=R-qrSide,qrY=H-mm(17)-qrSide,link="https://getienglish.com/?verify="+encodeURIComponent(String(official.id));
 const matrix=QRCode.create(link,{errorCorrectionLevel:'M'}).modules,cell=qrSide/(matrix.size+8);
 // Draw the QR directly on the light certificate background, retaining a four-module clear quiet zone.
 for(let row=0;row<matrix.size;row++)for(let col=0;col<matrix.size;col++)if(matrix.get(row,col))rect(qrX+(col+4)*cell,qrY+(row+4)*cell,cell+.015,cell+.015,black);
 [prime,geab,itac].forEach((im,i)=>drawImage(im,X+mm(32*i),H-mm(25),mm(29),mm(12)));
 text('This certificate is valid only when officially issued and registered by GETI. Verify its authenticity using the QR code or Certificate ID at www.getienglish.com.',X,H-mm(8),B,7,sans,'center',1.2);
 doc.setTitle('GETI | '+c.title+' '+official.id);doc.setAuthor('Global English Teaching Institute');doc.setProducer('GETI Official Documents');
 const ts=new Date(r.created_at||'2000-01-01T00:00:00Z');if(Number.isFinite(ts.getTime())){doc.setCreationDate(ts);doc.setModificationDate(ts);}
 await doc.flush();
 useOriginalImageInterpolation(doc,[logo,aec,left,right,prime,geab,itac]);
 return doc.save();
}
