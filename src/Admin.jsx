import {useEffect,useState,useCallback} from 'react'
import {supabase,SVC} from './supabase'

export default function Admin(){
  const [prov,setProv]=useState([]),[bk,setBk]=useState([])
  const load=useCallback(async()=>{
    const [p,b]=await Promise.all([supabase.from('providers').select('*').order('name'),supabase.from('bookings').select('*,providers(name)').order('created_at',{ascending:false})])
    setProv(p.data||[]);setBk(b.data||[])
  },[])
  useEffect(()=>{
    load()
    const ch=supabase.channel('admin')
      .on('postgres_changes',{event:'*',schema:'public',table:'providers'},load)
      .on('postgres_changes',{event:'*',schema:'public',table:'bookings'},load).subscribe()
    return()=>{supabase.removeChannel(ch)}
  },[load])
  const set=async(id,patch)=>{await supabase.from('providers').update(patch).eq('id',id);load()}
  const pend=prov.filter(p=>p.status==='pending'), live=prov.filter(p=>p.status==='approved'||p.status==='suspended')
  return <div className="pad">
    <div className="stats"><div className="card"><span className="mute">Active providers</span><b className="big">{prov.filter(p=>p.status==='approved').length}</b></div>
      <div className="card"><span className="mute">Pending</span><b className="big">{pend.length}</b></div>
      <div className="card"><span className="mute">Bookings</span><b className="big">{bk.length}</b></div>
      <div className="card"><span className="mute">Completed</span><b className="big">{bk.filter(b=>b.status==='completed').length}</b></div></div>
    <h3>Provider applications</h3><div className="tbl"><table><tbody>
      {pend.length?pend.map(p=><tr key={p.id}><td>{p.name}</td><td>{SVC[p.service]}</td><td>৳{p.price}</td><td><button className="btn ok" onClick={()=>set(p.id,{status:'approved',online:true})}>Approve</button> <button className="btn bad" onClick={()=>set(p.id,{status:'rejected'})}>Reject</button></td></tr>):<tr><td className="mute">No pending applications.</td></tr>}</tbody></table></div>
    <h3>Providers</h3><div className="tbl"><table><tbody>
      {live.map(p=><tr key={p.id}><td>{p.name}</td><td>{SVC[p.service]}</td><td><span className="st">{p.status==='suspended'?'suspended':p.online?'online':'offline'}</span></td><td><button className="pill" onClick={()=>set(p.id,p.status==='suspended'?{status:'approved'}:{status:'suspended',online:false})}>{p.status==='suspended'?'Reinstate':'Suspend'}</button></td></tr>)}</tbody></table></div>
    <h3>All bookings</h3><div className="tbl"><table><tbody>
      {bk.length?bk.map(b=><tr key={b.id}><td>{b.providers?.name}</td><td>{b.issue}</td><td>{b.when_text==='now'?'Now':b.when_text}</td><td>{b.status}</td></tr>):<tr><td className="mute">No bookings yet.</td></tr>}</tbody></table></div>
  </div>
}
