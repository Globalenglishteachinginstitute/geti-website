// @ts-nocheck
import {teachingInfo} from "./teaching-config.ts";
function geti30HashString(text){
    let h=2166136261;
    for(let i=0;i<text.length;i++){
        h^=text.charCodeAt(i);
        h=Math.imul(h,16777619);
    }
    return h>>>0;
}


function geti30RandomizedChoices(item,rnd){
    if(!Array.isArray(item)||item.length<6)return item;
    const correct=Number(item[5]);
    if(correct<0||correct>3)return item;
    const options=item.slice(1,5).map(function(text,index){return {text:text,correct:index===correct};});
    const mixed=geti30Shuffle(options,rnd);
    return [item[0],...mixed.map(function(x){return x.text;}),mixed.findIndex(function(x){return x.correct;})];
}
function geti30SeededRandom(seed){
    let x=seed>>>0;
    return function(){
        x+=0x6D2B79F5;
        let t=x;
        t=Math.imul(t^(t>>>15),t|1);
        t^=t+Math.imul(t^(t>>>7),t|61);
        return ((t^(t>>>14))>>>0)/4294967296;
    };
}

function geti30Shuffle(array,rnd){
    const a=array.slice();
    for(let i=a.length-1;i>0;i--){
        const j=Math.floor(rnd()*(i+1));
        [a[i],a[j]]=[a[j],a[i]];
    }
    return a;
}

/*
   B2 assessment design:
   - questions remain clear and use accessible English;
   - difficulty comes from judgement, comparison and application;
   - distractors are plausible and similar in length to the best answer;
   - the correct position is shuffled for every candidate.
*/
const GETI_B2_DISTRACTOR_SETS=[
    [
        "Use the established procedure first, and consider context only when the expected result is not achieved",
        "Choose the option supported by the most evidence, even when that evidence addresses a different objective",
        "Give priority to the immediate target, then deal with wider effects after the decision has been implemented"
    ],
    [
        "Apply the same standard in every case so that consistency is preserved, even when the conditions differ",
        "Rely on professional experience as the main guide, using formal evidence only to confirm the initial view",
        "Select the least disruptive response because a practical decision is generally better than a complex one"
    ],
    [
        "Compare the visible results of each option and select the one that produces the clearest short-term gain",
        "Prefer the approach with fewer stated risks, without examining whether important risks were left unreported",
        "Treat both approaches as acceptable when each follows a recognized method, even if their outcomes differ"
    ],
    [
        "Keep the original plan because changing it after implementation could make later evaluation less consistent",
        "Correct the most serious weakness while leaving the original assumptions and success criteria unchanged",
        "Judge success mainly against the stated target, while recording long-term concerns for a later review"
    ],
    [
        "Measure quality through compliance with the approved process, provided each required step was completed",
        "Use stakeholder satisfaction as the main measure because users are best placed to define a good result",
        "Emphasize efficiency and consistency, while treating less measurable effects as secondary considerations"
    ],
    [
        "Present the evidence supporting the decision and omit weaker evidence that might create unnecessary doubt",
        "Explain that the decision followed accepted practice, so a detailed account of the reasoning is not required",
        "Revise the decision to address the objection unless doing so would conflict with a written requirement"
    ],
    [
        "Give more weight to the newest evidence because it is most likely to reflect current conditions",
        "Combine the competing findings into a middle position so that neither source has to be rejected",
        "Prefer the evidence that best fits established practice unless the alternative is clearly conclusive"
    ],
    [
        "Protect the long-term objective by applying one common plan across teams, even when local needs vary",
        "Focus resources on the greatest current pressure and review wider objectives after that pressure is reduced",
        "Set broad goals and allow each activity to develop independently so that the plan remains flexible"
    ],
    [
        "Repeat the approved procedure carefully before questioning whether the procedure suits the situation",
        "Adapt the procedure immediately to improve the result, then document the reasons after the change succeeds",
        "Keep the procedure unchanged but adjust the way success is measured to reflect the operating conditions"
    ],
    [
        "Choose the most detailed evidence because greater detail normally makes a recommendation more reliable",
        "Prefer evidence from a recognized authority even when it was produced for a somewhat different purpose",
        "Use several consistent sources and give limited attention to evidence that does not fit the main pattern"
    ],
    [
        "Let the person with final responsibility rank the priorities after hearing a brief summary from the team",
        "Select the priorities that offer the most visible benefit while keeping the remaining options available",
        "Give each priority equal weight unless a formal rule clearly requires one to be treated differently"
    ],
    [
        "Record the final decision and its expected result, while keeping the internal debate outside the formal record",
        "Document every available detail so that future reviewers can decide for themselves which information matters",
        "Focus the record on compliance with procedure because professional reasoning may change between situations"
    ]
];

function geti30GetB2Distractors(templateIndex){
    return GETI_B2_DISTRACTOR_SETS[templateIndex % GETI_B2_DISTRACTOR_SETS.length];
}

const GETI_B1_QUESTION_POOL=[
    ["What is the main purpose of {S}?","To achieve its stated objective by using suitable knowledge and responsible action"],
    ["Before starting a task in {S}, what should you do first?","Understand the objective, the instructions, the available resources, and the expected result"],
    ["A learner or client does not understand an explanation in {S}. What should you do?","Explain it again with clearer words and a relevant example, then check understanding"],
    ["Why is planning important in {S}?","It helps organize the objective, steps, time, resources, and possible problems"],
    ["What should you do when you notice a mistake in {S}?","Identify the cause, correct the mistake, and take steps to prevent it from happening again"],
    ["Which action shows good communication in {S}?","Listening carefully, giving clear information, and checking that the message was understood"],
    ["Why should results in {S} be checked?","To see whether the objective was reached and whether any improvement is needed"],
    ["A rule in {S} is not clear. What is the safest response?","Ask for clarification and check the correct guidance before taking an important action"],
    ["What is useful feedback in {S}?","Clear information about what worked, what needs improvement, and what action to take next"],
    ["How should limited time be managed in {S}?","Give priority to the most important tasks and use a realistic schedule"],
    ["What should you do before using information in {S}?","Check that the information is reliable, current, and related to the task"],
    ["Why is teamwork useful in {S}?","Team members can share information, skills, responsibilities, and possible solutions"],
    ["What is a professional way to solve a problem in {S}?","Define the problem, collect the main facts, compare solutions, and review the result"],
    ["How can quality be maintained in {S}?","Follow clear standards, check the work, and correct problems consistently"],
    ["What should happen after completing an important task in {S}?","Check the result, record necessary information, and note any lesson for future work"]
];

const GETI_B2_QUESTION_POOL=[
    ["You need to make a decision about {S}, but some information is missing. What is the best first step?",
     "Check the available facts, identify what is missing, and compare the safest realistic options"],
    ["A usual method in {S} does not work well in a new situation. What should you do?",
     "Review why the situation is different and adapt the method while keeping its main purpose"],
    ["Two possible solutions in {S} both have advantages. How should you choose between them?",
     "Compare how well each solution meets the objective, available resources, risks, and user needs"],
    ["A plan in {S} reaches its target but causes another serious problem. How should it be judged?",
     "Review both the achieved target and the new problem before deciding whether the plan was successful"],
    ["Which action is most likely to improve quality in {S}?",
     "Set clear standards, check actual results, collect useful feedback, and correct repeated weaknesses"],
    ["A client asks why a decision was made in {S}. What is the most professional response?",
     "Explain the main facts, criteria, limits, and expected results in language the client can understand"],
    ["Two reports about {S} give different conclusions. What should be checked first?",
     "Check the sources, methods, dates, purpose, and evidence used in each report"],
    ["What shows good planning in {S}?",
     "Connecting each activity to a clear objective, suitable resources, possible risks, and a review method"],
    ["A correct procedure in {S} gives poor results. What is the best response?",
     "Check whether the procedure was applied correctly and whether it suits the actual situation"],
    ["Which evidence is most useful when making a recommendation in {S}?",
     "Evidence that is reliable, directly related to the objective, and suitable for the current context"],
    ["A team cannot agree on priorities in {S}. What should the team do?",
     "Agree on clear criteria, compare the options against them, and record the reason for the final choice"],
    ["Why is it important to document an important decision in {S}?",
     "It creates a clear record for communication, responsibility, later review, and future improvement"],
    ["Which approach shows responsible practice in {S}?",
     "Considering the objective, rules, possible harm, fairness, and the people affected before acting"],
    ["A method was successful elsewhere and will now be used in {S}. What should happen first?",
     "Check whether the new setting has different needs or limits and test suitable changes before full use"],
    ["Several users give negative feedback about the same part of {S}. What should be done?",
     "Look for a repeated cause, confirm it with evidence, make a suitable change, and check the result"],
    ["A result in {S} looks very positive, but the information was collected badly. What does this mean?",
     "The result should be treated carefully because weak information can lead to an unreliable conclusion"],
    ["How can a team reduce risk in {S} without stopping useful work?",
     "Identify the main risks, judge their likelihood and impact, use suitable controls, and monitor them"],
    ["A problem in {S} has several possible causes. What is the strongest approach?",
     "Separate symptoms from causes, check how the causes are connected, and address the most important ones"],
    ["What makes an evaluation of {S} fair and useful?",
     "Using clear criteria, relevant evidence, more than one possible explanation, and a reasoned conclusion"],
    ["A decision in {S} helps one group but creates difficulties for another. What should happen next?",
     "Compare the benefits and difficulties, review responsibilities, and consider changes that reduce unfair effects"],
    ["What is a sensible way to introduce a new idea in {S}?",
     "Test it on a limited scale, define success, collect results, and expand it only when evidence supports it"],
    ["A report about {S} contains correct facts but a weak conclusion. What may be wrong?",
     "The conclusion may not follow logically from the facts or may ignore another reasonable explanation"],
    ["How should a complex issue in {S} be explained to a non-specialist?",
     "Keep the important facts accurate while using clear terms, relevant examples, and an organized explanation"],
    ["When should an established procedure in {S} be reviewed?",
     "When reliable evidence shows that needs, conditions, risks, objectives, or results have significantly changed"],
    ["Two results in {S} change at the same time. What is needed before saying one caused the other?",
     "Check the timing, other possible causes, the connection between them, and the strength of the evidence"],
    ["Resources for {S} are limited. How should they be allocated?",
     "Protect the most important objectives and duties, compare trade-offs, and fund priorities with clear reasons"],
    ["What is the proper role of professional judgement in {S}?",
     "To combine evidence, rules, experience, context, uncertainty, and responsibility when choosing an action"],
    ["An action in {S} produces an unexpected result. What should be investigated?",
     "The original assumptions, how the action was carried out, the context, measurement, and outside influences"],
    ["How should competing recommendations in {S} be compared?",
     "Compare their evidence, fit with the objective, practical limits, risks, costs, and likely effects"],
    ["Which process best supports continuous improvement in {S}?",
     "Set a target, observe performance, study the evidence, make a justified change, and check the new result"]
];

