import {createClient} from 'npm:@supabase/supabase-js@2'
import {AccessToken} from 'npm:livekit-server-sdk@2'
const env=(k:string)=>Deno.env.get(k)||''
const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization,apikey,content-type,x-client-info','Content-Type':'application/json'}
Deno.serve(async req=>{
 const reply=(value:unknown,status=200)=>new Response(JSON.stringify(value),{status,headers})
 if(req.method==='OPTIONS')return reply({})
 const ready={livekit:Boolean(env('LIVEKIT_API_KEY')&&env('LIVEKIT_API_SECRET')&&env('LIVEKIT_URL').startsWith('wss://'))}
 if(req.method!=='POST')return reply({error:'Method not allowed'},405)
 try{
 const auth=req.headers.get('Authorization')||''
 const client=createClient(env('SUPABASE_URL'),env('SUPABASE_ANON_KEY'),{global:{headers:{Authorization:auth}}})
 const {data:{user}}=await client.auth.getUser(auth.replace(/^Bearer /,''))
 if(!user)return reply({error:'Sign in again'},401)
 const {data:p}=await client.from('ep_members').select('name,role').eq('id',user.id).single()
 if(!p||p.role==='suspended')return reply({error:'Access denied'},403)
 const {room,status}=await req.json()
 if(status)return reply(ready)
 if(typeof room!=='string'||!room)return reply({error:'A call or room ID is required.'},400)
 if(!ready.livekit)return reply({error:'LiveKit is not configured. Live audio and video are unavailable.'})
 let voice=false
 if(room.startsWith('lesson-')){
 const lid=room.slice(7)
 const {data:ok}=await client.rpc('ep_attends',{lid})
 if(!ok)return reply({error:'A class booking is required.'},403)
 const {data:l}=await client.from('ep_lessons').select('starts,minutes,published').eq('id',lid).single()
 if(!l?.published||Date.now()<Date.parse(l.starts)-600000||Date.now()>Date.parse(l.starts)+l.minutes*60000)return reply({error:'Outside the scheduled class time.'})
 }else if(room.startsWith('call-')){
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
