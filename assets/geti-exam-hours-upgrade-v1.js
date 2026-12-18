/* GETI examination continuation: transfer completed assessment evidence to the
   new hours blueprint, preserving all other answers in the same attempt. */
(() => {
  'use strict';
  const kinds=['basic','core','advanced','expert'];
  const key=q=>String(q?.[0]||'').normalize('NFKC').toLowerCase().replace(/\s+/g,' ').trim();
  const validAnswer=a=>Number.isInteger(a)&&a>=0&&a<4;
  const eligible=exam=>!!exam&&!/^(?:A2|English Proficiency|Expert|(?:French|Spanish|German|Japanese|Chinese|Korean) Language) Exam$/i.test(exam);
  function plan({state,target,subjects,tier,banks,shuffle,grade}){
    if(!eligible(state.exam)||target<=Number(state.teflHours)||!state.started)throw Error('Select a higher hours option for an active examination.');
    if(!subjects.length||subjects.length!==state.questionSets?.length||subjects.length!==state.answers?.length)
      throw Error('Saved examination questions are incomplete. Your current examination has not changed.');
    if(kinds.reduce((n,k)=>n+Number(tier[k]||0),0)!==15)throw Error('Invalid examination requirements.');
    const history=subjects.map((_,i)=>{
      const archive=Array.isArray(state.hoursAnswerHistory?.[i])?state.hoursAnswerHistory[i]:[];
      const current=state.questionSets[i].flatMap((q,j)=>validAnswer(state.answers[i][j])?[{question:q,answer:state.answers[i][j]}]:[]);
      const seen=new Set();
      return [...archive,...current].filter(x=>{
        const k=key(x.question);
        if(!k||!validAnswer(x.answer)||seen.has(k))return false;
        seen.add(k);return true;
      });
    });
    const allAnswered=new Set(history.flatMap(a=>a.map(x=>key(x.question))));
    const used=new Set(), questionSets=[],answers=[], subjectScores=[];
    let transferred=0, saved=0;
    for(let i=0;i<subjects.length;i++){
      const pools=banks(subjects[i],i), quotas=Object.fromEntries(kinds.map(k=>[k,Number(tier[k]||0)]));
      const map=new Map();
      for(const k of ['basic','advanced','expert','core'])for(const q of pools[k]||[])if(!map.has(key(q)))map.set(key(q),k);
      const chosen=[],remaining=[];
      for(const item of history[i]){
        saved++;
        // Generic category templates use their statement to identify difficulty.
        // Older curated/domain items may not occur in the new random core pool.
        const category=map.get(key(item.question))||'core';
        const id=key(item.question);
        if(quotas[category]>0&&!used.has(id)&&Array.isArray(item.question)&&item.question.length>=6){
          chosen.push(item);used.add(id);quotas[category]--;transferred++;
        }
      }
      // Meet the hardest requirements first. If a domain bank has too few
      // unique core items, use a harder question, never an easier one.
      for(const k of [...kinds].reverse()){
        for(const category of kinds.slice(kinds.indexOf(k))){
          for(const q of (pools[category]||[])){
            if(quotas[k]===0)break;
            const id=key(q);
            if(!id||used.has(id)||allAnswered.has(id)||q.length<6)continue;
            if((map.get(id)||'core')!==category)continue;
            used.add(id);remaining.push({question:q,answer:null});quotas[k]--;
          }
          if(quotas[k]===0)break;
        }
        if(quotas[k]>0)throw Error('Not enough new questions are available for '+subjects[i]+'. Your current examination has not changed.');
      }
      const items=[...chosen,...shuffle(remaining)];
      if(items.length!==15)throw Error('The revised examination has incomplete subject coverage.');
      questionSets[i]=items.map(x=>x.question);
      answers[i]=items.map(x=>x.answer);
      if(remaining.length===0){
        const score=items.filter(x=>x.answer===x.question[5]).length,percentage=Math.round(score/15*100);
        subjectScores[i]={subject:subjects[i],score,total:15,percentage,grade:grade(percentage)};
      }
    }
    const order=[...new Set([...(state.subjectOrder||[]),...subjects.map((_,i)=>i)])].filter(i=>i>=0&&i<subjects.length);
    const complete=order.filter(i=>answers[i].every(validAnswer));
    const pending=order.filter(i=>!answers[i].every(validAnswer));
    if(pending.includes(state.subjectIndex))pending.splice(pending.indexOf(state.subjectIndex),1),pending.unshift(state.subjectIndex);
    const subjectIndex=pending[0]??complete[complete.length-1];
    return {questionSets,answers,subjectScores,subjectOrder:[...complete,...pending],subjectIndex,
      questionIndex:pending.length?answers[subjectIndex].findIndex(a=>!validAnswer(a)):14,
      hoursAnswerHistory:history,transferred,saved,remaining:pending.reduce((n,i)=>n+answers[i].filter(a=>!validAnswer(a)).length,0)};
  }
  window.GETIExamHoursUpgrade={plan,eligible};
})();
