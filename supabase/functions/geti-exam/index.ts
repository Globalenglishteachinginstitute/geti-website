import postgres from "npm:postgres@3.4.7";
import {needsMalagasyNotice,malagasyNotice} from "./malagasy-payment-notice.ts";
import {manualCatalog,validateManualAssessment} from "./manual-assessment.ts";
import {flatQuestions,publicFlatQuestions,scoreFlatSubject,validFlatAnswer} from "./flat-bank.ts";
import {teachingKindFromKey,teachingInfo,validateTeachingBank,TEACHING_STEPS} from "./teaching-config.ts";
import {advancedQuestions, scoreAdvancedStep, finalAdvanced, advancedReleaseAt, releasedAdvancedSteps} from "./advanced-bank.ts";

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.112.4";

// =====================================================
// GETI EXAMINATION SYSTEM
// GLOBAL ENGLISH TEACHING INSTITUTE
// =====================================================

// ------------------- CONFIGURATION -------------------

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS"
};

function getServerKey() {
  const modern = Deno.env.get("SUPABASE_SECRET_KEYS") || "";

  if (modern) {
    try {
      const parsed = JSON.parse(modern);

      if (parsed?.default) {
        return String(parsed.default);
      }

      const first = Object.values(parsed || {})[0];

      if (first) return String(first);
    } catch {}
  }

  return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
}

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "";
const SERVER_KEY = getServerKey();

if (!SUPABASE_URL || !SERVER_KEY) {
  throw new Error("Supabase server configuration is missing");
}

const sb = createClient(SUPABASE_URL, SERVER_KEY, {
  auth: {
    persistSession: false,
    autoRefreshToken: false
  },
  global: {
    fetch: async (input, init) => {
      const headers = new Headers(input instanceof Request ? input.headers : undefined);
      new Headers(init?.headers).forEach((value, key) => headers.set(key, value));
      // Modern secret API keys belong in apikey, not the Bearer JWT header.
      // Preserve actual user JWTs for auth.getUser(token).
      if (SERVER_KEY.startsWith("sb_secret_") &&
          headers.get("authorization") === "Bearer " + SERVER_KEY) {
        headers.delete("authorization");
      }
      return fetch(input, { ...init, headers });
    }
  }
});

// Narrow server-side database connection for registration only.
const dbUrl = Deno.env.get("SUPABASE_DB_URL") || "";
const registrationSql = dbUrl ? postgres(dbUrl, {prepare:false, max:1, connect_timeout:10, idle_timeout:20}) : null;
function isTwentyHours(value:unknown) { return /^(?:20)(?:\s*(?:hours?|h))?$/i.test(String(value??"").trim()); }
function passedExamKey(title:unknown,hours:unknown){
 let t=String(title||'').normalize('NFKC').toLowerCase().replace(/[–—−]/g,'-').trim();
 const m=t.match(/\b(\d{1,4})\s*[- ]?\s*(?:hours?|hrs?|h)\b/);
 const explicit=String(hours??'').trim().match(/^(\d{1,4})(?:\s*[- ]?\s*(?:hours?|hrs?|h))?$/i);
 t=t.replace(/\b\d{1,4}\s*[- ]?\s*(?:hours?|hrs?|h)\b/g,' ').replace(/\bexam(?:ination)?\b/g,' ').replace(/[^a-z0-9]+/g,' ').trim();
 const fixed:Record<string,number>={'a2':20,'english proficiency':120,'expert':420};
 const h=m?Number(m[1]):Number(explicit?.[1])||fixed[t]||0;
 return t+'|'+h;
}
// New hour-based online registrations use the published 120+ hour menu.
const NEW_REGISTRATION_HOURS=[120,130,135,140,145,150,155,160,168,170,180,190,200,250,300,420];
const HISTORICAL_REGISTRATION_HOURS=[20,30,40,50,60,80,100,120,130,135,140,145,150,155,160,168,170,180,190,200,250,300,420];
function newHourRegistrationAllowed(title:unknown,value:unknown){
 const key=passedExamKey(title,value),separator=key.lastIndexOf("|"),family=key.slice(0,separator),hours=Number(key.slice(separator+1));
 const raw=String(value??"").trim(),explicit=raw.match(/^(\d{1,4})(?:\s*[- ]?\s*(?:hours?|hrs?|h))?$/i);
 if(raw&&!explicit)return false;
 // A2 is a standalone level test, not an hour-based course choice.
 if(family==="a2")return !explicit||[0,20].includes(Number(explicit[1]));
 if(explicit&&Number(explicit[1])!==hours)return false;
 if(!hours)return true; // Other standalone examinations keep their existing no-hour format.
 return NEW_REGISTRATION_HOURS.includes(hours);
}
function allowsTwentyHourRetake(title:unknown,hours:unknown){
 const explicit=String(hours??'').trim().match(/^(\d{1,4})(?:\s*[- ]?\s*(?:hours?|hrs?|h))?$/i);
 return passedExamKey(title,hours).endsWith('|20')&&(!explicit||Number(explicit[1])===0||Number(explicit[1])===20);
}
async function registrationCheck(email:string, exam:string, hours:unknown, userId:string|null=null) {
  if (!registrationSql) throw new Error("Registration database connection unavailable");
  const sql = registrationSql;
  return await sql.begin(async tx => {
    await tx`set local role service_role`;
    const blocked = await tx`select email,reason from public.exam_blocked_emails where email=${email} limit 1`;
    if(blocked.length) return {block:blocked[0],passed:null};
    const rows = exam ? await tx`select id,candidate_id,program,status,certificate_id,percentage,created_at,exam_hours from public.exam_results where (lower(trim(email))=${email} or user_id=${userId}::uuid) and status='PASSED' order by created_at desc` : [];
    return {block:null,passed:allowsTwentyHourRetake(exam,hours)?null:rows.find(row=>passedExamKey(row.program,row.exam_hours)===passedExamKey(exam,hours))||null};
  });
}

const GETI_FROM_EMAIL = "certificate@getienglish.com";
const GETI_FROM_NAME = "Global English Teaching Institute (GETI)";
const GETI_SITE = "https://getienglish.com/";

// ------------------- HELPERS -------------------

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...cors,
      "Content-Type": "application/json"
    }
  });
}

function clean(value: unknown, max = 200) {
  return String(value || "").trim().slice(0, max);
}

// A registration name is taken from the verified account's protected profile.
async function accountRegistrationName(userId:string):Promise<string>{
  const {data,error}=await sb.from("profiles").select("full_name").eq("id",userId).maybeSingle();
  if(error)throw new Error("Account profile unavailable");
  return clean(data?.full_name,160);
}

function normalizeExam(value: unknown) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/\s+exam(?:ination)?$/i, "")
    .replace(/\s+/g, " ");
}

function escapeHtml(value: unknown) {
  return String(value || "").replace(
    /[&<>"']/g,
    c =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
      })[c] || c
  );
}

// ------------------- CERTIFICATE -------------------

function isMalagasyNationality(value: unknown) {
  const n = String(value ?? "").normalize("NFKD").replace(/[\u0300-\u036f]/g,"").trim().toLowerCase();
  return !n || /^(malagasy|malgache|madagascar|madagasikara)$/.test(n);
}

const GOOGLE_SHEETS_WEBHOOK_URL = "https://script.google.com/macros/s/AKfycbzQ_YczGnSdh4GJZ73XTt8LfrUtdjJFAlUZGUx3Chhlk-0Es3rskQkun5LgrZYhkKRF/exec";

const registryClean=(v:unknown)=>String(v??"").trim().replace(/\s+/g," ");
const registryNorm=(v:unknown)=>registryClean(v).normalize("NFKC").toUpperCase();
const registryNation=(v:unknown)=>/^(MALAGASY|MALGACHE|MADAGASCAR|MADAGASIKARA)$/.test(registryNorm(v))?"MADAGASCAR":registryNorm(v);
const registryProgramTitle=(v:unknown)=>String(v??"").split(/this\s+certificate\s+confirms/i)[0].trim();
const registryHours=(v:unknown)=>{const t=registryNorm(registryProgramTitle(v)),m=t.match(/(?:^|\D)(\d{1,4})\s*[-–—]?\s*(?:HOURS?|HRS?|H)\b/);return m?Number(m[1]):/^\d{1,4}$/.test(t)?Number(t):0;};
function registryFamily(v:unknown){
 const t=registryNorm(registryProgramTitle(v)).replace(/\b\d{1,4}\s*[-–—]?\s*(?:HOURS?|HRS?|H)\b/g," ").replace(/[^A-Z0-9]+/g," ").replace(/\b(?:GETI|OFFICIAL|CERTIFICATE|EXAMINATION|EXAM|PROGRAMME|PROGRAM|COURSE|TRAINING|CERTIFICATION|QUALIFICATION|PASSED|COMPLETION|ACHIEVEMENT)\b/g," ").replace(/\b(?:CEFR|LEVEL|[ABC][12])\b/g," ").trim().replace(/\s+/g," ");
 if(/\bTEFL\b|TEACHING ENGLISH AS A FOREIGN LANGUAGE/.test(t)&&!/\b(TESOL|TESL|TEYL|TEAL|TOEFL)\b/.test(t))return "TEFL";
 if(/\bTESOL\b|TEACHING ENGLISH TO SPEAKERS OF OTHER LANGUAGES/.test(t)&&!/\b(TEFL|TESL|TEYL|TEAL|TOEFL)\b/.test(t))return "TESOL";
 const aliases:Record<string,string>={"TEACHING ENGLISH AS A SECOND LANGUAGE":"TESL","TESL TEACHING ENGLISH AS A SECOND LANGUAGE":"TESL","TEACHING ENGLISH AS A SECOND LANGUAGE TESL":"TESL","TEACHING ENGLISH AS AN ADDITIONAL LANGUAGE":"TEAL","TEAL TEACHING ENGLISH AS AN ADDITIONAL LANGUAGE":"TEAL","TEACHING ENGLISH AS AN ADDITIONAL LANGUAGE TEAL":"TEAL","TEACHING ENGLISH TO YOUNG LEARNERS":"TEYL","TEYL TEACHING ENGLISH TO YOUNG LEARNERS":"TEYL","TEACHING ENGLISH TO YOUNG LEARNERS TEYL":"TEYL","ENGLISH LANGUAGE PROFICIENCY":"ENGLISH PROFICIENCY","ENGLISH LANGUAGE PROFICIENCY IN":"ENGLISH PROFICIENCY","ENGLISH PROFICIENCY IN":"ENGLISH PROFICIENCY","INTERNATIONAL ENGLISH LANGUAGE PROFICIENCY":"ENGLISH PROFICIENCY","INTERNATIONAL ENGLISH LANGUAGE PROFICIENCY IN":"ENGLISH PROFICIENCY","INTERNATIONAL ENGLISH PROFICIENCY":"ENGLISH PROFICIENCY","EXPERT IN":"EXPERT","ENGLISH EXPERT IN":"EXPERT","EXPERT ENGLISH IN":"EXPERT","PROFICIENCY OF ENGLISH":"ENGLISH PROFICIENCY","ENGLISH PROFICIENCY ASSESSMENT":"ENGLISH PROFICIENCY","EXPERT ENGLISH":"EXPERT","ENGLISH EXPERT":"EXPERT","CALL CENTRE ENGLISH":"CALL CENTER ENGLISH","TOUR GUIDE":"TOUR GUIDE FORMATION","TOUR GUIDING":"TOUR GUIDE FORMATION"};
 return aliases[t]||t;
}
function registryMatches(r:any,id:string,body:any){
 if(body?.success!==true||!Array.isArray(body.results))return false;
 const duration=registryHours(r.exam_hours)||registryHours(r.program),f=registryFamily(r.program);
 const matches=body.results.filter((x:any)=>{const ds=[...new Set([x.hours,x.program,x.certificate].map(registryHours).filter(Boolean))];return registryNorm(x.id)===id&&registryNorm(x.name)===registryNorm(r.name)&&!!registryNation(r.nationality||r.country)&&registryNation(x.nationality)===registryNation(r.nationality||r.country)&&!!f&&[x.program,x.certificate,x.type].some(v=>registryFamily(v)===f)&&ds.length<=1&&(!duration||(ds.length===1&&ds[0]===duration));});
 return matches.length===1;
}
async function verifyNewRegistryId(r:any,id:string,url:string){
 if(!/^GETI-CERT\d{5,12}$/.test(id))return false;
 const response=await fetch(url+"/functions/v1/geti-verify-certificate?type=id&value="+encodeURIComponent(id),{signal:AbortSignal.timeout(20000),headers:{"Accept":"application/json"}});
 if(!response.ok)throw Error("Official Google Sheets register temporarily unavailable; issuance remains pending.");
 return registryMatches(r,id,await response.json());
}

