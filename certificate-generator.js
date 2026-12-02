/* GETI TEFL certificate renderer. Does not issue certificates or write to the registry.
 * Call only after authenticated exam verification. Registry fields are authoritative.
 * Dependencies: existing GETI local QR renderer and jsPDF 2.5.2.
 */
(function(global){
'use strict';
const HOURS=new Set([20,30,40,50,60,80,100,120,140,150,168,180,200,250,300,420]);
const API='https://script.google.com/macros/s/AKfycbzQ_YczGnSdh4GJZ73XTt8LfrUtdjJFAlUZGUx3Chhlk-0Es3rskQkun5LgrZYhkKRF/exec';
const clean=v=>String(v??'').trim().replace(/\s+/g,' ');
const hour=v=>{const m=clean(v).match(/^(\d{1,3})(?:\s*hours?)?$/i);return m?Number(m[1]):0};
const loadImage=async src=>{const img=new Image();img.src=src;await img.decode();return img};
async function verifiedData(record, expectedProgram){
 const id=clean(record.sheetVerifiedCertificate).toUpperCase();
 if(!/^GETI-CERT\d+$/.test(id)||clean(record.status).toUpperCase()!=='PASSED'||!(record.serverConfirmed||record.historyReadOnly))throw Error('Verified passing examination and issued certificate required.');
 const score=Number(record.percentage??record.score??record.final_score);
 if(!Number.isFinite(score)||score<90||score>100)throw Error('Verified score of at least 90% required.');
 const hours=hour(record.hours??record.examHours??record.duration);
 if(!HOURS.has(hours))throw Error('Verified training duration required.');
 const res=await fetch(API+'?type=id&value='+encodeURIComponent(id)+'&_t='+Date.now(),{cache:'no-store'});
 if(!res.ok)throw Error('Certificate registry unavailable.');
 const payload=await res.json();
 const rows=Array.isArray(payload)?payload:payload.success===true?payload.results:null;
 const matches=Array.isArray(rows)?rows.filter(r=>clean(r.id).toUpperCase()===id):[];
 if(matches.length!==1)throw Error('Official certificate not found or ambiguous.');
 const r=matches[0], program=clean([r.certificate,r.type,r.program].filter(Boolean).join(' '));
 const isTesol=/\bTESOL\b|TEACHING ENGLISH TO SPEAKERS/i.test(program);
 const isTefl=/\bTEFL\b|TEACHING ENGLISH AS A FOREIGN/i.test(program);
 if(isTesol===isTefl || (expectedProgram==='TESOL'?!isTesol:!isTefl))throw Error('Certificate program mismatch.');
 if(/REVOKED|CANCELLED|VOID|SUSPENDED/i.test(clean(r.status)))throw Error('Certificate is not active.');
 const registryScore=r.percentage??r.score??r.final_score;
 if(registryScore!=null && (!Number.isFinite(Number(registryScore))||Number(registryScore)<90||Number(registryScore)>100))throw Error('Registry score is not eligible.');
 const explicit=hour(r.hours??r.course_hours??r.training_hours??r.duration_hours??r.program_hours);
 const parsed=program.match(/\b(\d{1,3})\s*-?\s*HOURS?\b/i);
 const registryHours=explicit||Number(parsed?.[1]);
 if(registryHours!==hours)throw Error('Registry and examination hours do not match.');
 const name=clean(r.name), examName=clean(record.name??record.full_name);
 if(!name||!examName||name.toUpperCase()!==examName.toUpperCase())throw Error('Certificate holder mismatch.');
 const date=clean(r.issue_date??r.date_of_issue??r.issueDate??r.issued_date??r.issued_at??r.date);
 const d=new Date(date);
 if(!date||!Number.isFinite(d.getTime()))throw Error('Official issue date unavailable.');
 return {id,name,hours,date:d.toLocaleDateString('en-US',{year:'numeric',month:'long',day:'numeric',timeZone:'UTC'}),link:'https://getienglish.com/certificate-verification/?verify='+encodeURIComponent(id)};
}
function fit(ctx,text,x,y,max,size,family,color,align='center'){
 ctx.textAlign=align;ctx.textBaseline='alphabetic';ctx.fillStyle=color;
 do{ctx.font=size+'px '+family;if(ctx.measureText(text).width<=max)break;size--}while(size>5);
 if(ctx.measureText(text).width>max)throw Error('Certificate field too long.');
 ctx.fillText(text,x,y);
}
async function render(record,{qrDataUrl,jsPDF}={},program='TEFL'){
 const v=await verifiedData(record,program);
 if(typeof qrDataUrl!=='function'||typeof jsPDF!=='function')throw Error('PDF or local QR library unavailable.');
 const [bg,qr]=await Promise.all([loadImage('/geti-'+program.toLowerCase()+'-original.png'),loadImage(qrDataUrl(v.link))]);
 const c=document.createElement('canvas');c.width=3508;c.height=2480;
 const ctx=c.getContext('2d');ctx.scale(c.width/1448,c.height/1024);
 ctx.drawImage(bg,0,0,1448,1024);
 const layout=program==='TESOL'?{name:[23,28.3,54,9],hours:[20.4,59,23,2.8],id:[20.4,67,30,2.8],date:[20.4,63,30,2.8],qr:[8.8,56.5,11.2]}:{name:[24,35.4,53,8],hours:[24.25,48.7,11,3.35],id:[46.1,83.2,24,3],date:[46,87.1,27,3],qr:[45.05,68.25,10.3]};
 function field(value,box,size,color){const [x,y,w,h]=box;fit(ctx,value,(x+w/2)*14.48,(y+h*.72)*10.24,w*14.48,size,'bold Arial, sans-serif',color);}
 field(v.name.toUpperCase(),layout.name,53,program==='TESOL'?'#182b52':'#0750a4');
 field(v.hours+' Hours',layout.hours,23,'#111');
 field(v.id,layout.id,25,'#111');
 field(v.date,layout.date,20,'#111');
 const [qx,qy,qw]=layout.qr, x=qx*14.48,y=qy*10.24,w=qw*14.48;
 ctx.fillStyle='#fff';ctx.fillRect(x,y,w,w);ctx.imageSmoothingEnabled=false;ctx.drawImage(qr,x+4,y+4,w-8,w-8);ctx.imageSmoothingEnabled=true;
 const pdf=new jsPDF({orientation:'landscape',unit:'mm',format:'a4',compress:true});
 pdf.addImage(c.toDataURL('image/png'),'PNG',0,0,297,210);
 pdf.link(x*297/1448,y*210/1024,w*297/1448,w*210/1024,{url:v.link});
 return {blob:pdf.output('blob'),filename:v.id+'-'+program+'-'+v.hours+'H.pdf'};
}
global.GETITeflCertificate=Object.freeze({render:(record,options)=>render(record,options,'TEFL')});
global.GETITesolCertificate=Object.freeze({render:(record,options)=>render(record,options,'TESOL')});
})(window);
