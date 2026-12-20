import { useState, useEffect } from 'react'
import logo from './assets/logo.png'
import mark from './assets/mark.png'
import { api, setToken, getToken } from './api.js'
import { types, cats, norm } from './data.js'

const RISK = { High: 'danger', Medium: 'warning', Low: 'success' }
const errText = e => Object.values(e.errors || {}).join(' ') || e.message
const day = d => String(d).slice(0, 10)

const Badge = ({ color, children }) => <span className={`badge rounded-pill text-bg-${color} me-1`}>{children}</span>
const Status = ({ s }) => <Badge color={s === 'Verified' ? 'success' : s === 'Rejected' ? 'danger' : 'secondary'}>{s}</Badge>
function Count({ to }) {
  const [n, setN] = useState(0)
  useEffect(() => { const t0 = performance.now(); let id; const f = t => { const p = Math.min(1, (t - t0) / 900); setN(Math.round(to * (1 - (1 - p) ** 3))); if (p < 1) id = requestAnimationFrame(f) }; id = requestAnimationFrame(f); return () => cancelAnimationFrame(id) }, [to])
  return n
}
const Empty = ({ children }) => <div className="card card-body">{children}</div>
const Select = ({ options, all, ...p }) => <select className="form-select" {...p}>{all && <option value="">{all}</option>}{options.map(o => <option key={o}>{o}</option>)}</select>

// loads data from the backend and re-loads when deps change
function useLoad(fn, deps) {
  const [s, setS] = useState({ data: null, error: '', loading: true })
  useEffect(() => {
    let alive = true
    setS(p => ({ ...p, loading: true, error: '' }))
    fn().then(data => alive && setS({ data, error: '', loading: false }), e => alive && setS({ data: null, error: errText(e), loading: false }))
    return () => { alive = false }
  }, deps) // eslint-disable-line
  return s
}
const Async = ({ s, children }) => s.error ? <div className="alert alert-danger">{s.error}</div> : !s.data ? <Empty>Loading…</Empty> : children(s.data)

function Items({ list, open }) {
  if (!list.length) return <Empty>No reports found. That does not mean it is safe. You can file the first report.</Empty>
  return list.map((r, i) => (
    <button key={r.id} style={{ '--i': i }} className="card card-body item stagger mb-3 flex-row flex-wrap justify-content-between gap-2" onClick={() => open(r.id)}>
      <span className="text-break"><b>{r.value}</b><br /><small className="text-secondary">{r.type}, {r.category}, reported {r.reportCount} time(s)</small></span>
      <span><Status s={r.status} /><Badge color={RISK[r.riskLevel]}>{r.riskLevel} risk {r.riskScore}</Badge></span>
    </button>
  ))
}