function geti30MakeQuestion(subject,templateIndex,rnd,level){
    const S=subject;

    const pool=[
        [
            "A practitioner must make a defensible decision in "+S+" despite incomplete information. Which response demonstrates the strongest professional judgement?",
            "Identify the relevant evidence, acknowledge uncertainty, compare feasible options, and justify the decision against established principles",
            "Choose the fastest option and explain the decision only if challenged",
            "Delay the decision indefinitely until every uncertainty has disappeared",
            "Rely mainly on personal preference because incomplete evidence cannot support professional judgement"
        ],
        [
            "Which approach best demonstrates critical application of "+S+" rather than simple recall?",
            "Adapting established principles to the specific context while explaining the reasons for each adjustment",
            "Repeating a standard definition without considering the situation",
            "Using the same procedure in every context regardless of constraints",
            "Rejecting established principles whenever a situation is complex"
        ],
        [
            "Two apparently valid approaches to "+S+" produce different outcomes. What is the most rigorous way to evaluate them?",
            "Compare their assumptions, evidence, constraints, consequences, and suitability for the stated objective",
            "Select the approach used by the largest number of people",
            "Treat both approaches as equally effective without examining results",
            "Choose whichever approach requires the least documentation"
        ],
        [
            "A plan involving "+S+" achieves its immediate target but creates significant long-term risk. Which evaluation is most appropriate?",
            "The plan should be reassessed because effectiveness includes sustainability, risk, and consequences beyond the immediate target",
            "The plan is fully successful because only the immediate target matters",
            "Long-term consequences should be ignored unless they occur immediately",
            "The plan should automatically be repeated because the first target was achieved"
        ],
        [
            "Which statement reflects the most sophisticated understanding of quality in "+S+"?",
            "Quality depends on fitness for purpose, consistency, evidence, stakeholder needs, and continuous evaluation",
            "Quality is determined only by speed",
            "Quality is achieved whenever a procedure is followed exactly, regardless of outcome",
            "Quality is mainly a matter of individual preference"
        ],
        [
            "A stakeholder challenges a decision made in "+S+". Which response best supports professional accountability?",
            "Present the evidence, criteria, reasoning, limitations, and expected consequences behind the decision",
            "State that professional authority makes explanation unnecessary",
            "Avoid documenting the decision to reduce future criticism",
            "Change the decision immediately without reviewing the evidence"
        ],
        [
            "When conflicting evidence appears in "+S+", what should a competent professional do first?",
            "Assess the reliability, relevance, context, and limitations of the competing evidence before drawing a conclusion",
            "Accept the most recent source automatically",
            "Ignore evidence that complicates the preferred conclusion",
            "Average all claims without considering their quality"
        ],
        [
            "Which action best illustrates strategic thinking in "+S+"?",
            "Connecting immediate actions to wider objectives, constraints, risks, stakeholders, and future consequences",
            "Concentrating only on the next task without considering its wider effect",
            "Avoiding measurable objectives because they restrict flexibility",
            "Treating every operational problem as unrelated to broader goals"
        ],
        [
            "A procedure in "+S+" is technically correct but produces poor results in a particular context. What is the best conclusion?",
            "Correct procedure alone is insufficient; contextual suitability and actual outcomes must also be evaluated",
            "The poor result proves that all established procedures are useless",
            "The procedure must be repeated unchanged until the result improves",
            "Context is irrelevant when a procedure is technically correct"
        ],
        [
            "Which form of evidence would most strengthen a recommendation in "+S+"?",
            "Relevant, reliable evidence interpreted in relation to the specific objective and context",
            "A single unsupported opinion from an interested party",
            "Information selected only because it confirms the preferred answer",
            "Data that are detailed but unrelated to the decision"
        ],
        [
            "A team disagrees about priorities in "+S+". Which method is most likely to produce a defensible resolution?",
            "Clarify objectives and constraints, compare priorities using agreed criteria, and document the rationale",
            "Allow the most senior person to decide without discussion",
            "Postpone the issue until the disagreement disappears",
            "Choose priorities randomly to avoid bias"
        ],
        [
            "What is the strongest reason for documenting decisions in "+S+"?",
            "Documentation supports transparency, continuity, evaluation, accountability, and future learning",
            "Documentation removes the need for professional judgement",
            "Documentation guarantees that every decision is correct",
            "Documentation is useful only when a decision fails"
        ],
        [
            "Which response best demonstrates ethical reasoning in "+S+"?",
            "Balancing legitimate objectives with duties, rights, foreseeable consequences, fairness, and professional standards",
            "Choosing whatever produces the greatest short-term benefit for the decision-maker",
            "Following instructions without considering possible harm",
            "Avoiding responsibility whenever rules do not specify an exact answer"
        ],
        [
            "A successful method in "+S+" is transferred to a substantially different environment. What should happen before full implementation?",
            "Its assumptions and evidence should be tested against the new context, with adaptations made where justified",
            "It should be copied exactly because previous success proves universal validity",
            "All previous evidence should be discarded",
            "Implementation should begin without defining success criteria"
        ],
        [
            "Which interpretation of feedback in "+S+" is most useful for improvement?",
            "Feedback should be evaluated for patterns, credibility, causes, and implications before changes are made",
            "Every comment should lead immediately to a change",
            "Negative feedback should be ignored because it may reduce confidence",
            "Only feedback that confirms current practice should be retained"
        ],
        [
            "A result in "+S+" appears statistically or operationally impressive, but the measurement method is weak. What follows?",
            "The result should be interpreted cautiously because the credibility of a conclusion depends partly on how the evidence was produced",
            "The result is unquestionably valid because it appears impressive",
            "Measurement quality matters only when results are negative",
            "The result should replace all previous evidence immediately"
        ],
        [
            "Which action best reduces avoidable risk in "+S+" without preventing legitimate progress?",
            "Identify material risks, estimate likelihood and impact, apply proportionate controls, and monitor outcomes",
            "Eliminate every activity that contains any uncertainty",
            "Ignore low-probability risks regardless of potential impact",
            "Transfer responsibility for all risks to another party"
        ],
        [
            "When a complex problem in "+S+" has several contributing causes, which approach is strongest?",
            "Distinguish symptoms from underlying causes, examine interactions, and prioritize interventions using evidence",
            "Address the most visible symptom and assume the problem is solved",
            "Treat every possible cause as equally important",
            "Select a solution before analyzing the problem"
        ],
        [
            "What best distinguishes an effective evaluation in "+S+" from a superficial one?",
            "It uses explicit criteria, appropriate evidence, alternative explanations, and a reasoned conclusion",
            "It reports only whether the evaluator liked the outcome",
            "It focuses exclusively on positive evidence",
            "It avoids comparison with objectives"
        ],
        [
            "A decision in "+S+" benefits one stakeholder group but disadvantages another. What is the most appropriate next step?",
            "Examine the distribution of benefits and harms, relevant obligations, alternatives, and mitigation measures",
            "Ignore the disadvantaged group if the majority benefits",
            "Assume that equal treatment always produces fair outcomes",
            "Cancel the decision without examining alternatives"
        ],
        [
            "Which approach to innovation in "+S+" is most professionally sound?",
            "Experiment within defined safeguards, collect evidence, evaluate results, and scale only when justified",
            "Adopt every new method immediately because innovation is inherently superior",
            "Reject all new methods because established practice is always safer",
            "Introduce changes without defining how success will be measured"
        ],
        [
            "A report concerning "+S+" contains accurate facts but reaches a weak conclusion. What is the most likely problem?",
            "The reasoning may fail to connect the evidence logically to the conclusion or may ignore plausible alternatives",
            "Accurate facts automatically guarantee a strong conclusion",
            "The report probably contains too much evidence",
            "Conclusions do not need to follow from evidence"
        ],
        [
            "Which communication strategy is most appropriate when explaining a complex issue in "+S+" to a non-specialist audience?",
            "Preserve essential accuracy while adapting terminology, structure, examples, and detail to the audience's needs",
            "Use maximum technical jargon to demonstrate expertise",
            "Remove all qualifications and uncertainty from the explanation",
            "Provide every available detail regardless of relevance"
        ],
        [
            "In "+S+", when should an established policy or procedure be reconsidered?",
            "When credible evidence shows that assumptions, context, risks, objectives, or outcomes have materially changed",
            "Never, because consistency requires permanent procedures",
            "Whenever one person dislikes the procedure",
            "Only after a complete failure has occurred"
        ],
        [
            "What is the best way to distinguish correlation from a defensible causal claim in a "+S+" context?",
            "Examine timing, alternative explanations, mechanism, confounding factors, and the strength of the evidence",
            "Assume that any two variables changing together have a causal relationship",
            "Treat expert opinion alone as conclusive proof of causation",
            "Ignore alternative explanations if the correlation is strong"
        ],
        [
            "A resource constraint affects a project involving "+S+". Which response shows the strongest prioritization?",
            "Protect critical objectives and obligations, compare trade-offs, and allocate resources according to evidence-based priorities",
            "Reduce every activity by the same amount regardless of importance",
            "Continue all activities unchanged even if resources are insufficient",
            "Allocate resources to the easiest tasks first"
        ],
        [
            "Which statement best captures the role of professional judgement in "+S+"?",
            "It integrates evidence, standards, experience, context, uncertainty, and ethical responsibility rather than replacing them",
            "It permits professionals to ignore evidence whenever they disagree with it",
            "It is unnecessary whenever a written procedure exists",
            "It is simply another term for personal preference"
        ],
        [
            "An intervention in "+S+" produces an unexpected outcome. What is the most useful response?",
            "Investigate whether assumptions, implementation, context, measurement, or external factors explain the difference",
            "Alter the recorded outcome so that it matches the original expectation",
            "Assume the intervention is useless without further analysis",
            "Ignore the outcome because unexpected results cannot be interpreted"
        ],
        [
            "Which criterion is most important when selecting among competing recommendations in "+S+"?",
            "The extent to which each recommendation is supported by evidence and fits the objectives, constraints, risks, and context",
            "The confidence with which the recommendation is presented",
            "The number of technical terms used",
            "Whether the recommendation is the least challenging to implement"
        ],
        [
            "What is the strongest basis for continuous improvement in "+S+"?",
            "A recurring cycle of setting criteria, observing performance, analyzing evidence, implementing justified changes, and reassessing outcomes",
            "Changing procedures frequently even when there is no evidence of a problem",
            "Keeping procedures unchanged to preserve consistency",
            "Relying on memory rather than recorded results"
        ]
    ];

    const currentLevel=String(level||"B2").replace("+","");
    let base;
    if(currentLevel==="A2" || currentLevel==="B1"){
        const b1Item=GETI_B1_QUESTION_POOL[templateIndex % GETI_B1_QUESTION_POOL.length];
        base=[b1Item[0].replace(/\{S\}/g,S),b1Item[1],"","",""];
    }else if(currentLevel==="C1" || currentLevel==="C2"){
        base=pool[templateIndex % pool.length].slice();
    }else{
        const b2Item=GETI_B2_QUESTION_POOL[templateIndex % GETI_B2_QUESTION_POOL.length];
        base=[b2Item[0].replace(/\{S\}/g,S),b2Item[1],"","",""];
    }
    const b2Distractors=geti30GetB2Distractors(templateIndex);
    const options=[
        {text:base[1],correct:true},
        {text:b2Distractors[0],correct:false},
        {text:b2Distractors[1],correct:false},
        {text:b2Distractors[2],correct:false}
    ];

    const shuffled=geti30Shuffle(options,rnd);
    const correctIndex=shuffled.findIndex(function(o){return o.correct;});

    return [
        base[0],
        shuffled[0].text,
        shuffled[1].text,
        shuffled[2].text,
        shuffled[3].text,
        correctIndex
    ];
}


/* =========================================================
   A2 EXAM — 1 SUBJECT / 2 QUESTIONS ONLY
========================================================= */

