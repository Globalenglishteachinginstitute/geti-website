/* GETI: replace the standalone ampersand in presentation text only. */
(function(){
  'use strict';
  const blocked='script,style,template,noscript,code,pre,kbd,samp,textarea,input,[contenteditable]:not([contenteditable="false"]),[data-geti-preserve-wording]';
  const attributes=['title','aria-label','alt','placeholder','label'];
  const wording=value=>String(value).replace(/(^|[\s\u00a0])&(?=$|[\s\u00a0])/g,(_,lead)=>lead+'and');
  function updateText(node){
    const parent=node.parentElement;if(!parent||parent.closest(blocked))return;
    const before=node.nodeValue,after=wording(before);
    if(before===after)return;
    // Option text is an implicit submitted value unless an explicit value exists.
    const opt=parent.closest('option');
    if(opt&&!opt.hasAttribute('value'))opt.setAttribute('value',opt.value);
    node.nodeValue=before==='&'?' and ':after;
  }
  function updateAttributes(el){
    if(el.closest(blocked)&&!el.matches('input:not([type="password"]),textarea'))return;
    for(const key of attributes){
      if(!el.hasAttribute(key))continue;
      if(key==='label'&&!el.matches('option,optgroup'))continue;
      const old=el.getAttribute(key),next=wording(old);
      if(next!==old)el.setAttribute(key,next);
    }
  }
  function scan(root){
    if(root.nodeType===Node.TEXT_NODE){updateText(root);return;}
    if(root.nodeType!==Node.ELEMENT_NODE)return;
    if(root.matches(blocked)&&!root.matches('input,textarea'))return;
    updateAttributes(root);
    const walker=document.createTreeWalker(root,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT,{
      acceptNode(n){if(n.nodeType===Node.ELEMENT_NODE&&n.matches(blocked)&&!n.matches('input,textarea'))return NodeFilter.FILTER_REJECT;return NodeFilter.FILTER_ACCEPT;}
    });
    while(walker.nextNode()){const n=walker.currentNode;if(n.nodeType===Node.TEXT_NODE)updateText(n);else updateAttributes(n);}
  }
  function start(){
    scan(document.documentElement);
    new MutationObserver(records=>{
      for(const record of records){
        if(record.type==='characterData')updateText(record.target);
        else if(record.type==='attributes')updateAttributes(record.target);
        else for(const node of record.addedNodes)scan(node);
      }
    }).observe(document.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attributes});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();