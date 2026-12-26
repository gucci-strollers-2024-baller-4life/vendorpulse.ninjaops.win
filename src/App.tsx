import { useCallback, useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import type { Session } from '@supabase/supabase-js'
import { createClient } from '@supabase/supabase-js'
import { Activity, ArrowUpRight, Bell, BriefcaseBusiness, Building2, ChevronDown, CircleHelp, Database, FileSearch, Filter, Globe2, LayoutDashboard, LockKeyhole, LogOut, Plus, Search, ShieldCheck, SlidersHorizontal, Users, X, RefreshCw, ExternalLink, AlertTriangle, CheckCircle2 } from 'lucide-react'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
const configured = Boolean(supabaseUrl && supabaseAnonKey)
const supabase = configured ? createClient(supabaseUrl!, supabaseAnonKey!, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } }) : null

type Vendor = {
  id: string; name: string; trade: string; city: string | null; state: string | null;
  service_area: string | null; website: string | null; public_email: string | null;
  public_phone: string | null; years_established: number | null; verification_status: string;
  created_at: string; updated_at: string
}
type Award = { id: string; award_id: string; vendor_id: string; award_amount: number | null; award_type: string | null; awarding_agency: string | null; start_date: string | null; end_date: string | null; source_url: string; retrieved_at: string; vendors?: { name: string; state: string | null } | null }
type Source = {
  id: string; vendor_id: string; source_url: string; title: string | null;
  source_type: string; monitoring_enabled: boolean; http_status: number | null;
  last_checked_at: string | null; next_check_at: string | null; change_detected: boolean;
  review_status: string; ai_status: string; ai_summary: string | null; last_error: string | null
}
const states = ['ME','NH','MA','RI','CT','NY','NJ','DE','MD','VA','NC','SC','GA','FL']
const nav = [{label:'Overview',icon:LayoutDashboard},{label:'Vendor directory',icon:Building2},{label:'Research queue',icon:FileSearch},{label:'Coverage map',icon:Globe2},{label:'Data sources',icon:Database},{label:'Federal awards',icon:BriefcaseBusiness}]
const stateLabel = (state: string | null) => state || '—'