const SPECIAL={"english proficiency":{"items":[{"subject":"Listening Comprehension","type":"listen","audio":"Good morning. How are you today?","answer":"Good morning. How are you today?"},{"subject":"Listening Comprehension","type":"listen","audio":"I am studying English because I want to improve my communication skills.","answer":"I am studying English because I want to improve my communication skills."},{"subject":"Listening Comprehension","type":"listen","audio":"The meeting starts at nine thirty in the morning.","answer":"The meeting starts at nine thirty in the morning."},{"subject":"Listening Comprehension","type":"listen","audio":"Please send the report before Friday afternoon.","answer":"Please send the report before Friday afternoon."},{"subject":"Listening Comprehension","type":"listen","audio":"Our customer needs a clear explanation of the new service.","answer":"Our customer needs a clear explanation of the new service."},{"subject":"Listening Comprehension","type":"listen","audio":"I would like to make a reservation for two people tonight.","answer":"I would like to make a reservation for two people tonight."},{"subject":"Listening Comprehension","type":"listen","audio":"The teacher explained the lesson clearly and patiently.","answer":"The teacher explained the lesson clearly and patiently."},{"subject":"Listening Comprehension","type":"listen","audio":"Could you please repeat the last question more slowly?","answer":"Could you please repeat the last question more slowly?"},{"subject":"Listening Comprehension","type":"listen","audio":"Learning a language requires regular practice and active listening.","answer":"Learning a language requires regular practice and active listening."},{"subject":"Listening Comprehension","type":"listen","audio":"We are looking for a professional solution to this problem.","answer":"We are looking for a professional solution to this problem."},{"subject":"Listening Comprehension","type":"listen","audio":"She has worked in international business for five years.","answer":"She has worked in international business for five years."},{"subject":"Listening Comprehension","type":"listen","audio":"Thank you for your time. I look forward to hearing from you.","answer":"Thank you for your time. I look forward to hearing from you."},{"subject":"Listening Comprehension","type":"listen","audio":"The registration desk will remain open until half past six.","answer":"The registration desk will remain open until half past six."},{"subject":"Listening Comprehension","type":"listen","audio":"Please check the revised timetable before booking your journey.","answer":"Please check the revised timetable before booking your journey."},{"subject":"Listening Comprehension","type":"listen","audio":"Although the appointment was postponed, the documents are ready for collection.","answer":"Although the appointment was postponed, the documents are ready for collection."},{"subject":"Pronunciation","type":"pronounce","audio":"chaos","options":["chaos","caios","keios","ckeyos"],"correct":0},{"subject":"Pronunciation","type":"pronounce","audio":"The desert is dry and hot.","options":["desert","dessert","dassert","dezert"],"correct":0},{"subject":"Pronunciation","type":"pronounce","audio":"development","options":["development","developement","developmant","develppment"],"correct":0},{"subject":"Pronunciation","type":"pronounce","audio":"communication","options":["communication","comunication","communnication","communicacion"],"correct":0},{"subject":"Pronunciation","type":"pronounce","audio":"professional","options":["professional","proffesional","profesional","professionel"],"correct":0},{"subject":"Pronunciation","type":"pronounce","audio":"international","options":["international","internacional","internationel","internattional"],"correct":0},{"subject":"Pronunciation","type":"pronounce","audio":"environment","options":["environment","enviroment","environement","envirronment"],"correct":0},{"subject":"Pronunciation","type":"pronounce","audio":"responsibility","options":["responsibility","responsability","responsibilty","responsibillity"],"correct":0},{"subject":"Pronunciation","type":"pronounce","audio":"achievement","options":["achievement","acheivement","achievment","acheevement"],"correct":0},{"subject":"Pronunciation","type":"pronounce","audio":"education","options":["education","educacion","edducation","educasion"],"correct":0},{"subject":"Pronunciation","type":"pronounce","audio":"technology","options":["technology","tecnology","technolgy","tecknology"],"correct":0},{"subject":"Pronunciation","type":"pronounce","audio":"certificate","options":["certificate","certificat","certifecate","certifficate"],"correct":0},{"subject":"Pronunciation","type":"pronounce","audio":"receipt","options":["receipt","reciept","receit","reseipt"],"correct":0},{"subject":"Pronunciation","type":"pronounce","audio":"colleague","options":["colleague","collegue","collaegue","colleage"],"correct":0},{"subject":"Pronunciation","type":"pronounce","audio":"schedule","options":["schedule","shedule","schedulle","skedule"],"correct":0},{"subject":"Grammar & Usage","type":"mcq","question":"Choose the correct sentence.","options":["She has worked here for five years.","She have worked here for five years.","She has work here for five years.","She working here for five years."],"correct":0},{"subject":"Grammar & Usage","type":"mcq","question":"If I ___ more time, I would study another language.","options":["have","had","will have","having"],"correct":1},{"subject":"Grammar & Usage","type":"mcq","question":"They ___ the report yesterday.","options":["send","sends","sent","sending"],"correct":2},{"subject":"Grammar & Usage","type":"mcq","question":"The documents ___ by the manager every Monday.","options":["review","are reviewed","reviewed","is reviewing"],"correct":1},{"subject":"Grammar & Usage","type":"mcq","question":"We are interested ___ international business.","options":["at","on","in","for"],"correct":2},{"subject":"Grammar & Usage","type":"mcq","question":"She is ___ experienced than her colleague.","options":["more","most","many","much"],"correct":0},{"subject":"Grammar & Usage","type":"mcq","question":"Choose the correct question.","options":["Where you work?","Where do you work?","Where work you?","Where are work?"],"correct":1},{"subject":"Grammar & Usage","type":"mcq","question":"I have lived in Madagascar ___ 2022.","options":["for","since","during","from"],"correct":1},{"subject":"Grammar & Usage","type":"mcq","question":"Choose the correct sentence.","options":["He doesn't likes coffee.","He don't like coffee.","He doesn't like coffee.","He not likes coffee."],"correct":2},{"subject":"Grammar & Usage","type":"mcq","question":"By next year, they ___ the project.","options":["will complete","will have completed","completed","complete"],"correct":1},{"subject":"Grammar & Usage","type":"mcq","question":"She is ___ excellent teacher.","options":["a","an","the","no article"],"correct":1},{"subject":"Grammar & Usage","type":"mcq","question":"Neither the manager nor the assistants ___ available.","options":["is","was","are","be"],"correct":2},{"subject":"Grammar & Usage","type":"mcq","question":"By next Friday, we ___ the report.","options":["will have completed","have completed yesterday","will completing","had complete"],"correct":0},{"subject":"Grammar & Usage","type":"mcq","question":"If I had known about the delay, I ___ earlier.","options":["would have left","will leave","would leave tomorrow","had leaving"],"correct":0},{"subject":"Grammar & Usage","type":"mcq","question":"The equipment ___ inspected every month.","options":["is","are","have","were"],"correct":0},{"subject":"Reading Comprehension","type":"mcq","question":"Read: “The company introduced flexible working hours after employees reported difficulties with commuting.” Why were flexible hours introduced?","options":["To reduce commuting difficulties","To increase commuting time","To replace all employees","To close the company"],"correct":0},{"subject":"Reading Comprehension","type":"mcq","question":"Read: “Although sales increased, profit remained stable because operating costs also rose.” What happened to profit?","options":["It fell sharply","It remained stable","It doubled","It disappeared"],"correct":1},{"subject":"Reading Comprehension","type":"mcq","question":"Read: “The library closes at 6 p.m. on weekdays but remains open until noon on Saturday.” When does it close on Saturday?","options":["At 6 p.m.","At noon","At 8 p.m.","It stays open all day"],"correct":1},{"subject":"Reading Comprehension","type":"mcq","question":"Read: “Maria postponed the meeting because two key participants were unavailable.” Why was the meeting postponed?","options":["The room was too small","Two key participants were unavailable","The agenda was finished","Maria was on holiday"],"correct":1},{"subject":"Reading Comprehension","type":"mcq","question":"Read: “The new system reduced processing time by 30 percent.” What did the system improve?","options":["Processing speed","Office rent","Staff numbers","Product price"],"correct":0},{"subject":"Reading Comprehension","type":"mcq","question":"Read: “Customers may return unused items within fourteen days with proof of purchase.” What is required for a return?","options":["A new product","Proof of purchase","A manager's phone number","A delivery ticket only"],"correct":1},{"subject":"Reading Comprehension","type":"mcq","question":"Read: “The course combines online lessons with practical assessments.” What are the two main components?","options":["Lectures and holidays","Online lessons and practical assessments","Books and travel","Exams and interviews only"],"correct":1},{"subject":"Reading Comprehension","type":"mcq","question":"Read: “The report recommends investing in training before purchasing new equipment.” What does the report recommend first?","options":["Purchasing equipment","Hiring a lawyer","Investing in training","Stopping production"],"correct":2},{"subject":"Reading Comprehension","type":"mcq","question":"Read: “Because demand was higher than expected, the restaurant ordered additional supplies.” Why were additional supplies ordered?","options":["Demand was higher than expected","The restaurant changed location","Supplies were damaged","The restaurant reduced its menu"],"correct":0},{"subject":"Reading Comprehension","type":"mcq","question":"Read: “The project was completed on time despite several technical problems.” What is emphasized?","options":["The project was cancelled","The project finished on schedule","The project started late","The problems were ignored"],"correct":1},{"subject":"Reading Comprehension","type":"mcq","question":"Read: “Applicants must submit the form before the deadline; late applications will not be considered.” What happens to late applications?","options":["They receive priority","They are automatically approved","They will not be considered","They are reviewed twice"],"correct":2},{"subject":"Reading Comprehension","type":"mcq","question":"Read: “The training is designed for learners who already have basic knowledge of English.” Who is the training designed for?","options":["Complete beginners only","Learners with basic English knowledge","Only native speakers","Children with no English"],"correct":1},{"subject":"Reading Comprehension","type":"mcq","question":"Read: “The library stays open later during exams, but the café closes at its usual time.” Which service changes its schedule?","options":["The library","The café","Both services","Neither service"],"correct":0},{"subject":"Reading Comprehension","type":"mcq","question":"Read: “Participants may cancel for a full refund up to seven days before the course.” What is the refund condition?","options":["Cancel at least seven days before the course","Cancel on the final day","Attend the first session","Cancel at any time afterward"],"correct":0},{"subject":"Reading Comprehension","type":"mcq","question":"Read: “Though the project cost more initially, it reduced maintenance expenses.” What is the overall trade-off?","options":["Higher initial cost for lower ongoing costs","Lower initial cost and higher running costs","No difference in cost","No maintenance savings"],"correct":0},{"subject":"Vocabulary & Communication","type":"mcq","question":"A client says, “Could you send me the quotation?” What is the most appropriate reply?","options":["Certainly. I will send it shortly.","No, I cannot.","What quotation?","You should wait."],"correct":0},{"subject":"Vocabulary & Communication","type":"mcq","question":"Which opening is most appropriate for a professional email?","options":["Hey!!!","Dear Ms. Smith,","Yo Smith,","Listen,"],"correct":1},{"subject":"Vocabulary & Communication","type":"mcq","question":"A customer is upset. What should you do first?","options":["Listen carefully and acknowledge the concern","Interrupt the customer","End the conversation","Blame another employee"],"correct":0},{"subject":"Vocabulary & Communication","type":"mcq","question":"Which phrase is suitable for scheduling a meeting?","options":["Could we arrange a meeting for Tuesday?","You meet me Tuesday.","Meeting Tuesday, okay?","Come Tuesday."],"correct":0},{"subject":"Vocabulary & Communication","type":"mcq","question":"Which phrase politely asks for clarification?","options":["Could you please clarify that point?","Explain now.","What are you saying?","Repeat it!"],"correct":0},{"subject":"Vocabulary & Communication","type":"mcq","question":"Which closing is appropriate in a formal business email?","options":["Best regards,","Bye bye,","See ya,","Later,"],"correct":0},{"subject":"Vocabulary & Communication","type":"mcq","question":"A colleague asks for your opinion. Which response is professional?","options":["In my view, this option could be effective.","I don't care.","Whatever.","That's stupid."],"correct":0},{"subject":"Vocabulary & Communication","type":"mcq","question":"Which phrase is appropriate when you need more time?","options":["Could I have until Friday to complete it?","I won't do it.","Wait forever.","Not my problem."],"correct":0},{"subject":"Vocabulary & Communication","type":"mcq","question":"What should a professional presentation usually have?","options":["A clear structure and relevant information","Only jokes","No preparation","Unrelated information"],"correct":0},{"subject":"Vocabulary & Communication","type":"mcq","question":"Which phrase is best for confirming an appointment?","options":["I am writing to confirm our appointment.","You come tomorrow.","We meet, okay?","Don't forget."],"correct":0},{"subject":"Vocabulary & Communication","type":"mcq","question":"A customer asks a question you cannot answer immediately. What is appropriate?","options":["Let me check that information for you.","I don't know, goodbye.","Ask someone else.","That's impossible."],"correct":0},{"subject":"Vocabulary & Communication","type":"mcq","question":"Which phrase politely disagrees with a colleague?","options":["I understand your point, but I see it differently.","You are completely wrong.","No way.","That's nonsense."],"correct":0},{"subject":"Vocabulary & Communication","type":"mcq","question":"A caller asks for someone who is unavailable. Which reply is helpful?","options":["May I take a message?","Call until they answer.","I don't know you.","You must come now."],"correct":0},{"subject":"Vocabulary & Communication","type":"mcq","question":"Which expression politely requests confirmation?","options":["Could you confirm that the date works for you?","You confirm date now.","Don't ask me about dates.","The date works yesterday."],"correct":0},{"subject":"Vocabulary & Communication","type":"mcq","question":"What is the best response when you did not hear a name?","options":["I'm sorry, could you spell your name for me?","Your name is wrong.","I'll guess your name.","No names are necessary."],"correct":0},{"subject":"Vocabulary in Context","type":"mcq","question":"What does “reliable” mean?","options":["Able to be trusted","Very expensive","Difficult to understand","Available only online"],"correct":0},{"subject":"Vocabulary in Context","type":"mcq","question":"What is a “deadline”?","options":["A starting point","A final time for completing something","A business partner","A meeting room"],"correct":1},{"subject":"Vocabulary in Context","type":"mcq","question":"What does “purchase” mean?","options":["Sell","Borrow","Buy","Repair"],"correct":2},{"subject":"Vocabulary in Context","type":"mcq","question":"What is a “benefit” in a professional context?","options":["An advantage or useful result","A problem","A delay","A complaint"],"correct":0},{"subject":"Vocabulary in Context","type":"mcq","question":"What does “accurate” mean?","options":["Fast","Correct and precise","Expensive","Creative"],"correct":1},{"subject":"Vocabulary in Context","type":"mcq","question":"What is “feedback”?","options":["Information about performance or work","A payment method","A contract","A password"],"correct":0},{"subject":"Vocabulary in Context","type":"mcq","question":"What does “maintain” mean?","options":["To keep something in good condition","To cancel something","To replace someone","To reduce a price"],"correct":0},{"subject":"Vocabulary in Context","type":"mcq","question":"What is an “objective”?","options":["A goal or intended result","A customer complaint","A company logo","A financial loss"],"correct":0},{"subject":"Vocabulary in Context","type":"mcq","question":"What does “efficient” mean?","options":["Working well without unnecessary waste","Very complicated","Always expensive","Extremely slow"],"correct":0},{"subject":"Vocabulary in Context","type":"mcq","question":"What is a “proposal”?","options":["A formal suggestion or plan","A receipt","A password","A holiday"],"correct":0},{"subject":"Vocabulary in Context","type":"mcq","question":"What does “negotiate” mean?","options":["Discuss terms to reach an agreement","End a meeting immediately","Copy a document","Avoid communication"],"correct":0},{"subject":"Vocabulary in Context","type":"mcq","question":"What is “competence”?","options":["The ability to perform something successfully","A type of invoice","A travel ticket","A company address"],"correct":0},{"subject":"Vocabulary in Context","type":"mcq","question":"“Demand rose sharply.” Which word is closest to “sharply”?","options":["Significantly and quickly","Rarely","Individually","Carelessly"],"correct":0},{"subject":"Vocabulary in Context","type":"mcq","question":"“Please retain your receipt.” What does “retain” mean?","options":["Keep","Replace","Fold","Ignore"],"correct":0},{"subject":"Vocabulary in Context","type":"mcq","question":"“The proposed schedule is tentative.” What does “tentative” mean?","options":["Not final or confirmed","Already completed","Legally compulsory","Entirely impossible"],"correct":0},{"subject":"Writing & Editing","type":"mcq","question":"Which is the clearest instruction?","options":["Submit the form by Monday at 5 p.m.","The form will need time maybe Monday.","Regarding forms there is submission.","Submit something whenever."],"correct":0},{"subject":"Writing & Editing","type":"mcq","question":"Choose the correctly punctuated greeting for a formal email.","options":["Dear Dr. Patel,","Dear Dr Patel?","Dear, Dr Patel?","Dear Dr Patel!"],"correct":0},{"subject":"Writing & Editing","type":"mcq","question":"Which sentence uses a colon correctly?","options":["Please bring three items: a pen, a notebook and your ID.","Please bring: three items a pen and ID.","Please bring three: items a pen.","Please bring three items;: a pen."],"correct":0},{"subject":"Writing & Editing","type":"mcq","question":"Which version avoids repetition?","options":["We discussed the proposal and agreed to revise it.","We discussed the proposal and the proposal was discussed and revised.","We agreed agreeing after discussion.","The proposal was a proposal we proposed."],"correct":0},{"subject":"Writing & Editing","type":"mcq","question":"Choose the correct indirect question.","options":["Could you tell me where the station is?","Could you tell me where is the station?","Could you tell me where the station are?","Could you tell me where be station?"],"correct":0},{"subject":"Writing & Editing","type":"mcq","question":"Which closing sentence is appropriate for a job application?","options":["Thank you for considering my application.","You need to hire me now.","I am finished with this letter.","Whatever, let me know."],"correct":0},{"subject":"Writing & Editing","type":"mcq","question":"Which sentence has parallel structure?","options":["The course develops reading, writing and speaking skills.","The course develops reading, to write and speaks.","The course develops read, writing and to speak.","The course develops readers, write and spoken."],"correct":0},{"subject":"Writing & Editing","type":"mcq","question":"Choose the clearest revision of “The meeting it was postponed.”","options":["The meeting was postponed.","The meeting it postponed it.","Meeting was it postponed.","It the meeting was postponed."],"correct":0},{"subject":"Writing & Editing","type":"mcq","question":"Which sentence uses an apostrophe for possession correctly?","options":["The student's notebook is on the desk.","The students notebook's is on the desk.","The student's notebook's are on desk.","The student notebook's is on desk."],"correct":0},{"subject":"Writing & Editing","type":"mcq","question":"Which is an appropriate subject line for an email rescheduling a meeting?","options":["Request to reschedule Tuesday's meeting","Hello!!!","Something","Important stuff maybe"],"correct":0},{"subject":"Writing & Editing","type":"mcq","question":"Choose the best topic sentence for a paragraph describing recycling benefits.","options":["Recycling saves resources and reduces waste.","I went to town yesterday.","The bin is green.","Some words are difficult."],"correct":0},{"subject":"Writing & Editing","type":"mcq","question":"Which sentence avoids unnecessary wordiness?","options":["Please reply by Friday.","In regard to a response, please respond by the day known as Friday.","It is with respect to the reply that we request one prior to Friday.","Please give a reply response in reply."],"correct":0},{"subject":"Writing & Editing","type":"mcq","question":"Which revision fixes a sentence fragment: “Because the office was closed.”?","options":["We returned home because the office was closed.","Because the office closed.","Because closed office.","The office because."],"correct":0},{"subject":"Writing & Editing","type":"mcq","question":"Which sentence correctly uses a semicolon?","options":["The printer was broken; we used another one.","The printer; was broken we used another.","The printer was; broken.","The; printer was broken."],"correct":0},{"subject":"Writing & Editing","type":"mcq","question":"Which ending makes a request clear and courteous?","options":["Would you be able to send the signed form today?","Sign it now or else.","The form is maybe there.","I don't care when you send it."],"correct":0},{"subject":"Functional English","type":"mcq","question":"At a pharmacy, which question asks about dosage?","options":["How often should I take this medicine?","Where can I park my car?","How much time is the class?","What is your surname?"],"correct":0},{"subject":"Functional English","type":"mcq","question":"At a hotel, which phrase requests an extra towel?","options":["Could I have an extra towel, please?","I am a towel.","Would you book a flight?","Do you have a receipt for yesterday?"],"correct":0},{"subject":"Functional English","type":"mcq","question":"A sign reads “Out of order.” What does it mean?","options":["The equipment is not working.","The equipment is on sale.","Use the equipment immediately.","It is reserved for staff only."],"correct":0},{"subject":"Functional English","type":"mcq","question":"Which phrase requests directions to a bus station?","options":["Could you show me how to get to the bus station?","How much is this jacket?","Can I order soup?","When does the movie end?"],"correct":0},{"subject":"Functional English","type":"mcq","question":"At a restaurant, how can you ask about ingredients?","options":["Does this dish contain nuts?","Do nuts work here?","Where is my luggage?","Can I have the weather?"],"correct":0},{"subject":"Functional English","type":"mcq","question":"Which phrase asks a shop about returns?","options":["What is your return policy?","What time did I return?","Can I return the shop?","When will you come back home?"],"correct":0},{"subject":"Functional English","type":"mcq","question":"Someone says “Mind the gap.” What should you do?","options":["Be careful of the space between two surfaces.","Close the shop.","Ask for a discount.","Turn on the lights."],"correct":0},{"subject":"Functional English","type":"mcq","question":"Which question helps clarify a train schedule?","options":["Is the 9:15 train running on time?","What color is the station?","How do trains taste?","Is the ticket a pen?"],"correct":0},{"subject":"Functional English","type":"mcq","question":"You receive “Payment due on receipt.” When should you pay?","options":["When you receive the invoice","Next year","Only when asked again","Before receiving the invoice"],"correct":0},{"subject":"Functional English","type":"mcq","question":"Which phrase asks permission to use a socket?","options":["May I plug my charger in here?","Can you plug the wall out?","Where is the nearest beach?","I need a new menu."],"correct":0},{"subject":"Functional English","type":"mcq","question":"At a clinic, which phrase explains a symptom duration?","options":["I've had a sore throat for three days.","I will throat three days.","My throat has appointment.","I sore since days."],"correct":0},{"subject":"Functional English","type":"mcq","question":"Which notice indicates restricted access?","options":["Staff only","Open to the public","Free entrance","Welcome everyone"],"correct":0},{"subject":"Functional English","type":"mcq","question":"What does “Please queue here” instruct you to do?","options":["Wait in line in this location","Enter without waiting","Speak loudly","Leave the building"],"correct":0},{"subject":"Functional English","type":"mcq","question":"Which response accepts an offered appointment?","options":["Thursday at 10 works for me.","I don't have a calendar ever.","I refuse to understand.","The appointment understands me."],"correct":0},{"subject":"Functional English","type":"mcq","question":"What does “Cashless payment only” mean?","options":["Pay electronically rather than with cash","Only banknotes are accepted","Nothing costs money","Pay after leaving"],"correct":0},{"subject":"Discourse & Cohesion","type":"mcq","question":"Choose the best connector: “It was raining; ___, the event continued.”","options":["nevertheless","therefore","for example","because"],"correct":0},{"subject":"Discourse & Cohesion","type":"mcq","question":"Choose the connector showing a result: “The road was closed; ___, we took another route.”","options":["therefore","although","similarly","meanwhile"],"correct":0},{"subject":"Discourse & Cohesion","type":"mcq","question":"In “Sara borrowed a book. She returned it the next day,” what does “it” refer to?","options":["The book","Sara","The day","The library"],"correct":0},{"subject":"Discourse & Cohesion","type":"mcq","question":"Choose the best connector for an illustration.","options":["For example","However","Despite","Consequently"],"correct":0},{"subject":"Discourse & Cohesion","type":"mcq","question":"Which expression introduces an additional point?","options":["Furthermore","Otherwise","Instead of","Although"],"correct":0},{"subject":"Discourse & Cohesion","type":"mcq","question":"Choose the correct completion: “We'll wait here ___ the bus arrives.”","options":["until","during","since of","because of"],"correct":0},{"subject":"Discourse & Cohesion","type":"mcq","question":"Which phrase signals a summary?","options":["In conclusion","On the other hand","For instance","At the same time"],"correct":0},{"subject":"Discourse & Cohesion","type":"mcq","question":"Choose a connector expressing contrast: “Lea prefers tea, ___ her brother likes coffee.”","options":["whereas","because of","therefore","so that"],"correct":0},{"subject":"Discourse & Cohesion","type":"mcq","question":"In “Both rooms have windows. The larger one has a balcony,” what does “one” refer to?","options":["A room","A window","A balcony","A building"],"correct":0},{"subject":"Discourse & Cohesion","type":"mcq","question":"Which phrase introduces an alternative?","options":["On the other hand","As a result","In addition to","For instance"],"correct":0},{"subject":"Discourse & Cohesion","type":"mcq","question":"Choose the connector: “I took an umbrella ___ it might rain.”","options":["because","despite","although of","whereas of"],"correct":0},{"subject":"Discourse & Cohesion","type":"mcq","question":"What is the function of “firstly, secondly, finally”?","options":["To organize ideas in sequence","To describe colors","To express doubt only","To quote a person"],"correct":0},{"subject":"Discourse & Cohesion","type":"mcq","question":"Which sentence best connects to “The hotel was expensive”?","options":["However, it offered excellent service.","The grass was green in another city.","An adjective is a word.","The letter has a stamp."],"correct":0},{"subject":"Discourse & Cohesion","type":"mcq","question":"Choose the connector indicating purpose: “She spoke slowly ___ everyone could understand.”","options":["so that","even though","unless","whereas"],"correct":0},{"subject":"Discourse & Cohesion","type":"mcq","question":"Choose the natural conclusion: “In short, the new process ___.”","options":["saves time and money","on the other hand","such as a folder","however because"],"correct":0},{"subject":"Idioms & Phrasal Verbs","type":"mcq","question":"What does “put off the meeting” mean?","options":["Postpone the meeting","Attend it early","Cancel the clock","Write a letter"],"correct":0},{"subject":"Idioms & Phrasal Verbs","type":"mcq","question":"What does “look into the complaint” mean?","options":["Investigate the complaint","Read it aloud only","Ignore the complaint","Deliver a parcel"],"correct":0},{"subject":"Idioms & Phrasal Verbs","type":"mcq","question":"What does “run out of time” mean?","options":["Have no time left","Run very quickly","Change the clock","Begin a new session"],"correct":0},{"subject":"Idioms & Phrasal Verbs","type":"mcq","question":"What does “break the ice” mean in a conversation?","options":["Make people feel more comfortable","Open a freezer","Stop talking","End a friendship"],"correct":0},{"subject":"Idioms & Phrasal Verbs","type":"mcq","question":"What does “get along with colleagues” mean?","options":["Have a good relationship with them","Walk behind them","Work alone","Disagree about everything"],"correct":0},{"subject":"Idioms & Phrasal Verbs","type":"mcq","question":"What does “turn down an offer” mean?","options":["Decline it","Sign it","Increase its price","Read it quietly"],"correct":0},{"subject":"Idioms & Phrasal Verbs","type":"mcq","question":"What does “figure out the answer” mean?","options":["Understand or work it out","Forget it deliberately","Copy it without reading","Hide the question"],"correct":0},{"subject":"Idioms & Phrasal Verbs","type":"mcq","question":"What does “keep an eye on the bag” mean?","options":["Watch the bag","Open the bag","Draw an eye on it","Throw it away"],"correct":0},{"subject":"Idioms & Phrasal Verbs","type":"mcq","question":"What does “set up a meeting” mean?","options":["Arrange a meeting","Finish a meeting","Refuse a meeting","Exchange meeting rooms"],"correct":0},{"subject":"Idioms & Phrasal Verbs","type":"mcq","question":"What does “catch up with the class” mean?","options":["Reach the same progress as the class","Run after the teacher","Leave class early","Change the subject"],"correct":0},{"subject":"Idioms & Phrasal Verbs","type":"mcq","question":"What does “on the same page” mean at work?","options":["Share an understanding","Read identical books only","Have the same name","Work on a printer"],"correct":0},{"subject":"Idioms & Phrasal Verbs","type":"mcq","question":"What does “bring up an issue” mean?","options":["Mention the issue","Resolve it completely","Remove it from a document","Walk upstairs"],"correct":0},{"subject":"Idioms & Phrasal Verbs","type":"mcq","question":"What does “call it a day” mean?","options":["Stop working for now","Make a phone call","Plan an entire week","Start work again"],"correct":0},{"subject":"Idioms & Phrasal Verbs","type":"mcq","question":"What does “make up one's mind” mean?","options":["Decide","Invent a fact","Apply makeup","Forget a plan"],"correct":0},{"subject":"Idioms & Phrasal Verbs","type":"mcq","question":"What does “carry out a survey” mean?","options":["Conduct the survey","Carry paper outside only","Cancel the project","Read somebody else's survey"],"correct":0}],"subjects":["Listening Comprehension","Pronunciation","Grammar & Usage","Reading Comprehension","Vocabulary & Communication","Vocabulary in Context","Writing & Editing","Functional English","Discourse & Cohesion","Idioms & Phrasal Verbs"]},"expert":{"items":[{"subject":"Listening Comprehension","type":"listen","audio":"Good morning. How are you today?","answer":"Good morning. How are you today?"},{"subject":"Listening Comprehension","type":"listen","audio":"I am studying English because I want to improve my communication skills.","answer":"I am studying English because I want to improve my communication skills."},{"subject":"Listening Comprehension","type":"listen","audio":"The meeting starts at nine thirty in the morning.","answer":"The meeting starts at nine thirty in the morning."},{"subject":"Listening Comprehension","type":"listen","audio":"Please send the report before Friday afternoon.","answer":"Please send the report before Friday afternoon."},{"subject":"Listening Comprehension","type":"listen","audio":"Our customer needs a clear explanation of the new service.","answer":"Our customer needs a clear explanation of the new service."},{"subject":"Listening Comprehension","type":"listen","audio":"I would like to make a reservation for two people tonight.","answer":"I would like to make a reservation for two people tonight."},{"subject":"Listening Comprehension","type":"listen","audio":"The teacher explained the lesson clearly and patiently.","answer":"The teacher explained the lesson clearly and patiently."},{"subject":"Listening Comprehension","type":"listen","audio":"Could you please repeat the last question more slowly?","answer":"Could you please repeat the last question more slowly?"},{"subject":"Listening Comprehension","type":"listen","audio":"Learning a language requires regular practice and active listening.","answer":"Learning a language requires regular practice and active listening."},{"subject":"Listening Comprehension","type":"listen","audio":"We are looking for a professional solution to this problem.","answer":"We are looking for a professional solution to this problem."},{"subject":"Listening Comprehension","type":"listen","audio":"She has worked in international business for five years.","answer":"She has worked in international business for five years."},{"subject":"Listening Comprehension","type":"listen","audio":"Thank you for your time. I look forward to hearing from you.","answer":"Thank you for your time. I look forward to hearing from you."},{"subject":"Listening Comprehension","type":"listen","audio":"The committee agreed to defer the decision until the independent review had been completed.","answer":"The committee agreed to defer the decision until the independent review had been completed."},{"subject":"Listening Comprehension","type":"listen","audio":"Had the discrepancy been identified earlier, the revised figures might have altered the conclusion.","answer":"Had the discrepancy been identified earlier, the revised figures might have altered the conclusion."},{"subject":"Listening Comprehension","type":"listen","audio":"The agreement remains conditional upon the parties demonstrating compliance with the revised requirements.","answer":"The agreement remains conditional upon the parties demonstrating compliance with the revised requirements."},{"subject":"Pronunciation","type":"pronounce","audio":"chaos","options":["chaos","caios","keios","ckeyos"],"correct":0},{"subject":"Pronunciation","type":"pronounce","audio":"The desert is dry and hot.","options":["desert","dessert","dassert","dezert"],"correct":0},{"subject":"Pronunciation","type":"pronounce","audio":"development","options":["development","developement","developmant","develppment"],"correct":0},{"subject":"Pronunciation","type":"pronounce","audio":"communication","options":["communication","comunication","communnication","communicacion"],"correct":0},{"subject":"Pronunciation","type":"pronounce","audio":"professional","options":["professional","proffesional","profesional","professionel"],"correct":0},{"subject":"Pronunciation","type":"pronounce","audio":"international","options":["international","internacional","internationel","internattional"],"correct":0},{"subject":"Pronunciation","type":"pronounce","audio":"environment","options":["environment","enviroment","environement","envirronment"],"correct":0},{"subject":"Pronunciation","type":"pronounce","audio":"responsibility","options":["responsibility","responsability","responsibilty","responsibillity"],"correct":0},{"subject":"Pronunciation","type":"pronounce","audio":"achievement","options":["achievement","acheivement","achievment","acheevement"],"correct":0},{"subject":"Pronunciation","type":"pronounce","audio":"education","options":["education","educacion","edducation","educasion"],"correct":0},{"subject":"Pronunciation","type":"pronounce","audio":"technology","options":["technology","tecnology","technolgy","tecknology"],"correct":0},{"subject":"Pronunciation","type":"pronounce","audio":"certificate","options":["certificate","certificat","certifecate","certifficate"],"correct":0},{"subject":"Pronunciation","type":"pronounce","audio":"precedent","options":["precedent","president","precedant","presedent"],"correct":0},{"subject":"Pronunciation","type":"pronounce","audio":"The data fall into discrete categories.","options":["discrete","discreet","discreat","discreete"],"correct":0},{"subject":"Pronunciation","type":"pronounce","audio":"conscientious","options":["conscientious","consientious","consciencious","conscientous"],"correct":0},{"subject":"Grammar & Usage","type":"mcq","question":"Choose the correct sentence.","options":["She has worked here for five years.","She have worked here for five years.","She has work here for five years.","She working here for five years."],"correct":0},{"subject":"Grammar & Usage","type":"mcq","question":"Complete: If I ___ more time, I would study another language.","options":["have","had","will have","having"],"correct":1},{"subject":"Grammar & Usage","type":"mcq","question":"Choose the correct form: They ___ the report yesterday.","options":["send","sends","sent","sending"],"correct":2},{"subject":"Grammar & Usage","type":"mcq","question":"Complete: The documents ___ by the manager every Monday.","options":["review","are reviewed","reviewed","is reviewing"],"correct":1},{"subject":"Grammar & Usage","type":"mcq","question":"Choose the correct preposition: We are interested ___ international business.","options":["at","on","in","for"],"correct":2},{"subject":"Grammar & Usage","type":"mcq","question":"Complete: She is ___ experienced than her colleague.","options":["more","most","many","much"],"correct":0},{"subject":"Grammar & Usage","type":"mcq","question":"Choose the correct question.","options":["Where you work?","Where do you work?","Where work you?","Where are work?"],"correct":1},{"subject":"Grammar & Usage","type":"mcq","question":"Complete: I have lived in Madagascar ___ 2022.","options":["for","since","during","from"],"correct":1},{"subject":"Grammar & Usage","type":"mcq","question":"Choose the correct sentence.","options":["He doesn't likes coffee.","He don't like coffee.","He doesn't like coffee.","He not likes coffee."],"correct":2},{"subject":"Grammar & Usage","type":"mcq","question":"Complete: By next year, they ___ the project.","options":["will complete","will have completed","completed","complete"],"correct":1},{"subject":"Grammar & Usage","type":"mcq","question":"Choose the correct article: She is ___ excellent teacher.","options":["a","an","the","no article"],"correct":1},{"subject":"Grammar & Usage","type":"mcq","question":"Complete: Neither the manager nor the assistants ___ available.","options":["is","was","are","be"],"correct":2},{"subject":"Grammar & Usage","type":"mcq","question":"Which completion correctly uses inversion? “Only after the audit ___ the extent of the problem.”","options":["did we understand","we did understand","we understand did","had understood we"],"correct":0},{"subject":"Grammar & Usage","type":"mcq","question":"“Were the evidence inconclusive, the panel ___ its decision.”","options":["would defer","will deferred","would have defer","had defers"],"correct":0},{"subject":"Grammar & Usage","type":"mcq","question":"Which clause correctly uses the mandative subjunctive? “The committee recommends that the policy ___ revised.”","options":["be","is being","was","has"],"correct":0},{"subject":"Vocabulary","type":"mcq","question":"What does “reliable” mean?","options":["Able to be trusted","Very expensive","Difficult to understand","Available only online"],"correct":0},{"subject":"Vocabulary","type":"mcq","question":"What is a “deadline”?","options":["A starting point","A final time for completing something","A business partner","A meeting room"],"correct":1},{"subject":"Vocabulary","type":"mcq","question":"What does “purchase” mean?","options":["Sell","Borrow","Buy","Repair"],"correct":2},{"subject":"Vocabulary","type":"mcq","question":"What is a “benefit” in a professional context?","options":["An advantage or useful result","A problem","A delay","A complaint"],"correct":0},{"subject":"Vocabulary","type":"mcq","question":"What does “accurate” mean?","options":["Fast","Correct and precise","Expensive","Creative"],"correct":1},{"subject":"Vocabulary","type":"mcq","question":"What is “feedback”?","options":["Information about performance or work","A payment method","A contract","A password"],"correct":0},{"subject":"Vocabulary","type":"mcq","question":"What does “maintain” mean?","options":["To keep something in good condition","To cancel something","To replace someone","To reduce a price"],"correct":0},{"subject":"Vocabulary","type":"mcq","question":"What is an “objective”?","options":["A goal or intended result","A customer complaint","A company logo","A financial loss"],"correct":0},{"subject":"Vocabulary","type":"mcq","question":"What does “efficient” mean?","options":["Working well without unnecessary waste","Very complicated","Always expensive","Extremely slow"],"correct":0},{"subject":"Vocabulary","type":"mcq","question":"What is a “proposal”?","options":["A formal suggestion or plan","A receipt","A password","A holiday"],"correct":0},{"subject":"Vocabulary","type":"mcq","question":"What does “negotiate” mean?","options":["Discuss terms to reach an agreement","End a meeting immediately","Copy a document","Avoid communication"],"correct":0},{"subject":"Vocabulary","type":"mcq","question":"What is “competence”?","options":["The ability to perform something successfully","A type of invoice","A travel ticket","A company address"],"correct":0},{"subject":"Vocabulary","type":"mcq","question":"A claim described as “untenable” is one that is ___.","options":["not defensible","unusually persuasive","temporarily hidden","scientifically certain"],"correct":0},{"subject":"Vocabulary","type":"mcq","question":"“Inadvertent disclosure” refers to disclosure that was ___.","options":["unintentional","deliberately deceptive","legally authorized","previously announced"],"correct":0},{"subject":"Vocabulary","type":"mcq","question":"A “salient” feature of an argument is ___.","options":["particularly relevant or noticeable","contradictory by definition","irrelevant to the analysis","impossible to explain"],"correct":0},{"subject":"Professional English","type":"mcq","question":"A client says, “Could you send me the quotation?” What is the most appropriate reply?","options":["Certainly. I will send it shortly.","No, I cannot.","What quotation?","You should wait."],"correct":0},{"subject":"Professional English","type":"mcq","question":"Which opening is most appropriate for a professional email?","options":["Hey!!!","Dear Ms. Smith,","Yo Smith,","Listen,"],"correct":1},{"subject":"Professional English","type":"mcq","question":"A customer is upset. What should you do first?","options":["Listen carefully and acknowledge the concern","Interrupt the customer","End the conversation","Blame another employee"],"correct":0},{"subject":"Professional English","type":"mcq","question":"Which phrase is suitable for scheduling a meeting?","options":["Could we arrange a meeting for Tuesday?","You meet me Tuesday.","Meeting Tuesday, okay?","Come Tuesday."],"correct":0},{"subject":"Professional English","type":"mcq","question":"Which phrase politely asks for clarification?","options":["Could you please clarify that point?","Explain now.","What are you saying?","Repeat it!"],"correct":0},{"subject":"Professional English","type":"mcq","question":"Which closing is appropriate in a formal business email?","options":["Best regards,","Bye bye,","See ya,","Later,"],"correct":0},{"subject":"Professional English","type":"mcq","question":"A colleague asks for your opinion. Which response is professional?","options":["In my view, this option could be effective.","I don't care.","Whatever.","That's stupid."],"correct":0},{"subject":"Professional English","type":"mcq","question":"Which phrase is appropriate when you need more time?","options":["Could I have until Friday to complete it?","I won't do it.","Wait forever.","Not my problem."],"correct":0},{"subject":"Professional English","type":"mcq","question":"What should a professional presentation usually have?","options":["A clear structure and relevant information","Only jokes","No preparation","Unrelated information"],"correct":0},{"subject":"Professional English","type":"mcq","question":"Which phrase is best for confirming an appointment?","options":["I am writing to confirm our appointment.","You come tomorrow.","We meet, okay?","Don't forget."],"correct":0},{"subject":"Professional English","type":"mcq","question":"A customer asks a question you cannot answer immediately. What is appropriate?","options":["Let me check that information for you.","I don't know, goodbye.","Ask someone else.","That's impossible."],"correct":0},{"subject":"Professional English","type":"mcq","question":"Which phrase politely disagrees with a colleague?","options":["I understand your point, but I see it differently.","You are completely wrong.","No way.","That's nonsense."],"correct":0},{"subject":"Professional English","type":"mcq","question":"Which response appropriately qualifies an unverified conclusion in a briefing?","options":["The available evidence suggests this trend, although further verification is required.","This trend is certainly permanent, even without evidence.","There is no need to verify the evidence.","We should announce the conclusion before reviewing it."],"correct":0},{"subject":"Professional English","type":"mcq","question":"A supplier misses a deadline. Which wording preserves accountability and a constructive tone?","options":["Please provide the reasons for the delay and a revised delivery schedule.","Your team obviously does not care.","Forget the deadline and continue as before.","You are unacceptable and no further information is needed."],"correct":0},{"subject":"Professional English","type":"mcq","question":"Which sentence best separates a decision from a recommendation in meeting minutes?","options":["The committee endorsed Option A; the working group recommended a separate review of Option B.","Everyone kind of liked both options.","The recommendation was the same as everything discussed.","Option A was mentioned, and someone said something about B."],"correct":0},{"subject":"Advanced Reading & Inference","type":"mcq","question":"Read: “Although enrolment increased, the report refrains from attributing the change to the campaign.” What is the author's position?","options":["An increase is established; causation is not.","The campaign failed conclusively.","Enrolment did not change.","The campaign was proved effective."],"correct":0},{"subject":"Advanced Reading & Inference","type":"mcq","question":"Read: “The figures exclude seasonal employees, who comprise a substantial share of the workforce.” What limits interpretation?","options":["The sample does not represent the full workforce.","The figures are necessarily fabricated.","Seasonal employees are the only employees measured.","The figures cover all employees equally."],"correct":0},{"subject":"Advanced Reading & Inference","type":"mcq","question":"Read: “The reform was welcomed in principle, yet its implementation drew criticism.” What distinction is made?","options":["Support for the aim versus criticism of execution","Criticism of both the aim and execution","Complete rejection of the reform","Acceptance of implementation only"],"correct":0},{"subject":"Advanced Reading & Inference","type":"mcq","question":"Read: “The findings hold only under the assumptions adopted in the model.” Which conclusion is warranted?","options":["The findings may not generalize beyond those assumptions.","The model proves a universal law.","The assumptions are irrelevant.","All alternative models must yield identical results."],"correct":0},{"subject":"Advanced Reading & Inference","type":"mcq","question":"Read: “Few respondents opposed the proposal outright, although many requested safeguards.” What does this suggest?","options":["Conditional support may be common.","The proposal was unanimously rejected.","Respondents wanted implementation without conditions.","No respondents had reservations."],"correct":0},{"subject":"Advanced Reading & Inference","type":"mcq","question":"Read: “The agreement was signed, but not ratified.” Which fact is established?","options":["Signing occurred; formal ratification remains incomplete.","The agreement is necessarily legally enforceable everywhere.","The parties refused to sign.","All required steps were completed."],"correct":0},{"subject":"Advanced Reading & Inference","type":"mcq","question":"Read: “The author concedes that the measure is costly before arguing that its benefits outweigh the expense.” What rhetorical move is used?","options":["Acknowledging an objection before rebutting it","Changing the subject entirely","Presenting costs as the only relevant factor","Rejecting the existence of costs"],"correct":0},{"subject":"Advanced Reading & Inference","type":"mcq","question":"Read: “The budget increase merely restored previous spending levels after inflation.” What is implied?","options":["Real spending may not have increased.","The increase doubled purchasing power.","Inflation was absent.","All budget lines were eliminated."],"correct":0},{"subject":"Advanced Reading & Inference","type":"mcq","question":"Read: “The pilot's success is encouraging, but its small scale precludes confident predictions about national rollout.” What is the key caution?","options":["Scaling may produce different results.","The pilot failed.","National rollout has already occurred.","No evidence exists from the pilot."],"correct":0},{"subject":"Advanced Reading & Inference","type":"mcq","question":"Read: “The survey measures stated intentions rather than observed behavior.” What is the methodological distinction?","options":["Self-reported plans are not equivalent to actual actions.","Intentions are always false.","Observed behavior was the main measure.","The study did not ask respondents questions."],"correct":0},{"subject":"Advanced Reading & Inference","type":"mcq","question":"Read: “The explanation is parsimonious, though several anomalies remain.” What does this convey?","options":["The explanation is economical but incomplete.","The explanation is intentionally obscure.","The anomalies have been resolved.","The explanation relies on unnecessary complexity."],"correct":0},{"subject":"Advanced Reading & Inference","type":"mcq","question":"Read: “While the conclusion is plausible, the cited study was not designed to test that hypothesis.” What is the weakness?","options":["The supporting evidence cannot directly establish the claim.","The conclusion is definitely false.","The study measured the claim perfectly.","The cited study does not exist."],"correct":0},{"subject":"Advanced Reading & Inference","type":"mcq","question":"Read: “The restriction applies to commercial use, not to private study.” What is excluded from the restriction?","options":["Private study","All business use","Advertising activities","Commercial distribution"],"correct":0},{"subject":"Advanced Reading & Inference","type":"mcq","question":"Read: “The discrepancy may reflect a change in reporting procedures rather than underlying performance.” What alternative explanation is offered?","options":["Measurement practice may have changed.","Performance certainly improved.","The results are entirely random.","Reporting stayed identical."],"correct":0},{"subject":"Advanced Reading & Inference","type":"mcq","question":"Read: “The recommendation is intentionally provisional pending consultation.” What should a reader infer?","options":["It may change after consultation.","It is immutable.","Consultation has already concluded.","It has been rejected."],"correct":0},{"subject":"Academic Writing & Editing","type":"mcq","question":"Which sentence appropriately hedges a claim based on preliminary data?","options":["The preliminary data suggest an association that warrants further investigation.","The data prove causation under all conditions.","Further research is pointless.","The association is unquestionably universal."],"correct":0},{"subject":"Academic Writing & Editing","type":"mcq","question":"Which revision corrects the dangling modifier “Having reviewed the data, the conclusion was revised”?","options":["Having reviewed the data, the researchers revised their conclusion.","Having reviewed the data, the conclusion revised the researchers.","The conclusion, having reviewed the data, was revised.","Having reviewing the data, they revised it."],"correct":0},{"subject":"Academic Writing & Editing","type":"mcq","question":"Which sentence uses parallel structure in a research objective?","options":["The study aims to identify barriers, assess their effects and propose solutions.","The study aims identifying barriers, to assess effects and proposes solutions.","The study aims barriers, assessment and to proposing.","The study aims to identify, assessing and proposal."],"correct":0},{"subject":"Academic Writing & Editing","type":"mcq","question":"Which sentence accurately distinguishes correlation from causation?","options":["Higher participation was associated with better outcomes, but causation was not established.","Participation caused better outcomes because they were correlated.","The association eliminates all confounding factors.","Correlation cannot occur without causation."],"correct":0},{"subject":"Academic Writing & Editing","type":"mcq","question":"Which expression introduces a limitation in an academic discussion?","options":["A limitation of the present analysis is that…","Everyone knows that…","This obviously proves everything…","No alternative interpretation is possible…"],"correct":0},{"subject":"Academic Writing & Editing","type":"mcq","question":"Which revision is most concise without losing meaning?","options":["Participants completed the questionnaire anonymously.","Participants were asked by the researchers to complete the anonymous questionnaire without giving their names anonymously.","Participants completed the questionnaire, which was a questionnaire.","As a result of completion, participants did the questionnaire."],"correct":0},{"subject":"Academic Writing & Editing","type":"mcq","question":"Which sentence integrates evidence rather than asserting an unsupported opinion?","options":["The observed decline coincided with the change in policy, as indicated by the monthly records.","The policy was clearly excellent because I say so.","The result must be true because it feels right.","No records are relevant to the policy."],"correct":0},{"subject":"Academic Writing & Editing","type":"mcq","question":"Which sentence uses “respectively” correctly?","options":["Groups A and B scored 72 and 85, respectively.","Groups A and B scored a respectful result.","Groups A respectively and B scored unexpectedly.","Respectively, 72 groups scored B."],"correct":0},{"subject":"Academic Writing & Editing","type":"mcq","question":"Which phrase introduces a contrast between findings?","options":["In contrast to the earlier findings, …","In order to recruit participants, …","For example, as follows, …","As a preliminary definition, …"],"correct":0},{"subject":"Academic Writing & Editing","type":"mcq","question":"Which sentence maintains a consistent formal register?","options":["The results indicate that the proposed explanation merits further scrutiny.","The results were super weird, so we checked them out.","This theory is kinda awesome or whatever.","The hypothesis was a total vibe."],"correct":0},{"subject":"Academic Writing & Editing","type":"mcq","question":"Which sentence places the limiting modifier clearly?","options":["Only participants who completed both surveys were included.","Participants who only completed surveys both were included.","Both only participants were included completed surveys.","Participants completed only were included both surveys."],"correct":0},{"subject":"Academic Writing & Editing","type":"mcq","question":"Which revision replaces a vague pronoun with a precise referent?","options":["The change in sampling procedures may explain the discrepancy.","This may explain that thing.","It might be because of that.","This and that are involved."],"correct":0},{"subject":"Academic Writing & Editing","type":"mcq","question":"Which sentence correctly punctuates a nonrestrictive clause?","options":["The pilot study, which enrolled 40 volunteers, preceded the trial.","The pilot study which, enrolled 40 volunteers preceded the trial.","The pilot study, which enrolled 40 volunteers preceded, the trial.","The pilot study which enrolled, 40 volunteers, preceded the trial."],"correct":0},{"subject":"Academic Writing & Editing","type":"mcq","question":"Which version reports a result without overstatement?","options":["The difference was statistically significant within the sample studied.","The difference proves the hypothesis in every population.","Statistical significance guarantees practical importance.","The result establishes all related causal mechanisms."],"correct":0},{"subject":"Academic Writing & Editing","type":"mcq","question":"Which sentence contains a clear thesis rather than a broad topic announcement?","options":["This analysis argues that simplified procedures improve access when oversight remains effective.","This essay is about procedures.","Procedures are interesting to many people.","There are different things about procedures."],"correct":0},{"subject":"Discourse & Pragmatics","type":"mcq","question":"A colleague says, “It's rather cold in here,” while looking at an open window. What is the likely indirect request?","options":["Close the window.","Measure the temperature precisely.","Discuss climate history.","Open every window."],"correct":0},{"subject":"Discourse & Pragmatics","type":"mcq","question":"What is presupposed by “The director stopped attending the weekly meetings”?","options":["The director previously attended them.","The director never attended them.","The meetings have been cancelled.","The director has resigned."],"correct":0},{"subject":"Discourse & Pragmatics","type":"mcq","question":"Which reply flouts the expectation of quantity when asked whether all five documents are ready?","options":["Some of them are ready, without clarifying the rest.","Three are ready and two are being revised.","All five are ready.","None are ready."],"correct":0},{"subject":"Discourse & Pragmatics","type":"mcq","question":"What does “Even Maria passed the test” typically imply?","options":["Maria was considered less likely to pass.","Maria was the only person who failed.","No one was expected to take the test.","Maria took a different exam."],"correct":0},{"subject":"Discourse & Pragmatics","type":"mcq","question":"A speaker says “That's one interpretation” in response to a contentious claim. What is a plausible pragmatic function?","options":["Politely signaling that other interpretations are possible","Expressing full agreement unequivocally","Giving a numerical definition","Announcing a final decision"],"correct":0},{"subject":"Discourse & Pragmatics","type":"mcq","question":"Which expression explicitly signals a concession?","options":["Admittedly, the procedure is expensive.","Consequently, the procedure succeeds.","For example, the procedure includes checks.","In addition, the procedure is documented."],"correct":0},{"subject":"Discourse & Pragmatics","type":"mcq","question":"In “The report is brief but informative,” what expectation is challenged by “but”?","options":["A brief report might be expected to contain little information.","An informative report must be inaccurate.","The report cannot be both brief and informative.","All reports must be long."],"correct":0},{"subject":"Discourse & Pragmatics","type":"mcq","question":"What does “You might want to reconsider that assumption” most often function as in professional dialogue?","options":["A softened suggestion","A compulsory legal order","An irrelevant compliment","A statement of proven fact"],"correct":0},{"subject":"Discourse & Pragmatics","type":"mcq","question":"Which expression marks a reformulation rather than a new argument?","options":["In other words","On the contrary","Nevertheless","As a result"],"correct":0},{"subject":"Discourse & Pragmatics","type":"mcq","question":"When a speaker says “Frankly, the evidence is weak,” what does “frankly” signal?","options":["Directness or candor about the following assessment","A quotation from another source","An uncertain time reference","A promise to provide evidence later"],"correct":0},{"subject":"Discourse & Pragmatics","type":"mcq","question":"Which sentence contains a presupposition trigger?","options":["She realized that the deadline had changed.","Perhaps the deadline will change.","If the deadline changes, notify us.","The deadline might not change."],"correct":0},{"subject":"Discourse & Pragmatics","type":"mcq","question":"In “The proposal was rejected. This decision surprised the applicants,” what does “this decision” do?","options":["Refers back to the rejection described earlier.","Introduces an unrelated proposal.","Predicts a future rejection.","Identifies the applicants' decision."],"correct":0},{"subject":"Discourse & Pragmatics","type":"mcq","question":"Which response best repairs a misunderstanding in conversation?","options":["Let me clarify: I meant the revised schedule, not the original one.","You are clearly incapable of listening.","No clarification will be provided.","The schedule is no longer a word."],"correct":0},{"subject":"Discourse & Pragmatics","type":"mcq","question":"What function does “with respect” serve before disagreement?","options":["Mitigates the disagreement by acknowledging the other speaker.","Proves the disagreement is false.","Signals an unrelated topic.","Abandons the speaker's position."],"correct":0},{"subject":"Discourse & Pragmatics","type":"mcq","question":"Which statement exemplifies an implicature rather than a literal assertion of lateness?","options":["The meeting began at 9:00, and he arrived at 9:30.","He was thirty minutes late.","He arrived after the scheduled start.","He did not arrive on time."],"correct":0},{"subject":"Register & Style","type":"mcq","question":"Which sentence is most appropriate in a formal complaint?","options":["I would appreciate a review of the charges outlined in the attached invoice.","Hey, your bill is totally messed up.","Fix it now, dude.","Your invoice is ridiculous and that's that."],"correct":0},{"subject":"Register & Style","type":"mcq","question":"Which phrase is suitable in a neutral incident report?","options":["The equipment ceased functioning at approximately 14:00.","The machine threw a tantrum at lunchtime.","Our horrible equipment died because it hates us.","Something crazy happened to the machine."],"correct":0},{"subject":"Register & Style","type":"mcq","question":"Which wording is appropriately diplomatic in a peer review?","options":["The analysis would benefit from a clearer explanation of the sampling criteria.","The writer obviously understands nothing.","This is trash and should be deleted.","The author should never write another report."],"correct":0},{"subject":"Register & Style","type":"mcq","question":"Which phrase is best for a concise internal operational update?","options":["Delivery is delayed until Thursday; the team has been notified.","Greetings, I wish to convey my emotional account of the delay.","Stuff happened, maybe next time.","We hereby vaguely suggest that something changed."],"correct":0},{"subject":"Register & Style","type":"mcq","question":"Which revision avoids unnecessarily gendered language?","options":["Each applicant should submit their portfolio.","Every applicant must submit his portfolio.","Only gentlemen submit portfolios.","The chairman's wife must submit it."],"correct":0},{"subject":"Register & Style","type":"mcq","question":"Which phrase is most appropriate for a public advisory?","options":["Please avoid the affected route until further notice.","Don't even think about going there, people.","You guys better disappear.","The route is a disaster forever."],"correct":0},{"subject":"Register & Style","type":"mcq","question":"Which sentence uses a more precise alternative to “a lot of”?","options":["The survey received 428 valid responses.","The survey had tons of stuff.","Many things were there somehow.","People responded really, really much."],"correct":0},{"subject":"Register & Style","type":"mcq","question":"Which sentence best conveys measured urgency?","options":["Please respond by noon so that we can meet the filing deadline.","Respond immediately or everything is ruined.","Whatever happens is fine whenever.","Reply sometime in the next year."],"correct":0},{"subject":"Register & Style","type":"mcq","question":"Which phrase is natural in a friendly informal email rather than a legal notice?","options":["Thanks for the heads-up!","Pursuant to the applicable provisions","Notice is hereby served","The parties shall be bound"],"correct":0},{"subject":"Register & Style","type":"mcq","question":"Which wording avoids emotive language in a factual report?","options":["Three respondents reported dissatisfaction with the service.","Everyone was furious with the terrible service.","The service was an absolute disgrace.","The service deserves universal hatred."],"correct":0},{"subject":"Register & Style","type":"mcq","question":"Which expression appropriately conveys confidentiality?","options":["Please restrict circulation of this draft to the review team.","Send it to anyone who asks.","Post the entire document publicly.","The draft can be distributed without limitation."],"correct":0},{"subject":"Register & Style","type":"mcq","question":"Which sentence best suits a professional apology?","options":["We apologize for the inconvenience and are taking steps to resolve the issue.","Oops, not our fault.","Your problem is silly.","We definitely won't respond."],"correct":0},{"subject":"Register & Style","type":"mcq","question":"Which phrase replaces jargon with plain language in instructions?","options":["Send the form by email.","Facilitate transmission via an electronic messaging interface.","Operationalize the form's electronic conveyance.","Initiate an integrated correspondence trajectory."],"correct":0},{"subject":"Register & Style","type":"mcq","question":"Which is the most suitable transition in a formal comparative report?","options":["By comparison, the second approach requires fewer resources.","Anyway, the other one's nicer.","So yeah, the next thing is cheaper.","You get the picture."],"correct":0},{"subject":"Register & Style","type":"mcq","question":"Which sentence uses an appropriately cautious tone in an internal forecast?","options":["Current projections indicate a possible shortfall if demand remains unchanged.","A shortfall is guaranteed regardless of what happens.","Demand will always remain unchanged.","Every forecast is meaningless."],"correct":0},{"subject":"Critical Language Analysis","type":"mcq","question":"Which inference is invalid? “All certified applicants completed training. Noor completed training.”","options":["Noor must be certified.","All certified applicants completed training.","Training completion is necessary for certification under the premise.","Noor may or may not be certified."],"correct":0},{"subject":"Critical Language Analysis","type":"mcq","question":"Which sentence contains an ambiguous attachment?","options":["I saw the consultant with the binoculars.","I used binoculars to see the consultant.","The consultant carried binoculars when I saw her.","The consultant was standing near the gate."],"correct":0},{"subject":"Critical Language Analysis","type":"mcq","question":"In “The board rejected the proposal because it was incomplete,” what is the most natural antecedent of “it”?","options":["The proposal","The board's membership","The rejection itself","The audience"],"correct":0},{"subject":"Critical Language Analysis","type":"mcq","question":"Which claim uses a universal quantifier?","options":["Every respondent completed the form.","Some respondents completed the form.","Most respondents completed the form.","At least one respondent completed the form."],"correct":0},{"subject":"Critical Language Analysis","type":"mcq","question":"Which sentence distinguishes an explicit claim from an inference?","options":["The report states that sales fell; it does not establish why.","The report states the cause because sales fell.","Sales fell, therefore their cause is known.","The report proves every related interpretation."],"correct":0},{"subject":"Critical Language Analysis","type":"mcq","question":"Which pair illustrates a difference in aspect?","options":["She was writing / She had written","She writes / They write","She wrote / He wrote","She will write / He will write"],"correct":0},{"subject":"Critical Language Analysis","type":"mcq","question":"What ambiguity occurs in “Visiting relatives can be exhausting”?","options":["“Visiting” can describe an activity or the relatives.","The word “relatives” has no meaning.","“Exhausting” refers to a vehicle only.","The sentence has no grammatical subject."],"correct":0},{"subject":"Critical Language Analysis","type":"mcq","question":"Which sentence uses a restrictive relative clause?","options":["Applicants who miss the deadline will not be considered.","The applicants, who arrived early, waited outside.","Our director, who joined last year, spoke.","Paris, which is in France, is a city."],"correct":0},{"subject":"Critical Language Analysis","type":"mcq","question":"Which change most clearly removes the double negative from “We cannot exclude the possibility that it is not effective”?","options":["It may be ineffective.","It is definitely effective.","We exclude every possibility.","It is impossible that it is ineffective."],"correct":0},{"subject":"Critical Language Analysis","type":"mcq","question":"Which statement best captures the scope of “Not all participants agreed”?","options":["At least one participant did not agree.","No participant agreed.","All participants disagreed.","Every participant agreed."],"correct":0},{"subject":"Critical Language Analysis","type":"mcq","question":"Which phrase signals an explicitly hypothetical condition?","options":["Supposing that the funding were withdrawn","Funding has been withdrawn","Funding was withdrawn yesterday","Funding will certainly be withdrawn"],"correct":0},{"subject":"Critical Language Analysis","type":"mcq","question":"What relationship exists between “The article was translated” and “Someone translated the article”?","options":["They describe the same event in passive and active constructions.","They describe unrelated events.","The first denies the second.","The second states that no one translated anything."],"correct":0},{"subject":"Critical Language Analysis","type":"mcq","question":"Which sentence contains an implicational conditional rather than an assertion that the condition occurred?","options":["If the permit is approved, work may begin.","The permit was approved yesterday.","Work began after approval.","The permit has definitely been granted."],"correct":0},{"subject":"Critical Language Analysis","type":"mcq","question":"Which argument relies on an unsupported generalization?","options":["One applicant made an error; therefore all applicants are careless.","Several errors were found, so further checking is warranted.","This answer contains an error, so it should be corrected.","The sample is small, so the conclusion is tentative."],"correct":0},{"subject":"Critical Language Analysis","type":"mcq","question":"What is the effect of replacing “must” with “may” in “The reviewer must request clarification”?","options":["It changes an obligation into permission or possibility.","It makes the obligation stronger.","It changes the sentence into the past tense.","It removes the reviewer from the sentence."],"correct":0}],"subjects":["Listening Comprehension","Pronunciation","Grammar & Usage","Vocabulary","Professional English","Advanced Reading & Inference","Academic Writing & Editing","Discourse & Pragmatics","Register & Style","Critical Language Analysis"]}};

