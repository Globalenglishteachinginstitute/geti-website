// GETI teaching examination configuration. No answer keys are shipped to browsers.
export const TEACHING_PROGRAMS={
  "tefl": {
    "title": "TEFL",
    "subjects": [
      "TEFL Foundations & Principles",
      "English Grammar",
      "Teaching Methodologies",
      "Lesson Planning",
      "Classroom Management",
      "Teaching Listening",
      "Teaching Speaking",
      "Teaching Reading",
      "Teaching Writing",
      "Assessment & Testing"
    ]
  },
  "tesol": {
    "title": "TESOL",
    "subjects": [
      "Introduction to TESOL",
      "English Grammar for Teachers",
      "Second Language Acquisition",
      "Teaching Methodologies",
      "Lesson Planning",
      "Classroom Management",
      "Teaching Listening & Speaking",
      "Teaching Reading & Writing",
      "Teaching Vocabulary & Pronunciation",
      "Assessment & Testing"
    ]
  },
  "teyl": {
    "title": "TEYL",
    "subjects": [
      "Introduction to TEYL",
      "Child Language Development",
      "Young Learner Psychology",
      "Teaching Vocabulary to Children",
      "Teaching Grammar to Children",
      "Teaching Listening & Speaking",
      "Teaching Reading & Writing",
      "Games & Activities",
      "Classroom Management for Children",
      "Assessment for Young Learners"
    ]
  },
  "tesl teaching english as a second language": {
    "title": "TESL – Teaching English as a Second Language",
    "subjects": [
      "TESL Foundations",
      "Second Language Learning",
      "English Grammar for TESL",
      "Teaching Methodologies",
      "Lesson Planning",
      "Classroom Management",
      "Teaching Language Skills",
      "Vocabulary and Pronunciation",
      "Learner Support",
      "Assessment and Feedback"
    ]
  },
  "teal teaching english as an additional language": {
    "title": "TEAL – Teaching English as an Additional Language",
    "subjects": [
      "TEAL Foundations",
      "Multilingual Learning",
      "Language Acquisition",
      "Inclusive Methodologies",
      "Lesson Planning",
      "Classroom Communication",
      "Integrated Language Skills",
      "Vocabulary Development",
      "Learner Diversity",
      "Assessment and Feedback"
    ]
  },
  "toefl preparation teaching certificate": {
    "title": "TOEFL Preparation Teaching Certificate",
    "subjects": [
      "TOEFL Test Format",
      "Academic Reading",
      "Academic Listening",
      "TOEFL Speaking",
      "TOEFL Writing",
      "Integrated Tasks",
      "Test Strategies",
      "Lesson Planning",
      "Feedback and Scoring",
      "Mock Tests and Assessment"
    ]
  },
  "classroom management certificate": {
    "title": "Classroom Management Certificate",
    "subjects": [
      "Classroom Management Foundations",
      "Classroom Rules and Routines",
      "Teacher Presence",
      "Learner Engagement",
      "Grouping Strategies",
      "Managing Behavior",
      "Inclusive Classrooms",
      "Conflict Resolution",
      "Time and Resource Management",
      "Classroom Reflection"
    ]
  },
  "teaching english to adults certificate": {
    "title": "Teaching English to Adults Certificate",
    "subjects": [
      "Adult Learning Principles",
      "Adult Learner Needs",
      "Course Planning",
      "Practical Grammar",
      "Workplace Communication",
      "Teaching Integrated Skills",
      "Adult Motivation",
      "Inclusive Adult Classes",
      "Materials and Activities",
      "Adult Learner Assessment"
    ]
  },
  "early childhood education": {
    "title": "Early Childhood Education",
    "subjects": [
      "Early Childhood Education Foundations",
      "Early Childhood Education Core Concepts",
      "Early Childhood Education Principles",
      "Early Childhood Education Methods & Techniques",
      "Early Childhood Education Tools & Applications",
      "Early Childhood Education Planning & Practice",
      "Early Childhood Education Analysis & Problem Solving",
      "Early Childhood Education Professional Standards & Ethics",
      "Early Childhood Education Quality, Risk & Evaluation",
      "Early Childhood Education Advanced Applications"
    ]
  },
  "teaching methodology": {
    "title": "Teaching Methodology",
    "subjects": [
      "Teaching Methodology Foundations",
      "Teaching Methodology Core Concepts",
      "Teaching Methodology Principles",
      "Teaching Methodology Methods & Techniques",
      "Teaching Methodology Tools & Applications",
      "Teaching Methodology Planning & Practice",
      "Teaching Methodology Analysis & Problem Solving",
      "Teaching Methodology Professional Standards & Ethics",
      "Teaching Methodology Quality, Risk & Evaluation",
      "Teaching Methodology Advanced Applications"
    ]
  },
  "educational psychology": {
    "title": "Educational Psychology",
    "subjects": [
      "Educational Psychology Foundations",
      "Educational Psychology Core Concepts",
      "Educational Psychology Principles",
      "Educational Psychology Methods & Techniques",
      "Educational Psychology Tools & Applications",
      "Educational Psychology Planning & Practice",
      "Educational Psychology Analysis & Problem Solving",
      "Educational Psychology Professional Standards & Ethics",
      "Educational Psychology Quality, Risk & Evaluation",
      "Educational Psychology Advanced Applications"
    ]
  },
  "applied linguistics": {
    "title": "Applied Linguistics",
    "subjects": [
      "Applied Linguistics Foundations",
      "Applied Linguistics Core Concepts",
      "Applied Linguistics Principles",
      "Applied Linguistics Methods & Techniques",
      "Applied Linguistics Tools & Applications",
      "Applied Linguistics Planning & Practice",
      "Applied Linguistics Analysis & Problem Solving",
      "Applied Linguistics Professional Standards & Ethics",
      "Applied Linguistics Quality, Risk & Evaluation",
      "Applied Linguistics Advanced Applications"
    ]
  },
  "online course creation": {
    "title": "Online Course Creation",
    "subjects": [
      "Online Course Creation — Foundations",
      "Online Course Creation — Learning objectives",
      "Online Course Creation — Learner needs",
      "Online Course Creation — Instructional design",
      "Online Course Creation — Learning activities",
      "Online Course Creation — Digital materials",
      "Online Course Creation — Accessibility",
      "Online Course Creation — Feedback",
      "Online Course Creation — Assessment",
      "Online Course Creation — Quality improvement"
    ]
  },
  "instructional design": {
    "title": "Instructional Design",
    "subjects": [
      "Instructional Design — Foundations",
      "Instructional Design — Learning objectives",
      "Instructional Design — Learner needs",
      "Instructional Design — Instructional design",
      "Instructional Design — Learning activities",
      "Instructional Design — Digital materials",
      "Instructional Design — Accessibility",
      "Instructional Design — Feedback",
      "Instructional Design — Assessment",
      "Instructional Design — Quality improvement"
    ]
  },
  "learning management systems": {
    "title": "Learning Management Systems",
    "subjects": [
      "Learning Management Systems — Foundations",
      "Learning Management Systems — Learning objectives",
      "Learning Management Systems — Learner needs",
      "Learning Management Systems — Instructional design",
      "Learning Management Systems — Learning activities",
      "Learning Management Systems — Digital materials",
      "Learning Management Systems — Accessibility",
      "Learning Management Systems — Feedback",
      "Learning Management Systems — Assessment",
      "Learning Management Systems — Quality improvement"
    ]
  }
};
export const TEACHING_HOURS=[200,250,300,420];
export const TEACHING_STEPS=["Professional foundations","Needs analysis & planning","Instructional methodology","Learner development & differentiation","Applied teaching practice","Management & inclusion","Resources, technology & feedback","Assessment & evidence","Ethics & professional standards","Integrated mastery"];
export function teachingKindFromKey(key){
 const at=String(key).lastIndexOf("|"),base=String(key).slice(0,at),hours=Number(String(key).slice(at+1));
 if(at<0||!Object.prototype.hasOwnProperty.call(TEACHING_PROGRAMS,base)||!TEACHING_HOURS.includes(hours))return null;
 return "teaching:"+base+":"+hours;
}
export function teachingInfo(kind){
 const m=String(kind).match(/^teaching:(.+):(200|250|300|420)$/);
 if(!m||!Object.prototype.hasOwnProperty.call(TEACHING_PROGRAMS,m[1]))return null;
 const p=TEACHING_PROGRAMS[m[1]];
 return {bankKind:"teaching:"+m[1],program:m[2]+"-Hour "+p.title,hours:m[2],subjects:p.subjects,stepNames:TEACHING_STEPS,passMark:90};
}
const normalized=s=>String(s).normalize("NFKC").trim().replace(/\s+/g," ").toLowerCase();
export function validateTeachingBank(kind,sets){
 const info=teachingInfo(kind);if(!info)throw Error("Unknown teaching assessment");
 if(!Array.isArray(sets)||sets.length!==10)throw Error("Ten question sets are required");
 const ids=new Set(),stems=new Set();
 for(let i=0;i<10;i++){
  const row=sets[i],questions=row.questions;
  if(Number(row.step)!==i+1||!Array.isArray(questions)||questions.length!==150)throw Error("Invalid step bank");
  for(let j=0;j<10;j++){
   const items=questions.filter(q=>q.subject===info.subjects[j]&&q.coefficient===j+1);
   if(items.length!==15)throw Error("Invalid subject count or coefficient");
   for(const q of items){
    if(typeof q.id!=="string"||!q.id||q.id.length>60||ids.has(q.id))throw Error("Invalid or duplicate question ID");
    if(typeof q.question!=="string"||q.question.trim().length<20||stems.has(normalized(q.question)))throw Error("Missing or duplicate question statement");
    if(!Array.isArray(q.options)||q.options.length!==4||q.options.some(v=>typeof v!=="string"||!v.trim())||new Set(q.options.map(normalized)).size!==4||!Number.isInteger(q.correct)||q.correct<0||q.correct>3)throw Error("Invalid multiple-choice options or answer index");
    ids.add(q.id);stems.add(normalized(q.question));
   }
  }
 }
 return true;
}
