import {useEffect,useState,useCallback} from 'react'
import {MapContainer,TileLayer,Marker} from 'react-leaflet'
import L from 'leaflet'
import {supabase,SVC} from './supabase'

const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))
const icon=p=>L.divIcon({className:'',iconSize:[132,40],iconAnchor:[66,46],
  html:`<div class="tile"><b>${esc(p.name)}</b><span>${SVC[p.service]} · ★${p.rating} · ৳${p.price}</span></div>`})

export default function Customer({uid}){
  const [prov,setProv]=useState([]),[bk,setBk]=useState([]),[f,setF]=useState('all'),[sel,setSel]=useState(null),[panel,setPanel]=useState(null),[err,setErr]=useState('')
  const load=useCallback(async()=>{
    const [p,b]=await Promise.all([
      supabase.from('providers').select('*').eq('status','approved').eq('online',true),
      supabase.from('bookings').select('*,providers(name,service,price)').eq('customer_id',uid).order('created_at',{ascending:false})])
    setProv(p.data||[]);setBk(b.data||[])
  },[uid])
  useEffect(()=>{
    load()
    const ch=supabase.channel('customer')
      .on('postgres_changes',{event:'*',schema:'public',table:'providers'},load)
      .on('postgres_changes',{event:'*',schema:'public',table:'bookings'},load).subscribe()
    return()=>{supabase.removeChannel(ch)}
  },[load])
  const book=async(p,when)=>{
    setErr('')
    const {error}=await supabase.from('bookings').insert({customer_id:uid,provider_id:p.id,issue:SVC[p.service]+' job',when_text:when})
    if(error)return setErr(error.message)
    setSel(null);setPanel('bk');load()
  }
  const list=prov.filter(p=>f==='all'||p.service===f)
  return <div>
    <div className="chips">{['all',...Object.keys(SVC)].map(k=><button key={k} className={'chip'+(f===k?' on':'')} onClick={()=>setF(k)}>{k==='all'?'All':SVC[k]}</button>)}
      <button className="chip" onClick={()=>setPanel(panel==='bk'?null:'bk')}>My bookings ({bk.length})</button></div>
    <div className="mapwrap">
      <MapContainer center={[23.78,90.4]} zoom={12} style={{height:'100%'}}>
        <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"/>
        {list.map(p=><Marker key={p.id} position={[p.lat,p.lng]} icon={icon(p)} eventHandlers={{click:()=>{setSel(p);setPanel(null)}}}/>)}
      </MapContainer>
      <button className="bot" onClick={()=>setPanel('bot')}>Ask Servo AI</button>
      {sel&&<div className="sheet"><button className="x" onClick={()=>setSel(null)} aria-label="Close">×</button>
        <h3>{sel.name}</h3><p className="mute">{SVC[sel.service]} · ★{sel.rating} · visit from ৳{sel.price}</p>
        {err&&<p className="err">{err}</p>}
        <div className="row"><button className="btn grow" onClick={()=>book(sel,'now')}>Book now</button><button className="btn ghost grow" onClick={()=>book(sel,'Tomorrow 10:00')}>Schedule tomorrow</button></div></div>}
      {panel==='bk'&&<div className="sheet"><button className="x" onClick={()=>setPanel(null)} aria-label="Close">×</button><h3>My bookings</h3>
        {bk.length?bk.map(b=><div className="card" key={b.id}><div className="row"><b className="grow">{b.providers?.name||'Provider'}</b><span className="st">{b.status}</span></div><div className="mute">{b.when_text==='now'?'Now':b.when_text} · {b.issue}</div></div>):<p className="mute">No bookings yet. Tap a tile on the map.</p>}</div>}
      {panel==='bot'&&<div className="sheet"><button className="x" onClick={()=>setPanel(null)} aria-label="Close">×</button><h3>Servo AI</h3><p className="mute">The chatbot is the next build step. It will book through the same bookings table you see here.</p></div>}
    </div></div>
}