function Home({ open, search }) {
  const [term, setTerm] = useState('')
  const st = useLoad(api.stats, []), tr = useLoad(api.trending, [])
  const s = st.data || { totalReports: 0, verifiedReports: 0, totalEntities: 0, byCategory: [] }
  const stats = [['Reports', s.totalReports], ['Verified', s.verifiedReports], ['Items listed', s.totalEntities]]
  const by = Object.fromEntries(s.byCategory.map(c => [c.category, c.count])), max = Math.max(1, ...Object.values(by))
  return <>
    <section className="hero mb-4"><span className="glow g1" /><span className="glow g2" /><img className="hero-mark" src={mark} alt="" />
      <span className="eyebrow">Community powered fraud protection</span><h1>Check it before you <span className="grad">trust it.</span></h1>
      <p className="text-secondary">Search a link, phone number, social account or online seller.</p>
      <form className="d-flex flex-wrap gap-2" onSubmit={e => { e.preventDefault(); search(term) }}>
        <input className="form-control w-auto flex-grow-1" aria-label="Search" placeholder="e.g. 0300 0000123" value={term} onChange={e => setTerm(e.target.value)} />
        <button className="btn btn-primary px-4">Check now</button>
      </form>
    </section>
    {st.error && <div className="alert alert-danger">{st.error}</div>}
    <div className="row g-3 mb-4">{stats.map(([label, n]) => <div className="col-4" key={label}><div className="card card-body text-center"><b className="fs-1 grad"><Count to={n} /></b><small>{label}</small></div></div>)}</div>
    <div className="row g-3 mb-4">
      <div className="col-lg-7"><div className="card card-body h-100"><h2 className="h6 mb-3">Reports by category</h2>
        {cats.map(c => <div className="d-flex align-items-center gap-3 mb-2" key={c}><small style={{ width: 120 }}>{c}</small><div className="progress flex-grow-1" style={{ height: 8 }}><div className="progress-bar" style={{ width: `${(by[c] || 0) / max * 100}%` }} /></div><small>{by[c] || 0}</small></div>)}
      </div></div>
      <div className="col-lg-5"><div className="card card-body h-100"><h2 className="h6 mb-3">How it works</h2>
        {[['Search', 'Look up a link, number, account or seller.'], ['Verify', 'See risk score and what others reported.'], ['Report', 'Add evidence so others stay safe.']].map(([t, d], i) => <div className="d-flex gap-3 mb-3" key={t}><span className="step">{i + 1}</span><span><b>{t}</b><br /><small className="text-secondary">{d}</small></span></div>)}
      </div></div>
    </div>
    <h2 className="h5 mb-3">Trending reports</h2>
    <Async s={tr}>{list => <Items list={list} open={open} />}</Async>
  </>
}

function Search({ open, initial }) {
  const [f, setF] = useState({ q: initial, type: '', category: '', status: '', sort: 'risk' })
  const [dq, setDq] = useState(initial), [page, setPage] = useState(1)
  useEffect(() => { const t = setTimeout(() => { setDq(f.q); setPage(1) }, 300); return () => clearTimeout(t) }, [f.q])
  const bind = name => ({ value: f[name], 'aria-label': name, onChange: e => { setF({ ...f, [name]: e.target.value }); setPage(1) } })
  const s = useLoad(() => api.search({ ...f, q: dq, page }), [dq, f.type, f.category, f.status, f.sort, page])
  return <>
    <h2 className="h4">Scam database</h2>
    <div className="row g-2 mb-3">
      <div className="col-12"><input className="form-control" placeholder="Search reported value" {...bind('q')} /></div>
      <div className="col-6 col-md-3"><Select options={types} all="All types" {...bind('type')} /></div>
      <div className="col-6 col-md-3"><Select options={cats} all="All categories" {...bind('category')} /></div>
      <div className="col-6 col-md-3"><Select options={['Verified', 'Unverified']} all="All statuses" {...bind('status')} /></div>
      <div className="col-6 col-md-3"><select className="form-select" {...bind('sort')}><option value="risk">Highest risk</option><option value="date">Newest</option></select></div>
    </div>
    <Async s={s}>{d => <>
      <Items list={d.items} open={open} />
      {d.total > 10 && <div className="d-flex gap-2 justify-content-center">
        <button className="btn btn-sm btn-outline-primary" disabled={page < 2} onClick={() => setPage(page - 1)}>Previous</button>
        <small className="align-self-center">Page {page} of {Math.ceil(d.total / 10)}</small>
        <button className="btn btn-sm btn-outline-primary" disabled={page * 10 >= d.total} onClick={() => setPage(page + 1)}>Next</button>
      </div>}
    </>}</Async>
  </>
}