// Listening choices use a separate deterministic shuffle so existing question IDs and later subjects do not change.
const LISTENING_DISTRACTORS={
  "Good morning. How are you today?": [
    "Good evening. How are you today?",
    "Good morning. How are you tonight?",
    "Good morning. How were you today?"
  ],
  "I am studying English because I want to improve my communication skills.": [
    "I am teaching English because I want to improve my communication skills.",
    "I am studying English because I want to improve my conversation skills.",
    "I was studying English because I wanted to improve my communication skills."
  ],
  "The meeting starts at nine thirty in the morning.": [
    "The meeting starts at nine thirteen in the morning.",
    "The meeting starts at nine thirty in the evening.",
    "The meeting ends at nine thirty in the morning."
  ],
  "Please send the report before Friday afternoon.": [
    "Please send the report after Friday afternoon.",
    "Please send the report before Thursday afternoon.",
    "Please sign the report before Friday afternoon."
  ],
  "Our customer needs a clear explanation of the new service.": [
    "Our customer needs a clear explanation of the old service.",
    "Our customers need a clear explanation of the new service.",
    "Our customer needs a clear description of the new service."
  ],
  "I would like to make a reservation for two people tonight.": [
    "I would like to make a reservation for three people tonight.",
    "I would like to make a reservation for two people tomorrow.",
    "I would like to cancel a reservation for two people tonight."
  ],
  "The teacher explained the lesson clearly and patiently.": [
    "The teacher explained the lesson clearly and politely.",
    "The teacher explains the lesson clearly and patiently.",
    "The teacher explained the question clearly and patiently."
  ],
  "Could you please repeat the last question more slowly?": [
    "Could you please repeat the next question more slowly?",
    "Could you please read the last question more slowly?",
    "Could you please repeat the last question more clearly?"
  ],
  "Learning a language requires regular practice and active listening.": [
    "Learning a language requires regular practice and active speaking.",
    "Learning a language requires careful practice and active listening.",
    "Teaching a language requires regular practice and active listening."
  ],
  "We are looking for a professional solution to this problem.": [
    "We are looking for a practical solution to this problem.",
    "We were looking for a professional solution to this problem.",
    "We are looking for a professional solution to that problem."
  ],
  "She has worked in international business for five years.": [
    "She has worked in international business for nine years.",
    "She had worked in international business for five years.",
    "She has worked in international banking for five years."
  ],
  "Thank you for your time. I look forward to hearing from you.": [
    "Thank you for your time. I look forward to seeing you.",
    "Thank you for your help. I look forward to hearing from you.",
    "Thank you for your time. We look forward to hearing from you."
  ],
  "The registration desk will remain open until half past six.": [
    "The registration desk will remain open until half past seven.",
    "The registration desk will reopen at half past six.",
    "The registration desk will remain closed until half past six."
  ],
  "Please check the revised timetable before booking your journey.": [
    "Please check the revised timetable after booking your journey.",
    "Please check the previous timetable before booking your journey.",
    "Please check the revised timetable before planning your journey."
  ],
  "Although the appointment was postponed, the documents are ready for collection.": [
    "Although the appointment was postponed, the documents are ready for inspection.",
    "Although the appointment was confirmed, the documents are ready for collection.",
    "Although the appointment was postponed, the documents were ready for collection."
  ],
  "The committee agreed to defer the decision until the independent review had been completed.": [
    "The committee agreed to refer the decision until the independent review had been completed.",
    "The committee agreed to defer the decision until the internal review had been completed.",
    "The committee agreed to defer the decision until the independent review had been submitted."
  ],
  "Had the discrepancy been identified earlier, the revised figures might have altered the conclusion.": [
    "Had the discrepancy been identified earlier, the revised figures might have confirmed the conclusion.",
    "Had the discrepancy been identified later, the revised figures might have altered the conclusion.",
    "Had the discrepancy been identified earlier, the original figures might have altered the conclusion."
  ],
  "The agreement remains conditional upon the parties demonstrating compliance with the revised requirements.": [
    "The agreement remains conditional upon the parties demonstrating compliance with the original requirements.",
    "The agreement remains conditional upon the partners demonstrating compliance with the revised requirements.",
    "The agreement remains conditional upon the parties demonstrating commitment to the revised requirements."
  ]
};
export function flatSubjectNames(kind){return SPECIAL[kind]?.subjects||teachingInfo(kind)?.subjects||[];}