async function issueCertificate(candidateId: string, verifiedAdminAssessment=false): Promise<string | null> {
  if (!registrationSql) throw new Error("Result database unavailable");
  const rows = await registrationSql.begin(async tx => {
    await tx`set local role service_role`;
    return await tx`select r.candidate_id,r.name,r.email,r.nationality,r.country,r.phone,r.institution,r.program,r.percentage,r.status,r.subjects,r.exam_hours,r.certificate_id,r.created_at, exists(select 1 from public.exam_registrations m where m.candidate_id=r.candidate_id and m.deleted_at is null and m.status='COMPLETED' and m.metadata->>'source'='ADMIN_VERIFIED_ASSESSMENT' and m.metadata->>'verified'='true' and length(m.metadata->>'evidence_reference')>=3 and lower(trim(m.email))=lower(trim(r.email)) and m.full_name=r.name and m.exam_name=r.program and m.exam_hours=r.exam_hours) as manual_verified, exists(select 1 from public.geti_certificate_applications a where a.exam_result_id=r.id and a.user_id=r.user_id and a.status in ('SUBMITTED','APPROVED')) as application_completed, exists(select 1 from public.geti_certificate_applications a where a.exam_result_id=r.id and a.user_id=r.user_id and a.status in ('SUBMITTED','APPROVED') and greatest(a.submitted_at,r.created_at)+interval '3 hours'<=now()) as application_due, exists(select 1 from public.geti_certificate_applications a where a.exam_result_id=r.id and a.user_id=r.user_id and a.status='APPROVED') as approval_completed from public.exam_results r where r.candidate_id=${candidateId} limit 1`;
  });
  const row = rows[0];
  if (!row || String(row.status).toUpperCase() !== "PASSED" || Number(row.percentage) < (verifiedAdminAssessment&&["expert","english proficiency"].includes(passedExamKey(row.program,row.exam_hours).split("|")[0])?25:examPassMark(row.program,row.exam_hours))) {
    throw new Error("Verified PASSED result required");
  }
  if(verifiedAdminAssessment&&!row.manual_verified)throw Error("Verified administration assessment required");
  if(verifiedAdminAssessment&&Date.now()-new Date(row.created_at).getTime()<3*60*60*1000)return null;
  const existing = clean(row.certificate_id,80).toUpperCase();

  // Existing IDs are retained; official document access still verifies the register.
  if (/^GETI-CERT\d{5,12}$/.test(existing)) return existing;
  if(row.manual_verified&&!verifiedAdminAssessment)return null;
  // New issuance requires a completed application; Malagasy approval remains separate.
  if (!verifiedAdminAssessment && (!row.application_completed || !row.application_due || (isMalagasyNationality(row.nationality || row.country) && !row.approval_completed))) return null;
  // Apps Script performs idempotent, candidate-linked issuance.

  const token = Deno.env.get("GOOGLE_SHEETS_SHARED_SECRET") || "";
  if (token.length < 16) throw new Error("GOOGLE_SHEETS_SHARED_SECRET is not configured in Supabase Edge Function secrets");

  const subjects = Array.isArray(row.subjects) ? row.subjects : [];
  const totals = subjects.reduce((acc: any, subject: any) => {
    const score = Number(subject?.score);
    const total = Number(subject?.totalQuestions ?? subject?.total ?? subject?.questions ?? 15);
    if (Number.isFinite(score) && Number.isFinite(total) && total > 0) {
      acc.score += score;
      acc.questions += total;
    }
    return acc;
  }, {score:0, questions:0});

  const payload = {
    action: "issue_passed_certificate",
    token,
    candidate_id: clean(row.candidate_id,120),
    name: clean(row.name,160),
    email: clean(row.email,254).toLowerCase(),
    nationality: clean(row.nationality || row.country,100),
    country: clean(row.country,100),
    phone: clean(row.phone,60),
    institution: clean(row.institution,180),
    program: clean(row.program,240),
    percentage: Number(row.percentage),
    totalScore: totals.score,
    totalQuestions: totals.questions,
    ...(verifiedAdminAssessment?{assessment_source:"ADMIN_VERIFIED_ASSESSMENT",assessment_basis:"VERIFIED_PERCENTAGE",score_unit:"PERCENTAGE_POINTS"}:{}),
    status: "PASSED",
    subjects,
    exam_hours: clean(row.exam_hours,80),
    passed_at: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString()
  };

  if (!payload.name || !payload.email || !payload.nationality || !payload.program) {
    throw new Error("Candidate details are incomplete for official Google Sheets issuance");
  }

  const response = await fetch(GOOGLE_SHEETS_WEBHOOK_URL, {
    method: "POST",
    headers: {"Content-Type":"application/json"},
    body: JSON.stringify(payload),
    redirect: "follow",
    signal:AbortSignal.timeout(15000)
  });
  const responseText = await response.text();
  let result: any;
  try { result = JSON.parse(responseText); }
  catch { throw new Error("Google Apps Script returned a non-JSON response; check Web App deployment access"); }

  if (!response.ok || result?.success !== true || result?.synced !== true) {
    throw new Error(clean(result?.message || result?.error || "Google Sheets did not confirm certificate issuance",300));
  }

  // Apps Script deployments may serialize the official ID with different
  // field names or nesting. Accept only a real GETI-CERT number; never guess it.
  const certificateIdCandidates:string[] = [];
  const collectCertificateIds = (value:any, depth=0) => {
    if (depth > 5 || value == null) return;
    if (typeof value === "string") {
      const candidate = value.trim().toUpperCase();
      if (/^GETI-CERT\d+$/.test(candidate)) certificateIdCandidates.push(candidate);
      return;
    }
    if (Array.isArray(value)) { for (const item of value) collectCertificateIds(item, depth+1); return; }
    if (typeof value === "object") {
      for (const [key, item] of Object.entries(value)) {
        if (/^(certificate_?id|certificateId|certificateID|cert_?id|id)$/i.test(key) ||
            /^(data|result|record|certificate)$/i.test(key)) collectCertificateIds(item, depth+1);
      }
    }
  };
  collectCertificateIds(result);
  const uniqueCertificateIds = [...new Set(certificateIdCandidates)];
  if (uniqueCertificateIds.length !== 1) {
    throw new Error(uniqueCertificateIds.length
      ? "Google Sheets returned more than one possible Certificate ID"
      : "Google Sheets confirmed the row but did not return a valid GETI-CERT number. Check the Apps Script response field.");
  }
  const certificateId = uniqueCertificateIds[0];
  // Do not cache an ID whose register identity or duration disagrees with the verified exam.
  if(!await verifyNewRegistryId(row,certificateId,SUPABASE_URL))throw Error("Official register data does not match this examination; administrative reconciliation required.");

  // Persist the official Sheet-issued ID in Supabase so My Exam can display it.
  const saved = await registrationSql.begin(async tx => {
    await tx`set local role service_role`;
    await tx`select pg_advisory_xact_lock(hashtextextended(${certificateId},0))`;
    const rows = await tx`update public.exam_results set certificate_id=${certificateId} where candidate_id=${candidateId} and status='PASSED' and not exists(select 1 from public.exam_results other where upper(trim(other.certificate_id))=${certificateId} and other.candidate_id<>${candidateId}) returning certificate_id`;
    return rows[0];
  });
  if (!saved || String(saved.certificate_id).toUpperCase() !== certificateId) {
    throw new Error("Certificate was issued in Google Sheets but Supabase could not save the returned ID; retry is safe and will reuse the same ID");
  }
  return certificateId;
}

async function findPassedExam(email: string, exam: string, hours:unknown, userId:string|null=null) {
  if (!registrationSql) throw new Error("Result database unavailable");
  const rows = await registrationSql.begin(async tx => {
    await tx`set local role service_role`;
    return await tx`select id::text as id,candidate_id,program,status,certificate_id,percentage,created_at,exam_hours from public.exam_results where (lower(trim(email))=${email.toLowerCase().trim()} or user_id=${userId}::uuid) and status='PASSED' order by created_at desc`;
  });
  return rows.find(row=>passedExamKey(row.program,row.exam_hours)===passedExamKey(exam,hours))||null;
}

async function ensurePassedCertificate(row: any) {
  if (!row || String(row.status || "").toUpperCase() !== "PASSED") return row;

  // Google Sheets is the only authority for foreign-candidate Certificate IDs.
  // A valid-looking ID cached in Supabase is not proof of official issuance.
  // Apps Script uses LockService and a candidate key, so retries reuse the same ID.
  if (isMalagasyNationality(row.nationality || row.country)) return row;

  const certificateId = await issueCertificate(clean(row.candidate_id, 120));
  return { ...row, certificate_id: certificateId };
}
// ------------------- SCORE -------------------

function examPassMark(title:unknown,hours:unknown){return ["expert","english proficiency"].includes(passedExamKey(title,hours).split("|")[0])?60:90;}
function examSubjectRule(title:unknown,hours:unknown){
 const kind=passedExamKey(title,hours).split("|")[0];
 const special:Record<string,string[]>={"expert":["listening comprehension","pronunciation","grammar & usage","vocabulary","professional english"],"english proficiency":["listening comprehension","pronunciation","grammar & usage","reading comprehension","vocabulary & communication"]};
 return {kind,expectedCount:kind==="a2"?1:special[kind]?5:10,special:special[kind]||null};
}
function validSpecialSubjects(subjects:any[],names:string[]){
 const actual=subjects.map(s=>String(s?.subject||"").trim().toLowerCase());
 return actual.length===names.length&&new Set(actual).size===names.length&&names.every(name=>actual.includes(name))&&subjects.every(s=>Number(s.totalQuestions??s.total??s.questions)===12&&Number.isInteger(Number(s.score))&&Number(s.score)>=0&&Number(s.score)<=12);
}
function computePercentageFromSubjects(subjects: any[], expectedCount = 10) {
  if (!Array.isArray(subjects) || subjects.length !== expectedCount) {
    return null;
  }

  let score = 0;
  let total = 0;

  for (const subject of subjects) {
    const s = Number(subject?.score);

    const tRaw = Number(
      subject?.totalQuestions ??
      subject?.total ??
      subject?.questions ??
      15
    );

    const t =
      Number.isFinite(tRaw) &&
      tRaw > 0 &&
      tRaw <= 100
        ? tRaw
        : 15;

    if (!Number.isFinite(s) || s < 0 || s > t) {
      return null;
    }

    score += s;
    total += t;
  }

  if (total <= 0) return null;

  return Math.round((score / total) * 100);
}

// =====================================================
// PASSED EMAIL - BREVO
// =====================================================

