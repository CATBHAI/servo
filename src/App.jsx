import {useEffect,useState} from 'react'
import {supabase,configured} from './supabase'
import Customer from './Customer'
import Provider from './Provider'
import Admin from './Admin'

function Setup(){return <div className="auth card"><h2>Connect Supabase</h2><p className="mute">Copy .env.example to .env, fill in your project URL and anon key, then restart the dev server. See README.md.</p></div>}

function Auth(){
  const [email,setEmail]=useState(''),[pw,setPw]=useState(''),[err,setErr]=useState('')
  const go=async up=>{setErr('');const fn=up?supabase.auth.signUp:supabase.auth.signInWithPassword
    const {error}=await fn.call(supabase.auth,{email,password:pw});if(error)setErr(error.message)}
  return <div className="auth card"><h2>Servo</h2>
    <input className="inp" type="email" placeholder="Email" value={email} onChange={e=>setEmail(e.target.value)}/>
    <input className="inp" type="password" placeholder="Password (6+ characters)" value={pw} onChange={e=>setPw(e.target.value)}/>
    {err&&<p className="err">{err}</p>}
    <div className="row"><button className="btn grow" onClick={()=>go(false)}>Sign in</button><button className="btn ghost grow" onClick={()=>go(true)}>Create account</button></div></div>
}

export default function App(){
  const [session,setSession]=useState(null),[ready,setReady]=useState(false),[profile,setProfile]=useState(null),[mode,setMode]=useState('customer')
  const [isAdmin,setIsAdmin]=useState(false),[dbg,setDbg]=useState('')
  useEffect(()=>{
    if(!configured)return
    supabase.auth.getSession().then(({data})=>{setSession(data.session);setReady(true)})
    const {data:{subscription}}=supabase.auth.onAuthStateChange((_e,s)=>setSession(s))
    return()=>subscription.unsubscribe()
  },[])
  useEffect(()=>{
    if(!session){setProfile(null);setIsAdmin(false);return}
    setDbg('')
    supabase.from('profiles').select('*').eq('id',session.user.id).maybeSingle()
      .then(({data,error})=>{setProfile(data);if(error)setDbg('Profile error: '+error.message);else if(!data)setDbg('No profile row found for this account.')})
    supabase.rpc('is_admin').then(({data,error})=>{setIsAdmin(data===true);if(error)setDbg('Admin check error: '+error.message)})
  },[session])
  if(!configured)return <Setup/>
  if(!ready)return <p className="pad mute">Loading…</p>
  if(!session)return <Auth/>
  const uid=session.user.id, modes=['customer','provider',...(isAdmin?['admin']:[])]
  return <div className="shell">
    <header><b className="logo">Servo</b>
      <div className="tabs">{modes.map(m=><button key={m} className={mode===m?'on':''} onClick={()=>setMode(m)}>{m[0].toUpperCase()+m.slice(1)}</button>)}</div>
      <button className="pill" onClick={()=>supabase.auth.signOut()}>Sign out</button></header>
    <p className="mute" style={{padding:'0 16px',margin:'0 0 8px'}}>{session.user.email} · {isAdmin?'admin':'not admin'}{dbg&&<span className="err"> · {dbg}</span>}</p>
    {mode==='customer'&&<Customer uid={uid}/>}
    {mode==='provider'&&<Provider uid={uid} profile={profile}/>}
    {mode==='admin'&&isAdmin&&<Admin/>}
  </div>
}