// A mixed item evaluates two independent source cases. All four choices carry both
// complete responses, so length and formatting do not reveal the answer.
function getiMixedQuestion(row,partner,rnd,mode){
 const wordCount=t=>String(t).trim().split(/\s+/).filter(Boolean).length;
 function pair(q){
  const options=q.slice(1,5).map(x=>String(x||"").trim()),key=Number(q[5]);
  if(!Number.isInteger(key)||key<0||key>3||new Set(options).size!==4||options.some(x=>!x))return null;
  const correct=options[key],wrong=options.filter((x,i)=>i!==key).map(x=>({x,delta:Math.abs(wordCount(x)-wordCount(correct)),tie:rnd()})).sort((a,b)=>a.delta-b.delta||a.tie-b.tie)[0].x;
  return [correct,wrong];
 }
 const a=pair(row),b=pair(partner);
 if(!a||!b||JSON.stringify(row.slice(0,5))===JSON.stringify(partner.slice(0,5)))return row;
 const criteria=[
  {instruction:"Select ONE combination in which BOTH proposed responses meet their respective questions.",count:1,match:(x,y)=>x===0&&y===0},
  {instruction:"Select EXACTLY TWO combinations in which precisely ONE proposed response meets its question and the other is incorrect.",count:2,match:(x,y)=>x!==y},
  {instruction:"Select ONE combination in which NEITHER proposed response meets its respective question.",count:1,match:(x,y)=>x===1&&y===1},
  {instruction:"Select EXACTLY THREE combinations containing AT LEAST ONE incorrect proposed response.",count:3,match:(x,y)=>x===1||y===1},
  {instruction:"Select ONE combination that answers BOTH cases correctly; a response that is correct in only one case is insufficient.",count:1,match:(x,y)=>x===0&&y===0}
 ];
 const rule=criteria[((mode%criteria.length)+criteria.length)%criteria.length],choices=[];
 // Select equivalent, natural case-reference phrasing to keep the four option
 // lengths close even when one original response is only a word or a short phrase.
 const refs=["Case # — ","For Case #, choose ","In Case #, the response is ","For Case #, the proposed answer is ","For the question in Case #, the proposed answer is ","In answering the question presented in Case #, the candidate would select ","For the question posed in Case #, the response selected by the candidate is ","As the proposed response to the particular question presented in Case #, the candidate would select "];
 const rawLengths=[...a.flatMap(x=>b.map(y=>wordCount(x)+wordCount(y)))],target=Math.max(20,Math.max(...rawLengths)+12);
 const forms=refs.flatMap(p=>refs.map(q=>({p,q,words:wordCount(p)+wordCount(q)})));
 for(let x=0;x<2;x++)for(let y=0;y<2;y++){
  const needed=target-wordCount(a[x])-wordCount(b[y]);
  let best=forms[0];
  for(const form of forms)if(Math.abs(form.words-needed)<Math.abs(best.words-needed))best=form;
  choices.push({text:best.p.replace("#","I")+"“"+a[x]+"”; "+best.q.replace("#","II")+"“"+b[y]+"”.",correct:rule.match(x,y)});
 }
 for(let i=choices.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[choices[i],choices[j]]=[choices[j],choices[i]];}
 const keys=choices.flatMap((c,i)=>c.correct?[i]:[]);
 if(keys.length!==rule.count||new Set(choices.map(c=>c.text)).size!==4)throw Error("Invalid mixed assessment item");
 return ["CASE I — "+row[0]+"\n\nCASE II — "+partner[0]+"\n\n"+rule.instruction,...choices.map(c=>c.text),rule.count===1?keys[0]:keys];
}
function getiMixedRows(rows,rnd){
 if(rows.length<2)return rows;
 const offset=1+Math.floor(rnd()*(rows.length-1)),modeShift=Math.floor(rnd()*5);
 return rows.map((row,i)=>{let j=(i+offset)%rows.length;for(let n=0;n<rows.length-1&&JSON.stringify(row.slice(0,5))===JSON.stringify(rows[j].slice(0,5));n++)j=(j+1)%rows.length;return getiMixedQuestion(row,rows[j],rnd,i+modeShift);});
}
function getiMixedValid(key,value){
 if(Array.isArray(key))return Array.isArray(value)&&value.length===key.length&&new Set(value).size===value.length&&value.every(x=>Number.isInteger(x)&&x>=0&&x<4);
 return Number.isInteger(value)&&value>=0&&value<4;
}
function getiMixedCorrect(key,value){
 return getiMixedValid(key,value)&&(Array.isArray(key)?key.every(x=>value.includes(x)):value===key);
}

