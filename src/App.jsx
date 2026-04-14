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

const MEMBER_CATEGORIES = {
  Ethan: [
    {
      id: 'sales', label: 'External Sales', color: '#1D9E75',
      tasks: [
        { id: 'e1', text: 'New prospect meetings or calls booked', freq: 'daily' },
        { id: 'e2', text: 'Follow-ups sent to pipeline leads', freq: 'daily' },
        { id: 'e3', text: 'Site visits completed', freq: 'weekly' },
        { id: 'e4', text: 'Proposals or quotes submitted', freq: 'weekly' },
        { id: 'e5', text: 'Large lead opportunities escalated to Adam', freq: 'as needed' },
        { id: 'e6', text: 'CRM updated with all interactions', freq: 'daily' },
        { id: 'e7', text: 'Weekly sales summary submitted', freq: 'weekly' },
      ],
    },
  ],
  Anno: [
    {
      id: 'internal', label: 'Internal Sales & Customer Care', color: '#378ADD',
      tasks: [
        { id: 'an1', text: 'Inbound enquiries responded to (phone, email, WhatsApp, social)', freq: 'daily' },
        { id: 'an2', text: 'Customer follow-ups after installation completed', freq: 'daily' },
        { id: 'an3', text: 'Underperforming Gecko owners contacted', freq: 'daily' },
        { id: 'an4', text: 'RMA tickets logged and managed', freq: 'daily' },
        { id: 'an5', text: 'Reseller or installer enquiries handled', freq: 'daily' },
        { id: 'an6', text: 'CRM records updated', freq: 'daily' },
      ],
    },
    {
      id: 'research', label: 'Market Research', color: '#7F77DD',
      tasks: [
        { id: 'an7', text: 'New market segments or leads researched', freq: 'daily' },
        { id: 'an8', text: 'Potential client contact details gathered', freq: 'weekly' },
        { id: 'an9', text: 'Old contacts from shows reviewed and added to CRM', freq: 'weekly' },
      ],
    },
  ],
  Sara: [
    {
      id: 'marketing', label: 'Marketing', color: '#D85A30',
      tasks: [
        { id: 's1', text: 'Social media posts published', freq: 'daily' },
        { id: 's2', text: 'Website or content updates made', freq: 'weekly' },
        { id: 's3', text: 'Marketing material requests actioned', freq: 'weekly' },
        { id: 's4', text: 'New case study or testimonial captured', freq: 'weekly' },
        { id: 's5', text: 'Performance stats or analytics reviewed', freq: 'weekly' },
        { id: 's6', text: 'PR or industry opportunity identified', freq: 'weekly' },
        { id: 's7', text: 'Customer trend feedback actioned from team', freq: 'weekly' },
      ],
    },
  ],
  Adam: [
    {
      id: 'bizdev', label: 'Business Development', color: '#BA7517',
      tasks: [
        { id: 'ad1', text: 'Strategic partnership meetings held', freq: 'weekly' },
        { id: 'ad2', text: 'New reseller or wholesaler conversations initiated', freq: 'weekly' },
        { id: 'ad3', text: 'Wholesale or distribution pipeline updated', freq: 'weekly' },
        { id: 'ad4', text: 'Product development input submitted', freq: 'weekly' },
        { id: 'ad5', text: 'Key project milestones reviewed', freq: 'weekly' },
        { id: 'ad6', text: 'Weekly team performance reviewed', freq: 'weekly' },
      ],
    },
  ],
}

const MEMBER_NUMERICS = {
  Ethan: [
    { id: 'n_meetings', label: 'Prospect meetings held', target: null, unit: 'per week' },
    { id: 'n_proposals', label: 'Proposals submitted', target: null, unit: 'per week' },
    { id: 'n_site_visits', label: 'Site visits completed', target: null, unit: 'per week' },
    { id: 'n_leads_escalated', label: 'Large leads escalated to Adam', target: null, unit: 'per week' },
  ],
  Anno: [
    { id: 'n_enquiries', label: 'Inbound enquiries handled', target: null, unit: 'per week' },
    { id: 'n_rma', label: 'RMAs processed', target: null, unit: 'per week' },
    { id: 'n_leads', label: 'New market segments researched', target: 20, unit: 'per week' },
    { id: 'n_followups', label: 'Post-installation follow-ups done', target: null, unit: 'per week' },
  ],
  Sara: [
    { id: 'n_posts', label: 'Social media posts published', target: null, unit: 'per week' },
    { id: 'n_testimonials', label: 'Testimonials or case studies captured', target: null, unit: 'per month' },
    { id: 'n_materials', label: 'Marketing materials completed', target: null, unit: 'per week' },
  ],
  Adam: [
    { id: 'n_partnerships', label: 'Partnership meetings held', target: null, unit: 'per week' },
    { id: 'n_resellers', label: 'New reseller conversations initiated', target: null, unit: 'per week' },
    { id: 'n_wholesalers', label: 'New wholesaler conversations initiated', target: null, unit: 'per week' },
  ],
}

const TEAM_MEMBERS = ['Ethan', 'Anno', 'Sara', 'Adam']

function getCategories(member) { return MEMBER_CATEGORIES[member] || [] }
function getNumerics(member) { return MEMBER_NUMERICS[member] || [] }
function getAllTaskIds(member) { return getCategories(member).flatMap(c => c.tasks.map(t => t.id)) }

function emptyChecks(member) { return Object.fromEntries(getAllTaskIds(member).map(id => [id, false])) }
function emptyNumerics(member) { return Object.fromEntries(getNumerics(member).map(n => [n.id, 0])) }

const ALL_TASK_IDS = TEAM_MEMBERS.flatMap(m => getAllTaskIds(m))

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

