import { createClient } from 'npm:@supabase/supabase-js@2'
const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization,apikey,content-type,x-client-info','Content-Type':'application/json','Cache-Control':'no-store'}
const env=(name:string)=>Deno.env.get(name)!
const digest=async(text:string)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text))),x=>x.toString(16).padStart(2,'0')).join('')
Deno.serve(async req=>{
 const reply=(data:object,status=200)=>new Response(JSON.stringify(data),{headers,status})
 if(req.method==='OPTIONS')return reply({})
 if(req.method!=='POST')return reply({error:'POST required'},405)
 try{
 const {email,name,password}=await req.json()
 if(typeof email!=='string'||email.length>254||!/^\S+@[^@\s]+\.[^@\s]+$/.test(email)||email.toLowerCase().endsWith('.invalid')||typeof name!=='string'||!name.trim()||name.length>80||typeof password!=='string'||password.length<8||new TextEncoder().encode(password).length>72)return reply({error:'Check your name, email and password (8–72 bytes).'})
 const admin=createClient(env('SUPABASE_URL'),env('SUPABASE_SERVICE_ROLE_KEY'),{auth:{persistSession:false,autoRefreshToken:false}})
 const ip=req.headers.get('cf-connecting-ip')||req.headers.get('x-forwarded-for')?.split(',')[0]||'unknown'
 const {data:allowed,error:rateError}=await admin.rpc('ep_signup_allowed',{ip_hash:await digest(ip)})
 if(rateError||!allowed)return reply({error:'Registration temporarily unavailable. Please try later.'})
 // Non-deliverable internal login identifier only. Never confirm the supplied email.
 const alias=await digest('geti-practice-v1:'+email.trim().toLowerCase())+'@practice.invalid'
 const {error}=await admin.auth.admin.createUser({email:alias,password,email_confirm:true,app_metadata:{geti_scope:'practice'},user_metadata:{full_name:name.trim()}})
 if(error)return reply({error:['email_exists','user_already_exists'].includes(error.code||'')?'existing':error.code==='weak_password'?'Choose a stronger password.':'Registration failed. Please try again.'})
 return reply({created:true})
 }catch{return reply({error:'Invalid registration request.'})}
})