function ReportForm({ submit }) {
  const [f, setF] = useState({ type: 'URL', value: '', cat: cats[0], desc: '' })
  const [file, setFile] = useState(null), [error, setError] = useState(''), [busy, setBusy] = useState(false)
  const bind = name => ({ value: f[name], onChange: e => setF({ ...f, [name]: e.target.value }) })
  const send = async e => {
    e.preventDefault()
    const v = norm(f.type, f.value)
    const bad = !v ? 'Enter what you are reporting.'
      : f.type === 'Phone' && !/^0\d{10}$/.test(v) ? 'Enter a phone number like 0300 0000123.'
      : f.type === 'URL' && !/^[^\s.]+(\.[^\s.]+)+/.test(v) ? 'Enter a link like site.example.'
      : f.desc.trim().length < 15 ? 'Describe what happened in at least 15 characters.'
      : file && (file.size > 5e6 || !/\.(png|jpe?g|pdf)$/i.test(file.name)) ? 'Evidence must be PNG, JPG or PDF, up to 5 MB.' : ''
    if (bad) return setError(bad)
    const form = new FormData()
    form.append('type', f.type); form.append('value', f.value.trim()); form.append('category', f.cat); form.append('description', f.desc.trim())
    if (file) form.append('evidence', file) // the backend expects this exact field name
    setBusy(true); setError('')
    try { await submit(form) } catch (err) { setError(errText(err)); setBusy(false) }
  }
  return <form className="card card-body p-4 mx-auto gap-3" style={{ maxWidth: 600 }} onSubmit={send} noValidate>
    <h2 className="h4">File a report</h2>
    <label>Type<Select options={types} {...bind('type')} /></label>
    <label>Link, number, handle or seller name<input className="form-control" {...bind('value')} /></label>
    <label>Scam category<Select options={cats} {...bind('cat')} /></label>
    <label>What happened?<textarea className="form-control" rows="4" {...bind('desc')} /></label>
    <label>Evidence (up to 5 MB)<input className="form-control" type="file" accept=".png,.jpg,.jpeg,.pdf" onChange={e => setFile(e.target.files[0])} /></label>
    {error && <div className="alert alert-danger mb-0" role="alert">{error}</div>}
    <button className="btn btn-primary" disabled={busy}>{busy ? 'Submitting…' : 'Submit report'}</button>
  </form>
}

function Login({ done, close }) {
  const [signup, setSignup] = useState(false)
  const [f, setF] = useState({ name: '', email: '', password: '' })
  const [error, setError] = useState(''), [busy, setBusy] = useState(false)
  const bind = name => ({ value: f[name], onChange: e => setF({ ...f, [name]: e.target.value }) })
  const send = async e => {
    e.preventDefault()
    if (signup && !f.name.trim()) return setError('Enter your name.')
    if (!/^\S+@\S+\.\S+$/.test(f.email) || f.password.length < 8) return setError('Enter a valid email and a password of 8+ characters.')
    setBusy(true); setError('')
    try { done(await (signup ? api.register(f) : api.login({ email: f.email, password: f.password }))) } catch (err) { setError(errText(err)); setBusy(false) }
  }
  return <form className="d-grid gap-3" onSubmit={send} noValidate>
    <h2 className="h4">{signup ? 'Create account' : 'Log in'}</h2>
    {signup && <label>Name<input className="form-control" {...bind('name')} /></label>}
    <label>Email<input type="email" className="form-control" {...bind('email')} /></label>
    <label>Password<input type="password" className="form-control" {...bind('password')} /></label>
    {error && <div className="alert alert-danger mb-0" role="alert">{error}</div>}
    <button className="btn btn-primary" disabled={busy}>{signup ? 'Sign up' : 'Log in'}</button>
    <button type="button" className="btn btn-link" onClick={() => { setSignup(!signup); setError('') }}>{signup ? 'I already have an account' : 'Create a new account'}</button>
    <button type="button" className="btn btn-light" onClick={close}>Cancel</button>
  </form>
}