// ── Default project data ──────────────────────────────────────
const DEFAULT_PROJECTS = [
  {
    id: 'gecko-gg',
    name: 'Geyser Gecko',
    color: '#1D9E75',
    description: 'Smart solar geyser controller rollout and market growth',
    stats: [
      { id: 'sold', label: 'Geckos sold', value: 0, unit: '' },
      { id: 'registered', label: 'Registered users', value: 0, unit: '' },
      { id: 'underperforming', label: 'Underperforming units', value: 0, unit: '' },
      { id: 'savings', label: 'Total customer savings', value: 0, unit: 'R' },
      { id: 'installs', label: 'New installs this month', value: 0, unit: '' },
      { id: 'installers', label: 'Registered installers', value: 0, unit: '' },
      { id: 'resellers', label: 'Resellers / wholesalers', value: 0, unit: '' },
    ],
    milestones: [
      { id: 'm1', text: 'Reach 500 registered users', done: false },
      { id: 'm2', text: 'Onboard 10 certified installers', done: false },
      { id: 'm3', text: 'Sign 5 wholesale distribution partners', done: false },
      { id: 'm4', text: 'First published case study live', done: false },
    ],
    todos: [],
  },
  {
    id: 'gecko-sw',
    name: 'Gecko Switch',
    color: '#378ADD',
    description: 'Multi-site load management device — B2B pipeline and deployments',
    stats: [
      { id: 'units', label: 'Units deployed', value: 0, unit: '' },
      { id: 'sites', label: 'Active sites', value: 0, unit: '' },
      { id: 'installers', label: 'Registered installers', value: 0, unit: '' },
      { id: 'resellers', label: 'Resellers / wholesalers', value: 0, unit: '' },
    ],
    milestones: [
      { id: 'm1', text: 'Complete Blockpower deployment', done: false },
      { id: 'm2', text: 'Balwin energy measurement data ready', done: false },
      { id: 'm3', text: 'LoRa connectivity launched', done: false },
      { id: 'm4', text: 'First case study published', done: false },
    ],
    todos: [],
  },
  {
    id: 'gecko-hub',
    name: 'Gecko Hub',
    color: '#7F77DD',
    description: 'Centralised energy management platform — feature development and adoption',
    stats: [
      { id: 'connected', label: 'Connected devices', value: 0, unit: '' },
      { id: 'sites', label: 'Active sites managed', value: 0, unit: '' },
    ],
    milestones: [
      { id: 'm1', text: 'UI refresh completed', done: false },
      { id: 'm2', text: 'Gecko Connect launched', done: false },
      { id: 'm3', text: 'API integrations documented', done: false },
    ],
    todos: [],
  },
  {
    id: 'marketing',
    name: 'Marketing & Brand',
    color: '#D85A30',
    description: 'Brand authority, content, PR and channel growth',
    stats: [
      { id: 'followers', label: 'LinkedIn followers', value: 0, unit: '' },
      { id: 'casestudies', label: 'Case studies published', value: 0, unit: '' },
      { id: 'pr', label: 'PR placements', value: 0, unit: '' },
    ],
    milestones: [
      { id: 'm1', text: 'Company profile 2026 finalised', done: false },
      { id: 'm2', text: 'Website use cases updated with data', done: false },
      { id: 'm3', text: 'First EE Publishers feature', done: false },
      { id: 'm4', text: 'LinkedIn content calendar live', done: false },
    ],
    todos: [],
  },
]