async function sendBrevoPassEmail(input: {
  email: string;
  name: string;
  program: string;
  percentage: number;
  candidateId: string;
  certificateId?: string | null;
  nationality?: string | null;
  country?: string | null;
  subjects?: any[];
}) {
  const apiKey =
    Deno.env.get("BREVO_API_KEY") ||
    Deno.env.get("SENDINBLUE_API_KEY") ||
    "";

  if (!apiKey) {
    return {
      sent: false,
      provider: null,
      error:
        "BREVO_API_KEY is not configured in Supabase Edge Function secrets."
    };
  }

  const subject =
    `GETI Examination Result — PASSED — ${input.program}`;

  const safeName = escapeHtml(input.name || "Student");
  const safeProgram = escapeHtml(input.program);
  const safeCandidate = escapeHtml(input.candidateId);
  const safeCertificate = escapeHtml(
    input.certificateId || ""
  );

  const verificationUrl = input.certificateId
    ? "https://getienglish.com/?verify=" +
      encodeURIComponent(input.certificateId)
    : GETI_SITE;

  const overallPercentage = Math.round(input.percentage);

  const overallGrade =
    overallPercentage >= 90 ? "A" :
    overallPercentage >= 80 ? "B" :
    overallPercentage >= 70 ? "C" :
    overallPercentage >= 60 ? "D" : "F";

  const overallGpa =
    overallPercentage >= 90 ? "4.0" :
    overallPercentage >= 80 ? "3.0" :
    overallPercentage >= 70 ? "2.0" :
    overallPercentage >= 60 ? "1.0" : "0.0";

  const overallPerformance =
    overallPercentage === 100 ? "Excellence" :
    overallPercentage >= 90 ? "Excellent" :
    overallPercentage >= 80 ? "Very Good" :
    overallPercentage >= 70 ? "Good" :
    overallPercentage >= 60 ? "Satisfactory" :
    "Unsatisfactory";

  const subjects = Array.isArray(input.subjects)
    ? input.subjects
    : [];

  // ------------------- SUBJECT TABLE -------------------

  const subjectRows = subjects.slice(0, 20).map(
    (entry: any, index: number) => {
      const subjectName = escapeHtml(
        entry?.subject ||
        entry?.name ||
        `Subject ${index + 1}`
      );

      const scoreNum = Number(entry?.score);

      const totalRaw = Number(
        entry?.totalQuestions ??
        entry?.total ??
        entry?.questions ??
        15
      );

      const totalNum =
        Number.isFinite(totalRaw) && totalRaw > 0
          ? totalRaw
          : 15;

      const scoreLabel = Number.isFinite(scoreNum)
        ? `${scoreNum}/${totalNum}`
        : `0/${totalNum}`;

      const pct = Number.isFinite(scoreNum)
        ? Math.round((scoreNum / totalNum) * 100)
        : 0;

      const grade = escapeHtml(
        entry?.grade ||
        (pct >= 90 ? "A" :
         pct >= 80 ? "B" :
         pct >= 70 ? "C" :
         pct >= 60 ? "D" : "F")
      );

      return `
        <tr>
          <td style="padding:10px;border-bottom:1px solid #e5eaf2">
            ${subjectName}
          </td>
          <td style="padding:10px;text-align:center;border-bottom:1px solid #e5eaf2">
            ${escapeHtml(scoreLabel)}
          </td>
          <td style="padding:10px;text-align:center;border-bottom:1px solid #e5eaf2">
            ${pct}%
          </td>
          <td style="padding:10px;text-align:center;border-bottom:1px solid #e5eaf2;font-weight:bold">
            ${grade}
          </td>
        </tr>
      `;
    }
  ).join("");

  const subjectTable = `
    <table role="presentation" width="100%"
      cellpadding="0" cellspacing="0"
      style="border:1px solid #dfe7f2;border-radius:12px;
      overflow:hidden;font-size:12px">

      <tr>
        <th colspan="4" style="background:#17345f;color:white;
          padding:16px;text-align:left;font-size:15px">
          SUBJECT EXAMINATION RESULTS
        </th>
      </tr>

      <tr style="background:#edf3fb;color:#24456c">
        <th style="padding:10px;text-align:left">Subject</th>
        <th style="padding:10px">Score</th>
        <th style="padding:10px">Percentage</th>
        <th style="padding:10px">Grade</th>
      </tr>

      ${
        subjectRows ||
        `<tr>
          <td colspan="4" style="padding:15px;text-align:center">
            Detailed subject results are available in My Results.
          </td>
        </tr>`
      }

      <tr style="background:#fff8ea;font-weight:bold">
        <td style="padding:12px">OVERALL</td>
        <td style="padding:12px;text-align:center">—</td>
        <td style="padding:12px;text-align:center">
          ${overallPercentage}%
        </td>
        <td style="padding:12px;text-align:center">
          ${overallGrade}
        </td>
      </tr>
    </table>
  `;

  // ------------------- CERTIFICATE PREVIEW -------------------

  const paymentNotice=await needsMalagasyNotice(sb,input)?malagasyNotice():null;
  const certificatePreview = paymentNotice ? paymentNotice.html : `
    <table role="presentation" width="100%"
      cellpadding="0" cellspacing="0"
      style="background:#fffaf0;
      border:3px double #c6a457;border-radius:12px">

      <tr>
        <td style="padding:30px 22px;text-align:center">

          <div style="font-size:12px;color:#9b7937;
            letter-spacing:2px;font-weight:bold">
            CERTIFICATE PREVIEW
          </div>

          <h2 style="color:#17345f;font-size:23px">
            GLOBAL ENGLISH TEACHING INSTITUTE
          </h2>

          <h3 style="color:#896b34;font-size:16px">
            CERTIFICATE OF ACHIEVEMENT
          </h3>

          <p style="margin-top:25px;font-size:14px">
            This is to certify that
          </p>

          <h2 style="color:#862e69;font-size:25px">
            ${safeName}
          </h2>

          <p style="font-size:14px;line-height:1.8">
            has successfully completed and passed
            the examination in
          </p>

          <h3 style="color:#17345f;font-size:21px">
            ${safeProgram}
          </h3>

          <p>
            <strong>
              OVERALL: ${overallPercentage}% — PASSED
            </strong>
          </p>

          <p style="font-size:13px">
            Grade: ${overallGrade}
            &nbsp; | &nbsp;
            GPA: ${overallGpa}
          </p>

          <p style="font-size:13px">
            Candidate ID: ${safeCandidate}
          </p>

          <p style="font-size:13px">
            Certificate ID:
            ${input.certificateId
              ? safeCertificate
              : "Pending issuance"}
          </p>

          <p style="font-size:11px;color:#806b49;margin-top:25px">
            PREVIEW ONLY — NOT AN ISSUED CERTIFICATE
          </p>

        </td>
      </tr>

    </table>
  `;

  // ------------------- EMAIL HTML -------------------

  const html = `
<!DOCTYPE html>
<html lang="en">

<head>
  <meta charset="UTF-8">
  <meta name="viewport"
    content="width=device-width,initial-scale=1">
  <title>GETI Examination Result</title>
</head>

<body style="margin:0;padding:0;background:#f3f6fb;
  font-family:Arial,Helvetica,sans-serif;color:#18314f">

  <table role="presentation" width="100%"
    cellpadding="0" cellspacing="0"
    style="background:#f3f6fb">

    <tr>
      <td align="center" style="padding:28px 10px">

        <table role="presentation" width="680"
          cellpadding="0" cellspacing="0"
          style="width:100%;max-width:680px;
          background:white;border-radius:18px;
          overflow:hidden">

          <!-- HEADER -->

          <tr>
            <td style="background:#102b52;padding:28px;
              color:white">

              <div style="font-size:29px;font-weight:900">
                <span style="color:#e6ba5c">G</span>
                GETI
              </div>

              <div style="font-size:11px;
                letter-spacing:1.5px;color:#cbd7e9">
                GLOBAL ENGLISH TEACHING INSTITUTE
              </div>

            </td>
          </tr>

          <!-- CONGRATULATIONS -->

          <tr>
            <td style="padding:35px 28px;text-align:center">

              <div style="color:#198754;
                font-size:13px;font-weight:bold">
                OFFICIAL EXAMINATION RESULT
              </div>

              <h1 style="font-size:32px;color:#102b52">
                CONGRATULATIONS!
              </h1>

              <p style="font-size:15px;
                color:#536781;line-height:1.8">
                You have successfully passed your
                GETI examination.
              </p>

              <div style="background:#edf7f1;
                border-radius:14px;padding:24px;
                margin-top:22px">

                <div style="font-size:12px;color:#526a60">
                  FINAL EXAMINATION SCORE
                </div>

                <div style="font-size:49px;
                  font-weight:900;color:#102b52;
                  margin:10px">
                  ${overallPercentage}%
                </div>

                <span style="background:#198754;
                  color:white;padding:9px 30px;
                  border-radius:25px;font-weight:bold">
                  PASSED
                </span>

              </div>

            </td>
          </tr>

          <!-- OFFICIAL MESSAGE -->

          <tr>
            <td style="padding:5px 30px 24px">

              <p style="font-size:16px;font-weight:bold">
                Dear ${safeName},
              </p>

              <p style="font-size:14px;
                line-height:1.9;color:#526780">
                The GETI Examination Department is pleased
                to inform you that you have successfully
                completed and passed the
                <strong>${safeProgram}</strong>
                examination at the
                Global English Teaching Institute.
              </p>

              <p style="font-size:14px;
                line-height:1.9;color:#526780">
                Your examination performance has been
                recorded in the GETI system. The information
                below provides a summary of your academic
                achievement, subject-by-subject scores,
                overall grade and certificate reference.
              </p>

              <p style="font-size:14px;
                line-height:1.9;color:#526780">
                We encourage you to keep this email for
                your personal records as an important
                confirmation of your successful examination.
              </p>

            </td>
          </tr>

          <!-- EXAMINATION DETAILS -->

          <tr>
            <td style="padding:10px 30px">

              <h3 style="color:#102b52">
                EXAMINATION DETAILS
              </h3>

              <table width="100%" cellpadding="10"
                style="border:1px solid #e2e8f0;
                font-size:13px">

                <tr>
                  <td>Full Name</td>
                  <td align="right">
                    <strong>${safeName}</strong>
                  </td>
                </tr>

                <tr>
                  <td>Examination</td>
                  <td align="right">
                    <strong>${safeProgram}</strong>
                  </td>
                </tr>

                <tr>
                  <td>Candidate ID</td>
                  <td align="right">
                    <strong>${safeCandidate}</strong>
                  </td>
                </tr>

                <tr>
                  <td>Certificate ID</td>
                  <td align="right">
                    <strong>
                      ${input.certificateId
                        ? safeCertificate
                        : "Pending issuance"}
                    </strong>
                  </td>
                </tr>

              </table>

            </td>
          </tr>

          <!-- SUBJECT RESULTS -->

          <tr>
            <td style="padding:18px 30px">
              ${subjectTable}
            </td>
          </tr>

          <!-- OVERALL / GPA / EXCELLENCE -->

          <tr>
            <td style="padding:10px 30px">

              <table width="100%" cellpadding="0"
                cellspacing="0">

                <tr>

                  <td width="33%" style="padding:7px">
                    <div style="background:#f1f5fc;
                      text-align:center;padding:18px 5px;
                      border-radius:10px">

                      <div style="font-size:11px">
                        OVERALL GRADE
                      </div>

                      <div style="font-size:27px;
                        font-weight:bold">
                        ${overallGrade}
                      </div>

                    </div>
                  </td>

                  <td width="33%" style="padding:7px">
                    <div style="background:#f1f5fc;
                      text-align:center;padding:18px 5px;
                      border-radius:10px">

                      <div style="font-size:11px">
                        GPA
                      </div>

                      <div style="font-size:27px;
                        font-weight:bold">
                        ${overallGpa}
                      </div>

                    </div>
                  </td>

                  <td width="34%" style="padding:7px">
                    <div style="background:#f1f5fc;
                      text-align:center;padding:18px 5px;
                      border-radius:10px">

                      <div style="font-size:11px">
                        PERFORMANCE
                      </div>

                      <div style="font-size:17px;
                        font-weight:bold">
                        ${overallPerformance}
                      </div>

                    </div>
                  </td>

                </tr>

              </table>

            </td>
          </tr>

          <!-- CERTIFICATE PREVIEW -->

          <tr>
            <td style="padding:22px 30px">
              ${certificatePreview}
            </td>
          </tr>

          <!-- CERTIFICATE REQUEST -->

          <tr>
            <td style="padding:12px 30px">

              <div style="background:#fff8e7;
                border:1px solid #e6cf93;
                border-radius:12px;padding:22px">

                <h3 style="color:#62491b;margin-top:0">
                  WANT TO RECEIVE YOUR CERTIFICATE?
                </h3>

                <p style="font-size:14px;
                  line-height:1.9;color:#6a5321">
                  To receive your official documents, sign in at GETI, open My Result, select TAKE MY CERTIFICATE and complete the certificate application.
                </p>

                <p style="font-size:16px;font-weight:bold">
                  <a href="mailto:certificate@getienglish.com"
                    style="color:#153d76">
                    certificate@getienglish.com
                  </a>
                </p>

                <p style="font-size:13px;
                  line-height:1.8;color:#6a5321">
                  After the application and official certificate issuance are confirmed, GETI will email your Certificate, Academic Transcript and Letter of Recommendation as PDF attachments.
                </p>

                <p style="font-size:13px;
                  line-height:1.8;color:#6a5321">
                  For questions about your application or certificate issuance, contact the Certificate Department at the address above.
                </p>

              </div>

            </td>
          </tr>

          <!-- VERIFICATION -->

          <tr>
            <td style="padding:26px 30px 10px">

              <a href="${verificationUrl}"
                style="display:block;background:#153d76;
                color:white;text-decoration:none;
                padding:17px;text-align:center;
                border-radius:10px;font-weight:bold">

                VIEW / VERIFY MY RESULT

              </a>

              <p style="font-size:12px;
                line-height:1.8;color:#63758e;
                text-align:center">
                You can also visit the official GETI
                website, sign in to your Student Area
                and open My Results to review your
                official examination record.
              </p>

            </td>
          </tr>

          <!-- FINAL MESSAGE -->

          <tr>
            <td style="padding:10px 30px 30px">

              <p style="font-size:14px;
                line-height:1.9;color:#526780">
                We warmly congratulate you on this
                achievement. Successfully completing
                your examination reflects your effort,
                dedication, discipline and commitment
                to your learning journey.
              </p>

              <p style="font-size:14px;
                line-height:1.9;color:#526780">
                Your success is an important milestone
                in your educational and professional
                development. We encourage you to continue
                strengthening your knowledge, improving
                your skills and pursuing new opportunities
                for further growth.
              </p>

              <p style="font-size:14px;
                line-height:1.9;color:#526780">
                Please retain this notification for
                your records. Should you require assistance
                concerning your examination result,
                certificate request or official verification,
                the GETI Certificate Department remains
                available to provide further guidance.
              </p>

              <p style="font-size:14px;line-height:1.8">
                Best regards,<br>
                <strong>GETI Examination Department</strong><br>

                <a href="mailto:certificate@getienglish.com">
                  certificate@getienglish.com
                </a>
              </p>

            </td>
          </tr>

          <!-- FOOTER -->

          <tr>
            <td style="background:#102b52;
              color:white;text-align:center;
              padding:24px">

              <strong>
                GLOBAL ENGLISH TEACHING INSTITUTE
              </strong>

              <p style="font-size:12px;color:#cbd7e9">
                Official Automated Examination Notification
              </p>

              <a href="${GETI_SITE}" style="color:#edcd81">
                getienglish.com
              </a>

            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>

</body>
</html>`;

  const textSubjects = subjects.map((item: any) => {
    return (
      `${String(item.subject || "Subject")}: ` +
      `${Number(item.score || 0)}/` +
      `${Number(item.totalQuestions ?? item.total ?? 15)}`
    );
  }).join("; ");

  const textContent = `
Dear ${input.name || "Student"},

Congratulations!

You have successfully passed your GETI
${input.program} examination.

FINAL SCORE: ${overallPercentage}%
STATUS: PASSED
GRADE: ${overallGrade}
GPA: ${overallGpa}
PERFORMANCE: ${overallPerformance}

Candidate ID: ${input.candidateId}
Certificate ID: ${input.certificateId || "Pending issuance"}

SUBJECT RESULTS:
${textSubjects}

${paymentNotice?paymentNotice.text+"\n\n":""}To request your official documents, sign in at GETI, open My Result, select TAKE MY CERTIFICATE and complete the application.
After official issuance is verified, your certificate, academic transcript and letter of recommendation will be emailed as PDF attachments.
For assistance: certificate@getienglish.com

Verify your result:
${verificationUrl}

Best regards,
GETI Examination Department
Global English Teaching Institute
`;

  const response = await fetch(
    "https://api.brevo.com/v3/smtp/email",
    {
      method: "POST",
      headers: {
        "api-key": apiKey,
        "Content-Type": "application/json",
        "Accept": "application/json"
      },
      body: JSON.stringify({
        sender: {
          name: GETI_FROM_NAME,
          email: GETI_FROM_EMAIL
        },
        to: [{
          email: input.email,
          name: input.name || undefined
        }],
        subject,
        htmlContent: html,
        textContent,
        ...(paymentNotice?{attachment:paymentNotice.attachment}:{})
      })
    }
  );

  if (!response.ok) {
    let detail = "";

    try {
      detail = (await response.text()).slice(0, 500);
    } catch {}

    return {
      sent: false,
      provider: "brevo",
      error: `Brevo ${response.status}: ${detail}`
    };
  }

  let data: any = {};

  try {
    data = await response.json();
  } catch {}

  return {
    sent: true,
    provider: "brevo",
    message_id: data?.messageId || null,
    error: null
  };
}

// =====================================================
// NOTIFICATION SYSTEM
// =====================================================

async function notifyPassedStudent(input: {
  email: string;
  name: string;
  program: string;
  percentage: number;
  candidateId: string;
  userId: string | null;
  certificateId?: string | null;
  nationality?: string | null;
  country?: string | null;
  subjects?: any[];
}) {
  const subject =
    `GETI Examination Result — PASSED — ${input.program}`;

  const { data: existing } = await sb
    .from("exam_email_notifications")
    .select("id,status,sent_at,attempts")
    .eq("candidate_id", input.candidateId)
    .eq("notification_type", "EXAM_PASSED")
    .maybeSingle();

  if (existing?.sent_at || existing?.status === "SENT") {
    return {
      sent: true,
      already_sent: true,
      provider: "recorded"
    };
  }

  let notificationId = existing?.id || null;

  if (!notificationId) {
    const { data: created, error: createError } = await sb
      .from("exam_email_notifications")
      .insert({
        candidate_id: input.candidateId,
        email: input.email,
        recipient_name: input.name || null,
        program: input.program,
        percentage: Math.round(input.percentage),
        notification_type: "EXAM_PASSED",
        sender_email: GETI_FROM_EMAIL,
        subject,
        status: "PENDING"
      })
      .select("id")
      .single();

    if (!createError) {
      notificationId = created?.id || null;
    }
  }

  if (input.userId) {
    try {
      const certText = input.certificateId
        ? ` Your Certificate ID is ${input.certificateId}.`
        : "";

      const message =
        `Congratulations! You passed your ${input.program} ` +
        `examination with ${Math.round(input.percentage)}%.` +
        `${certText} Your result is available in My Result.`;

      const { data: recent } = await sb
        .from("messages")
        .select("id")
        .eq("user_id", input.userId)
        .eq("sender_role", "admin")
        .eq("message", message)
        .limit(1);

      if (!(recent || []).length) {
        await sb.from("messages").insert({
          user_id: input.userId,
          sender_role: "admin",
          message
        });
      }
    } catch {}
  }

  let sendResult: any;

  try {
    sendResult = await sendBrevoPassEmail(input);
  } catch (e: any) {
    sendResult = {
      sent: false,
      provider: "brevo",
      error: e?.message || String(e)
    };
  }

  if (notificationId) {
    await sb
      .from("exam_email_notifications")
      .update({
        status: sendResult.sent ? "SENT" : "FAILED",
        provider: sendResult.provider || null,
        attempts: (existing?.attempts || 0) + 1,
        error: sendResult.error || null,
        sent_at: sendResult.sent
          ? new Date().toISOString()
          : null
      })
      .eq("id", notificationId);
  }

  return sendResult;
}

// =====================================================
// EDGE FUNCTION
// =====================================================


function queueDocumentEmail(candidateId:string){
 const secret=Deno.env.get("GOOGLE_SHEETS_SHARED_SECRET")||"",url=Deno.env.get("SUPABASE_URL")||"",key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||"";
 if(secret.length<16||!url||!key||!candidateId)return;
 const task=fetch(url+"/functions/v1/geti-certificate-documents-mail",{method:"POST",headers:{"Content-Type":"application/json","apikey":key,"Authorization":"Bearer "+key,"x-geti-internal":secret},body:JSON.stringify({candidate_id:candidateId})}).then(async r=>{await r.text();if(!r.ok)console.warn("GETI documents delivery not confirmed",r.status);}).catch(()=>console.warn("GETI documents delivery connection failed"));
 const runtime=(globalThis as any).EdgeRuntime;if(runtime?.waitUntil)runtime.waitUntil(task);
}