function Detail({ id, close }) {
  const s = useLoad(() => api.entity(id), [id])
  return <Async s={s}>{d => <>
    <h2 className="h4 text-break">{d.value}</h2>
    <p className="mb-1"><Status s={d.status} />{d.riskLevel} risk, {d.riskScore}/100</p>
    <div className="progress mb-3"><div className={`progress-bar bg-${RISK[d.riskLevel]}`} style={{ width: `${d.riskScore}%` }} /></div>
    {d.status === 'Unverified' && <p className="small text-secondary">No admin has verified these reports yet. They are community claims, not confirmed facts.</p>}
    {d.reports.map(r => <p key={r.id}><Status s={r.status} /><small>{day(r.createdAt)}{r.hasEvidence ? ', evidence attached' : ''}</small><br />{r.description}</p>)}
    <button className="btn btn-primary" onClick={close}>Close</button>
  </>}</Async>
}

function Admin({ onNote }) {
  const [tick, setTick] = useState(0), [notes, setNotes] = useState({})
  const q = useLoad(() => api.adminQueue({ status: 'Unverified' }), [tick]), st = useLoad(api.adminStats, [tick])
  const review = async (id, status) => {
    try { await api.adminSetStatus(id, status, notes[id]); onNote({ text: `Report ${status.toLowerCase()}.` }); setTick(t => t + 1) } catch (e) { onNote({ text: errText(e), bad: true }) }
  }
  return <>
    <h2 className="h4">Review queue {st.data && <small className="text-secondary fs-6">{st.data.pendingCount} pending</small>}</h2>
    <Async s={q}>{d => d.items.length ? d.items.map(r => <div className="card card-body mb-3" key={r.id}>
      <b className="text-break">{r.value}</b><small className="text-secondary">{r.type}, {r.category}, by {r.reporter ? r.reporter.name : 'guest'}, {day(r.createdAt)}</small>
      <p className="my-2">{r.description}</p>
      <p className="mb-2">{r.evidence ? <a href={r.evidence.url} target="_blank" rel="noreferrer">Download evidence ({r.evidence.format})</a> : 'No evidence attached'}</p>
      <input className="form-control form-control-sm mb-2" placeholder="Note (optional)" maxLength={500} value={notes[r.id] || ''} onChange={e => setNotes({ ...notes, [r.id]: e.target.value })} />
      <div className="d-flex gap-2"><button className="btn btn-primary btn-sm" onClick={() => review(r.id, 'Verified')}>Verify</button><button className="btn btn-outline-danger btn-sm" onClick={() => review(r.id, 'Rejected')}>Reject</button></div>
    </div>) : <Empty>The queue is clear.</Empty>}</Async>
  </>
}

function Chat() {
  const [open, setOpen] = useState(false), [q, setQ] = useState(''), [busy, setBusy] = useState(false)
  const [log, setLog] = useState([{ text: 'Hi, I’m the ScamShield assistant. Send me a number or link to check, or ask about a scam.' }])
  const send = async e => {
    e.preventDefault()
    const text = q.trim()
    if (!text || busy) return
    setLog(l => [...l, { text, me: true }]); setQ(''); setBusy(true)
    let reply
    const history = log.slice(1).slice(-6).map(m => ({ role: m.me ? 'user' : 'assistant', content: m.text }))
    try { reply = (await api.chat(text, history)).reply } catch (err) { reply = errText(err) }
    setLog(l => [...l, { text: reply }]); setBusy(false)
  }
  return <>
    {open && <aside className="chat card card-body fade-in shadow">
      <b>ScamShield assistant</b>
      <div className="log d-flex flex-column gap-2 my-2">{log.map((m, i) => <div key={i} className={`msg fade-in ${m.me ? 'me' : ''}`}>{m.text}</div>)}{busy && <div className="msg fade-in text-secondary">Thinking…</div>}</div>
      <form className="d-flex gap-2" onSubmit={send}><input className="form-control" aria-label="Message" value={q} onChange={e => setQ(e.target.value)} /><button className="btn btn-primary" disabled={busy}>Send</button></form>
    </aside>}
    <button className="fab btn btn-primary shadow" onClick={() => setOpen(!open)}>{open ? 'Close chat' : 'Ask assistant'}</button>
  </>
}