function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [authReady, setAuthReady] = useState(!configured)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [authBusy, setAuthBusy] = useState(false)
  const [authError, setAuthError] = useState('')
  const [isAdmin, setIsAdmin] = useState(false)
  const [accessChecked, setAccessChecked] = useState(false)
  const [tab, setTab] = useState('Overview')
  const [query, setQuery] = useState('')
  const [state, setState] = useState('All states')
  const [vendors, setVendors] = useState<Vendor[]>([])
  const [sources, setSources] = useState<Source[]>([])
  const [awards, setAwards] = useState<Award[]>([])
  const [importing, setImporting] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [showAdd, setShowAdd] = useState(false)
  const [vendorName, setVendorName] = useState('')
  const [trade, setTrade] = useState('General contractor')
  const [city, setCity] = useState('')
  const [vendorState, setVendorState] = useState('PA')
  const [website, setWebsite] = useState('')
  const [sourceUrl, setSourceUrl] = useState('')
  const [sourceTitle, setSourceTitle] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!supabase) return
    let active = true
    supabase.auth.getSession().then(({data, error: sessionError}) => {
      if (!active) return
      if (sessionError) setAuthError(sessionError.message)
      setSession(data.session)
      setAuthReady(true)
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
      setAuthReady(true)
      setAccessChecked(false)
    })
    return () => { active = false; subscription.unsubscribe() }
  }, [])

  const refresh = useCallback(async () => {
    if (!supabase || !session) return
    setLoading(true); setError('')
    const admin = await supabase.rpc('is_vendorpulse_admin')
    if (admin.error) {
      setIsAdmin(false); setAccessChecked(true); setError('Could not validate administrator access. Check the database migration and admin allowlist.'); setLoading(false); return
    }
    if (!admin.data) {
      setIsAdmin(false); setAccessChecked(true); setLoading(false); return
    }
    setIsAdmin(true); setAccessChecked(true)
    const [vendorResult, sourceResult, awardResult] = await Promise.all([
      supabase.from('vendors').select('id,name,trade,city,state,service_area,website,public_email,public_phone,years_established,verification_status,created_at,updated_at').order('updated_at',{ascending:false}).limit(500),
      supabase.from('vendor_sources').select('id,vendor_id,source_url,title,source_type,monitoring_enabled,http_status,last_checked_at,next_check_at,change_detected,review_status,ai_status,ai_summary,last_error').order('created_at',{ascending:false}).limit(500),
      supabase.from('vendor_awards').select('id,award_id,vendor_id,award_amount,award_type,awarding_agency,start_date,end_date,source_url,retrieved_at,vendors(name,state)').order('retrieved_at',{ascending:false}).limit(500)
    ])
    if (vendorResult.error) setError(vendorResult.error.message)
    else setVendors((vendorResult.data || []) as Vendor[])
    if (sourceResult.error) setError(sourceResult.error.message)
    else setSources((sourceResult.data || []) as Source[])
    if (awardResult.error) setError(awardResult.error.message)
    else setAwards((awardResult.data || []) as unknown as Award[])
    setLoading(false)
  }, [session])

  useEffect(() => { if (session) refresh(); else {setVendors([]);setSources([]);setAwards([]);setIsAdmin(false);setAccessChecked(false)} }, [session, refresh])

  const filtered = useMemo(() => vendors.filter(v => (state === 'All states' || v.state === state) && `${v.name} ${v.trade} ${v.city || ''} ${v.state || ''} ${v.service_area || ''}`.toLowerCase().includes(query.toLowerCase())), [vendors, state, query])
  const pendingCount = vendors.filter(v => v.verification_status !== 'verified').length
  const changedSources = sources.filter(s => s.change_detected || s.review_status === 'needs_review').length
  const coveredStates = new Set(vendors.map(v => v.state).filter(Boolean)).size

  const signIn = async (event: FormEvent) => {
    event.preventDefault(); if (!supabase) return
    setAuthBusy(true); setAuthError('')
    const {error: signInError} = await supabase.auth.signInWithPassword({email:email.trim(),password})
    if (signInError) setAuthError(signInError.message)
    setAuthBusy(false)
  }
  const signOut = async () => { if (supabase) await supabase.auth.signOut() }

  const reviewSource = async (source: Source) => {
    if (!supabase) return
    const notes = window.prompt('Briefly describe what you checked on the original source page:')
    if (!notes || notes.trim().length < 12) return
    const {error: reviewError}=await supabase.rpc('review_vendor_source',{p_source_id:source.id,p_notes:notes.trim()})
    if (reviewError) setError(reviewError.message)
    else setNotice('Source marked reviewed. Its evidence is now eligible to support a vendor verification decision.')
    await refresh()
  }

  const setVendorStatus = async (vendor: Vendor, status: string) => {
    if (!supabase) return
    const notes = window.prompt('Explain the evidence supporting this verification decision:')
    if (!notes || notes.trim().length < 12) return
    const {error: statusError}=await supabase.rpc('set_vendor_verification_status',{p_vendor_id:vendor.id,p_status:status,p_notes:notes.trim()})
    if (statusError) setError(statusError.message)
    else setNotice(vendor.name+' status updated to '+status.replaceAll('_',' ')+'.')
    await refresh()
  }

  const importFederalAwards = async () => {
    if (!supabase || importing) return
    setImporting(true); setError(''); setNotice('Importing recent federal-award recipients from USAspending.gov…')
    const {data,error:invokeError}=await supabase.functions.invoke('usaspending-import',{body:{}})
    if (invokeError) setError('Federal awards import unavailable: '+invokeError.message)
    else setNotice('USAspending import complete: '+(data?.importedVendors ?? 0)+' new vendor profiles, '+(data?.awardsUpserted ?? 0)+' awards saved. All imported profiles remain NEEDS REVIEW.')
    setImporting(false)
    await refresh()
    setTab('Federal awards')
  }

  const addVendor = async (event: FormEvent) => {
    event.preventDefault()
    if (!supabase || !vendorName.trim()) return
    setSaving(true); setError('')
    const {data, error: insertError} = await supabase.from('vendors').insert({
      name:vendorName.trim(),trade,city:city.trim() || null,state:vendorState || null,
      website:website.trim() || null,verification_status:'unverified'
    }).select('id').single()
    if (insertError || !data) { setError(insertError?.message || 'Vendor could not be saved.'); setSaving(false); return }
    if (sourceUrl.trim()) {
      const {error: sourceError} = await supabase.from('vendor_sources').insert({
        vendor_id:data.id,source_url:sourceUrl.trim(),title:sourceTitle.trim() || null,
        source_type:'admin_submitted',monitoring_enabled:false,review_status:'pending'
      })
      if (sourceError) setNotice('Vendor saved, but its source link could not be added: '+sourceError.message)
    }
    setVendorName('');setCity('');setWebsite('');setSourceUrl('');setSourceTitle('');setShowAdd(false);setSaving(false);setTab('Vendor directory')
    await refresh()
    setNotice('Vendor saved as UNVERIFIED. Source evidence must be reviewed before verification.')
  }

  const exportCsv = () => {
    const rows = [['name','trade','city','state','service_area','website','verification_status','updated_at'], ...filtered.map(v=>[v.name,v.trade,v.city||'',v.state||'',v.service_area||'',v.website||'',v.verification_status,v.updated_at])]
    const csv = rows.map(row=>row.map(value=>'"'+String(value).replaceAll('"','""')+'"').join(',')).join('\n')
    const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='vendorpulse-vendors.csv';a.click();URL.revokeObjectURL(url)
  }

  const toggleMonitoring = async (source: Source) => {
    if (!supabase) return
    if (!source.monitoring_enabled && source.review_status !== 'reviewed') { setError('Review the original source and record review notes before enabling hourly monitoring.'); return }
    const {error: updateError}=await supabase.from('vendor_sources').update({monitoring_enabled:!source.monitoring_enabled}).eq('id',source.id)
    if (updateError) setError(updateError.message); else {setNotice(source.monitoring_enabled?'Hourly source checks disabled.':'Hourly source checks enabled for this approved URL.');await refresh()}
  }
  const checkSource = async (source: Source) => {
    if (!supabase) return
    setNotice('Checking source…')
    const {data,error:invokeError}=await supabase.functions.invoke('source-watch',{body:{sourceId:source.id}})
    if (invokeError) setError('Source check unavailable: '+invokeError.message)
    else setNotice(data?.message || 'Source check completed. Review any detected change before changing vendor status.')
    await refresh()
  }

  if (!configured) return <div className="auth-page"><div className="auth-card"><div className="brand auth-brand"><div className="brand-mark">V<span>•</span></div><div><b>VENDORPULSE</b><small>SECURE INTELLIGENCE CONSOLE</small></div></div><div className="eyebrow"><AlertTriangle size={14}/> BACKEND NOT CONFIGURED</div><h1>Connect the production database</h1><p>This build no longer uses sample vendor records. Add the Supabase project URL and public anon key as build-time environment variables on the Render static site to activate login and live data.</p><div className="setup-list"><div><b>1. Supabase project</b><span>Create/connect the Supabase project and apply the migration in <code>supabase/migrations</code>.</span></div><div><b>2. Administrator access</b><span>Invite your administrator account and add its verified email to <code>vendorpulse_admins</code>.</span></div><div><b>3. Hosting secrets</b><span>Set <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> in the Render static site's Environment settings, then redeploy.</span></div></div><a className="text-btn" href="https://supabase.com/dashboard" target="_blank" rel="noreferrer">Open Supabase dashboard <ExternalLink size={14}/></a></div></div>

  if (!authReady) return <div className="auth-page"><div className="auth-card">Loading secure session…</div></div>
  if (!session) return <div className="auth-page"><form className="auth-card" onSubmit={signIn}><div className="brand auth-brand"><div className="brand-mark">V<span>•</span></div><div><b>VENDORPULSE</b><small>SECURE INTELLIGENCE CONSOLE</small></div></div><div className="eyebrow"><LockKeyhole size={14}/> ADMINISTRATOR SIGN IN</div><h1>Welcome back</h1><p>VendorPulse is private. Only accounts on the administrator allowlist can access the workspace.</p>{authError&&<div className="error-banner">{authError}</div>}<label>Email address<input type="email" autoComplete="username" value={email} onChange={e=>setEmail(e.target.value)} required placeholder="admin@company.com"/></label><label>Password<input type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} required placeholder="Your password"/></label><button className="primary auth-submit" disabled={authBusy}>{authBusy?'Signing in…':'Sign in securely'}</button><small className="auth-foot">No public signup · Managed by Supabase Auth · Session tokens never stored in app code</small></form></div>

  if (!accessChecked) return <div className="auth-page"><div className="auth-card">Validating administrator access…</div></div>
  if (accessChecked && !isAdmin) return <div className="auth-page"><div className="auth-card"><div className="brand auth-brand"><div className="brand-mark">V<span>•</span></div><div><b>VENDORPULSE</b><small>ACCESS CONTROL</small></div></div><div className="eyebrow"><ShieldCheck size={14}/> AUTHENTICATED · NOT AUTHORIZED</div><h1>Administrator access required</h1><p>Your account is signed in, but its verified email is not on the VendorPulse administrator allowlist. Ask the project owner to add it in the protected database.</p><button className="secondary" onClick={signOut}><LogOut size={15}/> Sign out</button></div></div>

  return <div className="shell">
    <aside className="sidebar"><div className="brand"><div className="brand-mark">V<span>•</span></div><div><b>VENDORPULSE</b><small>INTELLIGENCE CONSOLE</small></div></div>
      <div className="workspace"><span className="pulse-dot"/> PRIVATE ADMIN WORKSPACE <ChevronDown size={14}/></div><div className="nav-label">WORKSPACE</div>
      {nav.map(({label,icon:Icon})=><button key={label} className={`nav-item ${tab===label?'active':''}`} onClick={()=>setTab(label)}><Icon size={17}/>{label}{label==='Research queue'&&changedSources>0&&<em>{changedSources}</em>}</button>)}
      <div className="nav-label space">MANAGEMENT</div><button className={`nav-item ${tab==='Team & access'?'active':''}`} onClick={()=>setTab('Team & access')}><Users size={17}/>Team & access</button><button className={`nav-item ${tab==='Settings'?'active':''}`} onClick={()=>setTab('Settings')}><SlidersHorizontal size={17}/>Settings</button>
      <div className="sidebar-bottom"><div className="secure"><LockKeyhole size={15}/><div><b>Admin access verified</b><small>Database policies active</small></div></div><div className="profile"><div className="avatar">VP</div><div><b>{session.user.email}</b><small>Administrator</small></div><button className="icon-btn" onClick={signOut} aria-label="Sign out"><LogOut size={15}/></button></div></div>
    </aside>
    <main className="main"><header className="topbar"><div className="crumb">Workspace <span>/</span> <b>{tab}</b></div><div className="top-actions"><span className="env"><i/> LIVE DATABASE</span><button className="icon-btn" aria-label="Help"><CircleHelp size={18}/></button><button className="icon-btn" onClick={refresh} aria-label="Refresh"><RefreshCw size={17}/></button><div className="avatar small">VP</div></div></header>
      <div className="content"><div className="page-head"><div><div className="eyebrow"><Activity size={13}/> SOURCE-BACKED VENDOR INTELLIGENCE</div><h1>{tab==='Overview'?'Command center':tab}</h1><p>{tab==='Overview'?'Live database records, source freshness, and verification status.':'Manage verified organizations and the evidence behind each record.'}</p></div><div className="page-actions"><button className="secondary" onClick={importFederalAwards} disabled={importing}><RefreshCw size={15}/>{importing?'Importing…':'Import USAspending'}</button><button className="primary" onClick={()=>setShowAdd(true)}><Plus size={17}/> Add vendor</button></div></div>
        {notice&&<div className="notice-banner" role="status">{notice}<button onClick={()=>setNotice('')} aria-label="Dismiss">×</button></div>}
        {error&&<div className="error-banner" role="alert">{error}<button onClick={()=>setError('')} aria-label="Dismiss">×</button></div>}
        {tab==='Overview'&&<>
          <div className="coverage-strip"><div className="coverage-icon"><Globe2 size={19}/></div><div><b>Atlantic corridor coverage</b><span>{coveredStates} of 14 planned states represented by current records · No assumed coverage</span></div><div className="state-pills">{states.slice(0,7).map(s=><i key={s}>{s}</i>)}<span>+7</span></div><button onClick={()=>setTab('Coverage map')}>View coverage <ArrowUpRight size={14}/></button></div>
          <div className="stats"><Stat label="Vendor records" value={vendors.length} sub="Live database rows" icon={Building2}/><Stat label="Verified profiles" value={vendors.filter(v=>v.verification_status==='verified').length} sub="Evidence reviewed" icon={ShieldCheck}/><Stat label="Need review" value={pendingCount} sub="Unverified or pending" icon={FileSearch}/><Stat label="Federal award records" value={awards.length} sub="USAspending public data" icon={BriefcaseBusiness}/></div>
          <section className="panel"><div className="panel-head"><div><h2>Vendor intelligence</h2><p>Records from the production database · verification status shown explicitly</p></div><button className="text-btn" onClick={exportCsv}>Export CSV <ArrowUpRight size={14}/></button></div>
            <div className="toolbar"><div className="searchbox"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search companies, trades, cities, states…"/></div><select value={state} onChange={e=>setState(e.target.value)}><option>All states</option>{states.map(s=><option key={s}>{s}</option>)}</select><button className="filter-btn" onClick={()=>{setQuery('');setState('All states')}}><Filter size={15}/> Reset</button></div>
            <div className="table-wrap"><table><thead><tr><th>COMPANY</th><th>TRADE</th><th>LOCATION</th><th>VERIFICATION</th><th>UPDATED</th></tr></thead><tbody>{filtered.map(v=><tr key={v.id}><td><div className="company"><div className="company-icon"><BriefcaseBusiness size={15}/></div><div><b>{v.name}</b><small>{v.website||'No website supplied'}</small></div></div></td><td>{v.trade}</td><td>{v.city||'—'}, {stateLabel(v.state)}</td><td><span className={`status ${v.verification_status==='verified'?'good':v.verification_status==='needs_review'?'warn':'pending'}`}><i/>{v.verification_status.replaceAll('_',' ')}</span></td><td className="date">{new Date(v.updated_at).toLocaleDateString()}</td></tr>)}</tbody></table>{loading&&<div className="empty">Loading records…</div>}{!loading&&filtered.length===0&&<div className="empty">No vendor records found. Add a real company and capture its source evidence to begin.</div>}</div>
            <div className="panel-foot"><span>Showing <b>{filtered.length}</b> of <b>{vendors.length}</b> database records</span><span>Unverified records are never presented as confirmed facts.</span></div>
          </section>
          <div className="bottom-grid"><section className="mini-panel"><div className="mini-title"><div><h3>Research integrity</h3><p>Every material claim needs traceable evidence</p></div><ShieldCheck size={18}/></div><div className="integrity-row"><span>Source URL + retrieval timestamp</span><b>Required</b></div><div className="integrity-row"><span>Claim-level verification state</span><b>Required</b></div><div className="integrity-row"><span>Human review before verified</span><b>Required</b></div></section><section className="mini-panel"><div className="mini-title"><div><h3>Source monitoring</h3><p>Hourly checks are enabled per approved source</p></div><Activity size={18}/></div><div className="integrity-row"><span>Sources enabled for polling</span><b>{sources.filter(s=>s.monitoring_enabled).length}</b></div><div className="integrity-row"><span>Changed / needs review</span><b>{changedSources}</b></div><div className="integrity-row"><span>AI review provider</span><b>Not configured</b></div></section></div>
        </>}
        {tab==='Vendor directory'&&<section className="panel"><div className="panel-head"><div><h2>Vendor directory</h2><p>All entries come from the live database</p></div></div><div className="toolbar"><div className="searchbox"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search vendor directory…"/></div><select value={state} onChange={e=>setState(e.target.value)}><option>All states</option>{states.map(s=><option key={s}>{s}</option>)}</select><button className="filter-btn" onClick={exportCsv}>Export CSV</button></div><div className="table-wrap"><table><thead><tr><th>COMPANY</th><th>TRADE</th><th>LOCATION</th><th>STATUS</th><th>REVIEW</th></tr></thead><tbody>{filtered.map(v=><tr key={v.id}><td><b>{v.name}</b></td><td>{v.trade}</td><td>{v.city||'—'}, {stateLabel(v.state)}</td><td><span className={`status ${v.verification_status==='verified'?'good':'pending'}`}>{v.verification_status.replaceAll('_',' ')}</span></td><td>{v.verification_status==='verified'?<button className="text-btn" onClick={()=>setVendorStatus(v,'needs_review')}>Reopen review</button>:<button className="text-btn" onClick={()=>setVendorStatus(v,'verified')}>Verify vendor</button>}</td></tr>)}</tbody></table>{filtered.length===0&&<div className="empty">No records yet.</div>}</div></section>}
        {tab==='Research queue'&&<section className="panel"><div className="panel-head"><div><h2>Evidence review queue</h2><p>Items needing human review or a response to a source change</p></div></div><div className="table-wrap"><table><thead><tr><th>SOURCE</th><th>URL</th><th>LAST CHECKED</th><th>STATUS</th></tr></thead><tbody>{sources.filter(s=>s.change_detected||s.review_status==='needs_review'||s.review_status==='pending').map(s=><tr key={s.id}><td>{s.title||'Untitled source'}</td><td><a href={s.source_url} target="_blank" rel="noreferrer">{new URL(s.source_url).hostname}</a></td><td>{s.last_checked_at?new Date(s.last_checked_at).toLocaleString():'Never'}</td><td><span className="status warn">{s.change_detected?'content changed':s.review_status}</span></td></tr>)}</tbody></table>{sources.filter(s=>s.change_detected||s.review_status==='needs_review'||s.review_status==='pending').length===0&&<div className="empty">The review queue is clear.</div>}</div></section>}
        {tab==='Data sources'&&<section className="panel"><div className="panel-head"><div><h2>Source registry</h2><p>Only sources explicitly approved by an administrator are polled automatically</p></div></div><div className="table-wrap"><table><thead><tr><th>SOURCE</th><th>LAST RESULT</th><th>LAST CHECKED</th><th>REVIEW</th><th>HOURLY WATCH</th><th>ACTION</th></tr></thead><tbody>{sources.map(s=><tr key={s.id}><td><b>{s.title||'Untitled source'}</b><small className="source-url">{s.source_url}</small></td><td>{s.http_status??'—'} {s.last_error&&<span className="error-text">{s.last_error}</span>}<small className="source-summary">AI: {s.ai_status.replaceAll('_',' ')}{s.ai_summary?' · '+s.ai_summary:''}</small></td><td>{s.last_checked_at?new Date(s.last_checked_at).toLocaleString():'Never'}</td><td><span className={`status ${s.review_status==='reviewed'?'good':'warn'}`}>{s.review_status.replaceAll('_',' ')}</span></td><td><span className={`status ${s.monitoring_enabled?'good':'pending'}`}>{s.monitoring_enabled?'enabled':'disabled'}</span></td><td><button className="text-btn" onClick={()=>reviewSource(s)}>Review source</button><button className="text-btn" onClick={()=>checkSource(s)}>Check now</button><button className="text-btn" onClick={()=>toggleMonitoring(s)}>{s.monitoring_enabled?'Disable':'Enable'} hourly</button></td></tr>)}</tbody></table>{sources.length===0&&<div className="empty">Add a vendor with an evidence URL to register the first source.</div>}</div></section>}
        {tab==='Federal awards'&&<section className="panel"><div className="panel-head"><div><h2>Federal award intelligence</h2><p>Public USAspending.gov award records · recipients remain unverified pending review</p></div><button className="text-btn" onClick={importFederalAwards} disabled={importing}>{importing?'Importing…':'Refresh federal awards'} <RefreshCw size={14}/></button></div><div className="table-wrap"><table><thead><tr><th>RECIPIENT</th><th>AWARD ID</th><th>AMOUNT</th><th>AWARDING AGENCY</th><th>PERIOD</th><th>RETRIEVED</th></tr></thead><tbody>{awards.map(a=><tr key={a.id}><td><b>{a.vendors?.name||'Recipient record'}</b><small>{a.vendors?.state||'State not provided'}</small></td><td><a href={a.source_url} target="_blank" rel="noreferrer">{a.award_id}</a></td><td>{a.award_amount===null?'—':new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0}).format(a.award_amount)}</td><td>{a.awarding_agency||'—'}</td><td>{a.start_date||'—'} → {a.end_date||'—'}</td><td>{new Date(a.retrieved_at).toLocaleDateString()}</td></tr>)}</tbody></table>{awards.length===0&&<div className="empty">No federal awards imported yet. Use Import USAspending to load official public award-recipient records for the Atlantic corridor.</div>}</div></section>}
        {tab==='Coverage map'&&<section className="panel"><div className="panel-head"><div><h2>Coverage by state</h2><p>Counts reflect actual records, not estimated market size</p></div></div><div className="state-grid">{states.map(s=><div className="state-tile" key={s}><b>{s}</b><strong>{vendors.filter(v=>v.state===s).length}</strong><small>vendor records</small></div>)}</div></section>}
        {tab==='Team & access'&&<section className="panel subpage"><div className="empty-state"><div className="empty-icon"><Users size={24}/></div><h2>Administrator allowlist</h2><p>Access is controlled by the vendorpulse_admins table. No public signup or self-service privilege escalation is enabled. Add or remove admins through the protected Supabase project controls.</p><a className="text-btn" href="https://supabase.com/dashboard" target="_blank" rel="noreferrer">Open Supabase access controls <ExternalLink size={14}/></a></div></section>}
        {tab==='Settings'&&<section className="panel subpage"><div className="empty-state"><div className="empty-icon"><SlidersHorizontal size={24}/></div><h2>Security and automation</h2><p>Authentication is managed by Supabase. Database access uses Row Level Security. Hourly source polling runs only for source URLs an administrator has explicitly approved. AI-assisted change summaries require a separately configured model API key and never auto-verify claims.</p><button className="secondary" onClick={refresh}><RefreshCw size={15}/> Refresh live data</button></div></section>}
        <footer>VENDORPULSE <span>·</span> PRIVATE ADMIN BUILD <span>·</span> LIVE DATABASE <span className="footer-right">Evidence over assumptions.</span></footer>
      </div>
    </main>
    {showAdd&&<div className="modal-backdrop" onClick={()=>setShowAdd(false)}><form className="modal" onSubmit={addVendor} onClick={e=>e.stopPropagation()}><div className="modal-head"><div><div className="eyebrow">NEW SOURCE-BACKED ENTRY</div><h2>Add vendor</h2></div><button type="button" className="icon-btn" onClick={()=>setShowAdd(false)}><X size={18}/></button></div><label>Business name<input value={vendorName} onChange={e=>setVendorName(e.target.value)} placeholder="Registered business name" required maxLength={180}/></label><label>Primary trade<select value={trade} onChange={e=>setTrade(e.target.value)}>{['General contractor','Roofing','HVAC','Electrical','Plumbing','Sitework','Concrete','Landscaping','IT services','Supplier','Other'].map(t=><option key={t}>{t}</option>)}</select></label><div className="form-grid"><label>City<input value={city} onChange={e=>setCity(e.target.value)} placeholder="City"/></label><label>State<select value={vendorState} onChange={e=>setVendorState(e.target.value)}>{['PA',...states].filter((v,i,a)=>a.indexOf(v)===i).map(s=><option key={s}>{s}</option>)}</select></label></div><label>Company website<input type="url" value={website} onChange={e=>setWebsite(e.target.value)} placeholder="https://company.example"/></label><label>Evidence / source URL<input type="url" value={sourceUrl} onChange={e=>setSourceUrl(e.target.value)} placeholder="https://official-source.example"/></label><label>Source description<input value={sourceTitle} onChange={e=>setSourceTitle(e.target.value)} placeholder="License lookup, company site, filing…"/></label><div className="notice"><ShieldCheck size={16}/> New records remain <b>UNVERIFIED</b>. Add official evidence and review it before marking the company verified.</div><div className="modal-actions"><button type="button" className="secondary" onClick={()=>setShowAdd(false)}>Cancel</button><button className="primary" disabled={!vendorName.trim()||saving}>{saving?'Saving…':'Save vendor'}</button></div></form></div>}
  </div>
}
function Stat({label,value,sub,icon:Icon}:{label:string,value:number,sub:string,icon:typeof Building2}){return <div className="stat"><div className="stat-top"><span>{label}</span><Icon size={17}/></div><strong>{String(value).padStart(2,'0')}</strong><small>{sub}</small></div>}
export default App
