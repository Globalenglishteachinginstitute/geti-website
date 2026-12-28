const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const index=fs.readFileSync(path.join(__dirname,'index.html'),'utf8');
// Test the inline lesson reader only; separately loaded scripts are outside this simulated reader's scope.
const inlineReader=[...index.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script\s*>/gi)].filter(m=>!/<script[^>]*\bsrc\s*=/i.test(m[0].slice(0,m[0].indexOf('>')+1))&&m[1].includes('const SUBJECTS='));
assert.equal(inlineReader.length,1,'Expected exactly one inline lesson-reader script');
const script=inlineReader[0][1];
const programmes=JSON.parse(script.match(/const SUBJECTS=(\{[\s\S]*?\});/)[1]);
const manifestPath=path.join(__dirname,'audio','manifest.json');const audioManifest=fs.existsSync(manifestPath)?JSON.parse(fs.readFileSync(manifestPath,'utf8')).modules:{};let audioTracksTested=0;const count=Object.values(programmes).reduce((n,m)=>n+m.length,0);
assert.equal(Object.keys(programmes).length,40);assert.equal(count,4000);
new vm.Script(script);
const mock=(tag,text='')=>({tag,children:[],textContent:text,open:false,hidden:false,disabled:false,attrs:{},setAttribute(k,v){this.attrs[k]=v},focus(){this.focused=true},pause(){this.paused=true;this.onpause?.()},className:'',classList:{add(){}},append(...nodes){this.children.push(...nodes)},prepend(...nodes){this.children.unshift(...nodes)},replaceChildren(...nodes){this.children=nodes},scrollIntoView(){this.scrolled=true},showModal(){this.open=true},get querySelectorAll(){return selector=>walk(this,n=>n.tag==='details'&&(!selector.includes(':not')||!n.open))}});
function walk(n,condition){return [ ...(condition(n)?[n]:[]), ...n.children.flatMap(child=>walk(child,condition)) ]}
const nodes={readerPaper:mock('div'),textReader:mock('dialog'),closeTextReader:mock('button')};
const listeners={};let prints=0,fetchCount=0,forceUnavailable=false;
const ctx=vm.createContext({SUBJECTS:programmes,$:id=>nodes[id],el:mock,window:{print(){prints++},addEventListener(name,fn){listeners[name]=fn}},fetch:async url=>{fetchCount++;if(forceUnavailable)return {ok:false};const p=path.join(__dirname,...url.split('/').map(decodeURIComponent));if(!fs.existsSync(p))return {ok:false};return {ok:true,json:async()=>JSON.parse(fs.readFileSync(p,'utf8'))}},console});
const reader=script.slice(script.indexOf('let chapterRequest=0;'),script.indexOf('function renderSubjects'));
vm.runInContext(reader+';globalThis.openChapter=openChapter;',ctx);
let previousPlayer=null;let total=0;const selectedPaths=process.argv.slice(2);const chapterRoot=path.join(__dirname,'chapters');const allFiles=fs.readdirSync(chapterRoot,{withFileTypes:true}).filter(e=>e.isDirectory()).flatMap(e=>fs.readdirSync(path.join(chapterRoot,e.name)).filter(name=>/^\d{3}\.json$/.test(name)).map(name=>({cat:e.name,i:Number(name.slice(0,3))-1})));const files=selectedPaths.length?selectedPaths.map(value=>{const m=value.match(/^chapters\/(.+)\/([0-9]{3})\.json$/);assert.ok(m,'Expected chapters/Programme/NNN.json');const file={cat:m[1],i:Number(m[2])-1};assert.ok(allFiles.some(x=>x.cat===file.cat&&x.i===file.i),'Missing selected chapter: '+value);return file}):allFiles;
assert.equal(new Set(files.map(f=>f.cat+'/'+f.i)).size,files.length);assert.ok(selectedPaths.length?files.length>0:files.length>=38);
(async()=>{for(const {cat,i} of files){assert.ok(programmes[cat]&&programmes[cat][i]);
const name=programmes[cat][i];await ctx.openChapter(cat,i);if(previousPlayer){assert.equal(previousPlayer.paused,true);previousPlayer=null}
const paper=nodes.readerPaper;
const lesson=JSON.parse(fs.readFileSync(path.join(__dirname,'chapters',cat,String(i+1).padStart(3,'0')+'.json'),'utf8'));
assert.equal(walk(paper,n=>n.tag==='h1')[0].textContent,name);assert.equal(lesson.title,name);
assert.ok(Array.isArray(lesson.objectives)&&lesson.objectives.length>=3);assert.ok(lesson.summary?.length);assert.ok(lesson.sections.every(s=>typeof s.heading==='string'&&!/table of contents/i.test(s.heading)));
const exercises=lesson.sections.flatMap(s=>[...(s.exercises||[]),...(s.exerciseGroups||[]).flatMap(g=>g.exercises||[])]);assert.ok(exercises.length>=12);assert.ok(exercises.every(e=>typeof e.question==='string'&&e.question.trim()&&typeof e.answer==='string'&&e.answer.trim()));
for(const q of lesson.assessment){assert.ok(q.question.trim());assert.equal(q.options.length,4);assert.equal(new Set(q.options).size,4);assert.ok(Number.isInteger(q.correct)&&q.correct>=0&&q.correct<4&&q.explanation.trim())}
assert.equal(new Set(lesson.assessment.map(q=>q.question)).size,10);
if(selectedPaths.length){const teacher=lesson.audio?.[0];assert.equal(teacher?.type,'teacher');assert.match(teacher.title,/^Teacher explanation — /);assert.ok(teacher.transcript.split(/\s+/).length>=120);}
for(const section of lesson.sections)for(const t of [...(section.table?[section.table]:[]),...(section.tables||[])]){assert.ok(t.headers.length>=2&&t.rows.length>=2);assert.ok(t.rows.every(r=>r.length===t.headers.length));}
const key=cat+'/'+String(i+1).padStart(3,'0');
const expected=[...(audioManifest[key]||[]),...(lesson.audio||[])].filter((v,k,a)=>a.findIndex(x=>x.title===v.title)===k);
const rendered=walk(paper,n=>n.className==='chapter-audio-track');
assert.equal(rendered.length,expected.length,key+' audio tracks');
for(let j=0;j<expected.length;j++){const track=expected[j];assert.equal(typeof track.title,'string');assert.ok(track.title.trim());assert.match(track.lang,/^en(?:-[A-Z]{2})?$/);assert.equal(typeof track.transcript,'string');assert.ok(track.transcript.trim()&&track.transcript.length<=8000);assert.doesNotMatch(track.transcript,/Madagascar|Malagasy|Antananarivo/i);assert.equal(walk(rendered[j],n=>n.className==='chapter-audio-transcript')[0].textContent,track.transcript);
 if(track.src){assert.match(track.src,/^audio\/[a-z0-9][a-z0-9-]*\.mp3$/);assert.ok(fs.statSync(path.join(__dirname,track.src)).size>1000);const player=walk(rendered[j],n=>n.tag==='audio')[0];assert.equal(player.src,track.src);assert.equal(player.controls,true);assert.equal(player.preload,'none');assert.notEqual(player.autoplay,true);const slow=walk(rendered[j],n=>n.textContent==='Slow speed')[0];slow.onclick();assert.equal(player.playbackRate,0.8);slow.onclick();assert.equal(player.playbackRate,1);player.paused=false;player.onplay();if(previousPlayer)assert.equal(previousPlayer.paused,true);previousPlayer=player}
 audioTracksTested++;
}

assert.ok(walk(paper,n=>n.tag==='table').length>=2);
assert.equal(walk(paper,n=>n.tag==='details').length,0);
assert.equal(lesson.assessment.length,10);
{const words=(v)=>typeof v==='string'?(v.match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu)||[]).length:Array.isArray(v)?v.reduce((n,x)=>n+words(x),0):v&&typeof v==='object'?Object.entries(v).filter(([k])=>!['heading','title','subtitle','audio'].includes(k)).reduce((n,[k,x])=>n+words(x),0):0;assert.ok(words(lesson)>=2000,`${lesson.title} must have at least 2000 words`);}
assert.equal(walk(paper,n=>n.type==='radio').length,40);
assert.equal(walk(paper,n=>n.type==='checkbox').length,lesson.objectives.length);
assert.ok(walk(paper,n=>n.className==='book-answer').length>=22);
assert.ok(walk(paper,n=>n.className==='book-answer').every(n=>!n.hidden&&n.children[1].textContent.length));
const buttons=walk(walk(paper,n=>n.className==='chapter-nav')[0],n=>n.tag==='button');assert.equal(buttons.length,1);buttons[0].onclick();
assert.equal(walk(paper,n=>n.textContent==='Table of contents').length,0);assert.equal(walk(paper,n=>n.tag==='nav').length,0);assert.ok(walk(paper,n=>n.tag==='h2').length>=8);
const submit=walk(paper,n=>n.textContent==='Submit Assessment')[0],result=walk(paper,n=>n.className==='chapter-assessment-result')[0];submit.onclick();assert.match(result.textContent,/Please answer every question/);
const fields=walk(paper,n=>n.tag==='fieldset');fields.forEach((field,j)=>{const radios=walk(field,n=>n.type==='radio');radios[lesson.assessment[j].correct].onchange()});submit.onclick();assert.match(result.textContent,/100 \/ 100/);
const other=(lesson.assessment[0].correct+1)%4;walk(fields[0],n=>n.type==='radio')[other].onchange();submit.onclick();assert.match(result.textContent,/90 \/ 100/);
const check=walk(paper,n=>n.type==='checkbox')[0];check.checked=true;check.onchange();assert.match(walk(paper,n=>n.className==='chapter-checklist-progress')[0].textContent,/^1 of/);
const questionBox=walk(paper,n=>n.className==='module-question')[0];assert.ok(questionBox);questionBox.children[0].onclick();assert.equal(questionBox.children[1].hidden,false);
assert.doesNotMatch(JSON.stringify(lesson),/Madagascar|Malagasy|Antananarivo/i);
if(lesson.alphabetGrid){assert.equal(walk(paper,n=>n.className.startsWith('alphabet-letter')).length,26);assert.equal(walk(paper,n=>n.className.includes('alphabet-vowel')).length,5)}
fields.forEach((field,j)=>{const radios=walk(field,n=>n.type==='radio');radios[(lesson.assessment[j].correct+1)%4].onchange()});submit.onclick();assert.match(result.textContent,/0 \/ 100/);
total++;
}
assert.equal(prints,total);
const fallback=mock('section');let synthesized=null,cancelled=0;
ctx.window.SpeechSynthesisUtterance=class{constructor(text){this.text=text}};
ctx.window.speechSynthesis={getVoices(){return [{lang:'en-US',localService:true}]},speak(u){synthesized=u},cancel(){cancelled++}};
ctx.renderChapterAudio(fallback,[{title:'Practice',transcript:'Could you repeat that?',lang:'en-US'}]);
const listen=walk(fallback,n=>n.textContent==='Listen')[0],stop=walk(fallback,n=>n.textContent==='Stop')[0];assert.ok(listen&&stop);listen.onclick();assert.equal(synthesized.text,'Could you repeat that?');assert.equal(synthesized.lang,'en-US');assert.equal(listen.disabled,true);stop.onclick();assert.ok(cancelled>0);assert.equal(listen.disabled,false);
forceUnavailable=true;await ctx.openChapter('English Proficiency A1',99);assert.equal(walk(nodes.readerPaper,n=>n.tag==='p')[0].textContent,'Lesson not yet available.');
assert.ok(index.includes('@media print')&&index.includes('#readerPaper thead{display:table-header-group}'));
console.log(JSON.stringify({programmes:40,modules:count,chaptersTested:total,scope:selectedPaths.length?'selected chapters':'all local chapters',audioTracksTested,assessmentQuestions:total*10,printHandlers:prints,loading:'PASS',noTableOfContents:'PASS',tablesAndVisibleAnswers:'PASS',assessmentScoring:'PASS',checklist:'PASS',alphabetGrid:'PASS',askQuestionPanel:'PASS',missingChapter:'PASS',actualBrowserPrint:'NOT TESTED by this simulated test'},null,2));
})().catch(e=>{console.error(e);process.exitCode=1});
