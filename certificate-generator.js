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
async function verifiedData(record){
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
 if(!/\bTEFL\b|TEACHING ENGLISH AS A FOREIGN/i.test(program)||/\bTESOL\b/i.test(program))throw Error('Not a TEFL certificate.');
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
async function render(record,{qrDataUrl,jsPDF}={}){
 const v=await verifiedData(record);
 if(typeof qrDataUrl!=='function'||typeof jsPDF!=='function')throw Error('PDF or local QR library unavailable.');
 const [bg,qr]=await Promise.all([loadImage('/tefl-template.jpg'),loadImage(qrDataUrl(v.link))]);
 const c=document.createElement('canvas');c.width=3508;c.height=2480;
 const ctx=c.getContext('2d');ctx.scale(c.width/1448,c.height/1024);
 ctx.drawImage(bg,0,0,1448,1024);
 fit(ctx,v.name.toUpperCase(),744,428,735,53,'bold Times New Roman, serif','#004aa4');
 fit(ctx,String(v.hours),405,502,45,21,'Arial, sans-serif','#111','right');
 ctx.fillStyle='#fff';ctx.fillRect(691,693,150,150);ctx.imageSmoothingEnabled=false;ctx.drawImage(qr,697,699,138,138);ctx.imageSmoothingEnabled=true;
 fit(ctx,v.id,807,905,210,25,'bold Arial, sans-serif','#111');
 fit(ctx,v.date,392,931,165,12,'Times New Roman, serif','#111','left');
 // The supplied template contains a fixed 168 in its footer. Cover only that number.
 ctx.fillStyle='#202578';ctx.fillRect(493,950,19,12);
 fit(ctx,String(v.hours),502,960,19,10,'bold Times New Roman, serif','#fff');
 const pdf=new jsPDF({orientation:'landscape',unit:'mm',format:'a4',compress:true});
 pdf.addImage(c.toDataURL('image/png'),'PNG',0,0,297,210);
 pdf.link(691*297/1448,693*210/1024,150*297/1448,150*210/1024,{url:v.link});
 return {blob:pdf.output('blob'),filename:v.id+'-TEFL-'+v.hours+'H.pdf'};
}
global.GETITeflCertificate=Object.freeze({render});
})(window);
