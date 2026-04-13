import { useState, useEffect, useCallback } from 'react'
import { supabase } from './supabase'
import './App.css'

function getWeekKey(date = new Date()) {
  const d = new Date(date)
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7))
  const week1 = new Date(d.getFullYear(), 0, 4)
  const wn = Math.round(((d - week1) / 86400000 + (week1.getDay() + 6) % 7) / 7) + 1
  return `${d.getFullYear()}-W${String(wn).padStart(2, '0')}`
}

function getWeekLabel(key) {
  const [year, wStr] = key.split('-W')
  const week = parseInt(wStr)
  const jan4 = new Date(parseInt(year), 0, 4)
  const dayOfWeek = (jan4.getDay() + 6) % 7
  const monday = new Date(jan4)
  monday.setDate(jan4.getDate() - dayOfWeek + (week - 1) * 7)
  const sunday = new Date(monday)
  sunday.setDate(monday.getDate() + 6)
  const fmt = d => d.toLocaleDateString('en-ZA', { day: 'numeric', month: 'short' })
  return `${fmt(monday)} – ${fmt(sunday)} ${monday.getFullYear()}`
}

function getPastWeeks(n = 16) {
  const weeks = []
  const now = new Date()
  for (let i = 0; i < n; i++) {
    const d = new Date(now)
    d.setDate(now.getDate() - i * 7)
    const key = getWeekKey(d)
    if (!weeks.find(w => w.key === key)) weeks.push({ key, label: getWeekLabel(key) })
  }
  return weeks
}

const CATEGORIES = [
  {
    id: 'comm', label: 'Customer Communication', color: '#1D9E75',
    tasks: [
      { id: 'c1', text: 'WhatsApp follow-ups sent after events / golf days', freq: 'daily' },
      { id: 'c2', text: 'Broadcast or email updates sent to customers', freq: 'weekly' },
      { id: 'c3', text: 'Underperforming Geckos monitored & owners contacted', freq: 'daily' },
      { id: 'c4', text: 'All telephonic queries & open tickets followed up', freq: 'daily' },
      { id: 'c5', text: 'Website & social media queries responded to', freq: 'daily' },
    ],
  },
  {
    id: 'orders', label: 'Orders & Installation', color: '#378ADD',
    tasks: [
      { id: 'o1', text: 'Small-volume orders directed to nearest reseller', freq: 'daily' },
      { id: 'o2', text: 'Large / bulk leads escalated to Adam', freq: 'as needed' },
      { id: 'o3', text: 'Clients linked with approved installers & logged in CRM', freq: 'daily' },
      { id: 'o4', text: 'Confirmations & registration reminders sent', freq: 'daily' },
      { id: 'o5', text: 'Post-installation satisfaction follow-up completed', freq: 'daily' },
    ],
  },
  {
    id: 'tech', label: 'Technical Support', color: '#BA7517',
    tasks: [
      { id: 't1', text: 'All fault reports logged & tracked in CRM', freq: 'daily' },
      { id: 't2', text: 'Issue type identified (plumbing / electrical / software)', freq: 'daily' },
      { id: 't3', text: 'Technician visits coordinated & timelines communicated', freq: 'daily' },
      { id: 't4', text: 'Underperforming systems identified & supported proactively', freq: 'daily' },
      { id: 't5', text: 'Recurring faults recorded for improvement report', freq: 'weekly' },
    ],
  },
  {
    id: 'installer', label: 'Installer Management', color: '#7F77DD',
    tasks: [
      { id: 'i1', text: 'New installer applications vetted & compliance checked', freq: 'weekly' },
      { id: 'i2', text: 'Training sessions coordinated & certifications issued', freq: 'weekly' },
      { id: 'i3', text: 'Existing installer compliance re-checked', freq: 'weekly' },
      { id: 'i4', text: 'Weekly summary submitted to management', freq: 'weekly' },
    ],
  },
  {
    id: 'admin', label: 'Admin & Reporting', color: '#D85A30',
    tasks: [
      { id: 'a1', text: 'CRM records updated & contact details current', freq: 'daily' },
      { id: 'a2', text: 'RMA process controlled (logged, repaired, communicated)', freq: 'weekly' },
      { id: 'a3', text: 'Case studies built after large site installations', freq: 'monthly' },
      { id: 'a4', text: 'Monthly report compiled & sent to management', freq: 'monthly' },
    ],
  },
]