export default function App() {
  const [view, setView] = useState('personal')
  const [member, setMember] = useState(TEAM_MEMBERS[0])
  const [weekKey, setWeekKey] = useState(getWeekKey())
  const weeks = getPastWeeks(16)
  const [checks, setChecks] = useState(() => emptyChecks(TEAM_MEMBERS[0]))
  const [numerics, setNumerics] = useState(() => emptyNumerics(TEAM_MEMBERS[0]))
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
  const [projects, setProjects] = useState(DEFAULT_PROJECTS)
  const [activeProject, setActiveProject] = useState('gecko-gg')
  const [projSaving, setProjSaving] = useState(false)
  const [newTodo, setNewTodo] = useState('')
  const [newMilestone, setNewMilestone] = useState('')

  // ── Load personal ──────────────────────────────────────────
  const loadPersonal = useCallback(async (wk, mem) => {
    setLoading(true)
    const { data } = await supabase
      .from('kpi_entries').select('*')
      .eq('week_key', wk).eq('member', mem).maybeSingle()
    if (data) {
      setChecks({ ...emptyChecks(mem), ...data.checks })
      setNumerics({ ...emptyNumerics(mem), ...data.numerics })
      setNotes(data.notes || '')
    } else {
      setChecks(emptyChecks(mem))
      setNumerics(emptyNumerics(mem))
      setNotes('')
    }
    setLoading(false)
  }, [])

  useEffect(() => { loadPersonal(weekKey, member) }, [weekKey, member, loadPersonal])

  // ── When member changes reset state shape ─────────────────
  const handleMemberChange = (mem) => {
    setMember(mem)
    setChecks(emptyChecks(mem))
    setNumerics(emptyNumerics(mem))
    setNotes('')
  }

  // ── Load manager ───────────────────────────────────────────
  const loadManager = useCallback(async (wk) => {
    const { data } = await supabase.from('kpi_entries').select('*').eq('week_key', wk)
    setManagerData(data || [])
    const { data: mn } = await supabase.from('manager_notes').select('*').eq('week_key', wk).maybeSingle()
    setManagerNotes(mn?.notes || '')
  }, [])

  useEffect(() => { if (view === 'manager') loadManager(mgrWeek) }, [view, mgrWeek, loadManager])

  // ── Load projects ──────────────────────────────────────────
  const loadProjects = useCallback(async () => {
    const { data } = await supabase.from('projects').select('*').maybeSingle()
    if (data?.data) setProjects(data.data)
  }, [])

  useEffect(() => { if (view === 'projects') loadProjects() }, [view, loadProjects])

  // ── Save projects ──────────────────────────────────────────
  const saveProjects = async (updated) => {
    setProjSaving(true)
    await supabase.from('projects').upsert(
      { id: 1, data: updated, updated_at: new Date().toISOString() },
      { onConflict: 'id' }
    )
    setProjSaving(false)
  }

  // ── Load history ───────────────────────────────────────────
  const loadHistory = useCallback(async (wk, mem) => {
    setHistoryData(undefined)
    const { data } = await supabase.from('kpi_entries').select('*').eq('week_key', wk).eq('member', mem).maybeSingle()
    setHistoryData(data || null)
  }, [])

  // ── Save personal ──────────────────────────────────────────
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

  // ── Project helpers ────────────────────────────────────────
  const currentProject = projects.find(p => p.id === activeProject)

  const updateProject = (updater) => {
    const updated = projects.map(p => p.id === activeProject ? updater(p) : p)
    setProjects(updated)
    saveProjects(updated)
  }

  const updateStat = (statId, val) => {
    updateProject(p => ({
      ...p, stats: p.stats.map(s => s.id === statId ? { ...s, value: val } : s)
    }))
  }

  const toggleMilestone = (mId) => {
    updateProject(p => ({
      ...p, milestones: p.milestones.map(m => m.id === mId ? { ...m, done: !m.done } : m)
    }))
  }

  const addTodo = () => {
    if (!newTodo.trim()) return
    updateProject(p => ({
      ...p, todos: [...(p.todos || []), { id: Date.now().toString(), text: newTodo.trim(), done: false }]
    }))
    setNewTodo('')
  }

  const toggleTodo = (tId) => {
    updateProject(p => ({
      ...p, todos: p.todos.map(t => t.id === tId ? { ...t, done: !t.done } : t)
    }))
  }

  const deleteTodo = (tId) => {
    updateProject(p => ({ ...p, todos: p.todos.filter(t => t.id !== tId) }))
  }

  const addMilestone = () => {
    if (!newMilestone.trim()) return
    updateProject(p => ({
      ...p, milestones: [...p.milestones, { id: Date.now().toString(), text: newMilestone.trim(), done: false }]
    }))
    setNewMilestone('')
  }

  // ── Computed ───────────────────────────────────────────────
  const cats = getCategories(member)
  const nums = getNumerics(member)
  const memberTaskIds = getAllTaskIds(member)
  const doneTasks = memberTaskIds.filter(id => checks[id]).length
  const weekPct = memberTaskIds.length ? Math.round(doneTasks / memberTaskIds.length * 100) : 0
  const dailyIds = cats.flatMap(c => c.tasks.filter(t => t.freq === 'daily').map(t => t.id))

  function catStats(cat, chk = checks) {
    const done = cat.tasks.filter(t => chk[t.id]).length
    return { done, total: cat.tasks.length, pct: Math.round(done / cat.tasks.length * 100) }
  }

  function memberMgrStats(mem) {
    const e = managerData.find(d => d.member === mem)
    if (!e) return { pct: 0, done: 0, total: getAllTaskIds(mem).length, hasData: false }
    const ids = getAllTaskIds(mem)
    const done = ids.filter(id => e.checks?.[id]).length
    return { pct: Math.round(done / ids.length * 100), done, total: ids.length, hasData: true }
  }

  const teamPct = managerData.length
    ? Math.round(managerData.reduce((s, d) => {
        const ids = getAllTaskIds(d.member)
        if (!ids.length) return s
        return s + ids.filter(id => d.checks?.[id]).length / ids.length * 100
      }, 0) / managerData.length)
    : 0

  function toggleCat(id) { setCollapsed(p => ({ ...p, [id]: !p[id] })) }

  const milestonesPct = currentProject
    ? Math.round((currentProject.milestones.filter(m => m.done).length / currentProject.milestones.length) * 100)
    : 0

  return (
    <div className="app">
      <header className="header">
        <div className="header-inner">
          <div className="logo-area">
            <div className="logo-mark">DL</div>
            <div>
              <div className="logo-title">Dark Line</div>
              <div className="logo-sub">Internal Dashboard</div>
            </div>
          </div>
          <nav className="nav-tabs">
            <button className={`nav-tab${view === 'personal' ? ' active' : ''}`} onClick={() => setView('personal')}>My KPIs</button>
            <button className={`nav-tab${view === 'manager' ? ' active' : ''}`} onClick={() => setView('manager')}>Manager</button>
            <button className={`nav-tab${view === 'projects' ? ' active' : ''}`} onClick={() => setView('projects')}>Projects</button>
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
                  <select value={member} onChange={e => handleMemberChange(e.target.value)}>
                    {TEAM_MEMBERS.map(m => <option key={m}>{m}</option>)}
                  </select>
                </div>
                <div className="field-group">
                  <label className="field-label">Week</label>
                  <select value={weekKey} onChange={e => setWeekKey(e.target.value)}>
                    {weeks.map(w => <option key={w.key} value={w.key}>{w.label}{w.key === getWeekKey() ? ' (current)' : ''}</option>)}
                  </select>
                </div>
                <div className="member-role-badge">{
                  member === 'Ethan' ? 'External Sales' :
                  member === 'Anno' ? 'Internal Sales & Customer Care' :
                  member === 'Sara' ? 'Marketing' : 'Business Development'
                }</div>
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
                    <div className="metric-sub">{doneTasks} of {memberTaskIds.length} tasks</div>
                  </div>
                  <div className="metric-card">
                    <div className="metric-label">Daily tasks done</div>
                    <div className="metric-value">{dailyIds.filter(id => checks[id]).length}</div>
                    <div className="metric-sub">of {dailyIds.length} daily items</div>
                  </div>
                  {nums[0] && (
                    <div className="metric-card">
                      <div className="metric-label">{nums[0].label}</div>
                      <div className="metric-value">{numerics[nums[0].id] || 0}</div>
                      {nums[0].target && <><div className="bar-track"><div className="bar-fill" style={{ width: Math.min(100, Math.round((numerics[nums[0].id] || 0) / nums[0].target * 100)) + '%', background: '#378ADD' }} /></div><div className="metric-sub">target: {nums[0].target}</div></>}
                    </div>
                  )}
                  {nums[1] && (
                    <div className="metric-card">
                      <div className="metric-label">{nums[1].label}</div>
                      <div className="metric-value">{numerics[nums[1].id] || 0}</div>
                      <div className="metric-sub">{nums[1].unit}</div>
                    </div>
                  )}
                </div>

                {cats.map(cat => {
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

                {nums.length > 0 && (
                  <div className="cat-block">
                    <div className="cat-header" onClick={() => toggleCat('nums')}>
                      <div className="cat-header-left">
                        <span className="cat-dot" style={{ background: '#888780' }} />
                        <span className="cat-title">Weekly Numbers</span>
                      </div>
                      <div className="cat-header-right"><span className="chevron">{!collapsed['nums'] ? '▾' : '▸'}</span></div>
                    </div>
                    {!collapsed['nums'] && (
                      <div className="cat-body">
                        {nums.map(n => (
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
                )}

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
                <span className="save-msg">{managerData.length} of {TEAM_MEMBERS.length} submitted</span>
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
                <div className="metric-label">Leads researched</div>
                <div className="metric-value">{managerData.reduce((s, d) => s + (d.numerics?.n_leads || 0), 0)}</div>
                <div className="metric-sub">Anno's target: 20/week</div>
              </div>
              <div className="metric-card">
                <div className="metric-label">RMAs logged</div>
                <div className="metric-value">{managerData.reduce((s, d) => s + (d.numerics?.n_rma || 0), 0)}</div>
                <div className="metric-sub">this week</div>
              </div>
              <div className="metric-card">
                <div className="metric-label">Proposals submitted</div>
                <div className="metric-value">{managerData.reduce((s, d) => s + (d.numerics?.n_proposals || 0), 0)}</div>
                <div className="metric-sub">Ethan this week</div>
              </div>
            </div>

            <div className="section-label">Team member breakdown</div>
            <div className="cat-block">
              <div className="mgr-table">
                <div className="mgr-head">
                  <span>Member</span><span>Role</span><span>Checklist</span><span>Key metric</span><span>Status</span>
                </div>
                {TEAM_MEMBERS.map(mem => {
                  const s = memberMgrStats(mem)
                  const e = managerData.find(d => d.member === mem)
                  const role = mem === 'Ethan' ? 'External Sales' : mem === 'Anno' ? 'Internal Sales' : mem === 'Sara' ? 'Marketing' : 'Biz Dev'
                  const keyMetric = mem === 'Ethan' ? `${e?.numerics?.n_proposals || 0} proposals`
                    : mem === 'Anno' ? `${e?.numerics?.n_leads || 0} leads`
                    : mem === 'Sara' ? `${e?.numerics?.n_posts || 0} posts`
                    : `${e?.numerics?.n_partnerships || 0} meetings`
                  return (
                    <div className="mgr-row" key={mem}>
                      <span className="mgr-name">{mem}</span>
                      <span className="mgr-cell role-cell">{role}</span>
                      <span className="mgr-cell">
                        <div>{s.done}/{s.total}</div>
                        <div className="bar-track sm"><div className="bar-fill" style={{ width: s.pct + '%', background: s.pct >= 80 ? '#1D9E75' : s.pct >= 50 ? '#BA7517' : '#A32D2D' }} /></div>
                      </span>
                      <span className="mgr-cell">{e ? keyMetric : '—'}</span>
                      <span className="mgr-cell"><StatusPill pct={s.pct} hasData={s.hasData} /></span>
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

        {/* ─── PROJECTS ─── */}
        {view === 'projects' && (
          <div>
            <div className="project-tabs">
              {projects.map(p => (
                <button key={p.id}
                  className={`project-tab${activeProject === p.id ? ' active' : ''}`}
                  style={activeProject === p.id ? { borderBottomColor: p.color, color: p.color } : {}}
                  onClick={() => setActiveProject(p.id)}>
                  {p.name}
                </button>
              ))}
              {projSaving && <span className="proj-saving">Saving…</span>}
            </div>

            {currentProject && (
              <div>
                <div className="proj-header">
                  <div>
                    <h2 className="proj-title">{currentProject.name}</h2>
                    <p className="proj-desc">{currentProject.description}</p>
                  </div>
                  <div className="proj-milestone-badge">
                    <div className="metric-label">Milestones</div>
                    <div className="proj-milestone-pct" style={{ color: currentProject.color }}>{milestonesPct}%</div>
                    <div className="bar-track"><div className="bar-fill" style={{ width: milestonesPct + '%', background: currentProject.color }} /></div>
                    <div className="proj-milestone-sub">{currentProject.milestones.filter(m => m.done).length} of {currentProject.milestones.length} complete</div>
                  </div>
                </div>

                {/* Stats */}
                <div className="section-label">Key numbers</div>
                <div className="stats-grid">
                  {currentProject.stats.map(stat => (
                    <div className="stat-card" key={stat.id}>
                      <div className="metric-label">{stat.label}</div>
                      <div className="stat-value-row">
                        {stat.unit === 'R' && <span className="stat-unit">R</span>}
                        <input
                          type="number" min="0"
                          value={stat.value}
                          className="stat-input"
                          onChange={e => updateStat(stat.id, parseFloat(e.target.value) || 0)}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="proj-two-col">
                  {/* Milestones */}
                  <div>
                    <div className="section-label">Milestones</div>
                    <div className="cat-block">
                      <div className="cat-body">
                        {currentProject.milestones.map(m => (
                          <label key={m.id} className="task-row">
                            <input type="checkbox" checked={m.done} onChange={() => toggleMilestone(m.id)} />
                            <span className="task-text" style={{ textDecoration: m.done ? 'line-through' : 'none', color: m.done ? 'var(--text-3)' : 'var(--text)' }}>{m.text}</span>
                          </label>
                        ))}
                        <div className="add-row">
                          <input className="add-input" placeholder="Add milestone…" value={newMilestone}
                            onChange={e => setNewMilestone(e.target.value)}
                            onKeyDown={e => e.key === 'Enter' && addMilestone()} />
                          <button className="btn-add" onClick={addMilestone}>+</button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* To-dos */}
                  <div>
                    <div className="section-label">To-do list</div>
                    <div className="cat-block">
                      <div className="cat-body">
                        {(currentProject.todos || []).length === 0 && (
                          <div className="empty-todos">No tasks yet — add one below</div>
                        )}
                        {(currentProject.todos || []).map(t => (
                          <div key={t.id} className="task-row readonly">
                            <input type="checkbox" checked={t.done} onChange={() => toggleTodo(t.id)} style={{ cursor: 'pointer' }} />
                            <span className="task-text" style={{ textDecoration: t.done ? 'line-through' : 'none', color: t.done ? 'var(--text-3)' : 'var(--text)' }}>{t.text}</span>
                            <button className="del-btn" onClick={() => deleteTodo(t.id)}>×</button>
                          </div>
                        ))}
                        <div className="add-row">
                          <input className="add-input" placeholder="Add task…" value={newTodo}
                            onChange={e => setNewTodo(e.target.value)}
                            onKeyDown={e => e.key === 'Enter' && addTodo()} />
                          <button className="btn-add" onClick={addTodo}>+</button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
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
              const mem = historyData.member
              const hCats = getCategories(mem)
              const hChecks = { ...emptyChecks(mem), ...historyData.checks }
              const hNums = { ...emptyNumerics(mem), ...historyData.numerics }
              const hIds = getAllTaskIds(mem)
              const hDone = hIds.filter(id => hChecks[id]).length
              const hPct = Math.round(hDone / hIds.length * 100)
              return (
                <>
                  <div className="history-banner">
                    <div><strong>{historyData.member}</strong> — {getWeekLabel(historyData.week_key)}</div>
                    <span className="history-ts">Saved: {new Date(historyData.updated_at).toLocaleString('en-ZA')}</span>
                  </div>
                  <div className="summary-cards">
                    <div className="metric-card">
                      <div className="metric-label">Completion</div>
                      <div className="metric-value">{hPct}%</div>
                      <div className="bar-track"><div className="bar-fill" style={{ width: hPct + '%', background: hPct >= 80 ? '#1D9E75' : hPct >= 50 ? '#BA7517' : '#A32D2D' }} /></div>
                      <div className="metric-sub">{hDone} of {hIds.length} tasks</div>
                    </div>
                    {getNumerics(mem).slice(0, 3).map(n => (
                      <div className="metric-card" key={n.id}>
                        <div className="metric-label">{n.label}</div>
                        <div className="metric-value">{hNums[n.id] || 0}</div>
                        {n.target && <div className="metric-sub">target: {n.target}</div>}
                      </div>
                    ))}
                  </div>
                  {hCats.map(cat => {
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
      id: 'marketing', label: 'Marketing', color: '#D85A30',
      tasks: [
        { id: 's1', text: 'Social media posts published', freq: 'daily' },
        { id: 's2', text: 'Website or content updates made', freq: 'weekly' },
        { id: 's3', text: 'Marketing material requests actioned', freq: 'weekly' },
        { id: 's4', text: 'New case study or testimonial captured', freq: 'weekly' },
        { id: 's5', text: 'Performance stats or analytics reviewed', freq: 'weekly' },
        { id: 's6', text: 'PR or industry opportunity identified', freq: 'weekly' },
        { id: 's7', text: 'Customer trend feedback actioned from team', freq: 'weekly' },
      ],
    },
  ],
  Adam: [
    {
      id: 'bizdev', label: 'Business Development', color: '#BA7517',
      tasks: [
        { id: 'ad1', text: 'Strategic partnership meetings held', freq: 'weekly' },
        { id: 'ad2', text: 'New reseller or wholesaler conversations initiated', freq: 'weekly' },
        { id: 'ad3', text: 'Wholesale or distribution pipeline updated', freq: 'weekly' },
        { id: 'ad4', text: 'Product development input submitted', freq: 'weekly' },
        { id: 'ad5', text: 'Key project milestones reviewed', freq: 'weekly' },
        { id: 'ad6', text: 'Weekly team performance reviewed', freq: 'weekly' },
      ],
    },
  ],
}

const MEMBER_NUMERICS = {
  Ethan: [
    { id: 'n_meetings', label: 'Prospect meetings held', target: null, unit: 'per week' },
    { id: 'n_proposals', label: 'Proposals submitted', target: null, unit: 'per week' },
    { id: 'n_site_visits', label: 'Site visits completed', target: null, unit: 'per week' },
    { id: 'n_leads_escalated', label: 'Large leads escalated to Adam', target: null, unit: 'per week' },
  ],
  Anno: [
    { id: 'n_enquiries', label: 'Inbound enquiries handled', target: null, unit: 'per week' },
    { id: 'n_rma', label: 'RMAs processed', target: null, unit: 'per week' },
    { id: 'n_leads', label: 'New market segments researched', target: 20, unit: 'per week' },
    { id: 'n_followups', label: 'Post-installation follow-ups done', target: null, unit: 'per week' },
  ],
  Sara: [
    { id: 'n_posts', label: 'Social media posts published', target: null, unit: 'per week' },
    { id: 'n_testimonials', label: 'Testimonials or case studies captured', target: null, unit: 'per month' },
    { id: 'n_materials', label: 'Marketing materials completed', target: null, unit: 'per week' },
  ],
  Adam: [
    { id: 'n_partnerships', label: 'Partnership meetings held', target: null, unit: 'per week' },
    { id: 'n_resellers', label: 'New reseller conversations initiated', target: null, unit: 'per week' },
    { id: 'n_wholesalers', label: 'New wholesaler conversations initiated', target: null, unit: 'per week' },
  ],
}

const TEAM_MEMBERS = ['Ethan', 'Anno', 'Sara', 'Adam']

function getCategories(member) { return MEMBER_CATEGORIES[member] || [] }
function getNumerics(member) { return MEMBER_NUMERICS[member] || [] }
function getAllTaskIds(member) { return getCategories(member).flatMap(c => c.tasks.map(t => t.id)) }

function emptyChecks(member) { return Object.fromEntries(getAllTaskIds(member).map(id => [id, false])) }
function emptyNumerics(member) { return Object.fromEntries(getNumerics(member).map(n => [n.id, 0])) }

const ALL_TASK_IDS = TEAM_MEMBERS.flatMap(m => getAllTaskIds(m))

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

// ── Default project data ──────────────────────────────────────
const DEFAULT_PROJECTS = [
  {
    id: 'gecko-gg',
    name: 'Geyser Gecko',
    color: '#1D9E75',
    description: 'Smart solar geyser controller rollout and market growth',
    stats: [
      { id: 'sold', label: 'Geckos sold', value: 0, unit: '' },
      { id: 'registered', label: 'Registered users', value: 0, unit: '' },
      { id: 'underperforming', label: 'Underperforming units', value: 0, unit: '' },
      { id: 'savings', label: 'Total customer savings', value: 0, unit: 'R' },
      { id: 'installs', label: 'New installs this month', value: 0, unit: '' },
      { id: 'installers', label: 'Registered installers', value: 0, unit: '' },
      { id: 'resellers', label: 'Resellers / wholesalers', value: 0, unit: '' },
    ],
    milestones: [
      { id: 'm1', text: 'Reach 500 registered users', done: false },
      { id: 'm2', text: 'Onboard 10 certified installers', done: false },
      { id: 'm3', text: 'Sign 5 wholesale distribution partners', done: false },
      { id: 'm4', text: 'First published case study live', done: false },
    ],
    todos: [],
  },
  {
    id: 'gecko-sw',
    name: 'Gecko Switch',
    color: '#378ADD',
    description: 'Multi-site load management device — B2B pipeline and deployments',
    stats: [
      { id: 'units', label: 'Units deployed', value: 0, unit: '' },
      { id: 'sites', label: 'Active sites', value: 0, unit: '' },
      { id: 'installers', label: 'Registered installers', value: 0, unit: '' },
      { id: 'resellers', label: 'Resellers / wholesalers', value: 0, unit: '' },
    ],
    milestones: [
      { id: 'm1', text: 'Complete Blockpower deployment', done: false },
      { id: 'm2', text: 'Balwin energy measurement data ready', done: false },
      { id: 'm3', text: 'LoRa connectivity launched', done: false },
      { id: 'm4', text: 'First case study published', done: false },
    ],
    todos: [],
  },
  {
    id: 'gecko-hub',
    name: 'Gecko Hub',
    color: '#7F77DD',
    description: 'Centralised energy management platform — feature development and adoption',
    stats: [
      { id: 'connected', label: 'Connected devices', value: 0, unit: '' },
      { id: 'sites', label: 'Active sites managed', value: 0, unit: '' },
    ],
    milestones: [
      { id: 'm1', text: 'UI refresh completed', done: false },
      { id: 'm2', text: 'Gecko Connect launched', done: false },
      { id: 'm3', text: 'API integrations documented', done: false },
    ],
    todos: [],
  },
  {
    id: 'marketing',
    name: 'Marketing & Brand',
    color: '#D85A30',
    description: 'Brand authority, content, PR and channel growth',
    stats: [
      { id: 'followers', label: 'LinkedIn followers', value: 0, unit: '' },
      { id: 'casestudies', label: 'Case studies published', value: 0, unit: '' },
      { id: 'pr', label: 'PR placements', value: 0, unit: '' },
    ],
    milestones: [
      { id: 'm1', text: 'Company profile 2026 finalised', done: false },
      { id: 'm2', text: 'Website use cases updated with data', done: false },
      { id: 'm3', text: 'First EE Publishers feature', done: false },
      { id: 'm4', text: 'LinkedIn content calendar live', done: false },
    ],
    todos: [],
  },
]

export default function App() {
  const [view, setView] = useState('personal')
  const [member, setMember] = useState(TEAM_MEMBERS[0])
  const [weekKey, setWeekKey] = useState(getWeekKey())
  const weeks = getPastWeeks(16)
  const [checks, setChecks] = useState(() => emptyChecks(TEAM_MEMBERS[0]))
  const [numerics, setNumerics] = useState(() => emptyNumerics(TEAM_MEMBERS[0]))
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
  const [projects, setProjects] = useState(DEFAULT_PROJECTS)
  const [activeProject, setActiveProject] = useState('gecko-gg')
  const [projSaving, setProjSaving] = useState(false)
  const [newTodo, setNewTodo] = useState('')
  const [newMilestone, setNewMilestone] = useState('')

  // ── Load personal ──────────────────────────────────────────
  const loadPersonal = useCallback(async (wk, mem) => {
    setLoading(true)
    const { data } = await supabase
      .from('kpi_entries').select('*')
      .eq('week_key', wk).eq('member', mem).maybeSingle()
    if (data) {
      setChecks({ ...emptyChecks(mem), ...data.checks })
      setNumerics({ ...emptyNumerics(mem), ...data.numerics })
      setNotes(data.notes || '')
    } else {
      setChecks(emptyChecks(mem))
      setNumerics(emptyNumerics(mem))
      setNotes('')
    }
    setLoading(false)
  }, [])

  useEffect(() => { loadPersonal(weekKey, member) }, [weekKey, member, loadPersonal])

  // ── When member changes reset state shape ─────────────────
  const handleMemberChange = (mem) => {
    setMember(mem)
    setChecks(emptyChecks(mem))
    setNumerics(emptyNumerics(mem))
    setNotes('')
  }

  // ── Load manager ───────────────────────────────────────────
  const loadManager = useCallback(async (wk) => {
    const { data } = await supabase.from('kpi_entries').select('*').eq('week_key', wk)
    setManagerData(data || [])
    const { data: mn } = await supabase.from('manager_notes').select('*').eq('week_key', wk).maybeSingle()
    setManagerNotes(mn?.notes || '')
  }, [])

  useEffect(() => { if (view === 'manager') loadManager(mgrWeek) }, [view, mgrWeek, loadManager])

  // ── Load projects ──────────────────────────────────────────
  const loadProjects = useCallback(async () => {
    const { data } = await supabase.from('projects').select('*').maybeSingle()
    if (data?.data) setProjects(data.data)
  }, [])

  useEffect(() => { if (view === 'projects') loadProjects() }, [view, loadProjects])

  // ── Save projects ──────────────────────────────────────────
  const saveProjects = async (updated) => {
    setProjSaving(true)
    await supabase.from('projects').upsert(
      { id: 1, data: updated, updated_at: new Date().toISOString() },
      { onConflict: 'id' }
    )
    setProjSaving(false)
  }

  // ── Load history ───────────────────────────────────────────
  const loadHistory = useCallback(async (wk, mem) => {
    setHistoryData(undefined)
    const { data } = await supabase.from('kpi_entries').select('*').eq('week_key', wk).eq('member', mem).maybeSingle()
    setHistoryData(data || null)
  }, [])

  // ── Save personal ──────────────────────────────────────────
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

  // ── Project helpers ────────────────────────────────────────
  const currentProject = projects.find(p => p.id === activeProject)

  const updateProject = (updater) => {
    const updated = projects.map(p => p.id === activeProject ? updater(p) : p)
    setProjects(updated)
    saveProjects(updated)
  }

  const updateStat = (statId, val) => {
    updateProject(p => ({
      ...p, stats: p.stats.map(s => s.id === statId ? { ...s, value: val } : s)
    }))
  }

  const toggleMilestone = (mId) => {
    updateProject(p => ({
      ...p, milestones: p.milestones.map(m => m.id === mId ? { ...m, done: !m.done } : m)
    }))
  }

  const addTodo = () => {
    if (!newTodo.trim()) return
    updateProject(p => ({
      ...p, todos: [...(p.todos || []), { id: Date.now().toString(), text: newTodo.trim(), done: false }]
    }))
    setNewTodo('')
  }

  const toggleTodo = (tId) => {
    updateProject(p => ({
      ...p, todos: p.todos.map(t => t.id === tId ? { ...t, done: !t.done } : t)
    }))
  }

  const deleteTodo = (tId) => {
    updateProject(p => ({ ...p, todos: p.todos.filter(t => t.id !== tId) }))
  }

  const addMilestone = () => {
    if (!newMilestone.trim()) return
    updateProject(p => ({
      ...p, milestones: [...p.milestones, { id: Date.now().toString(), text: newMilestone.trim(), done: false }]
    }))
    setNewMilestone('')
  }

  // ── Computed ───────────────────────────────────────────────
  const cats = getCategories(member)
  const nums = getNumerics(member)
  const memberTaskIds = getAllTaskIds(member)
  const doneTasks = memberTaskIds.filter(id => checks[id]).length
  const weekPct = memberTaskIds.length ? Math.round(doneTasks / memberTaskIds.length * 100) : 0
  const dailyIds = cats.flatMap(c => c.tasks.filter(t => t.freq === 'daily').map(t => t.id))

  function catStats(cat, chk = checks) {
    const done = cat.tasks.filter(t => chk[t.id]).length
    return { done, total: cat.tasks.length, pct: Math.round(done / cat.tasks.length * 100) }
  }

  function memberMgrStats(mem) {
    const e = managerData.find(d => d.member === mem)
    if (!e) return { pct: 0, done: 0, total: getAllTaskIds(mem).length, hasData: false }
    const ids = getAllTaskIds(mem)
    const done = ids.filter(id => e.checks?.[id]).length
    return { pct: Math.round(done / ids.length * 100), done, total: ids.length, hasData: true }
  }

  const teamPct = managerData.length
    ? Math.round(managerData.reduce((s, d) => {
        const ids = getAllTaskIds(d.member)
        if (!ids.length) return s
        return s + ids.filter(id => d.checks?.[id]).length / ids.length * 100
      }, 0) / managerData.length)
    : 0

  function toggleCat(id) { setCollapsed(p => ({ ...p, [id]: !p[id] })) }

  const milestonesPct = currentProject
    ? Math.round((currentProject.milestones.filter(m => m.done).length / currentProject.milestones.length) * 100)
    : 0

  return (
    <div className="app">
      <header className="header">
        <div className="header-inner">
          <div className="logo-area">
            <div className="logo-mark">DL</div>
            <div>
              <div className="logo-title">Dark Line</div>
              <div className="logo-sub">Internal Dashboard</div>
            </div>
          </div>
          <nav className="nav-tabs">
            <button className={`nav-tab${view === 'personal' ? ' active' : ''}`} onClick={() => setView('personal')}>My KPIs</button>
            <button className={`nav-tab${view === 'manager' ? ' active' : ''}`} onClick={() => setView('manager')}>Manager</button>
            <button className={`nav-tab${view === 'projects' ? ' active' : ''}`} onClick={() => setView('projects')}>Projects</button>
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
                  <select value={member} onChange={e => handleMemberChange(e.target.value)}>
                    {TEAM_MEMBERS.map(m => <option key={m}>{m}</option>)}
                  </select>
                </div>
                <div className="field-group">
                  <label className="field-label">Week</label>
                  <select value={weekKey} onChange={e => setWeekKey(e.target.value)}>
                    {weeks.map(w => <option key={w.key} value={w.key}>{w.label}{w.key === getWeekKey() ? ' (current)' : ''}</option>)}
                  </select>
                </div>
                <div className="member-role-badge">{
                  member === 'Ethan' ? 'External Sales' :
                  member === 'Anno' ? 'Internal Sales & Customer Care' :
                  member === 'Sara' ? 'Marketing' : 'Business Development'
                }</div>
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
                    <div className="metric-sub">{doneTasks} of {memberTaskIds.length} tasks</div>
                  </div>
                  <div className="metric-card">
                    <div className="metric-label">Daily tasks done</div>
                    <div className="metric-value">{dailyIds.filter(id => checks[id]).length}</div>
                    <div className="metric-sub">of {dailyIds.length} daily items</div>
                  </div>
                  {nums[0] && (
                    <div className="metric-card">
                      <div className="metric-label">{nums[0].label}</div>
                      <div className="metric-value">{numerics[nums[0].id] || 0}</div>
                      {nums[0].target && <><div className="bar-track"><div className="bar-fill" style={{ width: Math.min(100, Math.round((numerics[nums[0].id] || 0) / nums[0].target * 100)) + '%', background: '#378ADD' }} /></div><div className="metric-sub">target: {nums[0].target}</div></>}
                    </div>
                  )}
                  {nums[1] && (
                    <div className="metric-card">
                      <div className="metric-label">{nums[1].label}</div>
                      <div className="metric-value">{numerics[nums[1].id] || 0}</div>
                      <div className="metric-sub">{nums[1].unit}</div>
                    </div>
                  )}
                </div>

                {cats.map(cat => {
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

                {nums.length > 0 && (
                  <div className="cat-block">
                    <div className="cat-header" onClick={() => toggleCat('nums')}>
                      <div className="cat-header-left">
                        <span className="cat-dot" style={{ background: '#888780' }} />
                        <span className="cat-title">Weekly Numbers</span>
                      </div>
                      <div className="cat-header-right"><span className="chevron">{!collapsed['nums'] ? '▾' : '▸'}</span></div>
                    </div>
                    {!collapsed['nums'] && (
                      <div className="cat-body">
                        {nums.map(n => (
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
                )}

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
                <span className="save-msg">{managerData.length} of {TEAM_MEMBERS.length} submitted</span>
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
                <div className="metric-label">Leads researched</div>
                <div className="metric-value">{managerData.reduce((s, d) => s + (d.numerics?.n_leads || 0), 0)}</div>
                <div className="metric-sub">Anno's target: 20/week</div>
              </div>
              <div className="metric-card">
                <div className="metric-label">RMAs logged</div>
                <div className="metric-value">{managerData.reduce((s, d) => s + (d.numerics?.n_rma || 0), 0)}</div>
                <div className="metric-sub">this week</div>
              </div>
              <div className="metric-card">
                <div className="metric-label">Proposals submitted</div>
                <div className="metric-value">{managerData.reduce((s, d) => s + (d.numerics?.n_proposals || 0), 0)}</div>
                <div className="metric-sub">Ethan this week</div>
              </div>
            </div>

            <div className="section-label">Team member breakdown</div>
            <div className="cat-block">
              <div className="mgr-table">
                <div className="mgr-head">
                  <span>Member</span><span>Role</span><span>Checklist</span><span>Key metric</span><span>Status</span>
                </div>
                {TEAM_MEMBERS.map(mem => {
                  const s = memberMgrStats(mem)
                  const e = managerData.find(d => d.member === mem)
                  const role = mem === 'Ethan' ? 'External Sales' : mem === 'Anno' ? 'Internal Sales' : mem === 'Sara' ? 'Marketing' : 'Biz Dev'
                  const keyMetric = mem === 'Ethan' ? `${e?.numerics?.n_proposals || 0} proposals`
                    : mem === 'Anno' ? `${e?.numerics?.n_leads || 0} leads`
                    : mem === 'Sara' ? `${e?.numerics?.n_posts || 0} posts`
                    : `${e?.numerics?.n_partnerships || 0} meetings`
                  return (
                    <div className="mgr-row" key={mem}>
                      <span className="mgr-name">{mem}</span>
                      <span className="mgr-cell role-cell">{role}</span>
                      <span className="mgr-cell">
                        <div>{s.done}/{s.total}</div>
                        <div className="bar-track sm"><div className="bar-fill" style={{ width: s.pct + '%', background: s.pct >= 80 ? '#1D9E75' : s.pct >= 50 ? '#BA7517' : '#A32D2D' }} /></div>
                      </span>
                      <span className="mgr-cell">{e ? keyMetric : '—'}</span>
                      <span className="mgr-cell"><StatusPill pct={s.pct} hasData={s.hasData} /></span>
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

        {/* ─── PROJECTS ─── */}
        {view === 'projects' && (
          <div>
            <div className="project-tabs">
              {projects.map(p => (
                <button key={p.id}
                  className={`project-tab${activeProject === p.id ? ' active' : ''}`}
                  style={activeProject === p.id ? { borderBottomColor: p.color, color: p.color } : {}}
                  onClick={() => setActiveProject(p.id)}>
                  {p.name}
                </button>
              ))}
              {projSaving && <span className="proj-saving">Saving…</span>}
            </div>

            {currentProject && (
              <div>
                <div className="proj-header">
                  <div>
                    <h2 className="proj-title">{currentProject.name}</h2>
                    <p className="proj-desc">{currentProject.description}</p>
                  </div>
                  <div className="proj-milestone-badge">
                    <div className="metric-label">Milestones</div>
                    <div style={{ fontSize: 22, fontWeight: 600, color: currentProject.color }}>{milestonesPct}%</div>
                    <div className="bar-track"><div className="bar-fill" style={{ width: milestonesPct + '%', background: currentProject.color }} /></div>
                    <div className="metric-sub">{currentProject.milestones.filter(m => m.done).length}/{currentProject.milestones.length} complete</div>
                  </div>
                </div>

                {/* Stats */}
                <div className="section-label">Key numbers</div>
                <div className="stats-grid">
                  {currentProject.stats.map(stat => (
                    <div className="stat-card" key={stat.id}>
                      <div className="metric-label">{stat.label}</div>
                      <div className="stat-input-row">
                        {stat.unit === 'R' && <span className="stat-unit">R</span>}
                        <input
                          type="number" min="0"
                          value={stat.value}
                          className="stat-input"
                          onChange={e => updateStat(stat.id, parseFloat(e.target.value) || 0)}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="proj-two-col">
                  {/* Milestones */}
                  <div>
                    <div className="section-label">Milestones</div>
                    <div className="cat-block">
                      <div className="cat-body">
                        {currentProject.milestones.map(m => (
                          <label key={m.id} className="task-row">
                            <input type="checkbox" checked={m.done} onChange={() => toggleMilestone(m.id)} />
                            <span className="task-text" style={{ textDecoration: m.done ? 'line-through' : 'none', color: m.done ? 'var(--text-3)' : 'var(--text)' }}>{m.text}</span>
                          </label>
                        ))}
                        <div className="add-row">
                          <input className="add-input" placeholder="Add milestone…" value={newMilestone}
                            onChange={e => setNewMilestone(e.target.value)}
                            onKeyDown={e => e.key === 'Enter' && addMilestone()} />
                          <button className="btn-add" onClick={addMilestone}>+</button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* To-dos */}
                  <div>
                    <div className="section-label">To-do list</div>
                    <div className="cat-block">
                      <div className="cat-body">
                        {(currentProject.todos || []).length === 0 && (
                          <div className="empty-todos">No tasks yet — add one below</div>
                        )}
                        {(currentProject.todos || []).map(t => (
                          <div key={t.id} className="task-row readonly">
                            <input type="checkbox" checked={t.done} onChange={() => toggleTodo(t.id)} style={{ cursor: 'pointer' }} />
                            <span className="task-text" style={{ textDecoration: t.done ? 'line-through' : 'none', color: t.done ? 'var(--text-3)' : 'var(--text)' }}>{t.text}</span>
                            <button className="del-btn" onClick={() => deleteTodo(t.id)}>×</button>
                          </div>
                        ))}
                        <div className="add-row">
                          <input className="add-input" placeholder="Add task…" value={newTodo}
                            onChange={e => setNewTodo(e.target.value)}
                            onKeyDown={e => e.key === 'Enter' && addTodo()} />
                          <button className="btn-add" onClick={addTodo}>+</button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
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
              const mem = historyData.member
              const hCats = getCategories(mem)
              const hChecks = { ...emptyChecks(mem), ...historyData.checks }
              const hNums = { ...emptyNumerics(mem), ...historyData.numerics }
              const hIds = getAllTaskIds(mem)
              const hDone = hIds.filter(id => hChecks[id]).length
              const hPct = Math.round(hDone / hIds.length * 100)
              return (
                <>
                  <div className="history-banner">
                    <div><strong>{historyData.member}</strong> — {getWeekLabel(historyData.week_key)}</div>
                    <span className="history-ts">Saved: {new Date(historyData.updated_at).toLocaleString('en-ZA')}</span>
                  </div>
                  <div className="summary-cards">
                    <div className="metric-card">
                      <div className="metric-label">Completion</div>
                      <div className="metric-value">{hPct}%</div>
                      <div className="bar-track"><div className="bar-fill" style={{ width: hPct + '%', background: hPct >= 80 ? '#1D9E75' : hPct >= 50 ? '#BA7517' : '#A32D2D' }} /></div>
                      <div className="metric-sub">{hDone} of {hIds.length} tasks</div>
                    </div>
                    {getNumerics(mem).slice(0, 3).map(n => (
                      <div className="metric-card" key={n.id}>
                        <div className="metric-label">{n.label}</div>
                        <div className="metric-value">{hNums[n.id] || 0}</div>
                        {n.target && <div className="metric-sub">target: {n.target}</div>}
                      </div>
                    ))}
                  </div>
                  {hCats.map(cat => {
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
