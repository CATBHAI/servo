import {useEffect,useState,useCallback} from 'react'
import {supabase,SVC} from './supabase'

const NEXT={accepted:'on the way','on the way':'completed'}
export default function Provider({uid,profile}){
  const [me,setMe]=useState(undefined),[jobs,setJobs]=useState([]),[err,setErr]=useState('')
  const [form,setForm]=useState({name:profile?.full_name||'',service:'plumber',price:400})
  const load=useCallback(async()=>{
    const {data}=await supabase.from('providers').select('*').eq('user_id',uid).maybeSingle()
    setMe(data)
    if(data){const j=await supabase.from('bookings').select('*').eq('provider_id',data.id).order('created_at',{ascending:false});setJobs(j.data||[])}
  },[uid])
  useEffect(()=>{
    load()
    const ch=supabase.channel('provider')
      .on('postgres_changes',{event:'*',schema:'public',table:'bookings'},load)
      .on('postgres_changes',{event:'*',schema:'public',table:'providers'},load).subscribe()
    return()=>{supabase.removeChannel(ch)}
  },[load])
  const apply=async()=>{
    setErr('');if(!form.name.trim())return setErr('Enter your name or business name.')
    const {error}=await supabase.from('providers').insert({user_id:uid,name:form.name.trim(),service:form.service,price:Number(form.price)||400})
    if(error)setErr(error.message);load()
  }
  const toggle=()=>{
    const go=async pos=>{await supabase.from('providers').update({online:!me.online,...(pos?{lat:pos.coords.latitude,lng:pos.coords.longitude}:{})}).eq('id',me.id);load()}
    if(!me.online&&navigator.geolocation)navigator.geolocation.getCurrentPosition(go,()=>go(null),{timeout:4000});else go(null)
  }
  const setStatus=async(id,status)=>{await supabase.from('bookings').update({status}).eq('id',id);load()}
  if(me===undefined)return <p className="pad mute">Loading…</p>
  if(!me)return <div className="pad"><div className="card"><h3>Become a provider</h3><p className="mute">An admin reviews every application before you can take jobs.</p>
    <input className="inp" placeholder="Name or business name" value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/>
    <select className="inp" value={form.service} onChange={e=>setForm({...form,service:e.target.value})}>{Object.entries(SVC).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select>
    <input className="inp" type="number" min="0" placeholder="Visit price (৳)" value={form.price} onChange={e=>setForm({...form,price:e.target.value})}/>
    {err&&<p className="err">{err}</p>}<button className="btn" onClick={apply}>Submit application</button></div></div>
  if(me.status!=='approved')return <div className="pad"><div className="card"><h3>Application {me.status}</h3><p className="mute">{me.status==='pending'?'Waiting for admin approval. This page updates when you are approved.':'Your account cannot take jobs right now. Contact support.'}</p></div></div>
  const done=jobs.filter(j=>j.status==='completed').length
  return <div className="pad">
    <div className="card row"><div className="grow"><b>{me.online?'You are online':'You are offline'}</b><div className="mute">{me.online?'Customers can see you on the map':'Hidden from the map'}</div></div><button className={'toggle'+(me.online?' on':'')} onClick={toggle} aria-label="Toggle online"/></div>
    <div className="card"><div className="mute">Earnings (completed jobs)</div><b className="big">৳{done*me.price}</b></div>
    <h3>Jobs</h3>
    {jobs.length?jobs.map(j=><div className="card" key={j.id}><div className="row"><b className="grow">{j.issue}</b><span className="st">{j.status}</span></div><div className="mute">{j.when_text==='now'?'Now':j.when_text}</div>
      {j.status==='requested'&&<div className="row top"><button className="btn ok grow" onClick={()=>setStatus(j.id,'accepted')}>Accept</button><button className="btn bad grow" onClick={()=>setStatus(j.id,'declined')}>Decline</button></div>}
      {NEXT[j.status]&&<button className="btn top" onClick={()=>setStatus(j.id,NEXT[j.status])}>Mark {NEXT[j.status]}</button>}</div>):<p className="mute">No requests yet.</p>}
  </div>
}