// GETI ten-step assessments: answer keys, scores and 24-hour release clock are server-authoritative.
function advancedKind(program:unknown,hours:unknown=0){
 const key=passedExamKey(program,hours),kind=key.split("|")[0];
 return ["english proficiency","expert"].includes(kind)?kind:teachingKindFromKey(key);
}
function advancedProgram(kind:string){return teachingInfo(kind)?.program||(kind==="expert"?"Expert Exam":"English Proficiency Exam");}
function advancedHours(kind:string){return teachingInfo(kind)?.hours||(kind==="expert"?"420":"120");}
async function teachingEnabled(tx:any=null){
 if(Deno.env.get("GETI_TEACHING_10STEP_ENABLED")==="false")return false;
 if(!registrationSql)return false;
 const read=async (db:any)=>{const rows=await db`select enabled from public.geti_teaching_assessment_control where id=true limit 1`;return rows[0]?.enabled===true;};
 if(tx)return read(tx);
 return registrationSql.begin(async db=>{await db`set local role service_role`;return read(db);});
}
async function teachingBankReady(tx:any,kind:string){
 const info=teachingInfo(kind);if(!info)return true;
 const sets=await tx`select step,questions from public.geti_advanced_question_sets where kind=${info.bankKind} and version=1 order by step`;
 try{return validateTeachingBank(kind,sets);}catch{return false;}
}
function advancedMetadata(kind:string){const info=teachingInfo(kind);return info?{step_names:info.stepNames,subject_names:info.subjects,pass_mark:info.passMark,exam_hours:info.hours}:{pass_mark:60};}
const advancedBankCache=new Map<string,any[]>();
async function getAdvancedQuestions(tx:any,kind:string,step:number,candidate:string){
 const bankKind=teachingInfo(kind)?.bankKind||kind,key=bankKind+"|"+step+"|v1";
 let raw=advancedBankCache.get(key);
 if(!raw){const rows=await tx`select questions from public.geti_advanced_question_sets where kind=${bankKind} and step=${step} and version=1 limit 1`;raw=rows[0]?.questions;if(!Array.isArray(raw)||raw.length!==150)throw Error("Question set unavailable");advancedBankCache.set(key,raw);}
 return advancedQuestions(kind,step,candidate,raw);
}
async function advancedPublic(tx:any,row:any,now:any,finalResult:any=null){
 if(!row)return {exists:false,server_now:new Date(now).toISOString()};
 const allSteps=Array.isArray(row.step_results)?row.step_results:[];
 const finished=!!row.finished_at;
 const unlockAt=finished?new Date(Math.max(new Date(row.unlock_at).getTime(),advancedReleaseAt(row.finished_at))).toISOString():row.unlock_at;
 const locked=!finalResult&&new Date(unlockAt).getTime()>new Date(now).getTime();
 const completed=releasedAdvancedSteps(allSteps,now,!!finalResult);
 const questions=finished||locked?[]:(await getAdvancedQuestions(tx,row.kind,Number(row.current_step),row.candidate_id)).map(q=>({id:q.id,subject:q.subject,coefficient:q.coefficient,question:q.question,options:q.options}));
 return {...advancedMetadata(row.kind),exists:true,candidate_id:row.candidate_id,kind:row.kind,step:Number(row.current_step),completed,answers:locked||finished?{}:row.answers,questions,locked,finished,unlock_at:unlockAt,server_now:new Date(now).toISOString(),result:finalResult,final:finished&&!locked?finalAdvanced(allSteps,row.kind):null};
}
async function advancedAction(req:Request,body:any,action:string){
 const token=(req.headers.get("Authorization")||"").replace(/^Bearer\s+/i,"").trim();
 if(!token)return json({error:"Verified GETI account required"},401);
 const {data,error}=await sb.auth.getUser(token),user=data?.user;
 if(error||!user?.email||!user.email_confirmed_at)return json({error:"Verified GETI account required"},401);
 const kind=advancedKind(body.program,body.exam_hours);
 if(!kind)return json({error:"Invalid advanced examination"},400);
 if(!registrationSql)return json({error:"Examination database unavailable"},503);
 const email=clean(user.email,254).toLowerCase(),candidate=clean(body.candidate_id,120),program=advancedProgram(kind),hours=advancedHours(kind);
 try{
  const response=await registrationSql.begin(async tx=>{
   await tx`set local role service_role`;
   await tx`select pg_advisory_xact_lock(hashtextextended(${user.id+"|advanced|"+kind},0))`;
   const blocked=await tx`select 1 from public.exam_blocked_emails where lower(trim(email))=${email} limit 1`;
   if(blocked.length)return {status:403,data:{error:"This account is blocked from examinations"}};
   const now=(await tx`select now() as now`)[0].now;
   const passedRows=await tx`select * from public.exam_results where (user_id=${user.id}::uuid or lower(trim(email))=${email}) and status='PASSED' order by created_at desc`;
   const passed=passedRows.find(r=>advancedKind(r.program,r.exam_hours)===kind);
   if(passed){
    if(await flatEnabled(tx)){
     const flat=await tx`select 1 from public.geti_flat_exam_attempts where candidate_id=${passed.candidate_id} and user_id=${user.id}::uuid limit 1`;
     if(flat.length)return {status:200,data:{flat:true,...flatMetadata(kind)}};
    }
    return {status:200,data:{...advancedMetadata(kind),exists:true,finished:true,result:passed,already_passed:true,completed:Array.isArray(passed.subjects)&&passed.subjects.every(s=>s.step)?passed.subjects:[],server_now:new Date(now).toISOString()}};
   }
   let rows=await tx`select a.* from public.geti_advanced_exam_attempts a join public.exam_registrations r using(candidate_id) where a.user_id=${user.id}::uuid and a.kind=${kind} and r.deleted_at is null and lower(trim(r.email))=${email} order by a.created_at desc limit 1 for update of a`;
   let row=rows[0]||null;
   let result=row?(await tx`select * from public.exam_results where candidate_id=${row.candidate_id} and user_id=${user.id}::uuid limit 1`)[0]||null:null;
   if(await flatEnabled(tx)){
    const oldComplete=!!row&&!!row.finished_at&&result?.status==="FAILED";
    if(!row||oldComplete){
     if(action==="advanced_status"){
      if(!row&&teachingInfo(kind)){
       const flat=await tx`select 1 from public.geti_flat_exam_attempts a join public.exam_registrations r using(candidate_id) where a.user_id=${user.id}::uuid and a.kind=${kind} and r.deleted_at is null limit 1`;
       if(!flat.length){
        const regs=await tx`select r.candidate_id,r.exam_name,r.exam_hours from public.exam_registrations r where lower(trim(r.email))=${email} and r.deleted_at is null and r.status='REGISTERED' and not exists(select 1 from public.exam_results e where e.candidate_id=r.candidate_id) and not exists(select 1 from public.geti_advanced_exam_attempts a where a.candidate_id=r.candidate_id) and not exists(select 1 from public.geti_flat_exam_attempts a where a.candidate_id=r.candidate_id) order by r.created_at desc`;
        if(regs.some(r=>advancedKind(r.exam_name,r.exam_hours)===kind))return {status:200,data:{exists:false,legacy:true,...advancedMetadata(kind)}};
       }
      }
      return {status:200,data:{flat:true,...flatMetadata(kind)}};
     }
     return {status:409,data:{error:"New examinations use the subject-based format. Refresh the website."}};
    }
   }
   if(teachingInfo(kind)&&!row){
    // Preserve existing classic registrations. Allow the original frontend to resume them, never overwrite them.
    const legacy=await tx`select r.candidate_id,r.exam_name,r.exam_hours from public.exam_registrations r where lower(trim(r.email))=${email} and r.deleted_at is null and r.status='REGISTERED' and not exists(select 1 from public.exam_results e where e.candidate_id=r.candidate_id) and not exists(select 1 from public.geti_advanced_exam_attempts a where a.candidate_id=r.candidate_id) and not exists(select 1 from public.geti_flat_exam_attempts a where a.candidate_id=r.candidate_id) order by r.created_at desc`;
    const hasLegacy=legacy.some(r=>advancedKind(r.exam_name,r.exam_hours)===kind);
    if(hasLegacy)return {status:200,data:{exists:false,legacy:true,...advancedMetadata(kind)}};
    if(!(await teachingEnabled(tx)))return {status:200,data:{exists:false,not_enabled:true,...advancedMetadata(kind)}};
    if(!(await teachingBankReady(tx,kind)))return {status:503,data:{error:"This ten-step examination is not yet available. No registration has been created."}};
   }
   if(action==="advanced_status")return {status:200,data:{...advancedMetadata(kind),...(await advancedPublic(tx,row,now,result))}};
   if(action==="advanced_start"){
    // Idempotent across tabs: a second request resumes the same examination.
    if(row&&!(body.restart===true&&row.finished_at&&result?.status==="FAILED"))return {status:200,data:await advancedPublic(tx,row,now,result)};
    if(teachingInfo(kind)&&(!(await teachingEnabled(tx))||!(await teachingBankReady(tx,kind))))return {status:503,data:{error:"New attempts are not available yet."}};
    const registration=body.registration||{},fullName=await accountRegistrationName(user.id),country=clean(registration.country,100),nationality=clean(registration.nationality,100);
    if(!fullName)return {status:409,data:{error:"Your GETI account has no full name. Contact GETI Administration."}};
    if(!fullName||!country||!nationality||registration.confirmed!==true)return {status:400,data:{error:"Full name, country, nationality and confirmation are required"}};
    const n=(await tx`select nextval('public.geti_registration_number_seq')::text as number`)[0].number;
    const id="GETI-REG-"+n,payload={candidate_id:id,full_name:fullName,email,country,nationality,phone:clean(registration.phone,60),institution:clean(registration.institution,180),exam_name:program,exam_category:"GETI Professional Examination",programme:program,option_track:hours+" Hours",subject:program,exam_hours:hours,status:"REGISTERED"};
    await tx`insert into public.exam_registrations ${tx(payload)}`;
    row=(await tx`insert into public.geti_advanced_exam_attempts(candidate_id,user_id,kind) values(${id},${user.id}::uuid,${kind}) returning *`)[0];
    return {status:200,data:await advancedPublic(tx,row,now)};
   }
   if(!row||candidate!==row.candidate_id)return {status:409,data:{error:"Resume your current registered examination"}};
   const step=Number(body.step),current=Number(row.current_step),completed=row.step_results;
   if(action==="advanced_submit"&&Number.isInteger(step)&&completed.some(s=>s.step===step))return {status:200,data:await advancedPublic(tx,row,now,result)};
   if(row.finished_at||new Date(row.unlock_at).getTime()>new Date(now).getTime()||step!==current)return {status:409,data:{error:"This step is not available yet",unlock_at:row.unlock_at}};
   if(action==="advanced_answer"){
    const id=clean(body.question_id,60),answer=body.answer;
    if(!Number.isInteger(answer)||answer<0||answer>3||!(await getAdvancedQuestions(tx,kind,current,candidate)).some(q=>q.id===id))return {status:400,data:{error:"Invalid question or answer"}};
    const answers={...row.answers,[id]:answer};
    await tx`update public.geti_advanced_exam_attempts set answers=${tx.json(answers)},updated_at=now() where candidate_id=${candidate}`;
    return {status:200,data:{saved:true,question_id:id,answer,answered:Object.keys(answers).length}};
   }
   if(action==="advanced_submit"){
    if(Object.keys(row.answers).length!==150)return {status:400,data:{error:"Answer all 150 questions before submitting this step"}};
    const scored={...scoreAdvancedStep(current,await getAdvancedQuestions(tx,kind,current,candidate),row.answers,kind),submitted_at:new Date(now).toISOString()},steps=[...completed,scored];
    row=(await tx`update public.geti_advanced_exam_attempts set step_results=${tx.json(steps)},answers='{}'::jsonb,current_step=${Math.min(10,current+1)},unlock_at=now()+interval '24 hours',finished_at=case when ${current}=10 then now() else null end,updated_at=now() where candidate_id=${candidate} returning *`)[0];
    return {status:200,data:await advancedPublic(tx,row,now)};
   }
   return {status:400,data:{error:"Invalid examination action"}};
  });
  return json(response.data,response.status);
 }catch(e:any){console.error("GETI advanced examination",action,e?.code||e?.name);return json({error:"Examination service temporarily unavailable. Your saved answers are retained. Please retry."},503);}
}

