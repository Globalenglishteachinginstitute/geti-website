import { createClient } from "https://esm.sh/@supabase/supabase-js@2.112.4";
const supabaseUrl = Deno.env.get("SUPABASE_URL");
function serverKey() {
  try {
    const keys = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}");
    if (keys.default) return String(keys.default);
    const first = Object.values(keys)[0];
    if (first) return String(first);
  } catch {}
  return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
}
// A bounded, short-lived cache only holds successful, exact official matches.
const verifiedMatches = new Map<string,{expires:number,promise:Promise<string|null>}>();
const MATCH_TTL=90000;
const MAX_CACHE=256;
const LOOKUP_CONCURRENCY=3;
const LOOKUP_BUDGET_MS=26000;
const allowedOrigins = new Set(["https://getienglish.com", "https://www.getienglish.com"]);
Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin") || "";
  const allowed = allowedOrigins.has(origin);
  const corsOrigin = allowed ? origin : "https://getienglish.com";
  const headers = {
    "Access-Control-Allow-Origin": corsOrigin,
    "Access-Control-Allow-Headers": "authorization, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Max-Age": "86400",
    "Cache-Control": "no-store",
    "Content-Type": "application/json",
    "Vary": "Origin"
  };
  const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers });
  if (req.method === "OPTIONS") return new Response(null, { status: allowed ? 204 : 403, headers });
  if (req.method !== "POST" || !allowed) return json({ error: "Not allowed" }, 403);
  const auth = req.headers.get("authorization") || "";
  if (!auth.startsWith("Bearer ")) return json({ error: "Authentication required" }, 401);
  if (!supabaseUrl || !serverKey()) {
    console.error("GETI examination certificate lookup configuration missing", { url: !!supabaseUrl, key: !!serverKey() });
    return json({ error: "Certificate service is not configured" }, 503);
  }
  let user;
  const sb = createClient(supabaseUrl, serverKey(), { auth: { persistSession: false, autoRefreshToken: false } });
  try {
    const result = await sb.auth.getUser(auth.slice(7));
    if (result.error || !result.data.user) return json({ error: "Invalid session" }, 401);
    user = result.data.user;
  } catch (e) {
    console.error("GETI examination certificate session validation failed", e instanceof Error ? e.message : String(e));
    return json({ error: "Unable to validate student session" }, 503);
  }
  try {
    // Google Sheet is the official registry and source of Certificate IDs.
    // Supabase only retrieves and stores the exact ID already assigned to this
    // student's matching name + nationality + programme row. It never allocates IDs.
    const {data:resultRows,error:resultError}=await sb.from("exam_results").select("id,candidate_id,name,nationality,country,program,exam_hours,created_at,certificate_id").eq("user_id",user.id).eq("status","PASSED").order("created_at",{ascending:true});
    if(resultError)throw resultError;
    const rows=(resultRows||[]).map(({id,country,nationality,...r})=>({...r,exam_result_id:String(id),nationality:String(nationality||"").trim()||country}));
    const norm = (v: unknown) => String(v ?? "").normalize("NFKC").trim()
      .replace(/\s+/g, " ").toUpperCase();
    const idOk = (v: unknown) => /^GETI-CERT\d{5,12}$/i.test(String(v ?? "").trim());
    const hours = (v: unknown) => {
      const s = norm(v);
      const m = s.match(/(?:^|\D)(\d{1,4})\s*[-–—]?\s*(?:HOURS?|HRS?|H)(?=\b|THIS)/);
      if (m) return Number(m[1]);
      return /^\d{1,4}$/.test(s) ? Number(s) : null;
    };
    const cleanProgram = (v: unknown) => norm(v)
      .replace(/\b\d{1,4}\s*[-–—]?\s*(?:HOURS?|H)\b/g, " ")
      .replace(/\b(EXAMINATION|EXAM|CERTIFICATE|CERT|COURSE|PROGRAMME|PROGRAM|PASSED)\b/g, " ")
      .replace(/&/g," AND ")
      .replace(/[^A-Z0-9]+/g," ").trim().replace(/\s+/g," ");
    const aliases: Record<string,string> = {
      "TEACHING ENGLISH AS A FOREIGN LANGUAGE":"TEFL",
      "TEACHING ENGLISH TO SPEAKERS OF OTHER LANGUAGES":"TESOL",
      "TEACHING ENGLISH TO YOUNG LEARNERS":"TEYL",
      "TEACHING ENGLISH AS A SECOND LANGUAGE":"TESL",
      "TEACHING ENGLISH AS AN ADDITIONAL LANGUAGE":"TEAL"
    };
    const family = (v: unknown) => {
      let s = cleanProgram(String(v ?? "").split(/This certificate confirms/i)[0].replace(/(TEFL|TESOL|TEYL|TESL|TEAL)(?=\d)/gi,"$1 ").replace(/HOURS?(?=[A-Za-z])/gi,"Hours "));
      s=s.replace(/\b(TEFL|TESOL|TEYL|TESL|TEAL)\s+\1\b/g,"$1");
      for(const [full,short] of Object.entries(aliases)) {
        s=s.replace(new RegExp("\\b"+full+"\\b","g"),short);
      }
      const words=s.split(" ").filter(Boolean);
      const half=words.length/2;
      if(Number.isInteger(half)&&words.slice(0,half).join(" ")===words.slice(half).join(" ")) s=words.slice(0,half).join(" ");
      return s;
    };
    async function sheetMatches(r: any, timeoutMs:number) {
      const name = String(r.name || "").trim();
      const nationality = String(r.nationality || "").trim();
      if (!name || !nationality) return [];
      const endpoint = "https://script.google.com/macros/s/AKfycbzQ_YczGnSdh4GJZ73XTt8LfrUtdjJFAlUZGUx3Chhlk-0Es3rskQkun5LgrZYhkKRF/exec";
      const cachedId = idOk(r.certificate_id) ? norm(r.certificate_id) : "";
      if(!cachedId)return [];
      const url = endpoint + "?type=id&value=" + encodeURIComponent(cachedId);
      const response = await fetch(url, { method: "GET", redirect: "follow", cache: "no-store", signal: AbortSignal.timeout(timeoutMs) });
      if (!response.ok) throw new Error("Google Sheet lookup HTTP " + response.status);
      const raw = await response.text();
      let payload: any;
      try { payload = JSON.parse(raw); } catch { throw new Error("Google Sheet lookup returned invalid JSON"); }
      const results = Array.isArray(payload) ? payload : (payload?.success === true && Array.isArray(payload.results) ? payload.results : []);
      const normalizedNationality=(v:unknown)=>/^(MALAGASY|MALGACHE|MADAGASCAR|MADAGASIKARA)$/.test(norm(v))?"MADAGASCAR":norm(v);
      const studentName = norm(name), studentNationality = normalizedNationality(nationality);
      const studentFamily = family(r.program);
      const studentHours = hours(r.exam_hours) ?? hours(r.program);
      if (!Array.isArray(payload) && payload?.success !== true) throw new Error("Official register returned an error");
      return results.filter((x: any) => {
        const sheetId = x.id || x.certificate_id;
        if (!idOk(sheetId) || (cachedId && norm(sheetId)!==cachedId) || norm(x.name) !== studentName || normalizedNationality(x.nationality || x.country) !== studentNationality) return false;
        const fields = [x.certificate, x.type, x.program, x.exam, x.course].filter(Boolean);
        const sheetProgramText = fields.join(" ");
        if (!studentFamily || !fields.some((v:any)=>family(v)===studentFamily) && family(sheetProgramText)!==studentFamily) return false;
        const declaredHours = [...new Set([x.exam_hours,x.hours,...fields].map(hours).filter(v=>v!==null))];
        if (declaredHours.length > 1) return false;
        const sheetHours = declaredHours[0] ?? null;
        if (studentHours !== null && sheetHours !== studentHours) return false;
        return true;
      });
    }
    // A certificate ID must already be issued. Never search by name for an unissued result.
    // Reuse only a successful exact match for this user and unchanged result for 90 seconds.
    const deadline=Date.now()+LOOKUP_BUDGET_MS;
    function confirmedId(r:any):Promise<string|null>{
      const key=JSON.stringify([user.id,r.exam_result_id,norm(r.certificate_id),norm(r.name),norm(r.nationality),norm(r.program),r.exam_hours]);
      const now=Date.now(),cached=verifiedMatches.get(key);
      if(cached&&cached.expires>now)return cached.promise;
      if(cached)verifiedMatches.delete(key);
      const timeout=Math.min(8000,deadline-now);
      if(timeout<500)return Promise.resolve(null);
      while(verifiedMatches.size>=MAX_CACHE){const first=verifiedMatches.keys().next().value;if(first===undefined)break;verifiedMatches.delete(first);}
      const entry={expires:now+MATCH_TTL,promise:Promise.resolve(null) as Promise<string|null>};
      entry.promise=sheetMatches(r,timeout).then(matches=>{
        const id=matches.length===1?norm(matches[0].id||matches[0].certificate_id):null;
        if(!id||!idOk(id)){if(verifiedMatches.get(key)===entry)verifiedMatches.delete(key);return null;}
        entry.expires=Date.now()+MATCH_TTL;return id;
      }).catch(error=>{if(verifiedMatches.get(key)===entry)verifiedMatches.delete(key);throw error;});
      verifiedMatches.set(key,entry);return entry.promise;
    }
    const certificatesByIndex:Array<any>=new Array(rows.length);
    const pendingByIndex:Array<any>=new Array(rows.length);
    let cursor=0;
    async function worker(){
      for(;;){
        const index=cursor++;if(index>=rows.length)return;
        const r=rows[index],pending=(reason:string)=>{pendingByIndex[index]={exam_result_id:r.exam_result_id,program:r.program,reason};};
        if(!idOk(r.certificate_id)){pending("Certificate issuance is pending");continue;}
        if(Date.now()>=deadline){pending("Official register lookup will be retried");continue;}
        try{
          const id=await confirmedId(r);
          if(!id){pending("No confirmed unique official register match or lookup pending");continue;}
          if(String(r.name||"").trim()&&String(r.program||"").trim())certificatesByIndex[index]={...r,certificate_id:id,id};
        }catch(lookupError){
          console.warn("Official Google Sheet lookup unavailable",r.exam_result_id,lookupError instanceof Error?lookupError.message:String(lookupError));
          pending("Google Sheet lookup temporarily unavailable");
        }
      }
    }
    await Promise.all(Array.from({length:Math.min(LOOKUP_CONCURRENCY,rows.length)},()=>worker()));
    const certificates=certificatesByIndex.filter(Boolean),pending=pendingByIndex.filter(Boolean);

    return json({ certificates, pending });

  } catch (e) {
    console.error("GETI examination certificate database lookup failed", e instanceof Error ? e.message : String(e));
    return json({ error: "Unable to load GETI examination certificates" }, 500);
  }
});