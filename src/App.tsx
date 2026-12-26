import { useMemo, useState } from 'react'
import type { ElementType } from 'react'
import { Activity, ArrowUpRight, Bell, BriefcaseBusiness, Building2, ChevronDown, CircleHelp, Database, FileSearch, Filter, Globe2, LayoutDashboard, LockKeyhole, Plus, Search, ShieldCheck, SlidersHorizontal, Users, X } from 'lucide-react'

type Vendor = { name: string; trade: string; location: string; state: string; status: string; source: string; checked: string }
const demoVendors: Vendor[] = [
  { name: 'Northstar Roofing Group', trade: 'Roofing', location: 'Portland', state: 'ME', status: 'Needs review', source: 'Illustrative record — not verified', checked: 'Sample date' },
  { name: 'Harborline Mechanical', trade: 'HVAC', location: 'Boston', state: 'MA', status: 'Source pending', source: 'Illustrative record — not verified', checked: 'Sample date' },
  { name: 'Pine & Stone Builders', trade: 'General contractor', location: 'Providence', state: 'RI', status: 'Source pending', source: 'Illustrative record — not verified', checked: 'Sample date' },
  { name: 'Coastal Grid Electric', trade: 'Electrical', location: 'Norfolk', state: 'VA', status: 'Needs review', source: 'Illustrative record — not verified', checked: 'Sample date' },
  { name: 'Palmetto Siteworks', trade: 'Sitework', location: 'Charleston', state: 'SC', status: 'Source pending', source: 'Illustrative record — not verified', checked: 'Sample date' },
]
const states = ['ME','NH','MA','RI','CT','NY','NJ','DE','MD','VA','NC','SC','GA','FL']
const STORAGE_KEY = 'vendorpulse.directory.v1'
function loadVendors(): Vendor[] {
  try { const saved = localStorage.getItem(STORAGE_KEY); return saved ? JSON.parse(saved) as Vendor[] : demoVendors }
  catch { return demoVendors }
}
function App() {
  const [tab, setTab] = useState('Overview')
  const [query, setQuery] = useState('')
  const [state, setState] = useState('All states')
  const [showAdd, setShowAdd] = useState(false)
  const [vendorName, setVendorName] = useState('')
  const [trade, setTrade] = useState('General contractor')
  const [vendors, setVendors] = useState<Vendor[]>(loadVendors)
  const [notice, setNotice] = useState('')
  const filtered = useMemo(() => vendors.filter(v => (state === 'All states' || v.state === state) && `${v.name} ${v.trade} ${v.location} ${v.state}`.toLowerCase().includes(query.toLowerCase())), [vendors, state, query])
  const nav = [{label:'Overview',icon:LayoutDashboard},{label:'Vendor directory',icon:Building2},{label:'Research queue',icon:FileSearch},{label:'Coverage map',icon:Globe2},{label:'Data sources',icon:Database}]
  const persist = (next: Vendor[]) => { setVendors(next); try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)) } catch { setNotice('Browser storage unavailable; changes may not persist.') } }
  const addVendor = () => { if (!vendorName.trim()) return; persist([{name:vendorName.trim(),trade,location:'Unassigned',state:'—',status:'Source pending',source:'Manually added — verify before relying',checked:'Not checked'},...vendors]); setVendorName(''); setShowAdd(false); setTab('Vendor directory'); setNotice('Draft vendor added locally. No external source has been checked.') }
  const exportCsv = () => {
    const rows = [['name','trade','location','state','status','source','last_checked'], ...filtered.map(v=>[v.name,v.trade,v.location,v.state,v.status,v.source,v.checked])]
    const csv = rows.map(row=>row.map(value=>'"'+String(value).replaceAll('"','""')+'"').join(',')).join('\n')
    const url = URL.createObjectURL(new Blob([csv], {type:'text/csv;charset=utf-8'})); const a=document.createElement('a'); a.href=url; a.download='vendorpulse-directory.csv'; a.click(); URL.revokeObjectURL(url)
  }
  return <div className="shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark">V<span>•</span></div><div><b>VENDORPULSE</b><small>INTELLIGENCE CONSOLE</small></div></div>
      <div className="workspace"><span className="pulse-dot"/> PRIVATE WORKSPACE <ChevronDown size={14}/></div>
      <div className="nav-label">WORKSPACE</div>
      {nav.map(({label,icon:Icon})=><button key={label} className={`nav-item ${tab===label?'active':''}`} onClick={()=>setTab(label)}><Icon size={17}/>{label}{label==='Research queue'&&<em>3</em>}</button>)}
      <div className="nav-label space">MANAGEMENT</div>
      <button className={`nav-item ${tab==='Team & access'?'active':''}`} onClick={()=>setTab('Team & access')}><Users size={17}/>Team & access</button>
      <button className={`nav-item ${tab==='Settings'?'active':''}`} onClick={()=>setTab('Settings')}><SlidersHorizontal size={17}/>Settings</button>
      <div className="sidebar-bottom"><div className="secure"><LockKeyhole size={15}/><div><b>Prototype mode</b><small>No authentication yet</small></div></div><div className="profile"><div className="avatar">VP</div><div><b>Local workspace</b><small>Browser session</small></div><ChevronDown size={15}/></div></div>
    </aside>
    <main className="main">
      <header className="topbar"><div className="crumb">Workspace <span>/</span> <b>{tab}</b></div><div className="top-actions"><span className="env"><i/> DEMO DATA</span><button className="icon-btn" aria-label="Help"><CircleHelp size={18}/></button><button className="icon-btn" aria-label="Notifications"><Bell size={18}/></button><div className="avatar small">VP</div></div></header>
      <div className="content">
        <div className="page-head"><div><div className="eyebrow"><Activity size={13}/> ATLANTIC COAST INTELLIGENCE</div><h1>{tab==='Overview'?'Command center':tab}</h1><p>{tab==='Overview'?'A clear operating picture of vendor research and service intelligence.':'Search, organize, and verify source-backed vendor intelligence.'}</p></div><button className="primary" onClick={()=>setShowAdd(true)}><Plus size={17}/> Add vendor</button></div>
        {notice&&<div className="notice-banner" role="status">{notice}<button onClick={()=>setNotice('')} aria-label="Dismiss">×</button></div>}
        {tab==='Overview' && <>
          <div className="coverage-strip"><div className="coverage-icon"><Globe2 size={19}/></div><div><b>14-state Atlantic corridor</b><span>Maine → Florida · Initial research coverage plan</span></div><div className="state-pills">{states.slice(0,7).map(s=><i key={s}>{s}</i>)}<span>+7</span></div><button onClick={()=>setTab('Coverage map')}>View coverage <ArrowUpRight size={14}/></button></div>
          <div className="stats"><Stat label="Directory records" value={String(vendors.length).padStart(2,'0')} sub="Local demo workspace" icon={Building2}/><Stat label="Verified profiles" value="00" sub="No source verification performed" icon={ShieldCheck}/><Stat label="Research queue" value="03" sub="Illustrative workflow count" icon={FileSearch}/><Stat label="Monitoring checks" value="00" sub="Collectors not connected" icon={Activity}/></div>
          <section className="panel"><div className="panel-head"><div><h2>Vendor intelligence</h2><p>Illustrative records · not verified business intelligence</p></div><button className="text-btn" onClick={exportCsv}>Export CSV <ArrowUpRight size={14}/></button></div>
            <div className="toolbar"><div className="searchbox"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search vendors, trades, locations..."/></div><select value={state} onChange={e=>setState(e.target.value)}><option>All states</option>{states.map(s=><option key={s}>{s}</option>)}</select><button className="filter-btn" onClick={()=>{setQuery('');setState('All states')}}><Filter size={15}/> Reset</button></div>
            <div className="table-wrap"><table><thead><tr><th>COMPANY</th><th>TRADE</th><th>LOCATION</th><th>RESEARCH STATUS</th><th>LAST CHECKED</th></tr></thead><tbody>{filtered.map(v=><tr key={v.name}><td><div className="company"><div className="company-icon"><BriefcaseBusiness size={15}/></div><div><b>{v.name}</b><small>{v.source}</small></div></div></td><td>{v.trade}</td><td>{v.location}, {v.state}</td><td><span className={`status ${v.status==='Verified'?'good':v.status==='Needs review'?'warn':'pending'}`}><i/>{v.status}</span></td><td className="date">{v.checked}</td></tr>)}</tbody></table>{filtered.length===0&&<div className="empty">No matching records. Try a different search or state.</div>}</div>
            <div className="panel-foot"><span>Showing <b>{filtered.length}</b> of <b>{vendors.length}</b> local records</span><span>Verification requires recorded source evidence and review.</span></div>
          </section>
          <div className="bottom-grid"><section className="mini-panel"><div className="mini-title"><div><h3>Research integrity</h3><p>Evidence-first operating rules</p></div><ShieldCheck size={18}/></div><div className="integrity-row"><span>Source URL captured</span><b>Required</b></div><div className="integrity-row"><span>Retrieval date recorded</span><b>Required</b></div><div className="integrity-row"><span>Claims independently reviewed</span><b>Required</b></div></section><section className="mini-panel"><div className="mini-title"><div><h3>Next milestones</h3><p>Build sequence</p></div><Activity size={18}/></div><div className="milestone"><i className="done"/><div><b>Interactive SPA</b><small>Directory, filters, local drafts, CSV</small></div><span>01</span></div><div className="milestone"><i/><div><b>Secure admin authentication</b><small>Server-side access controls</small></div><span>02</span></div><div className="milestone"><i/><div><b>Database + source ledger</b><small>Persistent records and audit history</small></div><span>03</span></div></section></div>
        </>}
        {tab!=='Overview' && <section className="panel subpage"><div className="empty-state"><div className="empty-icon"><Database size={24}/></div><h2>{tab} module scaffold</h2><p>This module is planned but not connected to production services yet. There is no live vendor feed, authentication, server database, alerting, or payment processing in this prototype.</p>{tab==='Vendor directory'&&<button className="primary" onClick={()=>setShowAdd(true)}><Plus size={16}/> Add demo record</button>}</div></section>}
        <footer>VENDORPULSE <span>·</span> PROTOTYPE 0.1.0 <span>·</span> LOCAL DEMO DATA <span className="footer-right">Evidence over assumptions.</span></footer>
      </div>
    </main>
    {showAdd&&<div className="modal-backdrop" onClick={()=>setShowAdd(false)}><div className="modal" onClick={e=>e.stopPropagation()}><div className="modal-head"><div><div className="eyebrow">NEW DIRECTORY ENTRY</div><h2>Add vendor</h2></div><button className="icon-btn" onClick={()=>setShowAdd(false)}><X size={18}/></button></div><label>Business name<input value={vendorName} onChange={e=>setVendorName(e.target.value)} placeholder="e.g. Atlantic Mechanical LLC" autoFocus/></label><label>Primary trade<select value={trade} onChange={e=>setTrade(e.target.value)}>{['General contractor','Roofing','HVAC','Electrical','Plumbing','Sitework','Concrete','Other'].map(t=><option key={t}>{t}</option>)}</select></label><div className="notice"><ShieldCheck size={16}/> New entries are marked <b>Source pending</b>. Verify every claim against a reliable source before relying on it.</div><div className="modal-actions"><button className="secondary" onClick={()=>setShowAdd(false)}>Cancel</button><button className="primary" onClick={addVendor} disabled={!vendorName.trim()}>Create entry</button></div></div></div>}
  </div>
}
function Stat({label,value,sub,icon:Icon}:{label:string,value:string,sub:string,icon:ElementType}){return <div className="stat"><div className="stat-top"><span>{label}</span><Icon size={17}/></div><strong>{value}</strong><small>{sub}</small></div>}
export default App