export default function App() {
  const [view, setView] = useState('Home')
  const [term, setTerm] = useState('')
  const [user, setUser] = useState(null)
  const [modal, setModal] = useState(null)
  const [note, setNote] = useState(null)
  const go = v => { setView(v); window.scrollTo(0, 0) }
  const nav = v => { setTerm(''); go(v) }
  const isAdmin = user?.role === 'admin'

  useEffect(() => { if (getToken()) api.me().then(setUser).catch(() => setToken(null)) }, []) // keep the login after a page reload
  const login = ({ token, user }) => { setToken(token); setUser(user); setModal(null); go(user.role === 'admin' ? 'Admin' : 'My reports') }
  const logout = () => { setToken(null); setUser(null); nav('Home') }
  const submit = async form => {
    await api.createReport(form)
    setNote({ text: 'Report submitted as unverified.' })
    go(user ? 'My reports' : 'Home')
  }
  const mine = useLoad(() => (view === 'My reports' && user ? api.myReports() : Promise.resolve([])), [view, user])
  const learn = useLoad(() => (view === 'Learn' ? api.awareness() : Promise.resolve([])), [view])
  const links = ['Home', 'Search', 'Report', 'Learn', ...(user ? ['My reports'] : []), ...(isAdmin ? ['Admin'] : [])]

  return <>
    <div className="loader" aria-hidden="true"><div className="orb"><img src={mark} alt="" /></div><img src={logo} alt="" width="260" /></div>
    <header className="top"><div className="container d-flex flex-wrap align-items-center justify-content-between gap-2 py-3">
      <img className="logo" src={logo} alt="ScamShield: Report, Verify, Stay Safe" />
      <nav className="d-flex flex-wrap gap-1">
        {links.map(l => <button key={l} className={`btn btn-sm ${view === l ? 'btn-primary' : ''}`} onClick={() => nav(l)}>{l}</button>)}
        <button className="btn btn-sm btn-outline-primary" onClick={() => user ? logout() : setModal({ login: true })}>{user ? 'Log out' : 'Log in'}</button>
      </nav>
    </div></header>
    <main className="container py-4 mb-5 fade-in" key={view} style={{ maxWidth: 1040 }}>
      {note && <div className={`alert alert-${note.bad ? 'danger' : 'success'} alert-dismissible`}>{note.text}<button className="btn-close" aria-label="Dismiss" onClick={() => setNote(null)} /></div>}
      {view === 'Home' && <Home open={id => setModal({ id })} search={t => { setTerm(t); go('Search') }} />}
      {view === 'Search' && <Search open={id => setModal({ id })} initial={term} />}
      {view === 'Report' && <ReportForm submit={submit} />}
      {view === 'Learn' && <><h2 className="h4 mb-3">Common scams and how to stay safe</h2><Async s={learn}>{list => <div className="row g-3">{list.map(a => <div className="col-md-6" key={a.id}><div className="card card-body h-100"><b>{a.title}</b><p className="mb-0">{a.body}</p></div></div>)}</div>}</Async></>}
      {view === 'My reports' && <><h2 className="h4">My reports</h2><Async s={mine}>{list => list.length ? list.map(r => <div className="card card-body mb-2" key={r.id}><b className="text-break">{r.value}</b><div><Status s={r.status} /><small>{day(r.createdAt)}</small></div>{r.adminNote && <small className="text-secondary">Admin note: {r.adminNote}</small>}</div>) : <Empty>You have not filed a report yet.</Empty>}</Async></>}
      {view === 'Admin' && isAdmin && <Admin onNote={setNote} />}
    </main>
    {modal && <div className="overlay" onClick={e => e.target === e.currentTarget && setModal(null)}><div className="card card-body p-4 fade-in" role="dialog" aria-modal="true">
      {modal.login ? <Login close={() => setModal(null)} done={login} /> : <Detail id={modal.id} close={() => setModal(null)} />}
    </div></div>}
    <footer className="foot"><img src={mark} alt="" width="26" /> ScamShield, Report. Verify. Stay Safe.</footer>
    <Chat />
  </>
}
