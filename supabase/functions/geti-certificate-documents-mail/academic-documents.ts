// GETI official academic documents. Layout and data rules follow buildTranscript
// and appendRecommendation in geti-academic-transcript-20261222.js.
import {PDFDocument,StandardFonts,rgb} from "npm:pdf-lib@1.17.1";
import QRCode from "npm:qrcode@1.5.4";
import {LEFT,RIGHT} from "./signatures.ts";
import {ACADEMIC_LOGO,ACADEMIC_MARKS} from "./academic-art.ts";
  const number=v=>Number.isFinite(Number(v))?Number(v):0;
  const fmt=v=>Math.round(number(v))+'%';
  const grade=p=>p>=90?'A+':p>=80?'A':p>=70?'B':p>=60?'C':'F';
  const gpa=p=>p>=90?'4.00':p>=80?'3.50':p>=70?'3.00':p>=60?'2.00':'0.00';
  function rowData(s){
    let pct=Number(s?.percentage);
    if(!Number.isFinite(pct)){
      const score=Number(s?.score),total=Number(s?.totalQuestions??s?.total??15);
      pct=Number.isFinite(score)&&Number.isFinite(total)&&total>0?score/total*100:0;
    }
    return {name:String(s?.subject||s?.name||'Subject'),pct:Math.round(pct),grade:String(s?.grade||grade(pct))};
  }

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
export function getiExamCertificateFamily(value){
 let t=String(value??'').normalize('NFKC').toUpperCase().replace(/&/g,' AND ');
 t=splitCertificateVerificationText(t).title.replace(/\b\d{1,4}\s*[-–—]?\s*(?:HOURS?|HRS?)\b/g,' ').replace(/[^A-Z0-9]+/g,' ').trim();
 t=t.replace(/\b(?:CEFR\s*)?(?:LEVEL\s*)?[ABC][12]\b/g, m=>/^(?:A2)$/i.test(t.trim())?m:' ').replace(/\b\d{1,4}\s*H\b/g,' ').replace(/\b(?:HOURS?|HRS?)\b/g,' ').replace(/\b(?:OFFICIAL|GETI|CERTIFICATE|EXAMINATION|EXAM|PROGRAMME|PROGRAM|COURSE|PASSED)\b/g,' ').replace(/\s+/g,' ').trim();
 const aliases={
 'TEFL':'TEFL','TEACHING ENGLISH AS A FOREIGN LANGUAGE':'TEFL','TEACHING ENGLISH AS A FOREIGN LANGUAGE TEFL':'TEFL','TEFL TEACHING ENGLISH AS A FOREIGN LANGUAGE':'TEFL',
 'TESOL':'TESOL','TEACHING ENGLISH TO SPEAKERS OF OTHER LANGUAGES':'TESOL','TEACHING ENGLISH TO SPEAKERS OF OTHER LANGUAGES TESOL':'TESOL','TESOL TEACHING ENGLISH TO SPEAKERS OF OTHER LANGUAGES':'TESOL',
 'TEYL':'TEYL','TEACHING ENGLISH TO YOUNG LEARNERS':'TEYL','TEYL TEACHING ENGLISH TO YOUNG LEARNERS':'TEYL','TEACHING ENGLISH TO YOUNG LEARNERS TEYL':'TEYL',
 'TESL':'TESL','TEACHING ENGLISH AS A SECOND LANGUAGE':'TESL','TESL TEACHING ENGLISH AS A SECOND LANGUAGE':'TESL','TEACHING ENGLISH AS A SECOND LANGUAGE TESL':'TESL',
 'TEAL':'TEAL','TEACHING ENGLISH AS AN ADDITIONAL LANGUAGE':'TEAL','TEAL TEACHING ENGLISH AS AN ADDITIONAL LANGUAGE':'TEAL','TEACHING ENGLISH AS AN ADDITIONAL LANGUAGE TEAL':'TEAL',
 'TOUR GUIDE':'TOUR GUIDE FORMATION','TOUR GUIDING':'TOUR GUIDE FORMATION','TOUR GUIDE TRAINING':'TOUR GUIDE FORMATION',
 'CALL CENTRE ENGLISH':'CALL CENTER ENGLISH','ENGLISH LANGUAGE PROFICIENCY':'ENGLISH PROFICIENCY','PROFICIENCY OF ENGLISH':'ENGLISH PROFICIENCY','OF ENGLISH PROFICIENCY':'ENGLISH PROFICIENCY','OF PROFICIENCY':'ENGLISH PROFICIENCY',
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


function getiRecordedExamHours(r){
    r=r||{};
    for(const v of [r.exam_hours,r.hours,r.examHours,r.duration_hours,r.course_hours,r.duration]){
        const m=String(v??'').trim().match(/^(\d{1,4})(?:\s*[-–—]?\s*(?:hours?|hrs?|h))?$/i);
        if(m&&Number(m[1])>0)return Number(m[1]);
    }
    for(const v of [r.program,r.examTitle,r.exam,r.baseExam,r.exam_name,r.option_track]){
        const m=String(v??'').match(/(?:^|[^\d])(\d{1,4})\s*[-–—]?\s*(?:hours?|hrs?|h)\b/i);
        if(m&&Number(m[1])>0)return Number(m[1]);
    }
    return 0;
}

  const transcriptModuleWeights=Object.freeze({
    'tefl foundations and principles':10,'english grammar':12,
    'introduction to tesol':10,'english grammar for teachers':12,
    'second language acquisition':10,'teaching methodologies':15,
    'lesson planning':15,'classroom management':15,
    'teaching listening':12,'teaching speaking':12,'teaching reading':10,'teaching writing':10,
    'teaching listening and speaking':12,'teaching reading and writing':12,
    'teaching vocabulary and pronunciation':10,'assessment and testing':9
  });
  function transcriptModuleWeight(subject){
    const key=rowData(subject).name.toLowerCase().replace(/&/g,' and ').replace(/\s+/g,' ').trim();
    if(Object.prototype.hasOwnProperty.call(transcriptModuleWeights,key))return transcriptModuleWeights[key];
    if(/\b(classroom management|methodologies|lesson planning|methods and techniques|planning and practice|advanced applications|management|practical|programming|problem solving)\b/.test(key))return 15;
    if(/\b(skills|tools|applications|communication|analysis|technology|writing|speaking|listening|grammar|development|practice|operations)\b/.test(key))return 12;
    return 10;
  }
  function transcriptRecordedModuleHours(s){
    for(const value of [s.subject_hours,s.subjectHours,s.training_hours,s.module_hours,s.moduleHours]){
      const m=String(value??'').trim().match(/^(\d{1,4}(?:\.\d{1,2})?)(?:\s*[-–—]?\s*(?:hours?|hrs?|h))?$/i);
      if(m&&Number(m[1])>0)return Number(m[1]);
    }
    return getiRecordedExamHours(s)||null;
  }
  function transcriptHoursAllocation(subjects,total){
    const recorded=subjects.map(transcriptRecordedModuleHours);
    if(!total||!subjects.length)return {values:recorded,allocated:false};
    const count=subjects.length;
    // Work in hundredths only for very short or fractional modules; ordinary programs use whole hours.
    const scale=recorded.some(v=>v!=null&&!Number.isInteger(v))||total<count?100:1;
    const budget=Math.round(total*scale),known=recorded.map(v=>v==null?null:Math.round(v*scale));
    const sum=known.reduce((a,v)=>a+(v??0),0);
    const missing=known.map((v,i)=>v==null?i:-1).filter(i=>i>=0);
    if(!missing.length&&sum===budget)return {values:recorded,allocated:false};
    // Keep recorded module allocations when compatible with the registered total.
    // If incomplete or inconsistent, fill or reconcile nominal curriculum allocations only.
    const keep=missing.length>0&&sum+missing.length<=budget;
    const indices=keep?missing:subjects.map((_,i)=>i);
    const result=keep?known.slice():Array(count).fill(null);
    const remaining=keep?budget-sum:budget;
    const weights=indices.map(i=>transcriptModuleWeight(subjects[i]));
    const weightSum=weights.reduce((a,v)=>a+v,0);
    // Largest remainder with a minimum of one unit per subject when possible.
    const quotas=weights.map(w=>remaining*w/weightSum);
    const minimum=remaining>=indices.length?1:0;
    const units=quotas.map(q=>Math.max(minimum,Math.floor(q)));
    let delta=remaining-units.reduce((a,v)=>a+v,0);
    const order=quotas.map((q,i)=>i).sort((a,b)=>(quotas[b]-units[b])-(quotas[a]-units[a])||a-b);
    for(let i=0;delta>0;i++,delta--)units[order[i%order.length]]++;
    while(delta<0){
      const excess=units.map((u,i)=>i).filter(i=>units[i]>minimum).sort((a,b)=>(units[b]-quotas[b])-(units[a]-quotas[a])||b-a);
      if(!excess.length)break;
      units[excess[0]]--;delta++;
    }
    indices.forEach((idx,i)=>{result[idx]=units[i]});
    return {values:result.map(v=>v/scale),allocated:true};
  }
  
const mm=n=>n*72/25.4,W=mm(210),H=mm(297),black=rgb(0,0,0),blue=rgb(.024,.302,.639),pale=rgb(.918,.949,.988),gray=rgb(.79,.85,.90),white=rgb(1,1,1);
const decode=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const clean=s=>String(s??'').replace(/\s+/g,' ').trim();
const mention=v=>v>=90?'Excellence':v>=80?'Very Good':v>=70?'Good':v>=60?'Satisfactory':'Needs Improvement';
function examDate(r){const d=new Date(r.created_at||r.date||'');return Number.isFinite(d.getTime())?d.toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric',timeZone:'UTC'}):'—';}
function programTitle(r){return getiDisplayWording(String(r.program||'GETI Examination').trim().replace(/\s*[-\u2013\u2014:|]\s*(?:A[12]|B[12]|C[12])\s*$/i,'').replace(/\s*\((?:A[12]|B[12]|C[12])\)\s*$/i,'').replace(/\s+(?:A[12]|B[12]|C[12])\s*$/i,'').trim());}
async function setup(r,official,title,marks=false){
 const doc=await PDFDocument.create(),page=doc.addPage([W,H]);
 const [sans,bold,serif,serifBold,italic]=await Promise.all([StandardFonts.Helvetica,StandardFonts.HelveticaBold,StandardFonts.TimesRoman,StandardFonts.TimesRomanBold,StandardFonts.TimesRomanItalic].map(f=>doc.embedFont(f)));
 const [logo,left,right,stamp]=await Promise.all([ACADEMIC_LOGO,LEFT,RIGHT,...(marks?[ACADEMIC_MARKS]:[])].map(v=>doc.embedPng(decode(v))));
 const link='https://getienglish.com/?verify='+encodeURIComponent(official.id);
 const rect=(x,y,w,h,c)=>page.drawRectangle({x,y:H-y-h,width:w,height:h,color:c});
 const line=(x,y,x2,y2,c=gray,t=.6)=>page.drawLine({start:{x,y:H-y},end:{x:x2,y:H-y2},color:c,thickness:t});
 const image=(im,x,y,w,h)=>{const d=im.scaleToFit(w,h);page.drawImage(im,{x:x+(w-d.width)/2,y:H-y-(h+d.height)/2,width:d.width,height:d.height});};
 const wrap=(s,f,size,width)=>{let rows=[],row='';for(const word of clean(s).split(' ')){let next=row?row+' '+word:word;if(row&&f.widthOfTextAtSize(next,size)>width){rows.push(row);row=word;}else row=next;while(row&&f.widthOfTextAtSize(row,size)>width){let k=1;while(k<row.length&&f.widthOfTextAtSize(row.slice(0,k+1),size)<=width)k++;rows.push(row.slice(0,k));row=row.slice(k);}}if(row)rows.push(row);return rows;};
 const t=(s,x,y,w,size=11,f=sans,align='left',c=black,leading=1.2)=>{for(const row of wrap(s,f,size,w)){const rw=f.widthOfTextAtSize(row,size);page.drawText(row,{x:x+(align==='center'?(w-rw)/2:align==='right'?w-rw:0),y:H-y-size,size,font:f,color:c});y+=size*leading;}return y;};
 const fit=(s,x,y,w,size=11,f=sans,align='left',c=black)=>{s=clean(s);size=Math.min(size,size*w/Math.max(1,f.widthOfTextAtSize(s,size)));return t(s,x,y,w,size,f,align,c);};
 function qr(x,y,side){const m=QRCode.create(link,{errorCorrectionLevel:'M'}).modules,k=side/(m.size+8);rect(x,y,side,side,white);for(let i=0;i<m.size;i++)for(let j=0;j<m.size;j++)if(m.get(i,j))rect(x+(j+4)*k,y+(i+4)*k,k+.015,k+.015,black);}
 function pattern(enhancedTranscript=false){// Right-side chevron motif; stronger only on non-TEFL/TESOL transcripts.
  const c=enhancedTranscript?rgb(.80,.87,.93):rgb(.952,.968,.982),weight=enhancedTranscript ? .62 : .4,step=10;for(let x=W*.33;x<W;x+=step*2)for(let y=0;y<H;y+=step*2){if(x+step*2<=W&&y+step*2<=H){line(x,y,x+step,y+step,c,weight);line(x+step,y+step,x,y+step*2,c,weight);line(x+step,y,x+step*2,y+step,c,weight);line(x+step*2,y+step,x+step,y+step*2,c,weight);}}}
 function signatures(x,y,w,roleFont=serif,qrLabel='Scan to Verify'){
  const q=mm(25),gap=mm(4),sw=(w-q-gap*2)/2;
  for(const [im,xx,n,role] of [[left,x,'Moushi Amzara','Academic Director'],[right,x+w-sw,'White Amzhou','Head of Certification']]){
   image(im,xx,y,sw,mm(21));line(xx,y+mm(22),xx+sw,y+mm(22),black,.7);t(n,xx,y+mm(24),sw,12,serifBold,'center');t(role,xx,y+mm(29),sw,10.5,roleFont,'center');
  }
  qr(x+sw+gap,y,q);fit(qrLabel,x+sw+gap-7,y+q+2,q+14,8,sans,'center');
 }
 doc.setTitle(title+' - '+official.id);doc.setAuthor('Global English Teaching Institute');doc.setProducer('GETI Official Documents');const date=new Date(r.created_at||'2000-01-01T00:00:00Z');if(Number.isFinite(date.getTime())){doc.setCreationDate(date);doc.setModificationDate(date);}
 return {doc,page,sans,bold,serif,serifBold,italic,logo,left,right,stamp,rect,line,image,wrap,t,fit,qr,pattern,signatures};
}
export function isAdvancedStepTranscript(r){
  const family=[r?.program,r?.examTitle,r?.exam,r?.baseExam,r?.exam_name].map(v=>getiExamCertificateFamily(v)).find(v=>v==='ENGLISH PROFICIENCY'||v==='EXPERT');
  const steps=Array.isArray(r?.subjects)&&r.subjects.length===10&&r.subjects.every((s,i)=>Number(s?.step)===i+1&&Array.isArray(s?.details));
  if(!steps)return false;
  // The teaching marker is emitted only by the new server scorer. Require the
  // full detail shape to distinguish ten-step records from classic ten subjects.
  return !!family||r.subjects.every(s=>s.assessment==="teaching-ten-step-v1"&&s.details.length===10&&s.details.every((d,i)=>d.coefficient===i+1&&d.totalQuestions===15));
}
function transcriptSubjectName(r,s,name){
  if(!isAdvancedStepTranscript(r))return name;
  const stripped=String(name).replace(/^Step\s+(?:10|[1-9])\s*[-–—:|]\s*/i,'').trim();
  return stripped||name;
}
const advancedGrade=p=>p>=98?'A+':p>=95?'A':p>=90?'A-':p>=85?'B+':p>=80?'B':p>=75?'B-':p>=60?'C':'F';
  const advancedPct=p=>number(p).toFixed(2)+'%';
  const advancedOverall=r=>{const rows=r.subjects||[],max=rows.reduce((sum,x)=>sum+number(x.weightedMax),0),earned=rows.reduce((sum,x)=>sum+number(x.weightedScore),0);return max>0?earned/max*100:number(r.percentage);};
  export async function makeAcademicTranscriptPdf(r,official){
 const subjects=Array.isArray(r.subjects)?r.subjects.filter(x=>x&&typeof x==='object'):[],advanced=isAdvancedStepTranscript(r),score=advanced?advancedOverall(r):Math.round(number(r.percentage)),hours=getiRecordedExamHours(r),allocation=transcriptHoursAllocation(subjects,hours);
 const scoreFormat=advanced?advancedPct:fmt,scoreGrade=advanced?advancedGrade:grade;
 const k=getiExamCertificateFamily(r.program),teaching=k==='TEFL'||k==='TESOL';
 const G=await setup(r,official,'OFFICIAL ACADEMIC TRANSCRIPT',teaching);
 const {doc,sans,bold,serif,serifBold,italic,logo,left,right,stamp,rect,line,image,wrap,t,fit,qr,pattern,signatures}=G;
 const id=String(official.id),date=examDate(r),name=clean(r.name).toUpperCase(),candidate=String(r.candidate_id||'');
 const data=subjects.map((s,i)=>{const d=rowData(s);return {name:transcriptSubjectName(r,s,d.name),hours:String(allocation.values[i]??'—'),pct:scoreFormat(advanced?number(s.percentage):d.pct),grade:d.grade,gpa:gpa(advanced?number(s.percentage):d.pct),mention:mention(advanced?number(s.percentage):d.pct)};});
 if(teaching){
  // Original TEFL/TESOL artwork uses 1414 × 2000 SVG coordinates.
  const S=W/1414,Y=H/2000;
  const R=(x,y,w,h,c)=>rect(x*S,y*Y,w*S,h*Y,c),L=(x,y,xx,yy,c=black,th=2.4)=>line(x*S,y*Y,xx*S,yy*Y,c,th*S);
  const I=(im,x,y,w,h)=>image(im,x*S,y*Y,w*S,h*Y);
  const T=(v,x,y,w,size=24,b=false,c=black,a='center',f=b?bold:sans)=>fit(v,(a==='center'?x-w/2:x)*S,(y-size)*Y,w*S,size*S,f,a,c);
  R(1243,0,50,289,blue);R(1317,0,50,289,blue);R(47,1786,50,214,blue);R(121,1786,50,214,blue);
  for(let x=317;x<1097;x+=29)L(x,287,Math.min(x+22,1097),287,blue,7);
  I(logo,86,72,165,162);T('GLOBAL ENGLISH TEACHING INSTITUTE',707,94,880,36,true,blue,'center',serifBold);T('English Language and Teacher Training Institute',707,135,825,25);T('Excellence in English Language Education and Professional Development',707,183,867,24);T('OFFICIAL ACADEMIC TRANSCRIPT',707,246,880,36,true,blue,'center',serifBold);
  const course=k==='TEFL'?'TEACHING ENGLISH AS A FOREIGN LANGUAGE':'TEACHING ENGLISH TO SPEAKERS OF OTHER LANGUAGES';
  ['PROGRAM: '+course+' ('+k+')','TOTAL PROGRAM HOURS: '+(hours?hours+' HOURS':'—'),'STUDENT NAME: '+name,'DATE OF COMPLETION: '+date.toUpperCase(),'CERTIFICATE ID: '+id].forEach((v,i)=>T(v,84,346+i*38,985,26,false,black,'left'));
  qr(.84*W-mm(12.5),.206*H-mm(12.5),mm(25));T('Scan to Verify',1188,535,215,19);
  T('ACADEMIC RECORD',707,558,1100,32,true,blue,'center',serifBold);
  const X=[70,174,624,752,852,972,1088,1344],step=732/(data.length+1);
  R(70,590,1274,100,pale);R(70,1422-step,1274,step,rgb(.94,.965,.99));
  X.forEach(x=>L(x,590,x,1422));L(70,590,1344,590);L(70,1422,1344,1422);for(let i=0;i<=data.length;i++)L(70,690+i*step,1344,690+i*step);
  function row(vals,y,b,size=24){vals.forEach((v,i)=>{
   if(i===1&&!b){
    const avail=422*S,txtSize=size*S,rs=wrap(v,sans,txtSize,avail);
    if(rs.length>1&&step>=44){const sz=Math.min(22,step*.37);const rows=wrap(v,sans,sz*S,avail);if(rows.length<=2){rows.forEach((str,j)=>T(str,188,y+(j-(rows.length-1)/2)*sz,422,sz,false,black,'left'));return;}}
    T(v,188,y,422,size,false,black,'left');
   }else T(v,(X[i]+X[i+1])/2,y,X[i+1]-X[i]-14,size,b,b?rgb(.063,.161,.345):black);
  });}
  row(['No','SUBJECT','HOURS','%','GRADE','GPA','Description'],648,true);
  const sz=Math.min(24,step*.67),rep=m=>m==='Excellence'?'Excellent':m;
  data.forEach((d,i)=>row([String(i+1).padStart(2,'0'),d.name,d.hours,d.pct,d.grade,d.gpa,rep(d.mention)],690+(i+.5)*step+sz*.33,false,sz));
  row(['TOTAL',k+' PROGRAM',hours||'—',scoreFormat(score),scoreGrade(score),gpa(score),rep(mention(score))],1422-step/2+sz*.33,true,sz);
  [['FINAL ACADEMIC RESULT',84,1493,650,true],['Overall Average: '+scoreFormat(score),84,1527,640],['Final Grade: '+scoreGrade(score),84,1561,640],['Overall GPA: '+gpa(score),859,1493,470],['Total Training Hours: '+(hours||'—'),859,1527,470],['Final Result: PASSED',859,1561,470]].forEach(([v,x,y,w,b])=>T(v,x,y,w,25,b,black,'left'));
  if(allocation.allocated)T('Hours represent allocated curriculum training time, not measured attendance.',84,1590,1240,18,false,black,'left');
  T('This transcript records the student’s results for the '+(hours?hours+'-hour ':'')+k+' program at the Global English Teaching Institute.',84,1613,1240,21,false,black,'left');
  T('Scan the QR code to verify the certificate associated with this academic record.',84,1649,1240,21,false,black,'left');
  for(const [x,im,i] of [[408,left,0],[1006,right,1]]){I(im,x-(i?114.773:116.454),1680+(i?-28.233:5.341),i?245.128:232.578,i?165.598:116.277);L(x-130,1785,x+130,1785);T(i?'White Amzhou':'Moushi Amzara',x,1813+(i?3.367:0),410,25,true);T(i?'Head of Certification':'Academic Director',x,1843+(i?3.367:0),410,23,true);T('Global English Teaching Institute',x,1872+(i?3.367:0),440,22);}
  I(stamp,452,1894,510,91);T('admin@getienglish.com',316,1960,248,20,true);T('www.getienglish.com',1150,1960,290,20,true);
 }else{
  pattern(true);const X=mm(11.5),B=W-2*X,R=W-X;let y=mm(16.5);
  image(logo,R-mm(34),mm(11.5),mm(34),mm(32));
  y=t('OFFICIAL ACADEMIC',X,y,B-mm(45),28,serifBold);y=t('TRANSCRIPT',X,y,B-mm(45),28,serifBold);
  y=t('Official Record of Academic Achievement',X,y+mm(3),B-mm(40),12,italic);
  y+=mm(3);y=t('This is to certify that',X,y,B,13,serif)+mm(2);y=t(name,X,y,B,Math.min(25,25*B/Math.max(1,serifBold.widthOfTextAtSize(name,25))),serifBold)+mm(2);
  y=t('has successfully completed the following examination:',X,y,B,13,serif)+mm(3);y=t(programTitle(r),X,y,B,18,serif)+mm(2);
  y=t('Student ID: '+candidate+'  •  Duration: '+(hours?hours+' Hours':'Duration not recorded'),X,y,B,11.5,sans)+mm(3);
  y=t('Academic Results',X,y,B,14,bold)+2;
  const col=[.40,.11,.11,.10,.10,.18].map(v=>v*B);let start=[X];col.forEach(v=>start.push(start.at(-1)+v));
  const rows=[...data.map(d=>[d.name,d.hours,d.pct,d.grade,d.gpa,d.mention]),...(!data.length?[['Subject details not available','','','','','']]:[]),...(data.length?[['TOTAL PROGRAM',hours||'—',scoreFormat(score),scoreGrade(score),gpa(score),mention(score)]]:[])];
  const header=['Subject','Hours','Score','Grade','GPA','Mention'];
  const footerY=H-mm(61),reserve=mm(44);let size=11.5,pad=mm(1);
  const rh=(row,f)=>Math.max(...row.map((v,i)=>wrap(v,f,size,col[i]-(i===5?8:4)).length))*size*1.16+2*pad;
  const tableHeight=()=>rh(header,bold)+rows.reduce((n,row,i)=>n+rh(row,data.length&&i===rows.length-1?bold:sans),0);
  while(y+tableHeight()+reserve>footerY&&size>7.4){size-=.3;pad=Math.max(1,pad-.13);}
  if(y+tableHeight()+reserve>footerY)throw Error('Transcript requires a larger page layout');
  function rowDraw(row,head=false,strong=false){let f=head||strong?bold:sans,h=rh(row,f);row.forEach((v,i)=>t(v,start[i]+(i===5?6:2),y+pad,col[i]-(i===5?8:4),size,f,i===0||i===5?'left':'right',black,1.16));y+=h;line(X,y,R,y,head?rgb(.07,.22,.36):gray,head?1.25:.5);}
  rowDraw(header,true);rows.forEach((row,i)=>rowDraw(row,false,!!data.length&&i===rows.length-1));y+=mm(3);
  const stats=[['Overall Score',scoreFormat(score)],['Overall Grade',scoreGrade(score)],['Overall GPA',gpa(score)],['Mention',mention(score)],['Result','PASSED']];
  rect(X,y,B,mm(14),rgb(.93,.96,.98));stats.forEach(([a,b],i)=>{let x=X+mm(3)+i*(B-mm(6))/5,w=(B-mm(6))/5-2;t(a,x,y+mm(2),w,9.5,sans);fit(b,x,y+mm(7),w,14,bold);});y+=mm(16);
  y=t('The academic results listed above reflect the candidate’s recorded examination performance. Academic mention awarded: '+mention(score)+'.'+(allocation.allocated?' Hours represent allocated curriculum training time, not measured attendance.':''),X,y,B,10.5,sans,'left',black,1.35)+mm(3);
  if(y+13>footerY)throw Error('Transcript information overlaps footer');
  t('Date of issue: '+date,X,y,B,12,sans);
  signatures(X,footerY,B,sans);
  const legal=H-mm(20);line(X,legal,R,legal,gray);t('GETI — GLOBAL ENGLISH TEACHING INSTITUTE',X,legal+4,B*.68,9,sans);t('Official academic record generated for transcript verification.',X,legal+15,B*.68,8.5,sans);fit('www.getienglish.com',R-B*.30,legal+4,B*.30,9,sans,'right');
  t('Transcript ID: GETI-TR-'+id.slice(9),X,legal+29,B*.53,9,sans);t('Certificate ID: '+id,X+B*.54,legal+29,B*.46,9,sans,'right');
 }
 return doc.save();
}
export async function makeRecommendationPdf(r,official){
 const {doc,sans,bold,serif,serifBold,italic,logo,rect,line,image,wrap,t,fit,pattern,signatures}=await setup(r,official,'LETTER OF RECOMMENDATION');
 const X=mm(20),B=W-2*X,R=W-X,name=clean(r.name).toUpperCase(),hours=getiRecordedExamHours(r),score=isAdvancedStepTranscript(r)?advancedOverall(r):number(r.percentage),program=getiDisplayWording(r.program||'GETI Examination');
 const candidate=String(r.candidate_id||'');
 pattern();let y=mm(20);image(logo,(W-mm(35))/2,y,mm(35),mm(32));y+=mm(33);
 for(const [a,f,size,after] of [['GLOBAL ENGLISH TEACHING INSTITUTE',serifBold,12,1],['English Language Education • Academic Assessment • Professional Development',serif,8.5,1],['OFFICE OF ACADEMIC AFFAIRS AND CERTIFICATION',serifBold,9,2],['LETTER OF RECOMMENDATION',serifBold,23,1.5],['Academic and Professional Recommendation',serifBold,11,1.5],['In Recognition of Academic Excellence, Language Proficiency and Professional Competence',italic,10,1.5],['GENERATED FROM THE PASSED EXAMINATION RECORD',serifBold,8.8,1.2],['Excellence • Integrity • Knowledge • Professionalism',serifBold,8.7,1],['www.getienglish.com',serifBold,8.7,3]])y=t(a,X,y,B,size,f,'center',black,1.10)+mm(after);
 y=t(examDate(r),X,y,B,12,serif,'right')+mm(2);y=t('To Whom It May Concern:',X,y,B,12,serif)+mm(4);
 y=t(name,X,y,B,Math.min(25,25*B/Math.max(1,serifBold.widthOfTextAtSize(name,25))),serifBold)+mm(3);
 y=t('Student ID: '+candidate+(hours?' • Duration: '+hours+' Hours':''),X,y,B,11,serif)+mm(5);
 const paragraphs=[
 `On behalf of the Global English Teaching Institute (GETI), we are pleased to recommend ${name} for academic and professional opportunities relevant to the candidate’s demonstrated competencies. The candidate successfully completed the ${program} examination${hours?' ('+hours+' Hours)':''}, as documented in the examination record.`,
 `The candidate achieved an overall score of ${isAdvancedStepTranscript(r)?advancedPct(score):score+'%'}, a grade of ${isAdvancedStepTranscript(r)?advancedGrade(score):grade(score)}, and a GPA of ${gpa(score)}/4.0, with the academic distinction of ${mention(score)}. These results provide a documented indication of the candidate’s achievement in the areas assessed by the examination.`,
 'This academic achievement represents a meaningful foundation for continued learning and professional development. The competencies assessed through the examination may support further studies, specialized training, and responsibilities relevant to the candidate’s field of qualification.',
 `In consideration of the recorded examination results, we recommend ${name} for appropriate educational, training, and employment opportunities. We encourage prospective institutions and employers to consider this academic record alongside their own admission or recruitment requirements.`,
 'We extend our best wishes to the candidate in future academic and professional endeavors. For further information concerning the recorded results or document verification, please consult the GETI verification service at getienglish.com.',
 'Yours faithfully,'];
 // Bold the candidate's name in the main letter, as in the website template.
 const nameTokens=name.split(' ');function format(p,size){let row=[],rows=[],width=0;const bits=p.split(name);const words=bits.flatMap((bit,i)=>[...(i?nameTokens.map(w=>({w,f:serifBold})):[]),...bit.trim().split(/\s+/).filter(Boolean).map(w=>({w,f:serif}))]);for(const q of words){const space=row.length?serif.widthOfTextAtSize(' ',size):0,ww=q.f.widthOfTextAtSize(q.w,size);if(row.length&&width+space+ww>B){rows.push(row);row=[];width=0;}const sp=row.length?serif.widthOfTextAtSize(' ',size):0;row.push({...q,x:width+sp});width+=sp+ww;}if(row.length)rows.push(row);return rows;}
 let size=12,leading=1.35,gap=mm(4),signY=H-mm(66),calc=()=>paragraphs.reduce((n,p)=>n+format(p,size).length*size*leading+gap,0)-gap;
 while(y+calc()+mm(5)>signY&&size>9){size-=.25;leading=Math.max(1.12,leading-.02);gap=Math.max(2,gap-mm(.3));}
 if(y+calc()+mm(5)>signY)throw Error('Recommendation requires a larger page layout');
 for(const [i,p] of paragraphs.entries()){for(const row of format(p,size)){row.forEach(q=>t(q.w,X+q.x,y,B-q.x,size,q.f));y+=size*leading;}if(i<paragraphs.length-1)y+=gap;}
 signatures(X,signY,B,serif,'Scan to Verify Certificate');
 const legal=H-mm(28);line(X,legal,R,legal,gray);t('GETI — GLOBAL ENGLISH TEACHING INSTITUTE',X,legal+mm(2),B,10,serif);t('Academic and professional recommendation • getienglish.com',X,legal+mm(6.5),B,10,serif);t('Exam certificate: '+official.id,X,legal+mm(11),B,10,serif);
 return doc.save();
}
