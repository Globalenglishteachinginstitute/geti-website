const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const index=fs.readFileSync(path.join(__dirname,'index.html'),'utf8');
const script=index.slice(index.indexOf('<script>')+8,index.lastIndexOf('</script>'));
const programmes=JSON.parse(script.match(/const SUBJECTS=(\{[\s\S]*?\});/)[1]);
const count=Object.values(programmes).reduce((n,m)=>n+m.length,0);
assert.equal(Object.keys(programmes).length,40);assert.equal(count,4000);
new vm.Script(script);
const mock=(tag,text='')=>({tag,children:[],textContent:text,open:false,disabled:false,className:'',classList:{add(){}},append(...nodes){this.children.push(...nodes)},prepend(...nodes){this.children.unshift(...nodes)},replaceChildren(...nodes){this.children=nodes},scrollIntoView(){this.scrolled=true},showModal(){this.open=true},get querySelectorAll(){return selector=>walk(this,n=>n.tag==='details'&&(!selector.includes(':not')||!n.open))}});
function walk(n,condition){return [ ...(condition(n)?[n]:[]), ...n.children.flatMap(child=>walk(child,condition)) ]}
const nodes={readerPaper:mock('div'),textReader:mock('dialog'),closeTextReader:mock('button')};
const listeners={};let prints=0,fetchCount=0,forceUnavailable=false;
const ctx=vm.createContext({SUBJECTS:programmes,$:id=>nodes[id],el:mock,window:{print(){prints++},addEventListener(name,fn){listeners[name]=fn}},fetch:async url=>{fetchCount++;if(forceUnavailable)return {ok:false};const p=path.join(__dirname,...url.split('/').map(decodeURIComponent));if(!fs.existsSync(p))return {ok:false};return {ok:true,json:async()=>JSON.parse(fs.readFileSync(p,'utf8'))}},console});
const reader=script.slice(script.indexOf('let chapterRequest=0;'),script.indexOf('function renderSubjects'));
const print=script.slice(script.indexOf('let chapterPrintClosed=[];'),script.indexOf('load().catch'));
vm.runInContext(reader+print+';globalThis.openChapter=openChapter;',ctx);
const cat='English Proficiency A1';let total=0;
(async()=>{for(let i=0;i<10;i++){
const name=programmes[cat][i];await ctx.openChapter(cat,i);
const paper=nodes.readerPaper;
assert.equal(walk(paper,n=>n.tag==='h1')[0].textContent,name);
assert.ok(walk(paper,n=>n.tag==='table').length>=2);
assert.ok(walk(paper,n=>n.tag==='li').length>=3);
const details=walk(paper,n=>n.tag==='details');assert.ok(details.length>=12);
assert.ok(details.every(n=>n.children[0].tag==='summary'&&n.children[1].tag==='p'&&n.children[1].textContent.length>0));
const buttons=walk(paper,n=>n.tag==='button');assert.equal(buttons.length,3);
assert.equal(buttons[0].disabled,i===0);assert.equal(buttons[1].disabled,false);
const links=walk(paper,n=>n.tag==='a');assert.ok(links.length>=7);links[0].onclick({preventDefault(){}});assert.ok(walk(paper,n=>n.scrolled).length===1);
details[0].open=true;listeners.beforeprint();assert.ok(details.every(d=>d.open));listeners.afterprint();assert.ok(details[0].open&&details.slice(1).every(d=>!d.open));
buttons[2].onclick();total++;
}
await ctx.openChapter(cat,0);await walk(nodes.readerPaper,n=>n.tag==='button')[1].onclick();assert.equal(walk(nodes.readerPaper,n=>n.tag==='h1')[0].textContent,programmes[cat][1]);await walk(nodes.readerPaper,n=>n.tag==='button')[0].onclick();assert.equal(walk(nodes.readerPaper,n=>n.tag==='h1')[0].textContent,programmes[cat][0]);
forceUnavailable=true;await ctx.openChapter(cat,10);assert.equal(walk(nodes.readerPaper,n=>n.tag==='p')[0].textContent,'Lesson not yet available.');
assert.ok(index.includes('@media print')&&index.includes('#readerPaper thead{display:table-header-group}'));
console.log(JSON.stringify({programmes:40,modules:count,chaptersTested:total,fetches:fetchCount,printHandlers:prints,loading:'PASS',nextPrevious:'PASS',contentsLinks:'PASS',tablesAndAnswerRendering:'PASS',printExpansionAndRestoration:'PASS',missingChapter:'PASS',actualBrowserPrint:'NOT TESTED (no browser binary)'},null,2));
})().catch(e=>{console.error(e);process.exitCode=1});