const NUMERIC_TARGETS = [
  { id: 'n_leads', label: 'New market segments / leads researched', target: 20, unit: 'per week' },
  { id: 'n_enquiries', label: 'Customer enquiries logged in CRM', target: null, unit: 'per week' },
  { id: 'n_rma', label: 'RMAs processed this week', target: null, unit: 'per week' },
  { id: 'n_followups', label: 'Post-repair follow-ups completed', target: null, unit: 'per week' },
  { id: 'n_registered', label: 'New Geckos registered', target: null, unit: 'per month' },
  { id: 'n_reviews', label: 'Reviews / testimonials collected', target: null, unit: 'per month' },
]

const TEAM_MEMBERS = ['Ethan', 'Adam', 'Anno', 'Sara']

const allTaskIds = CATEGORIES.flatMap(c => c.tasks.map(t => t.id))

function emptyChecks() {
  return Object.fromEntries(allTaskIds.map(id => [id, false]))
}
function emptyNumerics() {
  return Object.fromEntries(NUMERIC_TARGETS.map(n => [n.id, 0]))
}

function Pill({ pct }) {
  const cls = pct >= 80 ? 'green' : pct >= 50 ? 'amber' : 'red'
  return <span className={`pill ${cls}`}>{pct}%</span>
}
function StatusPill({ pct, hasData }) {
  if (!hasData) return <span className="pill gray">No data</span>
  const cls = pct >= 80 ? 'green' : pct >= 50 ? 'amber' : 'red'
  const label = pct >= 80 ? 'On track' : pct >= 50 ? 'Behind' : 'At risk'
  return <span className={`pill ${cls}`}>{label}</span>
}