// One-sitting examinations: server-derived question order and subject scores.
// The existing ten-step table and its in-progress attempts remain untouched.
async function flatEnabled(tx:any){
 const rows=await tx`select enabled from public.geti_flat_exam_control where id=true limit 1`;
 return rows[0]?.enabled===true;
}
function flatMetadata(kind:string){
 const info=teachingInfo(kind);
 return {format:"subject-based-v1",subject_count:10,questions_per_subject:info?30:15,total_questions:info?300:150,pass_mark:info?90:60,program:advancedProgram(kind),exam_hours:advancedHours(kind)};
}
async function flatQuestionFormat(tx:any,candidate:string){
 const records=await tx`select metadata->>'flat_question_format' as format from public.exam_registrations where candidate_id=${candidate} limit 1`;
 return records[0]?.format==="mixed-v2"?"mixed-v2":"v1";
}
async function flatPublic(tx:any,row:any,kind:string,now:any,finalResult:any=null){
 const meta=flatMetadata(kind);
 if(!row)return {...meta,exists:false,server_now:new Date(now).toISOString()};
 const format=await flatQuestionFormat(tx,row.candidate_id),groups=flatQuestions(kind,row.candidate_id,format),completed=Array.isArray(row.subject_results)?row.subject_results:[];
 const subjectIndex=completed.length;
 return {...meta,exists:true,candidate_id:row.candidate_id,subject_names:groups.map(g=>g.subject),current_subject:subjectIndex+1,subjects:completed,questions:subjectIndex<10?publicFlatQuestions(groups[subjectIndex]):[],finished:subjectIndex===10,result:finalResult,server_now:new Date(now).toISOString()};
}
async function flatAction(req:Request,body:any,action:string){
 const token=(req.headers.get("Authorization")||"").replace(/^Bearer\s+/i,"").trim();
 if(!token)return json({error:"Verified GETI account required"},401);
 const {data,error}=await sb.auth.getUser(token),user=data?.user;
 if(error||!user?.email||!user.email_confirmed_at)return json({error:"Verified GETI account required"},401);
 const kind=advancedKind(body.program,body.exam_hours);
 if(!kind)return json({error:"Invalid examination"},400);
 if(!registrationSql)return json({error:"Examination database unavailable"},503);
 const email=clean(user.email,254).toLowerCase(),candidate=clean(body.candidate_id,120),program=advancedProgram(kind),hours=advancedHours(kind);
 try{
  const response=await registrationSql.begin(async tx=>{
   await tx`set local role service_role`;
   await tx`select pg_advisory_xact_lock(hashtextextended(${user.id+"|advanced|"+kind},0))`;
   if(!(await flatEnabled(tx)))return {status:409,data:{error:"This examination format is not yet available. Refresh the website."}};
   const blocked=await tx`select 1 from public.exam_blocked_emails where lower(trim(email))=${email} limit 1`;
   if(blocked.length)return {status:403,data:{error:"This account is blocked from examinations"}};
   const now=(await tx`select now() as now`)[0].now;
   const passedRows=await tx`select * from public.exam_results where (user_id=${user.id}::uuid or lower(trim(email))=${email}) and status='PASSED' order by created_at desc`;
   const passed=passedRows.find(r=>advancedKind(r.program,r.exam_hours)===kind);
   if(passed)return {status:200,data:{...flatMetadata(kind),exists:true,finished:true,result:passed,already_passed:true,subjects:passed.subjects||[]}};
   // Keep the original four students on their existing server-graded attempt.
   const oldRows=await tx`select a.candidate_id,a.finished_at,e.status as result_status from public.geti_advanced_exam_attempts a join public.exam_registrations r using(candidate_id) left join public.exam_results e on e.candidate_id=a.candidate_id where a.user_id=${user.id}::uuid and a.kind=${kind} and r.deleted_at is null and lower(trim(r.email))=${email} order by a.created_at desc limit 1`;
   if(oldRows[0]&&(!oldRows[0].finished_at||!oldRows[0].result_status))return {status:200,data:{legacy_advanced:true}};
   let row=(await tx`select a.* from public.geti_flat_exam_attempts a join public.exam_registrations r using(candidate_id) where a.user_id=${user.id}::uuid and a.kind=${kind} and r.deleted_at is null and lower(trim(r.email))=${email} order by a.created_at desc limit 1 for update of a`)[0]||null;
   let result=row?(await tx`select * from public.exam_results where candidate_id=${row.candidate_id} and user_id=${user.id}::uuid limit 1`)[0]||null:null;
   const existingFormat=row?await flatQuestionFormat(tx,row.candidate_id):"v1";
   if(existingFormat==="mixed-v2"&&body.question_format!=="mixed-v2")return {status:409,data:{error:"Refresh GETI to continue this examination with multiple-choice selections."}};
   if(action==="flat_status")return {status:200,data:await flatPublic(tx,row,kind,now,result)};
   if(action==="flat_start"){
    if(row&&!(body.restart===true&&row.finished_at&&result?.status==="FAILED"))return {status:200,data:await flatPublic(tx,row,kind,now,result)};
    const registration=body.registration||{},fullName=await accountRegistrationName(user.id),country=clean(registration.country,100),nationality=clean(registration.nationality,100);
    if(!fullName)return {status:409,data:{error:"Your GETI account has no full name. Contact GETI Administration."}};
    if(!fullName||!country||!nationality)return {status:400,data:{error:"Full name, country and nationality are required."}};
    const n=(await tx`select nextval('public.geti_registration_number_seq')::text as number`)[0].number;
    const id="GETI-REG-"+n;
    // Validate all ten groups before creating the registration.
    const format=body.question_format==="mixed-v2"?"mixed-v2":"v1";
    const groups=flatQuestions(kind,id,format),expected=teachingInfo(kind)?30:15;
    if(groups.length!==10||groups.some(g=>g.questions.length!==expected||new Set(g.questions.map(q=>q.id)).size!==expected))throw Error("Invalid examination bank");
    const payload={candidate_id:id,full_name:fullName,email,country,nationality,phone:clean(registration.phone,60),institution:clean(registration.institution,180),exam_name:program,exam_category:"GETI Professional Examination",programme:program,option_track:hours+" Hours",subject:program,exam_hours:hours,status:"REGISTERED",...(format==="mixed-v2"?{metadata:tx.json({flat_question_format:"mixed-v2"})}:{})};
    await tx`insert into public.exam_registrations ${tx(payload)}`;
    row=(await tx`insert into public.geti_flat_exam_attempts(candidate_id,user_id,kind) values(${id},${user.id}::uuid,${kind}) returning *`)[0];
    return {status:200,data:await flatPublic(tx,row,kind,now)};
   }
   if(!row||candidate!==row.candidate_id)return {status:409,data:{error:"Resume your current registered examination."}};
   if(action==="flat_submit_subject"){
    const completed=Array.isArray(row.subject_results)?row.subject_results:[],index=Number(body.subject_index);
    // A retry after a network interruption must not score the same subject twice.
    if(Number.isInteger(index)&&index>=0&&index<completed.length)return {status:200,data:await flatPublic(tx,row,kind,now,result)};
    if(row.finished_at||index!==completed.length||index>=10)return {status:409,data:{error:"This subject is not available."}};
    const group=flatQuestions(kind,row.candidate_id,existingFormat)[index],answers=body.answers;
    if(!answers||typeof answers!=="object"||Array.isArray(answers)||Object.keys(answers).length!==group.questions.length||group.questions.some(q=>!Object.hasOwn(answers,q.id)||!validFlatAnswer(q,answers[q.id])))return {status:400,data:{error:"Answer every question and select exactly the requested number of choices before submitting."}};
    const scored=scoreFlatSubject(group,answers),next=[...completed,scored],allAnswers={...row.answers,[String(index)]:answers};
    row=(await tx`update public.geti_flat_exam_attempts set subject_results=${tx.json(next)},answers=${tx.json(allAnswers)},finished_at=case when ${next.length}=10 then now() else null end,updated_at=now() where candidate_id=${candidate} returning *`)[0];
    return {status:200,data:await flatPublic(tx,row,kind,now)};
   }
   return {status:400,data:{error:"Invalid examination action"}};
  });
  return json(response.data,response.status);
 }catch(e:any){console.error("GETI subject examination",action,e?.code||e?.name);return json({error:"Examination service temporarily unavailable. Your saved progress is retained. Please retry."},503);}
}


// Administrative import of genuine, externally verified percentage-based assessments.
// It deliberately does not create an online attempt, auth account or student application.
async function manualAssessmentAction(req:Request,body:any,action:string){
 const secret=Deno.env.get("GOOGLE_SHEETS_SHARED_SECRET")||"";
 if(secret.length<16||req.headers.get("x-geti-internal")!==secret)return json({error:"Forbidden"},403);
 if(action==="admin_verified_assessment_config")return json({success:true,programmes:manualCatalog()});
 if(!registrationSql)return json({error:"Result database unavailable"},503);
 let v:any;
 try{v=validateManualAssessment(body.record);}catch(e){return json({error:e instanceof Error?e.message:"Invalid assessment"},400);}
 const fingerprint=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(JSON.stringify(v))))).map(x=>x.toString(16).padStart(2,"0")).join("");
 try{
  const output=await registrationSql.begin(async tx=>{
   await tx`set local role service_role`;
   await tx`select pg_advisory_xact_lock(hashtextextended(${"manual-request|"+v.requestId},0))`;
   // Share the existing classic examination email lock rather than racing live registrations.
   await tx`select pg_advisory_xact_lock(hashtextextended(${v.email},0))`;
   const kind=advancedKind(v.program,v.hours);
   if(kind){
    const profiles=await tx`select id::text as id from public.profiles where lower(trim(email))=${v.email} order by id`;
    for(const profile of profiles)await tx`select pg_advisory_xact_lock(hashtextextended(${profile.id+"|advanced|"+kind},0))`;
   }
   const prior=(await tx`select m.candidate_id,m.metadata,r.certificate_id,n.status as email_status from public.exam_registrations m join public.exam_results r on r.candidate_id=m.candidate_id left join public.exam_email_notifications n on n.candidate_id=m.candidate_id and n.notification_type='CERTIFICATE_DOCUMENTS' where m.metadata->>'source'='ADMIN_VERIFIED_ASSESSMENT' and m.metadata->>'request_id'=${v.requestId} and m.deleted_at is null limit 1`)[0];
   if(prior){
    if(prior.metadata.payload_sha256!==fingerprint)return {status:409,data:{error:"This request was already saved with different data. Restore the original values or contact Administration."}};
    return {status:200,data:{success:true,candidate_id:prior.candidate_id,certificate_id:prior.certificate_id,email_status:prior.email_status||"QUEUED",percentage:v.percentage,already_saved:true}};
   }
   // Existing requests were checked above; new hour-based manual issuance follows the current programme menu.
   if(!newHourRegistrationAllowed(v.program,v.hours))return {status:400,data:{error:"New hour-based assessments must use an available duration of at least 120 hours."}};
   if((await tx`select 1 from public.exam_blocked_emails where lower(trim(email))=${v.email} limit 1`).length)return {status:409,data:{error:"This email is blocked. Resolve the block first."}};
   const existing=await tx`select r.candidate_id,r.program,r.exam_hours,r.status,m.metadata from public.exam_results r left join public.exam_registrations m on m.candidate_id=r.candidate_id where lower(trim(r.email))=${v.email} and r.status='PASSED'`;
   const target=passedExamKey(v.program,v.hours);
   if(existing.some(r=>passedExamKey(r.program,r.exam_hours)===target&&(!allowsTwentyHourRetake(v.program,v.hours)||(r.metadata?.source==="ADMIN_VERIFIED_ASSESSMENT"&&r.metadata?.evidence_reference===v.reference))))return {status:409,data:{error:"A passed result or the same assessment reference already exists. Use the existing record; no duplicate was created."}};
   const active=await tx`select exam_name,exam_hours from public.exam_registrations where lower(trim(email))=${v.email} and deleted_at is null and status in ('REGISTERED','STARTED')`;
   if(active.some(r=>passedExamKey(r.exam_name,r.exam_hours)===target))return {status:409,data:{error:"A current student examination exists for this programme. Do not replace it with an administrative assessment."}};
   const n=(await tx`select nextval('public.geti_registration_number_seq')::text as number`)[0].number,candidate="GETI-REG-"+n;
   const metadata={source:"ADMIN_VERIFIED_ASSESSMENT",verified:true,evidence_reference:v.reference,request_id:v.requestId,payload_sha256:fingerprint,assessment_basis:"VERIFIED_PERCENTAGE"};
   await tx`insert into public.exam_registrations(candidate_id,full_name,email,nationality,country,exam_name,exam_category,programme,option_track,subject,exam_hours,status,metadata) values(${candidate},${v.name},${v.email},${v.nationality},${v.country},${v.program},'GETI Administration – verified assessment',${v.program},${v.hours+" Hours"},${v.program},${v.hours},'COMPLETED',${tx.json(metadata)})`;
   await tx`insert into public.exam_results(candidate_id,user_id,program,percentage,status,subjects,name,email,nationality,country,exam_hours) values(${candidate},null,${v.program},${v.percentage},'PASSED',${tx.json(v.subjects)},${v.name},${v.email},${v.nationality},${v.country},${v.hours})`;
   return {status:200,data:{success:true,candidate_id:candidate,percentage:v.percentage,certificate_id:null,email_status:"QUEUED"}};
  });
  return json(output.data,output.status);
 }catch(e:any){console.error("GETI verified assessment save failed",e?.code||e?.name);return json({error:e?.code==="23505"?"A result already exists. No duplicate was created.":"Assessment not saved. You can safely retry with the same row."},e?.code==="23505"?409:503);}
}

