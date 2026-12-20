const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const index=fs.readFileSync(path.join(__dirname,'index.html'),'utf8');
const script=index.slice(index.indexOf('<script>')+8,index.lastIndexOf('</script>'));
const programmes=JSON.parse(script.match(/const SUBJECTS=(\{[\s\S]*?\});/)[1]);
const count=Object.values(programmes).reduce((n,m)=>n+m.length,0);
assert.equal(Object.keys(programmes).length,40);assert.equal(count,4000);
new vm.Script(script);
const mock=(tag,text='')=>({tag,children:[],textContent:text,open:false,hidden:false,disabled:false,attrs:{},setAttribute(k,v){this.attrs[k]=v},focus(){this.focused=true},className:'',classList:{add(){}},append(...nodes){this.children.push(...nodes)},prepend(...nodes){this.children.unshift(...nodes)},replaceChildren(...nodes){this.children=nodes},scrollIntoView(){this.scrolled=true},showModal(){this.open=true},get querySelectorAll(){return selector=>walk(this,n=>n.tag==='details'&&(!selector.includes(':not')||!n.open))}});
function walk(n,condition){return [ ...(condition(n)?[n]:[]), ...n.children.flatMap(child=>walk(child,condition)) ]}
const nodes={readerPaper:mock('div'),textReader:mock('dialog'),closeTextReader:mock('button')};
const listeners={};let prints=0,fetchCount=0,forceUnavailable=false;
const ctx=vm.createContext({SUBJECTS:programmes,$:id=>nodes[id],el:mock,window:{print(){prints++},addEventListener(name,fn){listeners[name]=fn}},fetch:async url=>{fetchCount++;if(forceUnavailable)return {ok:false};const p=path.join(__dirname,...url.split('/').map(decodeURIComponent));if(!fs.existsSync(p))return {ok:false};return {ok:true,json:async()=>JSON.parse(fs.readFileSync(p,'utf8'))}},console});
const reader=script.slice(script.indexOf('let chapterRequest=0;'),script.indexOf('function renderSubjects'));
vm.runInContext(reader+';globalThis.openChapter=openChapter;',ctx);
let total=0;const chapterRoot=path.join(__dirname,'chapters');const files=fs.readdirSync(chapterRoot,{withFileTypes:true}).filter(e=>e.isDirectory()).flatMap(e=>fs.readdirSync(path.join(chapterRoot,e.name)).filter(name=>/^\d{3}\.json$/.test(name)).map(name=>({cat:e.name,i:Number(name.slice(0,3))-1})));assert.ok(files.length>=18);
(async()=>{for(const {cat,i} of files){assert.ok(programmes[cat]&&programmes[cat][i]);
const name=programmes[cat][i];await ctx.openChapter(cat,i);
const paper=nodes.readerPaper;
const lesson=JSON.parse(fs.readFileSync(path.join(__dirname,'chapters',cat,String(i+1).padStart(3,'0')+'.json'),'utf8'));
assert.equal(walk(paper,n=>n.tag==='h1')[0].textContent,name);
assert.ok(walk(paper,n=>n.tag==='table').length>=2);
assert.equal(walk(paper,n=>n.tag==='details').length,0);
assert.equal(lesson.assessment.length,10);
if(cat!=='English Proficiency A1'||i>=10){const words=(v)=>typeof v==='string'?(v.match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu)||[]).length:Array.isArray(v)?v.reduce((n,x)=>n+words(x),0):v&&typeof v==='object'?Object.entries(v).filter(([k])=>!['heading','title','subtitle'].includes(k)).reduce((n,[k,x])=>n+words(x),0):0;assert.ok(words(lesson)>=2000,`${lesson.title} must have at least 2000 words`);}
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
total++;
}
forceUnavailable=true;await ctx.openChapter('English Proficiency A1',99);assert.equal(walk(nodes.readerPaper,n=>n.tag==='p')[0].textContent,'Lesson not yet available.');
assert.ok(index.includes('@media print')&&index.includes('#readerPaper thead{display:table-header-group}'));
console.log(JSON.stringify({programmes:40,modules:count,chaptersTested:total,assessmentQuestions:total*10,printHandlers:prints,loading:'PASS',noTableOfContents:'PASS',tablesAndVisibleAnswers:'PASS',assessmentScoring:'PASS',checklist:'PASS',alphabetGrid:'PASS',askQuestionPanel:'PASS',missingChapter:'PASS',actualBrowserPrint:'NOT TESTED by this simulated test'},null,2));
})().catch(e=>{console.error(e);process.exitCode=1});