export function flatQuestions(kind,candidate,format="v1"){
 const rnd=geti30SeededRandom(geti30HashString(candidate+"|"+kind+"|flat-v1"));
 const special=SPECIAL[kind],info=teachingInfo(kind);
 if(!special&&!info)throw Error("Unknown flat exam");
 const names=special?special.subjects:info.subjects;
 const count=special?15:30;
 return names.map((subject,s)=>{
  const items=special?special.items.filter(q=>q.subject===subject).map(q=>({...q,options:q.options?.slice()})):Array.from({length:30},(_,i)=>{
   const item=geti30MakeQuestion(subject,i,rnd,Number(info.hours)>=300?"C2":"C1");
   return {type:"mcq",subject,question:item[0],options:item.slice(1,5),correct:item[5]};
  });
  if(items.length!==count)throw Error("Invalid flat question bank");
  const questions=geti30Shuffle(items,rnd).map((q,i)=>{
   if(q.type==="listen"){
    const distractors=LISTENING_DISTRACTORS[q.answer];
    if(!Array.isArray(distractors)||new Set([q.answer,...distractors]).size!==4)throw Error("Missing listening choices");
    const listenRnd=geti30SeededRandom(geti30HashString(candidate+"|"+kind+"|listen-choices-v1|"+s+"|"+i));
    q.options=geti30Shuffle([q.answer,...distractors],listenRnd);q.correct=q.options.indexOf(q.answer);
    q.question="Listen and choose the sentence you hear.";
   }else if(q.options){const choices=geti30Shuffle(q.options.map((value,j)=>({value,correct:j===q.correct})),rnd);q.options=choices.map(x=>x.value);q.correct=choices.findIndex(x=>x.correct);}
   return {...q,id:"s"+s+"q"+i};
  });
  if(format==="mixed-v2"){
   // Audio items need exact words/sentences and retain their original presentation.
   const written=questions.filter(q=>q.type==="mcq"&&Array.isArray(q.options)&&q.options.length===4&&Number.isInteger(q.correct));
   const rows=written.map(q=>[q.question,...q.options,q.correct]);
   const r=geti30SeededRandom(geti30HashString(candidate+"|"+kind+"|mixed-v2|"+s));
   const mixed=getiMixedRows(rows,r);
   written.forEach((q,i)=>{const item=mixed[i];q.question=item[0];q.options=item.slice(1,5);q.correct=item[5];if(Array.isArray(q.correct)){q.type="multi";q.select_count=q.correct.length;}});
  }
  return {subject,questions};
 });
}
export function publicFlatQuestions(group){
 return group.questions.map(({id,type,question,audio,options,select_count})=>({id,type,question,audio,options,...(type==="multi"?{select_count}: {})}));
}
export function validFlatAnswer(q,answer){
 if(q.type==="listen"&&typeof answer==="string")return !!answer.trim()&&answer.length<=500;
 return getiMixedValid(q.correct,answer);
}
function correct(q,answer){
 if(answer===null||answer===undefined)return false;
 if(q.type==="listen"){
  if(Number.isInteger(answer))return answer===q.correct;
  // The previous dictation format remains accepted for older open browser tabs.
  const norm=s=>String(s||"").toLowerCase().replace(/[’‘]/g,"'").replace(/[^a-z0-9']+/g," ").replace(/\s+/g," ").trim();
  const a=norm(answer),b=norm(q.answer);if(!a||!b)return false;
  if(a===b)return true;
  const x=a.split(" "),y=b.split(" "),words=new Set(y);
  return x.filter(w=>words.has(w)).length/Math.max(x.length,y.length)>=.92;
 }
 return getiMixedCorrect(q.correct,answer);
}
export function scoreFlatSubject(group,answers){
 const score=group.questions.filter(q=>correct(q,answers[q.id])).length,total=group.questions.length,percentage=Math.round(score/total*100);
 return {subject:group.subject,score,total,totalQuestions:total,percentage,grade:percentage>=90?"A":percentage>=80?"B":percentage>=70?"C":"F"};
}