export default function App() {
  const [view, setView] = useState('personal')
  const [member, setMember] = useState(TEAM_MEMBERS[0])
  const [weekKey, setWeekKey] = useState(getWeekKey())
  const weeks = getPastWeeks(16)
  const [checks, setChecks] = useState(emptyChecks())
  const [numerics, setNumerics] = useState(emptyNumerics())
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saveMsg, setSaveMsg] = useState('')
  const [collapsed, setCollapsed] = useState({})
  const [managerData, setManagerData] = useState([])
  const [managerNotes, setManagerNotes] = useState('')
  const [mgrWeek, setMgrWeek] = useState(getWeekKey())
  const [histWeek, setHistWeek] = useState(getWeekKey())
  const [histMember, setHistMember] = useState(TEAM_MEMBERS[0])
  const [historyData, setHistoryData] = useState(undefined)

  const loadPersonal = useCallback(async (wk, mem) => {
    setLoading(true)
    const { data } = await supabase
      .from('kpi_entries')
      .select('*')
      .eq('week_key', wk)
      .eq('member', mem)
      .maybeSingle()
    if (data) {
      setChecks({ ...emptyChecks(), ...data.checks })
      setNumerics({ ...emptyNumerics(), ...data.numerics })
      setNotes(data.notes || '')
    } else {
      setChecks(emptyChecks())
      setNumerics(emptyNumerics())
      setNotes('')
    }
    setLoading(false)
  }, [])

  useEffect(() => { loadPersonal(weekKey, member) }, [weekKey, member, loadPersonal])

  const loadManager = useCallback(async (wk) => {
    const { data } = await supabase.from('kpi_entries').select('*').eq('week_key', wk)
    setManagerData(data || [])
    const { data: mn } = await supabase.from('manager_notes').select('*').eq('week_key', wk).maybeSingle()
    setManagerNotes(mn?.notes || '')
  }, [])

  useEffect(() => { if (view === 'manager') loadManager(mgrWeek) }, [view, mgrWeek, loadManager])

  const loadHistory = useCallback(async (wk, mem) => {
    setHistoryData(undefined)
    const { data } = await supabase.from('kpi_entries').select('*').eq('week_key', wk).eq('member', mem).maybeSingle()
    setHistoryData(data || null)
  }, [])

  const savePersonal = async () => {
    setSaving(true)
    const { error } = await supabase.from('kpi_entries').upsert(
      { week_key: weekKey, member, checks, numerics, notes, updated_at: new Date().toISOString() },
      { onConflict: 'week_key,member' }
    )
    setSaving(false)
    setSaveMsg(error ? '❌ Save failed' : '✓ Saved')
    setTimeout(() => setSaveMsg(''), 2500)
  }

  const saveManagerNotes = async () => {
    await supabase.from('manager_notes').upsert(
      { week_key: mgrWeek, notes: managerNotes, updated_at: new Date().toISOString() },
      { onConflict: 'week_key' }
    )
  }

  const doneTasks = allTaskIds.filter(id => checks[id]).length
  const weekPct = Math.round(doneTasks / allTaskIds.length * 100)
  const dailyIds = CATEGORIES.flatMap(c => c.tasks.filter(t => t.freq === 'daily').map(t => t.id))

  function catStats(cat, chk = checks) {
    const done = cat.tasks.filter(t => chk[t.id]).length
    return { done, total: cat.tasks.length, pct: Math.round(done / cat.tasks.length * 100) }
  }

  const teamPct = managerData.length
    ? Math.round(managerData.reduce((s, d) => {
        const done = allTaskIds.filter(id => d.checks?.[id]).length
        return s + done / allTaskIds.length * 100
      }, 0) / managerData.length)
    : 0

  function memberStats(mem) {
    const e = managerData.find(d => d.member === mem)
    if (!e) return { pct: 0, done: 0, hasData: false }
    const done = allTaskIds.filter(id => e.checks?.[id]).length
    return { pct: Math.round(done / allTaskIds.length * 100), done, hasData: true }
  }

  function catMgrStats(cat) {
    if (!managerData.length) return { done: 0, total: 0, pct: 0 }
    let done = 0, total = 0
    managerData.forEach(e => cat.tasks.forEach(t => { total++; if (e.checks?.[t.id]) done++ }))
    return { done, total, pct: Math.round(done / total * 100) }
  }

  function toggleCat(id) { setCollapsed(p => ({ ...p, [id]: !p[id] })) }

  return (
    <div className="app">
      <header className="header">
        <div className="header-inner">
          <div className="logo-area">
            <div className="logo-mark">DL</div>
            <div>
              <div className="logo-title">Dark Line</div>
              <div className="logo-sub">KPI Tracker</div>
            </div>
          </div>
          <nav className="nav-tabs">
            <button className={`nav-tab${view === 'personal' ? ' active' : ''}`} onClick={() => setView('personal')}>My Dashboard</button>
            <button className={`nav-tab${view === 'manager' ? ' active' : ''}`} onClick={() => setView('manager')}>Manager View</button>
            <button className={`nav-tab${view === 'history' ? ' active' : ''}`} onClick={() => setView('history')}>History</button>
          </nav>
        </div>
      </header>

      <main className="main">

        {/* ─── PERSONAL ─── */}
        {view === 'personal' && (
          <div>
            <div className="toolbar">
              <div className="toolbar-left">
                <div className="field-group">
                  <label className="field-label">I am</label>
                  <select value={member} onChange={e => setMember(e.target.value)}>
                    {TEAM_MEMBERS.map(m => <option key={m}>{m}</option>)}
                  </select>
                </div>
                <div className="field-group">
                  <label className="field-label">Week</label>
                  <select value={weekKey} onChange={e => setWeekKey(e.target.value)}>
                    {weeks.map(w => <option key={w.key} value={w.key}>{w.label}{w.key === getWeekKey() ? ' (current)' : ''}</option>)}
                  </select>
                </div>
              </div>
              <div className="toolbar-right">
                {saveMsg && <span className="save-msg">{saveMsg}</span>}
                <button className="btn-save" onClick={savePersonal} disabled={saving}>{saving ? 'Saving…' : 'Save progress'}</button>
              </div>
            </div>

            {loading ? <div className="loading">Loading…</div> : (
              <>
                <div className="summary-cards">
                  <div className="metric-card">
                    <div className="metric-label">Weekly completion</div>
                    <div className="metric-value">{weekPct}%</div>
                    <div className="bar-track"><div className="bar-fill" style={{ width: weekPct + '%', background: weekPct >= 80 ? '#1D9E75' : weekPct >= 50 ? '#BA7517' : '#A32D2D' }} /></div>
                    <div className="metric-sub">{doneTasks} of {allTaskIds.length} tasks</div>
                  </div>
                  <div className="metric-card">
                    <div className="metric-label">Daily tasks done</div>
                    <div className="metric-value">{dailyIds.filter(id => checks[id]).length}</div>
                    <div className="metric-sub">of {dailyIds.length} daily items</div>
                  </div>
                  <div className="metric-card">
                    <div className="metric-label">Leads researched</div>
                    <div className="metric-value">{numerics.n_leads || 0}</div>
                    <div className="bar-track"><div className="bar-fill" style={{ width: Math.min(100, Math.round((numerics.n_leads || 0) / 20 * 100)) + '%', background: '#378ADD' }} /></div>
                    <div className="metric-sub">target: 20 / week</div>
                  </div>
                  <div className="metric-card">
                    <div className="metric-label">RMAs this week</div>
                    <div className="metric-value">{numerics.n_rma || 0}</div>
                    <div className="metric-sub">processed</div>
                  </div>
                </div>

                {CATEGORIES.map(cat => {
                  const { done, total, pct } = catStats(cat)
                  const open = !collapsed[cat.id]
                  return (
                    <div className="cat-block" key={cat.id}>
                      <div className="cat-header" onClick={() => toggleCat(cat.id)}>
                        <div className="cat-header-left">
                          <span className="cat-dot" style={{ background: cat.color }} />
                          <span className="cat-title">{cat.label}</span>
                        </div>
                        <div className="cat-header-right">
                          <span className="cat-count">{done}/{total}</span>
                          <Pill pct={pct} />
                          <span className="chevron">{open ? '▾' : '▸'}</span>
                        </div>
                      </div>
                      {open && (
                        <div className="cat-body">
                          {cat.tasks.map(task => (
                            <label key={task.id} className="task-row">
                              <input type="checkbox" checked={!!checks[task.id]}
                                onChange={e => setChecks(p => ({ ...p, [task.id]: e.target.checked }))} />
                              <span className="task-text">{task.text}</span>
                              <span className={`freq-badge ${task.freq === 'daily' ? 'f-daily' : task.freq === 'weekly' ? 'f-weekly' : task.freq === 'monthly' ? 'f-monthly' : 'f-asneeded'}`}>{task.freq}</span>
                            </label>
                          ))}
                        </div>
                      )}
                    </div>
                  )
                })}

                <div className="cat-block">
                  <div className="cat-header" onClick={() => toggleCat('nums')}>
                    <div className="cat-header-left">
                      <span className="cat-dot" style={{ background: '#888780' }} />
                      <span className="cat-title">Numeric Targets</span>
                    </div>
                    <div className="cat-header-right"><span className="chevron">{!collapsed['nums'] ? '▾' : '▸'}</span></div>
                  </div>
                  {!collapsed['nums'] && (
                    <div className="cat-body">
                      {NUMERIC_TARGETS.map(n => (
                        <div key={n.id} className="numeric-row">
                          <span className="task-text">{n.label}</span>
                          <div className="numeric-right">
                            <input type="number" min="0" value={numerics[n.id] || 0} className="num-input"
                              onChange={e => setNumerics(p => ({ ...p, [n.id]: parseInt(e.target.value) || 0 }))} />
                            {n.target && <span className="target-label">/ {n.target}</span>}
                            <span className="freq-badge f-weekly">{n.unit}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="cat-block">
                  <div className="cat-header" onClick={() => toggleCat('notes')}>
                    <div className="cat-header-left">
                      <span className="cat-dot" style={{ background: '#888780' }} />
                      <span className="cat-title">My Notes</span>
                    </div>
                    <div className="cat-header-right"><span className="chevron">{!collapsed['notes'] ? '▾' : '▸'}</span></div>
                  </div>
                  {!collapsed['notes'] && (
                    <div className="cat-body">
                      <textarea className="notes-area" placeholder="Add blockers, context, or highlights for this week…"
                        value={notes} onChange={e => setNotes(e.target.value)} />
                    </div>
                  )}
                </div>

                <div className="save-footer">
                  <button className="btn-save large" onClick={savePersonal} disabled={saving}>
                    {saving ? 'Saving…' : "Save this week's progress"}
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {/* ─── MANAGER ─── */}
        {view === 'manager' && (
          <div>
            <div className="toolbar">
              <div className="toolbar-left">
                <div className="field-group">
                  <label className="field-label">Week</label>
                  <select value={mgrWeek} onChange={e => setMgrWeek(e.target.value)}>
                    {weeks.map(w => <option key={w.key} value={w.key}>{w.label}{w.key === getWeekKey() ? ' (current)' : ''}</option>)}
                  </select>
                </div>
              </div>
              <div className="toolbar-right">
                <span className="save-msg">{managerData.length} member{managerData.length !== 1 ? 's' : ''} submitted</span>
              </div>
            </div>

            <div className="summary-cards">
              <div className="metric-card">
                <div className="metric-label">Team completion</div>
                <div className="metric-value">{teamPct}%</div>
                <div className="bar-track"><div className="bar-fill" style={{ width: teamPct + '%', background: teamPct >= 80 ? '#1D9E75' : teamPct >= 50 ? '#BA7517' : '#A32D2D' }} /></div>
                <div className="metric-sub">avg across {managerData.length} members</div>
              </div>
              <div className="metric-card">
                <div className="metric-label">Total leads researched</div>
                <div className="metric-value">{managerData.reduce((s, d) => s + (d.numerics?.n_leads || 0), 0)}</div>
                <div className="metric-sub">team total this week</div>
              </div>
              <div className="metric-card">
                <div className="metric-label">Total RMAs</div>
                <div className="metric-value">{managerData.reduce((s, d) => s + (d.numerics?.n_rma || 0), 0)}</div>
                <div className="metric-sub">this week</div>
              </div>
              <div className="metric-card">
                <div className="metric-label">Enquiries logged</div>
                <div className="metric-value">{managerData.reduce((s, d) => s + (d.numerics?.n_enquiries || 0), 0)}</div>
                <div className="metric-sub">this week</div>
              </div>
            </div>

            <div className="section-label">Team member breakdown</div>
            <div className="cat-block">
              <div className="mgr-table">
                <div className="mgr-head">
                  <span>Member</span><span>Checklist</span><span>Leads</span><span>Enquiries</span><span>RMAs</span><span>Status</span>
                </div>
                {TEAM_MEMBERS.map(mem => {
                  const s = memberStats(mem)
                  const e = managerData.find(d => d.member === mem)
                  return (
                    <div className="mgr-row" key={mem}>
                      <span className="mgr-name">{mem}</span>
                      <span className="mgr-cell">
                        <div>{s.done}/{allTaskIds.length}</div>
                        <div className="bar-track sm"><div className="bar-fill" style={{ width: s.pct + '%', background: s.pct >= 80 ? '#1D9E75' : s.pct >= 50 ? '#BA7517' : '#A32D2D' }} /></div>
                      </span>
                      <span className="mgr-cell">{e ? (e.numerics?.n_leads || 0) : '—'}</span>
                      <span className="mgr-cell">{e ? (e.numerics?.n_enquiries || 0) : '—'}</span>
                      <span className="mgr-cell">{e ? (e.numerics?.n_rma || 0) : '—'}</span>
                      <span className="mgr-cell"><StatusPill pct={s.pct} hasData={s.hasData} /></span>
                    </div>
                  )
                })}
              </div>
            </div>

            <div className="section-label">Category health (team average)</div>
            <div className="cat-block">
              <div className="mgr-table">
                <div className="mgr-head"><span>Category</span><span>Done</span><span>Total slots</span><span>Health</span></div>
                {CATEGORIES.map(cat => {
                  const { done, total, pct } = catMgrStats(cat)
                  return (
                    <div className="mgr-row" key={cat.id}>
                      <span className="mgr-name"><span className="cat-dot sm" style={{ background: cat.color }} />{cat.label}</span>
                      <span className="mgr-cell">{done}</span>
                      <span className="mgr-cell">{total}</span>
                      <span className="mgr-cell"><Pill pct={pct} /></span>
                    </div>
                  )
                })}
              </div>
            </div>

            {managerData.filter(d => d.notes).length > 0 && (
              <>
                <div className="section-label">Member notes this week</div>
                {managerData.filter(d => d.notes).map(d => (
                  <div className="notes-card" key={d.member}>
                    <div className="notes-card-name">{d.member}</div>
                    <div className="notes-card-text">{d.notes}</div>
                  </div>
                ))}
              </>
            )}

            <div className="section-label">Manager notes</div>
            <div className="cat-block">
              <div className="cat-body">
                <textarea className="notes-area" placeholder="Add context, priorities, or blockers for the team this week…"
                  value={managerNotes} onChange={e => setManagerNotes(e.target.value)} onBlur={saveManagerNotes} />
              </div>
            </div>
          </div>
        )}

        {/* ─── HISTORY ─── */}
        {view === 'history' && (
          <div>
            <div className="toolbar">
              <div className="toolbar-left">
                <div className="field-group">
                  <label className="field-label">Team member</label>
                  <select value={histMember} onChange={e => setHistMember(e.target.value)}>
                    {TEAM_MEMBERS.map(m => <option key={m}>{m}</option>)}
                  </select>
                </div>
                <div className="field-group">
                  <label className="field-label">Week</label>
                  <select value={histWeek} onChange={e => setHistWeek(e.target.value)}>
                    {weeks.map(w => <option key={w.key} value={w.key}>{w.label}</option>)}
                  </select>
                </div>
                <button className="btn-outline" onClick={() => loadHistory(histWeek, histMember)}>Load week</button>
              </div>
            </div>

            {historyData === undefined && (
              <div className="empty-state">
                <div className="empty-icon">🔍</div>
                <div className="empty-title">Select a member and week</div>
                <div className="empty-sub">Then click "Load week" to review their submission</div>
              </div>
            )}
            {historyData === null && (
              <div className="empty-state">
                <div className="empty-icon">📋</div>
                <div className="empty-title">No data found</div>
                <div className="empty-sub">{histMember} has no submission for {getWeekLabel(histWeek)}</div>
              </div>
            )}
            {historyData && (() => {
              const hChecks = { ...emptyChecks(), ...historyData.checks }
              const hNums = { ...emptyNumerics(), ...historyData.numerics }
              const hDone = allTaskIds.filter(id => hChecks[id]).length
              const hPct = Math.round(hDone / allTaskIds.length * 100)
              return (
                <>
                  <div className="history-banner">
                    <strong>{historyData.member}</strong> — {getWeekLabel(historyData.week_key)}
                    <span className="history-ts">Last saved: {new Date(historyData.updated_at).toLocaleString('en-ZA')}</span>
                  </div>
                  <div className="summary-cards">
                    <div className="metric-card">
                      <div className="metric-label">Completion</div>
                      <div className="metric-value">{hPct}%</div>
                      <div className="bar-track"><div className="bar-fill" style={{ width: hPct + '%', background: hPct >= 80 ? '#1D9E75' : hPct >= 50 ? '#BA7517' : '#A32D2D' }} /></div>
                      <div className="metric-sub">{hDone} of {allTaskIds.length} tasks</div>
                    </div>
                    <div className="metric-card"><div className="metric-label">Leads researched</div><div className="metric-value">{hNums.n_leads}</div><div className="metric-sub">target: 20</div></div>
                    <div className="metric-card"><div className="metric-label">Enquiries logged</div><div className="metric-value">{hNums.n_enquiries}</div></div>
                    <div className="metric-card"><div className="metric-label">RMAs</div><div className="metric-value">{hNums.n_rma}</div></div>
                  </div>
                  {CATEGORIES.map(cat => {
                    const { done, pct } = catStats(cat, hChecks)
                    return (
                      <div className="cat-block" key={cat.id}>
                        <div className="cat-header">
                          <div className="cat-header-left"><span className="cat-dot" style={{ background: cat.color }} /><span className="cat-title">{cat.label}</span></div>
                          <div className="cat-header-right"><span className="cat-count">{done}/{cat.tasks.length}</span><Pill pct={pct} /></div>
                        </div>
                        <div className="cat-body">
                          {cat.tasks.map(task => (
                            <div key={task.id} className="task-row readonly">
                              <span className={`check-icon ${hChecks[task.id] ? 'done' : 'miss'}`}>{hChecks[task.id] ? '✓' : '○'}</span>
                              <span className="task-text">{task.text}</span>
                              <span className={`freq-badge ${task.freq === 'daily' ? 'f-daily' : task.freq === 'weekly' ? 'f-weekly' : task.freq === 'monthly' ? 'f-monthly' : 'f-asneeded'}`}>{task.freq}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )
                  })}
                  {historyData.notes && (
                    <div className="notes-card">
                      <div className="notes-card-name">Notes from {historyData.member}</div>
                      <div className="notes-card-text">{historyData.notes}</div>
                    </div>
                  )}
                </>
              )
            })()}
          </div>
        )}
      </main>
    </div>
  )
}