// Scheduled by the existing authenticated release job, independent of the student queue.
async function releaseOneManualAssessment(){
 if(!registrationSql)return;
 const pending=await registrationSql.begin(async tx=>{
  await tx`set local role service_role`;
  const rows=await tx`select r.candidate_id,r.certificate_id from public.exam_results r join public.exam_registrations m on m.candidate_id=r.candidate_id where r.status='PASSED' and m.status='COMPLETED' and m.deleted_at is null and m.metadata->>'source'='ADMIN_VERIFIED_ASSESSMENT' and m.metadata->>'verified'='true' and length(m.metadata->>'evidence_reference')>=3 and r.created_at+interval '3 hours'<=now() and (m.metadata->>'last_issue_attempt' is null or (m.metadata->>'last_issue_attempt')::timestamptz<=now()-interval '5 minutes') and not exists(select 1 from public.exam_email_notifications n where n.candidate_id=r.candidate_id and n.notification_type='CERTIFICATE_DOCUMENTS') order by m.created_at limit 1 for update of m skip locked`;
  if(!rows.length)return null;
  const row=rows[0];
  await tx`update public.exam_registrations set metadata=metadata||jsonb_build_object('last_issue_attempt',now()) where candidate_id=${row.candidate_id}`;
  return row;
 });
 if(!pending)return;
 try{
  const id=await issueCertificate(pending.candidate_id,true);
  if(!id)return;
  // Persist the email job before invoking the existing PDF/email worker.
  await registrationSql.begin(async tx=>{
   await tx`set local role service_role`;
   await tx`select pg_advisory_xact_lock(hashtextextended(${"manual-mail|"+pending.candidate_id},0))`;
   await tx`insert into public.exam_email_notifications(candidate_id,email,recipient_name,program,percentage,notification_type,sender_email,subject,status,attempts) select r.candidate_id,r.email,r.name,r.program,r.percentage,'CERTIFICATE_DOCUMENTS','certificate@getienglish.com','GETI Official Documents - PASSED - '||r.program,'PREPARING',0 from public.exam_results r where r.candidate_id=${pending.candidate_id} and r.status='PASSED' and r.certificate_id=${id} and not exists(select 1 from public.exam_email_notifications n where n.candidate_id=r.candidate_id and n.notification_type='CERTIFICATE_DOCUMENTS') on conflict do nothing`;
  });
  queueDocumentEmail(pending.candidate_id);
 }catch(e:any){console.error("GETI verified assessment issuance pending",e?.name||"Error");}
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: cors });
  }

  if (req.method !== "POST") {
    return json({ error: "Method not allowed" }, 405);
  }

  let body: any;

  try {
    body = await req.json();
  } catch {
    return json({ error: "Invalid JSON" }, 400);
  }

  const action = String(body?.action || "");
  if(action==="admin_verified_assessment_config"||action==="admin_verified_assessment_register")return manualAssessmentAction(req,body,action);
  if(["advanced_status","advanced_start","advanced_answer","advanced_submit"].includes(action))return advancedAction(req,body,action);
  if(["flat_status","flat_start","flat_submit_subject"].includes(action))return flatAction(req,body,action);

  // Server-only scheduled release; the browser never controls the release time.
  if (action === "release_due_certificates") {
    const jobKey=req.headers.get("x-geti-job-key")||"";
    if(jobKey.length<16)return json({error:"Forbidden"},403);
    const digest=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(jobKey)))).map(x=>x.toString(16).padStart(2,"0")).join("");
    const {data:jobAuth,error:jobAuthError}=await sb.from("geti_daily_dispatch_auth").select("secret_sha256").eq("id",1).single();
    if(jobAuthError||jobAuth?.secret_sha256!==digest)return json({error:"Forbidden"},403);
    if(!registrationSql)return json({error:"Result database unavailable"},503);
    try{
      const rows=await registrationSql.begin(async tx=>{
        await tx`set local role service_role`;
        return await tx`select r.candidate_id,r.program,r.exam_hours,r.percentage,r.name,r.email,r.nationality,r.country from public.exam_results r join public.geti_certificate_applications a on a.exam_result_id=r.id and a.user_id=r.user_id where r.status='PASSED' and coalesce(r.certificate_id,'') !~* '^GETI-CERT[0-9]{5,12}$' and a.status in ('SUBMITTED','APPROVED') and greatest(a.submitted_at,r.created_at)+interval '3 hours'<=now() and (a.status='APPROVED' or lower(coalesce(nullif(btrim(r.nationality),''),nullif(btrim(r.country),''),'')) not in ('','malagasy','malgache','madagascar','madagasikara')) order by a.submitted_at limit 100`;
      });
      const eligible=rows.filter(r=>Number(r.percentage)>=examPassMark(r.program,r.exam_hours)&&r.candidate_id&&r.name&&r.email&&(r.nationality||r.country)).slice(0,4);
      const results=await Promise.allSettled(eligible.map(async r=>{const id=await issueCertificate(r.candidate_id);if(!id)return false;queueDocumentEmail(r.candidate_id);return true;}));
      const manualTask=releaseOneManualAssessment().catch(()=>console.warn("GETI verified assessment queue unavailable"));
      const rt=(globalThis as any).EdgeRuntime;if(rt?.waitUntil)rt.waitUntil(manualTask);else await manualTask;
      return json({success:true,attempted:eligible.length,issued:results.filter(r=>r.status==="fulfilled"&&r.value===true).length,failed:results.filter(r=>r.status==="rejected").length});
    }catch(error){console.error("GETI scheduled release failure",error instanceof Error?error.name:"unknown");return json({error:"Scheduled release unavailable"},503);}
  }


  // ===================================================
  // REGISTER EXAM
  // ===================================================

  if (action === "register_exam" || action === "check_email") {
    const registering = action === "register_exam";
    const r = body?.registration || {};
    const targetAdvanced=advancedKind(r.exam_name,r.exam_hours);
    if(registering&&targetAdvanced&&!teachingInfo(targetAdvanced))return json({error:"Refresh the website to register for the current examination format."},409);
    const email = clean(registering ? r.email : body?.email,254).toLowerCase();
    const examName = clean(registering ? r.exam_name : body?.exam || body?.program,240);
    let fullName = "";
    if (!registering && !email) return json({blocked:false,exam_passed:false});
    if (registering && (!email || !clean(r.nationality,100) || !clean(r.country,100) || !examName)) return json({error:"Email, country, nationality and examination are required"},400);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({error:"Enter a valid email address"},400);
    try {
      const requestedHours = registering ? r.exam_hours : (body?.exam_hours ?? body?.hours ?? body?.examHours);
      let userId:string|null=null;
      if(registering){
        const token=(req.headers.get("Authorization")||"").replace(/^Bearer\s+/i,"").trim();
        if(!token)return json({error:"A verified GETI login session is required"},401);
        const {data:authData,error:authError}=await sb.auth.getUser(token);
        const user=authData?.user;
        if(authError||!user?.email||!user.email_confirmed_at)return json({error:"A verified GETI login session is required"},401);
        if(clean(user.email,254).toLowerCase()!==email)return json({error:"Use the email address of your signed-in GETI account."},403);
        userId=user.id;
        fullName=await accountRegistrationName(userId);
        if(!fullName)return json({error:"Your GETI account has no full name. Contact GETI Administration to complete your profile."},409);
      }
      const {block,passed} = await registrationCheck(email,examName,requestedHours,userId);
      if (block) return registering ? json({error:"This email is blocked from examinations",reason:block.reason||"",admin_blocked:true},403) : json({blocked:true,reason:block.reason||"",exam_passed:false});
      // Preserve the existing passed-exam lock. Do not issue a certificate as a side effect of a registration lookup.
      if (passed) return registering ? json({error:"You already passed this examination. A passed examination cannot be taken again.",exam_already_passed:true,certificate_id:passed.certificate_id||null},409) : json({blocked:false,exam_passed:true,certificate_id:passed.certificate_id||null});
      if (!registering) return json({blocked:false,exam_passed:false,passed_result:null,certificate_id:null});
      if (!registrationSql) throw new Error("Registration database connection unavailable");
      const teachingClassicRequested=!!teachingInfo(targetAdvanced);
      const candidateId = teachingClassicRequested?null:await registrationSql.begin(async tx => {
        await tx`set local role service_role`;
        const rows = await tx`select nextval('public.geti_registration_number_seq')::text as number`;
        return "GETI-REG-" + rows[0].number;
      });
      const payload = {
        candidate_id:candidateId,full_name:fullName,email,
        nationality:clean(r.nationality,100),country:clean(r.country,100),phone:clean(r.phone,60),institution:clean(r.institution,180),
        exam_name:examName,exam_category:clean(r.exam_category,80)||"General",school_level:clean(r.school_level,80),
        class_year:clean(r.class_year,100),programme:clean(r.programme,200),option_track:clean(r.option_track,100),subject:clean(r.subject,200),
        exam_hours:allowsTwentyHourRetake(examName,requestedHours)||isTwentyHours(r.exam_hours)?"20":clean(r.exam_hours,80)||null,status:"REGISTERED"
      };
      const sql = registrationSql;
      const saved = await sql.begin(async tx=>{
        await tx`set local role service_role`;
        await tx`select pg_advisory_xact_lock(hashtextextended(${email},0))`;
        const previous=await tx`select candidate_id,certificate_id,program,exam_hours from public.exam_results where (lower(trim(email))=${email} or user_id=${userId}::uuid) and status='PASSED' order by created_at desc`;
        const existing=allowsTwentyHourRetake(examName,requestedHours)?null:previous.find(row=>passedExamKey(row.program,row.exam_hours)===passedExamKey(examName,requestedHours));
        if(existing)return {passed:existing,registration:null};
        if(teachingClassicRequested&&await teachingEnabled(tx)){
          const legacy=await tx`select r.* from public.exam_registrations r where lower(trim(r.email))=${email} and r.deleted_at is null and r.status='REGISTERED' and not exists(select 1 from public.exam_results e where e.candidate_id=r.candidate_id) and not exists(select 1 from public.geti_advanced_exam_attempts a where a.candidate_id=r.candidate_id) and not exists(select 1 from public.geti_flat_exam_attempts a where a.candidate_id=r.candidate_id) order by r.created_at desc`;
          const existingLegacy=legacy.find(r=>advancedKind(r.exam_name,r.exam_hours)===targetAdvanced);
          if(existingLegacy)return {passed:null,registration:existingLegacy,legacy:true};
          return {passed:null,registration:null,tenStepRequired:true};
        }
        if(!newHourRegistrationAllowed(examName,requestedHours)){
          // Allow an existing unfinished/failed legacy attempt to be resumed, never create a new one.
          const prior=await tx`select r.* from public.exam_registrations r left join public.exam_results e on e.candidate_id=r.candidate_id where lower(trim(r.email))=${email} and r.deleted_at is null and ((r.status='REGISTERED' and e.candidate_id is null) or (e.status='FAILED' and (e.user_id is null or e.user_id=${userId}::uuid))) and not exists(select 1 from public.geti_flat_exam_attempts a where a.candidate_id=r.candidate_id) and not exists(select 1 from public.geti_advanced_exam_attempts a where a.candidate_id=r.candidate_id) order by r.created_at desc`;
          const resumable=prior.find((r:any)=>passedExamKey(r.exam_name,r.exam_hours)===passedExamKey(examName,requestedHours));
          if(resumable)return {passed:null,registration:resumable,legacy:true};
          return {passed:null,registration:null,hoursUnavailable:true};
        }
        if(!payload.candidate_id){
          const sequence=await tx`select nextval('public.geti_registration_number_seq')::text as number`;
          payload.candidate_id="GETI-REG-"+sequence[0].number;
        }
        const mixed=r.question_format==="mixed-v2"&&Number(passedExamKey(examName,requestedHours).split("|").pop())>=120;
        const rows = await tx`insert into public.exam_registrations ${tx(mixed?{...payload,metadata:tx.json({classic_question_format:"mixed-v2"})}:payload)} returning *`;
        return {passed:null,registration:rows[0]};
      });
      if(saved.passed)return json({error:"You already passed this examination. A passed examination cannot be taken again.",exam_already_passed:true,certificate_id:saved.passed.certificate_id||null},409);
      if(saved.hoursUnavailable)return json({error:"New hour-based examinations start at 120 hours. Select one of the current GETI examination options.",hours_unavailable:true},409);
      if(saved.tenStepRequired)return json({error:"Refresh the website to register for the current examination format."},409);
      return json({success:true,candidate_id:saved.registration.candidate_id,registration:saved.registration,...(saved.legacy?{resumed:true}:{})});
    } catch (err:any) {
      console.error("GETI registration database error",err?.code||err?.name||"unknown");
      return json({error:"Registration service temporarily unavailable. Please retry."},503);
    }
  }

  // ===================================================
  // SAVE EXAM RESULT
  // ===================================================



  // Confirmed email changes only: never write an unverified email to results.
  if (action === "finalize_registration_email_change") {
    const authHeader=req.headers.get("Authorization")||"";
    if(!authHeader.startsWith("Bearer "))return json({error:"Authentication required"},401);
    const {data:authData,error:authError}=await sb.auth.getUser(authHeader.slice(7).trim());
    const user=authData?.user;
    if(authError||!user||!user.email||!user.email_confirmed_at)
      return json({error:"A verified GETI login session is required"},401);
    const candidateId=clean(body?.candidate_id,120);
    const {data:reg,error:readError}=await sb.from("exam_registrations")
      .select("candidate_id,email,metadata,deleted_at").eq("candidate_id",candidateId).maybeSingle();
    if(readError)return json({error:readError.message},503);
    if(!reg||reg.deleted_at)return json({error:"Registration not found"},404);
    const metadata=(reg.metadata&&typeof reg.metadata==="object"&&!Array.isArray(reg.metadata))?reg.metadata:{};
    const oldEmail=String(reg.email||"").trim().toLowerCase();
    const verifiedEmail=String(user.email||"").trim().toLowerCase();
    const pending=String(metadata.geti_pending_email||"").trim().toLowerCase();
    if(oldEmail===verifiedEmail)return json({success:true,email:verifiedEmail,already_updated:true});
    if(!pending||pending!==verifiedEmail||metadata.geti_email_change_user_id!==user.id)
      return json({error:"New email verification is still pending or this is not your registration"},403);
    if(metadata.source==="ADMIN_VERIFIED_ASSESSMENT")return json({error:"Contact GETI Administration to change a verified assessment record."},409);
    const otherMeta={...metadata};
    delete otherMeta.geti_pending_email;
    delete otherMeta.geti_email_change_user_id;
    delete otherMeta.geti_email_change_requested_at;
    const {data:saved,error:saveError}=await sb.from("exam_registrations")
      .update({email:verifiedEmail,metadata:otherMeta})
      .eq("candidate_id",candidateId).eq("email",oldEmail).is("deleted_at",null)
      .select("candidate_id,email").maybeSingle();
    if(saveError||!saved)return json({error:saveError?.message||"Email change was not saved"},503);
    // Keep the same candidate and exam result, without touching scores or certificate ids.
    const {error:resultError}=await sb.from("exam_results").update({email:verifiedEmail})
      .eq("candidate_id",candidateId).eq("email",oldEmail);
    if(resultError)console.error("GETI registration email sync to exam_results:",resultError.message);
    const {error:profileError}=await sb.from("profiles").update({email:verifiedEmail})
      .eq("id",user.id);
    if(profileError)console.error("GETI registration profile email sync:",profileError.message);
    return json({success:true,email:verifiedEmail,registration:saved,
      result_email_synced:!resultError});
  }

  if (action === "edit_my_registration") {
    const authHeader=req.headers.get("Authorization")||"";
    if(!authHeader.startsWith("Bearer "))return json({error:"Authentication required"},401);
    const {data:authData,error:authError}=await sb.auth.getUser(authHeader.slice(7).trim());
    const user=authData?.user;
    if(authError||!user||!user.email)return json({error:"Invalid GETI login session"},401);
    const candidateId=clean(body?.candidate_id,120);
    if(!candidateId)return json({error:"Candidate ID required"},400);
    const {data:reg,error:readError}=await sb.from("exam_registrations")
      .select("candidate_id,email,full_name,status,metadata,deleted_at,exam_name,exam_hours,programme").eq("candidate_id",candidateId).maybeSingle();
    if(readError)return json({error:readError.message},503);
    if(!reg||reg.deleted_at||String(reg.email||"").toLowerCase()!==String(user.email).toLowerCase())
      return json({error:"Registration does not belong to your GETI account"},403);
    const details=body?.details||{};
    // Existing official identity is immutable through student registration edits.
    // Historical names are deliberately not rewritten.
    if(Object.hasOwn(details,"full_name")&&clean(details.full_name,160)!==clean(reg.full_name,160))
      return json({error:"Your registered full name cannot be changed. Contact GETI Administration for an official correction."},403);
    const nationality=clean(details.nationality,100),country=clean(details.country,100),
      phone=clean(details.phone,60);
    if(!nationality||!country)
      return json({error:"Nationality and country are required"},400);
    const metadata=(reg.metadata&&typeof reg.metadata==="object"&&!Array.isArray(reg.metadata))?reg.metadata:{};
    if(metadata.source==="ADMIN_VERIFIED_ASSESSMENT")return json({error:"Contact GETI Administration to change a verified assessment record."},409);
    const extra={...metadata};
    for(const [key,max] of Object.entries({
      city:100,postal_code:30,address:200,country_code:12,
      employment_status:90,job_title:120,education_level:120,preferred_language:90
    })) extra[key]=clean(details[key],Number(max));
    const newEmail=clean(details.email||reg.email,254).toLowerCase();
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail))
      return json({error:"Enter a valid email address"},400);
    const requestedChange=newEmail!==String(reg.email).toLowerCase();
    if(requestedChange){
      if(!user.email_confirmed_at)return json({error:"Verify your current account email first"},409);
      extra.geti_pending_email=newEmail;
      extra.geti_email_change_user_id=user.id;
      extra.geti_email_change_requested_at=new Date().toISOString();
    }
    const {data:passedIdentity,error:passedIdentityError}=await sb.from("exam_results")
      .select("nationality,country,certificate_id,status").eq("candidate_id",candidateId).eq("email",String(user.email).toLowerCase()).maybeSingle();
    if(passedIdentityError)return json({error:"Unable to verify the existing examination identity. Please retry."},503);
    if(passedIdentity?.status==="PASSED"&&!/^GETI-CERT\d{5,12}$/i.test(clean(passedIdentity.certificate_id,80))&&isMalagasyNationality(clean(passedIdentity.nationality,100)||clean(passedIdentity.country,100))&&!isMalagasyNationality(nationality||country))
      return json({error:"Nationality changes affecting pending certificate approval must be reviewed by GETI Administration."},409);
    const payload={nationality,country,phone,
      institution:clean(details.institution,180),metadata:extra};
    // A registered examination may be upgraded before submission. The owner,
    // candidate ID, programme and existing result lock are never changed.
    if (details.exam_hours != null) {
      if(!user.email_confirmed_at)return json({error:"Verify your account email first"},401);
      if(requestedChange)return json({error:"Save and verify your email separately before changing exam hours"},409);
      const target=Number(details.exam_hours), expected=Number(details.expected_exam_hours);
      if(!NEW_REGISTRATION_HOURS.includes(target)||!HISTORICAL_REGISTRATION_HOURS.includes(expected)||target<=expected)
        return json({error:"Select a higher supported examination hours option"},400);
      if(!registrationSql)return json({error:"Registration service temporarily unavailable"},503);
      try {
        const changed=await registrationSql.begin(async tx=>{
          await tx`set local role service_role`;
          await tx`select pg_advisory_xact_lock(hashtextextended(${clean(user.email,254).toLowerCase()},0))`;
          const rows=await tx`select * from public.exam_registrations where candidate_id=${candidateId} and deleted_at is null for update`;
          const locked=rows.length===1?rows[0]:null;
          if(!locked || clean(locked.email,254).toLowerCase()!==clean(user.email,254).toLowerCase())
            return {error:"Registration does not belong to this account",status:403};
          const oldHours=Number(String(locked.exam_hours||"").match(/^\s*(\d+)\s*(?:hours?)?\s*$/i)?.[1]);
          const base=clean(locked.programme,200);
          const title=clean(locked.exam_name,240);
          const prefix=title.match(/^(\d+)-Hour\s+(.+)$/i);
          if(!prefix||Number(prefix[1])!==oldHours||!base||/^(?:A2|English Proficiency|Expert|(?:French|Spanish|German|Japanese|Chinese|Korean) Language) Exam$/i.test(base))
            return {error:"This examination has fixed or separate assessment requirements",status:400};
          const result=await tx`select candidate_id from public.exam_results where candidate_id=${candidateId} limit 1`;
          if(locked.status!=="REGISTERED"||result.length)
            return {error:"Examination already submitted; the hours cannot be changed",status:409};
          const blocked=await tx`select email from public.exam_blocked_emails where lower(trim(email))=${clean(user.email,254).toLowerCase()} limit 1`;
          if(blocked.length)return {error:"This account is blocked from examinations",status:403};
          const originalMeta=(locked.metadata&&typeof locked.metadata==="object"&&!Array.isArray(locked.metadata))?locked.metadata:{};
          const sameUpgrade=oldHours===target&&Number(originalMeta.geti_hours_upgrade?.from)===expected&&Number(originalMeta.geti_hours_upgrade?.to)===target;
          if(oldHours!==expected&&!sameUpgrade)
            return {error:"The registered hours have changed. Reopen your saved examination before editing.",status:409};
          const newTitle=target+"-Hour "+prefix[2];
          const advancedAttempt=await tx`select 1 from public.geti_advanced_exam_attempts where candidate_id=${candidateId} limit 1`;
          if(advancedAttempt.length||(teachingInfo(advancedKind(newTitle,target))&&await teachingEnabled(tx)))return {error:"Ten-step examinations have a fixed registered programme and hours. Use the ten-step registration for a different programme.",status:409};
          const passed=await tx`select program,exam_hours from public.exam_results where (lower(trim(email))=${clean(user.email,254).toLowerCase()} or user_id=${user.id}::uuid) and status='PASSED'`;
          if(passed.some(x=>passedExamKey(x.program,x.exam_hours)===passedExamKey(newTitle,target)))
            return {error:"You already passed this examination. Use your existing result.",status:409};
          const amended={
            ...payload,exam_hours:String(target),exam_name:newTitle,subject:newTitle,option_track:target+" Hours",
            metadata:tx.json({...originalMeta,...extra,geti_hours_upgrade:{from:expected,to:target,updated_at:sameUpgrade?originalMeta.geti_hours_upgrade.updated_at:new Date().toISOString()}})
          };
          const updated=await tx`update public.exam_registrations set ${tx(amended)} where candidate_id=${candidateId} and status='REGISTERED' returning candidate_id,email,full_name,nationality,country,phone,institution,exam_name,exam_hours`;
          return {registration:updated[0]};
        });
        if(changed.error)return json({error:changed.error},changed.status);
        if(!changed.registration)return json({error:"Registration edit not saved"},503);
        return json({success:true,registration:changed.registration,email_verification_required:false,hours_updated:true});
      } catch(e:any) {
        console.error("GETI examination hours change error",e?.code||e?.name||"unknown");
        return json({error:"Unable to save the examination change. Your progress remains saved; please retry."},503);
      }
    }
    const {data:updated,error:updateError}=await sb.from("exam_registrations")
      .update(payload).eq("candidate_id",candidateId)
      .eq("email",String(user.email).toLowerCase()).is("deleted_at",null)
      .select("candidate_id,email,full_name,nationality,country,phone,institution").maybeSingle();
    if(updateError||!updated)return json({error:updateError?.message||"Registration edit not saved"},500);
    // Update candidate identity, not scores, answers or certificate IDs.
    const {error:resultError}=await sb.from("exam_results")
      .update({nationality,country,phone,institution:payload.institution})
      .eq("candidate_id",candidateId).eq("email",String(user.email).toLowerCase());
    if(resultError)console.error("GETI registration details sync:",resultError.message);
    return json({success:true,registration:updated,
      email_verification_required:requestedChange,pending_email:requestedChange?newEmail:null});
  }

  if (action === "save_result" || action === "advanced_finalize" || action==="flat_finalize") {
    let r = body?.result || {};
    let advanced:any=null,flat=false;
    const authHeader = req.headers.get("Authorization") || "";
    if (!authHeader.startsWith("Bearer ")) return json({error:"Authentication required"},401);
    const {data: authData, error: authError} = await sb.auth.getUser(authHeader.slice(7).trim());
    const user = authData?.user;
    if (authError || !user?.email || !user.email_confirmed_at) return json({error:"Verified GETI account required"},401);
    if (!registrationSql) return json({error:"Result database temporarily unavailable"},503);

    if(action==="flat_finalize"){
      try{
        const candidate=clean(body.candidate_id,120);
        const rows=await registrationSql.begin(async tx=>{
          await tx`set local role service_role`;
          return await tx`select a.*,r.email,r.full_name,r.nationality,r.country,r.phone,r.institution,r.exam_name,r.exam_hours from public.geti_flat_exam_attempts a join public.exam_registrations r using(candidate_id) where a.candidate_id=${candidate} and a.user_id=${user.id}::uuid and a.finished_at is not null and r.deleted_at is null limit 1`;
        });
        const a=rows[0],expected=a&&teachingInfo(a.kind)?30:15;
        if(!a||advancedKind(a.exam_name,a.exam_hours)!==a.kind||!Array.isArray(a.subject_results)||a.subject_results.length!==10||a.subject_results.some(s=>Number(s.totalQuestions)!==expected||!Number.isInteger(s.score)||s.score<0||s.score>expected))return json({error:"Complete all ten examination subjects first."},409);
        flat=true;
        r={id:a.candidate_id,email:a.email,name:a.full_name,program:a.exam_name,percentage:Math.round(a.subject_results.reduce((n,s)=>n+s.score,0)/(10*expected)*100),subjects:a.subject_results,nationality:a.nationality,country:a.country,phone:a.phone,institution:a.institution};
      }catch(e:any){console.error("GETI subject result finalization",e?.code||e?.name);return json({error:"Final result is not ready. Please retry."},503);}
    }
    if(action==="advanced_finalize"){
      try{
        const candidate=clean(body.candidate_id,120);
        const rows=await registrationSql.begin(async tx=>{
          await tx`set local role service_role`;
          return await tx`select a.*,r.email,r.full_name,r.nationality,r.country,r.phone,r.institution,r.exam_name,r.exam_hours,now() as db_now,exists(select 1 from public.exam_results e where e.candidate_id=a.candidate_id and e.user_id=a.user_id) as already_published from public.geti_advanced_exam_attempts a join public.exam_registrations r using(candidate_id) where a.candidate_id=${candidate} and a.user_id=${user.id}::uuid and a.finished_at is not null and r.deleted_at is null limit 1`;
        });
        const a=rows[0];
        if(!a||advancedKind(a.exam_name,a.exam_hours)!==a.kind)return json({error:"Complete all ten examination steps first"},409);
        const releaseAt=Math.max(new Date(a.unlock_at).getTime(),advancedReleaseAt(a.finished_at));
        if(!a.already_published&&new Date(a.db_now).getTime()<releaseAt)return json({error:"Your final result is under verification and will be available 24 hours after Step 10.",unlock_at:new Date(releaseAt).toISOString()},409);
        advanced=finalAdvanced(a.step_results,a.kind);
        r={id:a.candidate_id,email:a.email,name:a.full_name,program:a.exam_name,percentage:Math.floor(advanced.percentage),subjects:a.step_results,nationality:a.nationality,country:a.country,phone:a.phone,institution:a.institution};
      }catch(e:any){console.error("GETI advanced finalization",e?.code||e?.name);return json({error:"Final result is not ready. Please retry."},503);}
    }
    const email = clean(r.email, 254).toLowerCase();
    if (email !== clean(user.email,254).toLowerCase()) return json({error:"Result does not belong to this account"},403);
    const candidateId = clean(
      r.candidate_id || r.id,
      120
    );

    const program = clean(
      r.program || r.exam,
      240
    );

    const percentage = Number(r.percentage);

    const subjects = Array.isArray(r.subjects)
      ? r.subjects
      : [];

    if (
      !email ||
      !candidateId ||
      !program ||
      !Number.isFinite(percentage)
    ) {
      return json({
        error: "Missing result fields"
      }, 400);
    }

    if (percentage < 0 || percentage > 100) {
      return json({
        error: "Invalid percentage"
      }, 400);
    }

    let registration:any;
    try {
      const checked = await registrationSql.begin(async tx => {
        await tx`set local role service_role`;
        const blocked = await tx`select email,reason from public.exam_blocked_emails where lower(trim(email))=${email} limit 1`;
        const rows = await tx`select candidate_id,email,full_name,exam_name,exam_hours,nationality,country,phone,institution,metadata from public.exam_registrations where candidate_id=${candidateId} and deleted_at is null limit 2`;
        return {block:blocked[0],registration:rows.length===1?rows[0]:null};
      });
      if(checked.block) return json({error:"This email is blocked from examinations",admin_blocked:true},403);
      registration=checked.registration;
    } catch(e:any) {
      console.error("GETI result registration lookup failed",e?.code||e?.name);
      return json({error:"Result registration lookup temporarily unavailable"},503);
    }
    if(!registration || clean(registration.email,254).toLowerCase()!==email ||
       normalizeExam(registration.exam_name)!==normalizeExam(program))
      return json({error:"Candidate registration does not match this account and examination"},409);
    if(registration.metadata?.source==="ADMIN_VERIFIED_ASSESSMENT")return json({error:"This administrative assessment is already recorded and cannot be overwritten by an online examination."},409);
    if(!clean(registration.full_name,160))return json({error:"The saved registration has no verified name. Contact GETI Administration."},409);
    // Determine the subject count using the server-side registration, not a client flag.
    const rule=examSubjectRule(registration.exam_name,registration.exam_hours);
    const teachingAssessment=teachingInfo(advancedKind(registration.exam_name,registration.exam_hours));
    // Force all newly created advanced attempts through the authoritative grading route.
    if(teachingAssessment&&!advanced){
      const attempts=await registrationSql.begin(async tx=>{await tx`set local role service_role`;return await tx`select 1 from public.geti_advanced_exam_attempts where candidate_id=${candidateId} limit 1`;});
      if(attempts.length)return json({error:"Complete all ten server-graded steps before saving this exam."},409);
    }
    const isA2 = rule.kind === "a2";
    if(!flat&&!advanced&&teachingAssessment){
      const rows=await registrationSql.begin(async tx=>{await tx`set local role service_role`;return await tx`select 1 from public.geti_flat_exam_attempts where candidate_id=${candidateId} limit 1`;});
      if(rows.length)return json({error:"Submit all ten subjects for server-graded results."},409);
    }
    const expectedCount = advanced||flat ? 10 : rule.expectedCount;
    if(rule.special&&!advanced&&!flat)return json({error:"Complete the server-graded ten-step examination before a final result can be saved."},409);
    if(advanced&&((!rule.special&&!teachingAssessment)||subjects.length!==10))return json({error:"Invalid advanced examination result"},400);
    if (isA2 && (String(subjects[0]?.subject||"").trim().toLowerCase() !== "english a2" ||
       Number(subjects[0]?.totalQuestions ?? subjects[0]?.total ?? subjects[0]?.questions) !== 2)) {
      return json({error:"A2 examination requires the complete registered two-question English A2 subject"},400);
    }
    if (subjects.length !== expectedCount) {
      return json({
        error: `Exactly ${expectedCount} subjects are required for this examination`
      }, 400);
    }

    const computedPercentage =
      advanced ? Math.floor(advanced.percentage) : computePercentageFromSubjects(subjects, expectedCount);

    if (computedPercentage === null) {
      return json({
        error: "Invalid subject scores"
      }, 400);
    }

    if (
      Math.abs(
        computedPercentage - Math.round(percentage)
      ) > 1
    ) {
      return json({
        error:
          "Result percentage does not match the subject scores"
      }, 400);
    }

    const profile = {id:user.id};

    // Expert and English Proficiency: B1 minimum (60%); other exams retain 90%.
    const passMark = examPassMark(registration.exam_name,registration.exam_hours);
    const status =
      (advanced ? advanced.percentage : computedPercentage) >= passMark
        ? "PASSED"
        : "FAILED";

    if (!allowsTwentyHourRetake(registration.exam_name,registration.exam_hours)) {
      try {
        let existing =
          await findPassedExam(email, program,registration.exam_hours,user.id);

        if (
          existing &&
          existing.candidate_id !== candidateId
        ) {
          existing =
            await ensurePassedCertificate(existing);

          return json({
            success: true,
            result: existing,
            exam_locked_after_pass: true,
            already_passed: true,
            certificate_id:
              existing.certificate_id || null,
            email_notification: {
              sent: true,
              already_sent: true
            }
          });
        }
      } catch (e: any) {
        return json({
          error:
            e?.message ||
            "Unable to check examination status"
        }, 500);
      }
    }

    const payload = {
      user_id: user.id,
      exam_hours: allowsTwentyHourRetake(registration.exam_name,registration.exam_hours)||isTwentyHours(registration.exam_hours)?"20":clean(registration.exam_hours,80) || null,
      candidate_id: candidateId,
      program,
      percentage: computedPercentage,
      status,
      subjects,
      name: clean(registration.full_name, 160),
      email,
      nationality: clean(registration.nationality, 100) || clean(r.nationality, 100),
      country: clean(registration.country, 100) || clean(r.country, 100),
      phone: clean(r.phone, 60),
      institution: clean(r.institution, 180)
    };

    let data:any;
    try {
      data=await registrationSql.begin(async tx=>{
        await tx`set local role service_role`;
        await tx`select pg_advisory_xact_lock(hashtextextended(${email},0))`;
        const locked=await tx`select candidate_id,email,status,exam_name,exam_hours from public.exam_registrations where candidate_id=${candidateId} and deleted_at is null for update`;
        if(locked.length!==1 || clean(locked[0].email,254).toLowerCase()!==email || normalizeExam(locked[0].exam_name)!==normalizeExam(program)) throw new Error("Registration changed");
        const previous=await tx`select * from public.exam_results where (lower(trim(email))=${email} or user_id=${user.id}::uuid) and status='PASSED' order by created_at desc`;
        const alreadyPassed=allowsTwentyHourRetake(locked[0].exam_name,locked[0].exam_hours)?null:previous.find(row=>passedExamKey(row.program,row.exam_hours)===passedExamKey(locked[0].exam_name,locked[0].exam_hours));
        if(alreadyPassed)return alreadyPassed;
        const existing=await tx`select * from public.exam_results where candidate_id=${candidateId} for update`;
        if(existing.length && ((existing[0].user_id && existing[0].user_id!==user.id)||clean(existing[0].email,254).toLowerCase()!==email)) throw new Error("Result ownership mismatch");
        if(existing.length && existing[0].status==="PASSED") return existing[0];
        const dbPayload={...payload,subjects:tx.json(subjects)};
        const rows=await tx`insert into public.exam_results ${tx(dbPayload)} on conflict(candidate_id) do update set user_id=excluded.user_id, exam_hours=excluded.exam_hours, program=excluded.program, percentage=excluded.percentage, status=excluded.status, subjects=excluded.subjects, name=excluded.name, email=excluded.email, nationality=excluded.nationality, country=excluded.country, phone=excluded.phone,institution=excluded.institution returning *`;
        await tx`update public.exam_registrations set status='COMPLETED' where candidate_id=${candidateId}`;
        return rows[0];
      });
    } catch(e:any) {
      console.error("GETI result save failed",e?.code||e?.name);
      if(e?.code==="23505"&&!allowsTwentyHourRetake(registration.exam_name,registration.exam_hours)){
        const existing=await findPassedExam(email,program,registration.exam_hours,user.id);
        if(existing) return json({success:true,result:await ensurePassedCertificate(existing),already_passed:true,exam_locked_after_pass:true});
      }
      return json({error:"Result was not saved. Please retry result sync."},503);
    }
    if(data.candidate_id!==candidateId){
      // Another device completed the same examination while this attempt was open.
      const existing=await ensurePassedCertificate(data);
      return json({success:true,result:existing,already_passed:true,exam_locked_after_pass:true,certificate_id:existing.certificate_id||null});
    }
    if(data.status!==status || Number(data.percentage)!==computedPercentage) {
      // A result may already exist from an earlier attempt. Still retry Sheet issuance
      // so a transient Google Apps Script/secret failure does not leave it pending forever.
      try {
        const recovered = await ensurePassedCertificate(data);
        return json({success:true,result:recovered,certificate_id:recovered?.certificate_id||null,already_saved:true,
          certificate_pending:status==="PASSED" && !recovered?.certificate_id});
      } catch (retryError:any) {
        console.error("GETI certificate retry failed for already-saved result",retryError?.message||retryError?.name);
        return json({success:true,result:data,certificate_id:data.certificate_id||null,already_saved:true,
          certificate_pending:status==="PASSED",certificate_issue_error:"Certificate issuance is pending; retry the result sync."});
      }
    }


    // ---------------- CERTIFICATE ID ----------------

    let certificateId: string | null = null;
    let certificateIssueError: string | null = null;

    if (status === "PASSED") {
      try {
        certificateId =
          await issueCertificate(candidateId);

        data = {
          ...data,
          certificate_id: certificateId
        };
      } catch (e: any) {
        certificateIssueError =
          e?.message || String(e);

        console.error(
          "GETI automatic certificate issuance failed:",
          certificateIssueError
        );
      }
    }

    // Issuance itself writes the authoritative Google Sheet; no second webhook.
    const malagasyCandidate = isMalagasyNationality(data.nationality || data.country);
    const certificateSource = certificateId
      ? (malagasyCandidate ? "ADMIN_APPROVED" : "SUPABASE_AUTO")
      : (malagasyCandidate ? "ADMIN_REVIEW" : "PENDING");
    const googleSheetsSync = {
      synced: status === "PASSED" && !!certificateId,
      configured: !!Deno.env.get("GOOGLE_SHEETS_SHARED_SECRET"),
      ...(malagasyCandidate && !certificateId ? {admin_review_required:true} : {}),
      ...(certificateIssueError ? {error:certificateIssueError} : {})
    };

    // ---------------- PASSED EMAIL ----------------

    let emailNotification: any = null;

    if (status === "PASSED") {
      try { emailNotification =
        await notifyPassedStudent({
          email,
          name: clean(data.name, 160) || "Student",
          program,
          percentage: computedPercentage,
          candidateId,
          userId: profile?.id || null,
          certificateId,
          nationality: data.nationality,
          country: data.country,
          subjects
        }); } catch (err:any) { console.error("GETI notification failed after result saved",err?.code||err?.name); emailNotification={sent:false,error:"Email notification failed; result saved"}; }
    }

    return json({
      success: true,
      result: data,
      certificate_id: certificateId,
      certificate_source: certificateSource,
      certificate_pending:
        status === "PASSED" && !certificateId,
      certificate_issue_error:
        certificateIssueError,
      exam_locked_after_pass:
        status === "PASSED" && !allowsTwentyHourRetake(registration.exam_name,registration.exam_hours),
      email_blocked_after_exam: false,
      email_notification: emailNotification,
      google_sheets_sync: googleSheetsSync
    });
  }

  // ===================================================
  // ATTACH CERTIFICATE ID
  // ===================================================

  if (action === "attach_certificate_id") {
    const authHeader = req.headers.get("Authorization") || "";
    if (!authHeader.startsWith("Bearer ")) return json({error:"Authentication required"},401);
    const {data: authData, error: authError} = await sb.auth.getUser(authHeader.slice(7).trim());
    const user = authData?.user;
    if (authError || !user?.id || !user?.email) return json({error:"Invalid or expired session"},401);
    const candidateId = clean(body?.candidate_id,120);
    if (!candidateId) return json({error:"Candidate ID required"},400);
    if (!registrationSql) return json({error:"Result database unavailable"},503);
    try {
      const rows = await registrationSql.begin(async tx => {
        await tx`set local role service_role`;
        return await tx`select r.candidate_id,r.user_id,r.email,r.status,r.certificate_id,exists(select 1 from public.geti_certificate_applications a where a.exam_result_id=r.id and a.user_id=r.user_id and a.status in ('SUBMITTED','APPROVED')) as application_completed from public.exam_results r where r.candidate_id = ${candidateId} limit 1`;
      });
      const row = rows[0];
      if (!row || !user.email_confirmed_at || String(row.status || "").toUpperCase() !== "PASSED" || (row.user_id ? String(row.user_id)!==String(user.id) : String(row.email || "").trim().toLowerCase()!==String(user.email).trim().toLowerCase())) return json({error:"A PASSED examination belonging to this account is required"},403);
      if (!/^GETI-CERT\d{5,12}$/i.test(clean(row.certificate_id,80)) && !row.application_completed) return json({success:false,pending:true,error:"Complete TAKE MY CERTIFICATE before certificate issuance."},409);
      const certificateId = await issueCertificate(candidateId);
      if (!certificateId) return json({success:false,pending:true,error:"The GETI team is reviewing your application. Official documents are available after 3 hours, provided all requirements are met and any required approval is complete."},202);
      queueDocumentEmail(candidateId);
      return json({success:true,certificate_id:certificateId,source:"official_google_sheets"});
    } catch (e:any) {
      console.error("GETI authenticated certificate attachment failed", clean(candidateId,120), clean(e?.message || e?.name || "issuance failed",240));
      return json({success:false,error:clean(e?.message || "Official certificate issuance failed",240)},503);
    }
  }

  // ===================================================
  // RETRY PASSED EMAIL
  // ===================================================

  if (action === "retry_my_pass_email") {
    const authHeader =
      req.headers.get("Authorization") || "";

    if (!authHeader.startsWith("Bearer ")) {
      return json({
        error: "Authentication required"
      }, 401);
    }

    const {
      data: session,
      error: authErr
    } = await sb.auth.getUser(
      authHeader.slice(7).trim()
    );

    const user = session?.user;

    if (authErr || !user || !user.email) {
      return json({
        error: "Invalid session"
      }, 401);
    }

    const candidateId =
      clean(body?.candidate_id, 120);

    if (!candidateId) {
      return json({
        error: "Candidate ID required"
      }, 400);
    }

    const {
      data: record,
      error: readErr
    } = await sb
      .from("exam_results")
      .select(
        "candidate_id,user_id,email,name,program,percentage,status,certificate_id,subjects,nationality,country"
      )
      .eq("candidate_id", candidateId)
      .maybeSingle();

    if (readErr) {
      return json({
        error: "Unable to read examination result"
      }, 503);
    }

    if (
      !record ||
      record.status !== "PASSED" ||
      String(record.email || "").toLowerCase() !==
        String(user.email).toLowerCase() ||
      (record.user_id && record.user_id !== user.id)
    ) {
      return json({
        error:
          "A PASSED examination belonging to this account is required"
      }, 403);
    }

    const {
      data: notification,
      error: noteErr
    } = await sb
      .from("exam_email_notifications")
      .select("status,sent_at,attempts")
      .eq("candidate_id", candidateId)
      .eq("notification_type", "EXAM_PASSED")
      .maybeSingle();

    if (noteErr) {
      return json({
        error: "Unable to read notification status"
      }, 503);
    }

    if (
      notification?.status === "SENT" ||
      notification?.sent_at
    ) {
      return json({
        success: true,
        email_notification: {
          sent: true,
          already_sent: true
        }
      });
    }

    if (Number(notification?.attempts || 0) >= 5) {
      return json({
        error:
          "Email retry limit reached. Contact GETI Administration."
      }, 429);
    }

    if (
      !Deno.env.get("BREVO_API_KEY") &&
      !Deno.env.get("SENDINBLUE_API_KEY")
    ) {
      return json({
        success: false,
        email_notification: {
          sent: false,
          configured: false,
          error:
            "GETI email provider API key is not configured"
        }
      }, 503);
    }

    const result = await notifyPassedStudent({
      email: String(record.email),
      name: String(record.name || "Student"),
      program: String(record.program),
      percentage: Number(record.percentage),
      candidateId: String(record.candidate_id),
      userId: record.user_id || user.id,
      certificateId: record.certificate_id || null,
      nationality: record.nationality,
      country: record.country,
      subjects: record.subjects || []
    });

    return json({
      success: !!result?.sent,
      email_notification: result
    }, result?.sent ? 200 : 503);
  }

  // ===================================================
  // GET MY RESULTS
  // ===================================================

  if (action === "get_my_results") {
    const authHeader =
      req.headers.get("Authorization") || "";

    if (!authHeader.startsWith("Bearer ")) {
      return json({
        error: "Authentication required"
      }, 401);
    }

    const token =
      authHeader.slice(7).trim();

    const {
      data: authData,
      error: authError
    } = await sb.auth.getUser(token);

    const user = authData?.user;

    if (authError || !user || !user.email) {
      return json({
        error: "Invalid or expired session"
      }, 401);
    }

    const email =
      String(user.email).trim().toLowerCase();

    // Read via the existing server-side PostgreSQL connection to avoid
    // PostgREST PGRST303 failures after API/JWT key rotation. The student's
    // JWT is validated above; these queries are strictly scoped to that user.
    try {
      if (!registrationSql) throw new Error("Server database connection unavailable");
      const rows = await registrationSql.begin(async tx => {
        await tx`set local role service_role`;
        if(user.email_confirmed_at)await tx`update public.exam_results r set user_id=${user.id}::uuid from public.exam_registrations m where r.user_id is null and r.certificate_id ~* '^GETI-CERT[0-9]{5,12}$' and lower(trim(r.email))=${email} and m.candidate_id=r.candidate_id and m.deleted_at is null and m.metadata->>'source'='ADMIN_VERIFIED_ASSESSMENT' and m.metadata->>'verified'='true' and lower(trim(m.email))=${email}`;
        const owned = await tx`
          select id::text as id, candidate_id, user_id::text as user_id,
                 certificate_id, program, percentage, status, subjects,
                 created_at, name, nationality, country, exam_hours, email
          from public.exam_results
          where user_id = ${user.id}::uuid
          order by created_at desc
        `;
        let legacy:any[] = [];
        if (user.email_confirmed_at) {
          legacy = await tx`
            select id::text as id, candidate_id, user_id::text as user_id,
                   certificate_id, program, percentage, status, subjects,
                   created_at, name, nationality, country, exam_hours, email
            from public.exam_results
            where user_id is null and lower(trim(email)) = ${email}
              and (coalesce(certificate_id,'') ~* '^GETI-CERT[0-9]{5,12}$' or not exists(select 1 from public.exam_registrations m where m.candidate_id=exam_results.candidate_id and m.metadata->>'source'='ADMIN_VERIFIED_ASSESSMENT'))
            order by created_at desc
          `;
        }
        return [...owned, ...legacy];
      });
      const byId = new Map<string, any>();
      for (const row of rows) {
        const key = String(row.id || row.candidate_id || "");
        if (key && !byId.has(key)) byId.set(key, row);
      }
      const results = [...byId.values()].sort((a,b) =>
        (Date.parse(String(b.created_at || "")) || 0) -
        (Date.parse(String(a.created_at || "")) || 0)
      );
      return json({success:true, results});
    } catch (err:any) {
      console.error("GETI my results database error", err?.code || err?.name || "unknown");
      return json({error:"Unable to load results",code:"RESULTS_DB_UNAVAILABLE"},503);
    }
  }

  return json({
    error: "Unknown action"
  }, 400);
});


