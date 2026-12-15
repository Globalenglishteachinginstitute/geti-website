import {createClient} from 'npm:@supabase/supabase-js@2'
import {AccessToken} from 'npm:livekit-server-sdk@2'
const env=(k:string)=>Deno.env.get(k)||''
const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization,apikey,content-type,x-client-info','Content-Type':'application/json'}
Deno.serve(async req=>{
 const reply=(value:unknown,status=200)=>new Response(JSON.stringify(value),{status,headers})
 if(req.method==='OPTIONS')return reply({})
 const ready={livekit:Boolean(env('LIVEKIT_API_KEY')&&env('LIVEKIT_API_SECRET')&&env('LIVEKIT_URL').startsWith('wss://')),tutor:Boolean(env('OPENAI_API_KEY'))}
 if(req.method!=='POST')return reply({error:'Method not allowed'},405)
 try{
 const auth=req.headers.get('Authorization')||''
 const client=createClient(env('SUPABASE_URL'),env('SUPABASE_ANON_KEY'),{global:{headers:{Authorization:auth}}})
 const {data:{user}}=await client.auth.getUser(auth.replace(/^Bearer /,''))
 if(!user)return reply({error:'Sign in again'},401)
 const {data:p}=await client.from('ep_members').select('name,role,level').eq('id',user.id).single()
 if(!p||p.role==='suspended')return reply({error:'Access denied'},403)
 const {room,question,level,status}=await req.json()
 if(status)return reply(ready)
 if(question){
 if(!env('OPENAI_API_KEY'))return reply({error:'AI tutor needs a server API key.'})
 if(typeof question!=='string'||question.length>1800)return reply({error:'Use up to 1800 characters.'})
 const {error}=await client.rpc('ep_tutor_quota')
 if(error)return reply({error:'Tutor limit reached. Try later.'})
 const r=await fetch('https://api.openai.com/v1/chat/completions',{method:'POST',headers:{Authorization:'Bearer '+env('OPENAI_API_KEY'),'Content-Type':'application/json'},body:JSON.stringify({model:env('GETI_MODEL')||'gpt-4o-mini',max_tokens:350,messages:[{role:'system',content:'You teach English at '+String(level).slice(0,18)+' level. Give short explanations, label original and corrected sentences, and ask one follow-up. Only help with language learning.'},{role:'user',content:question}]})})
 return r.ok?reply({answer:(await r.json()).choices[0].message.content}):reply({error:'Tutor service unavailable.'})
 }
 if(!ready.livekit)return reply({error:'LiveKit is not configured. Live audio and video are unavailable.'})
 let voice=false
 if(room.startsWith('call-')){
 const {data:e}=await client.from('ep_events').select('*').eq('id',room.slice(5)).in('kind',['voice','video']).single()
 if(!e||![e.sender,e.recipient].includes(user.id)||Date.now()-Date.parse(e.created)>120000)return reply({error:'Call expired'},403)
 const {data:allowed}=await client.rpc('ep_ok',{u:e.sender===user.id?e.recipient:e.sender})
 if(!allowed)return reply({error:'Unavailable'},403)
 voice=e.kind==='voice'
 }else{
 const {data:r}=await client.from('ep_rooms').select('*').eq('id',room).single()
 if(!r||Date.parse(r.starts)>Date.now()+60000)return reply({error:'Session unavailable or not started.'})
 voice=r.kind==='Voice'
 }
 const token=new AccessToken(env('LIVEKIT_API_KEY'),env('LIVEKIT_API_SECRET'),{identity:user.id,name:p.name.slice(0,80),ttl:'5m'})
 token.addGrant({roomJoin:true,room,canPublish:true,canSubscribe:true,canPublishData:true,...(voice?{canPublishSources:[2]}:{})})
 return reply({url:env('LIVEKIT_URL'),token:await token.toJwt()})
 }catch{return reply({error:'Unable to start the session.'},400)}
})
