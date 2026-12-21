"use strict";
const $=id=>document.getElementById(id);
const node=(tag,label,cls)=>{const element=document.createElement(tag);if(label!==undefined&&label!==null)element.textContent=label;if(cls)element.className=cls;return element};
function safeUrl(value){try{const u=new URL(value,location.href);return u.protocol==="https:"||u.origin===location.origin&&u.protocol==="http:"?u.href:null}catch{return null}}
const PAGE_SIZE=42;
let books=[],page=1,type="",category="",onlySaved=false,listMode=false,localLoading=true,localFailed=false,catalogFailed=false;
const storageKey="geti-library-saved-v1";
let saved=new Set();
try{const data=JSON.parse(localStorage.getItem(storageKey)||"[]");if(Array.isArray(data))saved=new Set(data.filter(x=>typeof x==="string"))}catch{}
const key=b=>String(b.url);
const colors=["#265b64","#764c4c","#2a4164","#77613e","#52694e","#5b4673","#a15d36","#3b5c76"];
function saveBook(b,button){
 const k=key(b);if(saved.has(k))saved.delete(k);else saved.add(k);
 try{localStorage.setItem(storageKey,JSON.stringify([...saved]))}catch{}
 $("savedCount").textContent=books.filter(item=>saved.has(key(item))).length;
 if(onlySaved){render();$("savedOnly").focus();return}
 updateSaveButton(button,b);
}
function updateSaveButton(button,b){const active=saved.has(key(b));button.textContent=active?"★":"☆";button.setAttribute("aria-pressed",String(active));button.setAttribute("aria-label",(active?"Remove saved book: ":"Save book: ")+b.title);button.title=active?"Remove from saved books":"Save book"}
function link(label,url,cls){const a=node("a",label,cls);a.href=url;a.target="_blank";a.rel="noopener noreferrer";return a}
function counts(){
 const map=new Map();for(const b of books)map.set(b.category,(map.get(b.category)||0)+1);
 $("totalCount").textContent=books.length.toLocaleString("en");$("allCount").textContent=books.length.toLocaleString("en");$("savedCount").textContent=books.filter(b=>saved.has(key(b))).length;
 const select=$("category");select.replaceChildren(node("option","All categories"));select.firstChild.value="";
 $("collections").replaceChildren();
 const priority=["Mindset & Personal Growth","Procrastination & Time Management","Motivation & Purpose","Self-Discipline & Habits","English Grammar & Usage","English Language & Teaching"];
 const order=k=>{const i=priority.indexOf(k);return i<0?priority.length:i};
 for(const [name,count] of [...map].sort((a,b)=>order(a[0])-order(b[0])||a[0].localeCompare(b[0]))){
  const option=node("option",name);option.value=name;select.append(option);
  const btn=node("button",null,"collection");btn.type="button";btn.dataset.category=name;btn.setAttribute("aria-pressed","false");btn.append(node("span",name),node("small",count.toLocaleString("en")));btn.onclick=()=>setCategory(name);$("collections").append(btn);
 }
 select.value=category;
}
function setCategory(value){category=value;page=1;render()}
function render(){
 const query=$("search").value.trim().toLowerCase();const words=query.split(/\s+/).filter(Boolean);
 let rows=books.filter(b=>(!type||b.type===type)&&(!category||b.category===category)&&(!onlySaved||saved.has(key(b)))&&words.every(w=>[b.title,b.author,b.category,b.description].join(" ").toLowerCase().includes(w)));
 const sort=$("sort").value;
 if(sort==="az")rows.sort((a,b)=>a.title.localeCompare(b.title));else if(sort==="za")rows.sort((a,b)=>b.title.localeCompare(a.title));else if(sort==="author")rows.sort((a,b)=>(a.author||"").localeCompare(b.author||"")||a.title.localeCompare(b.title));
 for(const tab of document.querySelectorAll(".librarytabs button")){const active=tab.dataset.filter===type;tab.classList.toggle("active",active);tab.setAttribute("aria-pressed",String(active))}
 for(const btn of document.querySelectorAll(".collection")){const active=btn.dataset.category===category;btn.classList.toggle("active",active);btn.setAttribute("aria-pressed",String(active))}
 $("category").value=category;$("savedOnly").classList.toggle("active",onlySaved);$("savedOnly").setAttribute("aria-pressed",String(onlySaved));$("activeCollection").textContent=(onlySaved?"Saved books · ":"")+(category||"All categories");
 const pages=Math.max(1,Math.ceil(rows.length/PAGE_SIZE));page=Math.min(Math.max(1,page),pages);const offset=(page-1)*PAGE_SIZE;
 $("results").replaceChildren();$("status").textContent=rows.length?("Showing "+(offset+1)+"–"+Math.min(offset+PAGE_SIZE,rows.length)+" of "+rows.length.toLocaleString("en")+" resources"):"0 resources";
 $("pagination").hidden=pages<=1;$("previous").disabled=page===1;$("next").disabled=page===pages;$("pageCountText").textContent="Page "+page+" of "+pages;
 if(!rows.length){
  let message=onlySaved?"No saved books match these filters. Save a book using the star button.":"No resources match these filters.";
  if(!onlySaved&&["pdf","audio","video"].includes(type))message=localLoading?"Checking locally published resources…":localFailed?"Local resource lookup is temporarily unavailable.":"No locally published resources in this section yet.";
  if(!books.length&&catalogFailed)message="The book catalogue could not be loaded. Please reload to try again.";
  $("results").append(node("div",message,"empty"));return;
 }
 const frag=document.createDocumentFragment();
 for(const b of rows.slice(offset,offset+PAGE_SIZE))frag.append(makeCard(b));
 $("results").append(frag);
}
function makeCard(b){
 const url=safeUrl(b.url),card=node("article",null,"item");
 const isEbook=b.type==="ebook";
 let cover=isEbook&&url?link(null,url,"cover"):node("button",null,"cover");
 cover.setAttribute("aria-label","Open "+b.title);if(cover.tagName==="BUTTON")cover.type="button";
 const color=colors[(Number(b.id)||b.title.length)%colors.length];cover.style.setProperty("--cover",color);
 cover.append(node("small",isEbook?"DIGITAL EDITION":b.type==="pdf"?"PDF BOOK":b.type==="audio"?"AUDIOBOOK":"VIDEO"),node("strong",b.title),node("small",b.author||"GETI"));
 card.append(cover);
 if(!isEbook)cover.onclick=()=>{if(!url)return;if(b.type==="pdf")openReader(b,url);else card.querySelector("audio,video")?.play().catch(()=>{})};
 const coverUrl=b.cover&&safeUrl(b.cover);
 if(coverUrl){const img=node("img");img.alt="";img.loading="lazy";img.decoding="async";img.className="ebook-cover";img.onload=()=>img.classList.add("loaded");img.onerror=()=>{img.remove();if(b.type==="pdf")queueCover(cover,b)};img.src=coverUrl;cover.append(img)}
 else if(b.type==="pdf")queueCover(cover,b);
 const heading=node("h2");heading.title=b.title;
 if(isEbook&&url)heading.append(link(b.title,url));else heading.textContent=b.title;
 const author=node("p",b.author||"GETI resource","author");author.title=b.author||"";
 card.append(heading,author,node("p",b.category,"tag"));
 const actions=node("div",null,"actions");
 if(url){
  if(isEbook)actions.append(link("Read book",url,"read"));
  else if(b.type==="pdf"){const read=node("button","Read PDF");read.onclick=()=>openReader(b,url);const dl=link("Download",url,"download");dl.download="";actions.append(read,dl)}
  else actions.append(link(b.type==="audio"?"Listen":"Watch",url,"read"));
 }
 const save=node("button",null,"save");save.type="button";updateSaveButton(save,b);save.onclick=()=>saveBook(b,save);actions.append(save);card.append(actions);
 if(url&&(b.type==="audio"||b.type==="video")){const media=node(b.type);media.controls=true;media.preload="none";media.src=url;card.append(media)}
 return card;
}
function returnToShelf(){document.querySelector(".shelves").scrollIntoView({block:"start",behavior:"auto"})}
$("previous").onclick=()=>{if(page>1){page--;render();returnToShelf()}};
$("next").onclick=()=>{page++;render();returnToShelf()};
$("viewToggle").onclick=()=>{listMode=!listMode;$("results").classList.toggle("listmode",listMode);$("viewToggle").textContent=listMode?"▦ Grid":"☷ List";$("viewToggle").setAttribute("aria-label",listMode?"Switch to grid view":"Switch to list view")};
$("savedOnly").onclick=()=>{onlySaved=!onlySaved;page=1;render()};
document.querySelector('.collection[data-category=""]').onclick=()=>setCategory("");
$("category").onchange=()=>setCategory($("category").value);
for(const tab of document.querySelectorAll(".librarytabs button"))tab.onclick=()=>{type=tab.dataset.filter;category="";onlySaved=false;page=1;render()};
$("search").oninput=$("sort").onchange=()=>{page=1;render()};
async function readCatalogFile(path){
 const response=await fetch(path,{cache:"no-cache"});if(!response.ok)throw Error("Catalogue file unavailable: "+path);return response.json();
}
function normalizeEbook(b){
 if(!b||!Number.isSafeInteger(b.id)||b.id<1||typeof b.title!=="string"||!b.title.trim()||typeof b.author!=="string"||!b.author.trim()||typeof b.category!=="string"||!b.category.trim())throw Error("Invalid book record");
 const id=b.id;
 return {...b,type:"ebook",url:"https://www.gutenberg.org/ebooks/"+id,cover:"https://www.gutenberg.org/cache/epub/"+id+"/pg"+id+".cover.medium.jpg",source:"Project Gutenberg",language:"en"};
}
async function loadCatalog(){
 const initial=await readCatalogFile("books.json");if(!Array.isArray(initial))throw Error("Invalid original catalogue");
 const base=initial.map(normalizeEbook);
 try{
  const manifest=await readCatalogFile("catalog-index.json");
  if(manifest.version!==2||manifest.existing!=="books.json"||manifest.existingCount!==base.length||!Number.isSafeInteger(manifest.total)||!Array.isArray(manifest.chunks)||!Array.isArray(manifest.featuredIds))throw Error("Invalid catalogue index");
  const paths=new Set();
  for(const chunk of manifest.chunks){if(!/^catalog\/books-\d{2}\.json$/.test(chunk.path)||paths.has(chunk.path)||!Number.isSafeInteger(chunk.count)||chunk.count<1)throw Error("Invalid catalogue chunk");paths.add(chunk.path)}
  const sections=await Promise.all(manifest.chunks.map(async chunk=>{const entries=await readCatalogFile(chunk.path);if(!Array.isArray(entries)||entries.length!==chunk.count)throw Error("Incomplete catalogue chunk");return entries.map(normalizeEbook)}));
  const all=base.concat(...sections), byId=new Map(all.map(b=>[b.id,b]));
  if(all.length!==manifest.total||byId.size!==all.length)throw Error("Catalogue count or duplicate ID mismatch");
  const actual={};for(const b of all)actual[b.category]=(actual[b.category]||0)+1;
  if(!manifest.categoryCounts||Object.keys(actual).length!==Object.keys(manifest.categoryCounts).length||Object.entries(actual).some(([k,v])=>manifest.categoryCounts[k]!==v))throw Error("Catalogue category mismatch");
  const featured=[];const featuredIds=new Set();for(const id of manifest.featuredIds){if(byId.has(id)&&!featuredIds.has(id)){featured.push(byId.get(id));featuredIds.add(id)}}
  $("catalogNotice").hidden=true;
  return featured.concat(all.filter(b=>!featuredIds.has(b.id)));
 }catch(error){
  const notice=$("catalogNotice");notice.textContent="The full catalogue could not be loaded. Showing "+base.length.toLocaleString("en")+" available books. Reload to try the full collection again.";notice.hidden=false;
  console.warn(error);
  return base;
 }
}
let pdfDoc=null,readerPage=1,readerEpoch=0,busy=false,pdfModule=null;const mobile=()=>matchMedia("(max-width:650px)").matches;function step(){return mobile()?1:2}async function openReader(b,url){const token=++readerEpoch;pdfDoc=null;readerPage=1;busy=false;$("readerTitle").textContent=b.title;$("readerDownload").href=url;$("spread").replaceChildren();$("pageCount").textContent="";$("readerMessage").textContent="Opening book…";$("prevPage").disabled=$("nextPage").disabled=true;if(!$("reader").open)$("reader").showModal();try{if(!pdfModule){pdfModule=await import("https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs");pdfModule.GlobalWorkerOptions.workerSrc="https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs"}const doc=await pdfModule.getDocument(url).promise;if(token!==readerEpoch){doc.destroy();return}pdfDoc=doc;await paint(0)}catch(e){if(token===readerEpoch)$("readerMessage").textContent="Unable to open the reader. Please use Download PDF."}}async function paint(direction){if(!pdfDoc||busy)return;busy=true;const token=readerEpoch,doc=pdfDoc;$("prevPage").disabled=$("nextPage").disabled=true;try{const pages=[];const last=Math.min(doc.numPages,readerPage+step()-1);for(let n=readerPage;n<=last;n++){const p=await doc.getPage(n);const base=p.getViewport({scale:1});const v=p.getViewport({scale:Math.min(2,1600/base.width)});const canvas=node("canvas");canvas.width=Math.ceil(v.width);canvas.height=Math.ceil(v.height);canvas.setAttribute("aria-label","Page "+n);await p.render({canvasContext:canvas.getContext("2d"),viewport:v}).promise;pages.push(canvas)}if(token!==readerEpoch)return;$("spread").replaceChildren(...pages);if(direction)pages[direction>0?pages.length-1:0].classList.add(direction>0?"turn-next":"turn-prev");$("pageCount").textContent="Page "+readerPage+(last>readerPage?"–"+last:"")+" / "+doc.numPages;$("readerMessage").textContent=""}catch(e){if(token===readerEpoch)$("readerMessage").textContent="Page could not be displayed. Use Download PDF."}finally{if(token===readerEpoch){busy=false;$("prevPage").disabled=readerPage<=1;$("nextPage").disabled=readerPage+step()>doc.numPages}}}function turn(dir){if(!pdfDoc||busy)return;const n=Math.max(1,readerPage+dir*step());if(n>pdfDoc.numPages||n===readerPage)return;readerPage=n;paint(dir)}$("prevPage").onclick=()=>turn(-1);$("nextPage").onclick=()=>turn(1);$("closeReader").onclick=()=>$("reader").close();$("reader").addEventListener("close",()=>{readerEpoch++;if(pdfDoc)pdfDoc.destroy();pdfDoc=null;busy=false;$("spread").replaceChildren()});$("reader").addEventListener("keydown",e=>{if(e.key==="ArrowRight"){e.preventDefault();turn(1)}if(e.key==="ArrowLeft"){e.preventDefault();turn(-1)}});let touchStart=0;$("spread").addEventListener("touchstart",e=>{touchStart=e.changedTouches[0].clientX},{passive:true});$("spread").addEventListener("touchend",e=>{const dx=e.changedTouches[0].clientX-touchStart;if(Math.abs(dx)>55)turn(dx<0?1:-1)},{passive:true});
const coverCache=new Map();let coverQueue=[],coverWorkers=0;const observer=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting){observer.unobserve(e.target);coverQueue.push(e.target);pumpCovers()}},{rootMargin:"120px"});function queueCover(el,b){el.dataset.pdf=b.url;observer.observe(el)}async function pumpCovers(){while(coverWorkers<2&&coverQueue.length){const el=coverQueue.shift();if(!el.isConnected)continue;coverWorkers++;(async()=>{let doc;try{const url=safeUrl(el.dataset.pdf);if(!url)return;let data=coverCache.get(url);if(!data){const mod=await import("https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs");mod.GlobalWorkerOptions.workerSrc="https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs";doc=await mod.getDocument(url).promise;const p=await doc.getPage(1);const v=p.getViewport({scale:240/p.getViewport({scale:1}).width});const c=node("canvas");c.width=Math.ceil(v.width);c.height=Math.ceil(v.height);await p.render({canvasContext:c.getContext("2d"),viewport:v}).promise;data=c.toDataURL("image/jpeg",.84);if(coverCache.size>150)coverCache.delete(coverCache.keys().next().value);coverCache.set(url,data)}if(el.isConnected){const img=node("img");img.alt="";img.src=data;el.append(img)}}catch(e){}finally{if(doc)await doc.destroy().catch(()=>{});coverWorkers--;pumpCovers()}})()}}
async function loadLocalBooks(){
 const api="https://api.github.com/repos/Globalenglishteachinginstitute/geti-website/git/trees/main?recursive=1";
 const response=await fetch(api,{cache:"no-cache"});
 if(!response.ok)throw Error("GitHub catalogue unavailable");
 const data=await response.json();if(data.truncated)throw Error("Catalogue too large");
 const paths=new Set(data.tree.map(f=>f.path));return data.tree.filter(f=>f.type==="blob"&&f.path.startsWith("library/books/")&&/\.(pdf|mp3|m4a|ogg|wav|mp4|webm)$/i.test(f.path)).map(f=>{
 const parts=f.path.split("/"),name=parts.pop(),ext=name.split(".").pop().toLowerCase();
 const stem=f.path.replace(/\.[^.]+$/,"");const coverPath=[stem+".jpg",stem+".png",stem+".webp",stem+".jpeg"].find(x=>paths.has(x));return {cover:coverPath?"/"+coverPath.split("/").map(encodeURIComponent).join("/"):null,title:name.replace(/\.[^.]+$/,"").replace(/[_-]+/g," "),type:ext==="pdf"?"pdf":["mp4","webm"].includes(ext)?"video":"audio",category:parts.slice(2).join(" / ")||"General",url:"/"+f.path.split("/").map(encodeURIComponent).join("/")};
 });
}

async function start(){
 try{books=await loadCatalog();counts();render()}catch{catalogFailed=true;counts();render()}
 try{const local=await loadLocalBooks();const known=new Set(books.map(b=>safeUrl(b.url)));for(const b of local)if(!known.has(safeUrl(b.url))){books.push(b);known.add(safeUrl(b.url))}}
 catch{localFailed=true}finally{localLoading=false;counts();render()}
}
start();

