import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import ProfileModal from '../components/ProfileModal.jsx'
import { transformApplication, transformApplicationList, transformApplicationSingle, buildApplicationPayload, transformUser, apiFetch, clearAuthToken, uploadAppLogo, removeAppLogo, sendMessage, getInbox, getSentMessages, markMessageRead, getUnreadMessageCount, getDependencies, createDependenciesBatch, deleteDependency } from '../utils/api.js'
import { logoUrl } from '../utils/assets.js'
import html2pdf from 'html2pdf.js'

/* ─────────────────────────────────────────────────────────────
   Small inline SVG icon helpers
───────────────────────────────────────────────────────────── */
const Icon = ({ d, size = 18, color = 'currentColor', strokeWidth = 2 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
)

const monitorIcon = 'M3 7v10a2 2 0 002 2h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2z'

function AppLogo({ src, alt, size = 34, style }) {
  const [loadError, setLoadError] = useState(false)
  if (!src || loadError) {
    return (
      <div style={{ width: size, height: size, borderRadius: '50%', background: 'var(--green-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, ...style }}>
        <svg width={size * 0.5} height={size * 0.5} viewBox="0 0 24 24" fill="none" stroke="var(--green)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d={monitorIcon} />
        </svg>
      </div>
    )
  }
  return (
    <img
      src={src}
      alt={alt || ''}
      loading="lazy"
      style={{ width: size, height: size, borderRadius: '50%', objectFit: 'cover', border: '1px solid var(--gray-200)', flexShrink: 0, ...style }}
      onError={() => setLoadError(true)}
    />
  )
}

/* ─────────────────────────────────────────────────────────────
   Donut Chart – shows ACTIVE / INACTIVE / MAINTENANCE split
───────────────────────────────────────────────────────────── */
function DonutChart({ active, inactive, maintenance }) {
  const total = active + inactive + maintenance
  if (total === 0) return <div style={{ textAlign: 'center', color: 'var(--gray-500)', padding: '40px' }}>Aucune donnée</div>

  const r = 60
  const cx = 80
  const cy = 80
  const circumference = 2 * Math.PI * r

  const slices = [
    { value: active, color: '#006233', label: 'Actives' },
    { value: maintenance, color: '#FCD116', label: 'Maintenance' },
    { value: inactive, color: '#D21034', label: 'Inactives' },
  ]

  let offset = 0
  const paths = slices.map((s) => {
    const pct = s.value / total
    const dash = pct * circumference
    const gap = circumference - dash
    const el = (
      <circle
        key={s.label}
        cx={cx} cy={cy} r={r}
        fill="none"
        stroke={s.color}
        strokeWidth="22"
        strokeDasharray={`${dash} ${gap}`}
        strokeDashoffset={-offset}
        style={{ transform: 'rotate(-90deg)', transformOrigin: `${cx}px ${cy}px`, transition: 'stroke-dasharray 0.6s ease' }}
      />
    )
    offset += dash
    return el
  })

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '24px', padding: '8px 0' }}>
      <div style={{ position: 'relative', flexShrink: 0 }}>
        <svg width="160" height="160" viewBox="0 0 160 160">
          <circle cx={cx} cy={cy} r={r} fill="none" stroke="var(--gray-100)" strokeWidth="22" />
          {paths}
          <text x={cx} y={cy - 8} textAnchor="middle" fontSize="22" fontWeight="800" fill="var(--gray-900)">{total}</text>
          <text x={cx} y={cy + 12} textAnchor="middle" fontSize="10" fill="var(--gray-500)">applications</text>
        </svg>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {slices.map(s => (
          <div key={s.label} style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ width: '12px', height: '12px', borderRadius: '3px', background: s.color, flexShrink: 0 }} />
            <div>
              <div style={{ fontWeight: 700, fontSize: '1.1rem', color: 'var(--gray-900)', lineHeight: 1 }}>{s.value}</div>
              <div style={{ fontSize: '0.78rem', color: 'var(--gray-500)', marginTop: '2px' }}>{s.label}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ─────────────────────────────────────────────────────────────
   Bar Chart – apps per organisation
───────────────────────────────────────────────────────────── */
function OrgBarChart({ orgs }) {
  if (!orgs || orgs.length === 0) return <div style={{ color: 'var(--gray-500)', padding: '20px' }}>Aucune donnée</div>
  const max = Math.max(...orgs.map(o => o.count), 1)
  const colors = ['#006233', '#FCD116', '#D21034', '#8a6d00', '#004d28', '#a30d28']
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
      {orgs.slice(0, 8).map((o, i) => (
        <div key={o.id} style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ width: '120px', fontSize: '0.78rem', color: 'var(--gray-600)', fontWeight: 600, textAlign: 'right', flexShrink: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={o.name}>{o.name}</div>
          <div style={{ flex: 1, background: 'var(--gray-100)', borderRadius: '4px', height: '18px', overflow: 'hidden' }}>
            <div style={{ width: `${(o.count / max) * 100}%`, background: colors[i % colors.length], height: '100%', borderRadius: '4px', transition: 'width 0.6s ease', minWidth: o.count > 0 ? '18px' : '0' }} />
          </div>
          <div style={{ width: '28px', fontSize: '0.8rem', fontWeight: 700, color: 'var(--gray-800)', flexShrink: 0 }}>{o.count}</div>
        </div>
      ))}
    </div>
  )
}

/* ─────────────────────────────────────────────────────────────
   Confirm Modal helper
───────────────────────────────────────────────────────────── */
function ConfirmModal({ open, title, message, onConfirm, onCancel }) {
  const [loading, setLoading] = useState(false)
  if (!open) return null
  const handleConfirm = async () => {
    setLoading(true)
    try { await onConfirm() } catch {}
    setLoading(false)
  }
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', zIndex: 10000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ background: 'var(--white)', borderRadius: 'var(--radius-lg)', padding: '32px', maxWidth: '420px', width: '90%', boxShadow: 'var(--shadow-lg)' }}>
        <div style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--gray-900)', marginBottom: '12px' }}>{title}</div>
        <div style={{ color: 'var(--gray-600)', fontSize: '0.92rem', lineHeight: 1.6, marginBottom: '24px' }}>{message}</div>
        <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
          <button className="btn btn-ghost btn-sm" onClick={onCancel}>Annuler</button>
          <button className="btn btn-sm" disabled={loading} style={{ background: 'var(--red)', color: 'var(--white)', border: 'none', padding: '8px 20px', borderRadius: 'var(--radius-sm)', fontWeight: 700, cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.7 : 1 }} onClick={handleConfirm}>{loading ? <><span className="btn-spinner"></span>Traitement...</> : 'Confirmer'}</button>
        </div>
      </div>
    </div>
  )
}

/* ─────────────────────────────────────────────────────────────
   Toast notification helper
───────────────────────────────────────────────────────────── */
function Toast({ msg, type, onClose }) {
  useEffect(() => {
    if (!msg) return
    const t = setTimeout(onClose, 3500)
    return () => clearTimeout(t)
  }, [msg])
  if (!msg) return null
  const bg = type === 'success' ? '#006233' : type === 'error' ? '#D21034' : '#8a6d00'
  return (
    <div style={{ position: 'fixed', bottom: '24px', right: '24px', background: bg, color: '#fff', padding: '14px 20px', borderRadius: 'var(--radius-md)', boxShadow: 'var(--shadow-lg)', zIndex: 3000, fontSize: '0.9rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '10px', maxWidth: '360px' }}>
      <span>{type === 'success' ? '✅' : type === 'error' ? '❌' : 'ℹ️'}</span>
      <span style={{ flex: 1 }}>{msg}</span>
      <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', fontSize: '1.1rem', lineHeight: 1, padding: 0, marginLeft: '8px' }}>×</button>
    </div>
  )
}

/* ─────────────────────────────────────────────────────────────
   Dependency graph – radial layout with selected app at
   center, related apps on a circle, directed SVG arrows,
   and relationship type labels.
───────────────────────────────────────────────────────────── */
function DependencyGraph({ currentApp, apps, dependencies }) {
  const [expandedDescs, setExpandedDescs] = React.useState({})
  if (!currentApp || apps.length === 0) return null
  const edges = dependencies.filter(d =>
    d.sourceApplicationId === currentApp.id || d.targetApplicationId === currentApp.id
  )
  if (edges.length === 0) return (
    <div style={{ fontStyle: 'italic', color: 'var(--gray-500)', fontSize: '0.9rem', textAlign: 'center', padding: '32px 0' }}>Aucune relation de dépendance.</div>
  )

  const relatedData = edges.map(edge => {
    const relatedAppId = edge.sourceApplicationId === currentApp.id ? edge.targetApplicationId : edge.sourceApplicationId
    const relatedApp = apps.find(a => a.id === relatedAppId) || {
      id: relatedAppId,
      name: edge.sourceApplicationId === currentApp.id ? edge.targetApplicationName : edge.sourceApplicationName,
      logoUrl: null
    }
    return { edge, relatedApp }
  })

  if (relatedData.length === 0) return null

  const toggleDesc = (edgeId, e) => {
    e.stopPropagation()
    setExpandedDescs(prev => ({ ...prev, [edgeId]: !prev[edgeId] }))
  }

  const n = relatedData.length
  const svgSize = 500
  const cx = svgSize / 2
  const cy = svgSize / 2
  const orbitR = 170
  const centerGap = 35
  const relatedGap = 30

  const positioned = relatedData.map((item, i) => {
    const angle = (2 * Math.PI * i) / n - Math.PI / 2
    const x = Math.round(cx + orbitR * Math.cos(angle))
    const y = Math.round(cy + orbitR * Math.sin(angle))
    const edgeKey = item.edge.id || `${item.edge.sourceApplicationId}-${item.edge.targetApplicationId}`
    return { ...item, angle, x, y, edgeKey }
  })

  return (
    <div style={{ display: 'flex', justifyContent: 'center', padding: '12px 8px', minHeight: '200px' }}>
      <div style={{ position: 'relative', width: '500px', height: '500px' }}>
        <svg width="500" height="500" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
          <defs>
            <marker id="arrRad" markerWidth="10" markerHeight="7" refX="8" refY="3.5" orient="auto">
              <polygon points="0 0, 10 3.5, 0 7" fill="#999" />
            </marker>
          </defs>
          {positioned.map(item => {
            const dx = item.x - cx
            const dy = item.y - cy
            const dist = Math.sqrt(dx * dx + dy * dy)
            const ux = dx / dist
            const uy = dy / dist

            const x1 = cx + ux * centerGap
            const y1 = cy + uy * centerGap
            const x2 = item.x - ux * relatedGap
            const y2 = item.y - uy * relatedGap
            const mx = (x1 + x2) / 2
            const my = (y1 + y2) / 2

            const edgeKey = item.edgeKey
            const isExpanded = expandedDescs[edgeKey]
            const descLong = item.edge.description && item.edge.description.length > 28

            return (
              <g key={edgeKey} style={{ pointerEvents: 'auto' }}>
                <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#ccc" strokeWidth="1.5" markerEnd="url(#arrRad)" />
                <text x={mx} y={my - 5} textAnchor="middle" fill="#fff" stroke="#fff" strokeWidth="3" strokeLinejoin="round" paintOrder="stroke" fontSize="10" fontWeight="700" style={{ textTransform: 'uppercase', letterSpacing: '0.3px' }}>
                  {item.edge.relationshipType || 'dépend'}
                </text>
                <text x={mx} y={my - 5} textAnchor="middle" fill="#666" fontSize="10" fontWeight="700" style={{ textTransform: 'uppercase', letterSpacing: '0.3px' }}>
                  {item.edge.relationshipType || 'dépend'}
                </text>
                {item.edge.description && (
                  <>
                    <text x={mx} y={my + 10} textAnchor="middle" fill="#fff" stroke="#fff" strokeWidth="2" strokeLinejoin="round" paintOrder="stroke" fontSize="9" fontStyle="italic" style={{ cursor: descLong ? 'pointer' : 'default', textDecoration: descLong ? 'underline dotted' : 'none' }} onClick={descLong ? e => toggleDesc(edgeKey, e) : undefined}>
                      {isExpanded ? item.edge.description : (descLong ? item.edge.description.slice(0, 27) + '\u2026' : item.edge.description)}
                    </text>
                    <text x={mx} y={my + 10} textAnchor="middle" fill={descLong ? '#555' : '#888'} fontSize="9" fontStyle="italic" style={{ cursor: descLong ? 'pointer' : 'default', textDecoration: descLong ? 'underline dotted' : 'none' }} onClick={descLong ? e => toggleDesc(edgeKey, e) : undefined}>
                      {isExpanded ? item.edge.description : (descLong ? item.edge.description.slice(0, 27) + '\u2026' : item.edge.description)}
                    </text>
                  </>
                )}
              </g>
            )
          })}
        </svg>

        <div style={{ position: 'absolute', left: cx - 33, top: cy - 33, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
          <div style={{ width: '66px', height: '66px', borderRadius: '50%', overflow: 'hidden', border: '3px solid var(--green)', background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <AppLogo src={currentApp.logoUrl} alt={currentApp.name} size={62} style={{ borderRadius: '50%', border: 'none' }} />
          </div>
          <span style={{ fontWeight: 700, fontSize: '0.8rem', color: 'var(--green)', textAlign: 'center', maxWidth: '74px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{currentApp.name}</span>
        </div>

        {positioned.map(item => (
          <div key={item.edgeKey} style={{ position: 'absolute', left: item.x - 28, top: item.y - 28, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
            <div style={{ width: '56px', height: '56px', borderRadius: '50%', overflow: 'hidden', border: '2px solid var(--gray-300)', background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <AppLogo src={item.relatedApp.logoUrl} alt={item.relatedApp.name} size={52} style={{ borderRadius: '50%', border: 'none' }} />
            </div>
            <span style={{ fontWeight: 600, fontSize: '0.75rem', color: 'var(--gray-700)', textAlign: 'center', maxWidth: '64px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.relatedApp.name}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ═══════════════════════════════════════════════════════════════
   MAIN DASHBOARD PAGE
═══════════════════════════════════════════════════════════════ */
function DashboardPage() {
  const navigate = useNavigate()
  const [authUser, setAuthUser] = useState(null)
  const [currentSection, setCurrentSection] = useState('dashboard')
  const [profileOpen, setProfileOpen] = useState(false)
  const [currentDate, setCurrentDate] = useState('')

  /* toast */
  const [toast, setToast] = useState({ msg: '', type: 'success' })
  const showToast = (msg, type = 'success') => setToast({ msg, type })

  /* confirm */
  const [confirm, setConfirm] = useState({ open: false, title: '', message: '', onConfirm: null })
  const openConfirm = (title, message, onConfirm) => setConfirm({ open: true, title, message, onConfirm })
  const closeConfirm = () => setConfirm({ ...confirm, open: false })

  /* ── Global Applications (read-only browse for non-admin users) ── */
  const [allApps, setAllApps] = useState([])
  const [appsLoaded, setAppsLoaded] = useState(false)
  const [usersLoaded, setUsersLoaded] = useState(false)
  const [adminAppsLoaded, setAdminAppsLoaded] = useState(false)
  const [orgAdminsLoaded, setOrgAdminsLoaded] = useState(false)
  const [orgMgmtLoaded, setOrgMgmtLoaded] = useState(false)
  const [appsView, setAppsView] = useState('list')
  const [depsViewMode, setDepsViewMode] = useState('graph')
  const [selectedApp, setSelectedApp] = useState(null)
  const [appsFilterKeyword, setAppsFilterKeyword] = useState('')
  const [appsFilterStatus, setAppsFilterStatus] = useState('')
  const [appsFilterCategory, setAppsFilterCategory] = useState('')
  const [appsCategories, setAppsCategories] = useState([])
  const [appsShowTableView, setAppsShowTableView] = useState(false)

  /* ── App Form (for USER VIEW_AND_EDIT) ── */
  const [appsFormView, setAppsFormView] = useState(false)
  const [appsFormLoading, setAppsFormLoading] = useState(false)
  const [operatingSystems, setOperatingSystems] = useState([])
  const [logoFile, setLogoFile] = useState(null)
  const [appsFormData, setAppsFormData] = useState({ id: '', name: '', description: '', code: '', version: '', status: 'ACTIVE', criticality: 'MEDIUM', hosting_environment: 'Cloud', operating_system_id: '', logoUrl: '', technologies: '', dependencies: '', start_date: '', production_date: '' })

  /* ── Users (global list) ── */
  const [allUsers, setAllUsers] = useState([])
  const [usersFilterKeyword, setUsersFilterKeyword] = useState('')
  const [usersFilterRole, setUsersFilterRole] = useState('')

  /* ── Org Apps (for ORGANIZATION_ADMIN) ── */
  const [orgApps, setOrgApps] = useState([])
  const [allDepApps, setAllDepApps] = useState([])
  const [orgView, setOrgView] = useState('list')
  const [selectedOrgApp, setSelectedOrgApp] = useState(null)
  const [orgFormData, setOrgFormData] = useState({ id: '', name: '', description: '', code: '', version: '', status: 'ACTIVE', criticality: 'MEDIUM', hosting_environment: 'Cloud', operating_system_id: '', logoUrl: '', technologies: '', dependencies: '', start_date: '', production_date: '' })
  const [orgFormTitle, setOrgFormTitle] = useState('Nouvelle Application')
  const [orgFormLoading, setOrgFormLoading] = useState(false)
  const [orgShowTableView, setOrgShowTableView] = useState(false)
  /* ── Org Apps filter state ── */
  const [orgAppsFilterKeyword, setOrgAppsFilterKeyword] = useState('')
  const [orgAppsFilterStatus, setOrgAppsFilterStatus] = useState('')

  /* ── Dashboard stats ── */
  const [statApps, setStatApps] = useState('-')
  const [statUsers, setStatUsers] = useState('-')
  const [statActiveApps, setStatActiveApps] = useState('-')
  const [statInactiveApps, setStatInactiveApps] = useState('-')
  const [statOrgs, setStatOrgs] = useState('-')
  const [statOrgsData, setStatOrgsData] = useState([])  // [{id, name, count}] for bar chart
  const [statAppsFull, setStatAppsFull] = useState([])   // full app list for donut

  /* ── Search ── */
  const [searchQuery, setSearchQuery] = useState('')
  const searchQueryRef = useRef('')
  const [searchResults, setSearchResults] = useState([])
  const [searchResultsOpen, setSearchResultsOpen] = useState(false)

  /* ══════════════════════════════════════════════
     GLOBAL_ADMIN — Manage Applications section
  ══════════════════════════════════════════════ */
  const [adminApps, setAdminApps] = useState([])
  const [adminAppsView, setAdminAppsView] = useState('list')  // 'list' | 'detail' | 'form'
  const [selectedAdminApp, setSelectedAdminApp] = useState(null)
  const [adminAppFormData, setAdminAppFormData] = useState({
    id: '', name: '', description: '', code: '', version: '',
    status: 'ACTIVE', criticality: 'MEDIUM', hosting_environment: 'Cloud',
    operating_system_id: '', organizationId: '', logoUrl: '',
    technologies: '', dependencies: '', start_date: '', production_date: ''
  })
  const [adminAppFormTitle, setAdminAppFormTitle] = useState('Nouvelle Application')
  const [adminAppFormLoading, setAdminAppFormLoading] = useState(false)
  const [contactFormLoading, setContactFormLoading] = useState(false)
  const [adminAppsFilterKeyword, setAdminAppsFilterKeyword] = useState('')
  const [adminAppsFilterStatus, setAdminAppsFilterStatus] = useState('')
  const [adminAppsFilterOrg, setAdminAppsFilterOrg] = useState('')
  const [adminShowTableView, setAdminShowTableView] = useState(false)
  const [allOrgsAdmin, setAllOrgsAdmin] = useState([])  // organisations for dropdowns

  /* ══════════════════════════════════════════════
     GLOBAL_ADMIN — Manage Org Admins section
  ══════════════════════════════════════════════ */
  const [orgAdmins, setOrgAdmins] = useState([])
  const [orgAdminsFilter, setOrgAdminsFilter] = useState('')
  const [orgAdminModalOpen, setOrgAdminModalOpen] = useState(false)
  const [orgAdminFormData, setOrgAdminFormData] = useState({
    fullName: '', email: '', password: '', organizationId: ''
  })
  const [orgAdminFormLoading, setOrgAdminFormLoading] = useState(false)

  /* ══════════════════════════════════════════════
     GLOBAL_ADMIN — Manage Organizations section
  ══════════════════════════════════════════════ */
  const [orgMgmtView, setOrgMgmtView] = useState('list')
  const [orgMgmtFormLoading, setOrgMgmtFormLoading] = useState(false)
  const [orgMgmtFormData, setOrgMgmtFormData] = useState({ id: '', name: '', description: '' })
  const [orgMgmtFormTitle, setOrgMgmtFormTitle] = useState('Nouvelle Organisation')
  const [orgMgmtSelectedOrg, setOrgMgmtSelectedOrg] = useState(null)
  const [orgMgmtFilter, setOrgMgmtFilter] = useState('')

  /* ── ORG_ADMIN — Create User Modal ── */
  const [orgUserModalOpen, setOrgUserModalOpen] = useState(false)
  const [orgUserFormData, setOrgUserFormData] = useState({ fullName: '', email: '', password: '', permission: 'VIEW_ONLY' })
  const [orgUserFormLoading, setOrgUserFormLoading] = useState(false)

  /* ── ORG_ADMIN — Edit User Modal ── */
  const [editUserModalOpen, setEditUserModalOpen] = useState(false)
  const [editUserFormData, setEditUserFormData] = useState({ id: '', fullName: '', email: '', password: '', role: 'USER', permission: 'VIEW_ONLY' })
  const [editUserFormLoading, setEditUserFormLoading] = useState(false)

  /* ── Block/Unblock loading tracking ── */
  const [togglingUserId, setTogglingUserId] = useState(null)

  /* ── Contact Form ── */
  const [contactFormData, setContactFormData] = useState({ message: '' })

  /* ── Notifications ── */
  const [notifFilter, setNotifFilter] = useState('all')
  const [notifItems, setNotifItems] = useState([])
  const [notifLoading, setNotifLoading] = useState(false)
  const [notifUnreadCount, setNotifUnreadCount] = useState(0)

  /* ── Private Messages ── */
  const [msgView, setMsgView] = useState('inbox')
  const [inboxItems, setInboxItems] = useState([])
  const [sentItems, setSentItems] = useState([])
  const [msgLoading, setMsgLoading] = useState(false)
  const [composeForm, setComposeForm] = useState({ recipientEmail: '', subject: '', content: '' })
  const [composeLoading, setComposeLoading] = useState(false)
  const [msgUnreadCount, setMsgUnreadCount] = useState(0)

  /* ── Dependencies ── */
  const [allDeps, setAllDeps] = useState([])
  const [depsLoading, setDepsLoading] = useState(false)
  const loadAllDeps = useCallback(() => {
    setDepsLoading(true)
    getDependencies()
      .then(d => {
        if (Array.isArray(d)) setAllDeps(d)
        else if (d && d.dependencies) setAllDeps(d.dependencies)
        else setAllDeps([])
      })
      .catch(() => setAllDeps([]))
      .finally(() => setDepsLoading(false))
  }, [])

  /* ── Dependency form entries ── */
  const [depEntries, setDepEntries] = useState([])
  const handleDepChange = (index, field, value) => {
    setDepEntries(prev => {
      const next = [...prev]
      next[index] = { ...next[index], [field]: value }
      return next
    })
  }
  const addDepEntry = () => {
    if (allDepApps.length === 0) {
      apiFetch('/api/applications/all').then(r => r.json()).then(d => {
        const t = transformApplicationList(d)
        setAllDepApps(t.applications || (Array.isArray(d) ? d : []))
      }).catch(() => {})
    }
    setDepEntries(prev => [...prev, { targetAppId: '', relationshipType: '', description: '' }])
  }
  const removeDepEntry = (index) => setDepEntries(prev => prev.filter((_, i) => i !== index))
  const resetDepEntries = (existingDeps) => {
    if (existingDeps && existingDeps.length > 0) {
      setDepEntries(existingDeps.map(d => ({ targetAppId: d.targetApplicationId, relationshipType: d.relationshipType || '', description: d.description || '' })))
    } else {
      setDepEntries([])
    }
  }

  /* ── Save dependencies after app create / edit ── */
  const saveAppDependencies = async (appId) => {
    if (!appId) return
    const existing = allDeps.filter(d => d.sourceApplicationId === appId)
    for (const dep of existing) {
      try { await deleteDependency(dep.id) } catch {}
    }
    if (depEntries.length === 0) return
    const requests = depEntries
      .filter(e => e.targetAppId)
      .map(e => ({ sourceApplicationId: appId, targetApplicationId: Number(e.targetAppId), relationshipType: e.relationshipType || '', description: e.description || '' }))
    if (requests.length > 0) {
      try { await createDependenciesBatch(requests) } catch (err) { showToast('Erreur lors de la sauvegarde des dépendances: ' + err.message, 'error') }
    }
  }

  /* ── Form validation errors ── */
  const [formErrors, setFormErrors] = useState({})

  /* ══════════════════════════════════════════════
     INIT
  ══════════════════════════════════════════════ */
  useEffect(() => {
    const str = localStorage.getItem('authUser')
    if (!str) { navigate('/react/login'); return }
    try {
      const user = transformUser(JSON.parse(str))
      setAuthUser(user)
    } catch {
      localStorage.removeItem('authUser')
      navigate('/react/login')
    }

    const months = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']
    const now = new Date()
    setCurrentDate(`${now.getDate()} ${months[now.getMonth()]} ${now.getFullYear()}`)

    loadStats()
    loadAllDeps()

    apiFetch('/api/operating-systems')
      .then(r => r.json())
      .then(d => { if (Array.isArray(d)) setOperatingSystems(d) })
      .catch(() => {})
  }, [])

  /* ══════════════════════════════════════════════
     STATS LOADER
  ══════════════════════════════════════════════ */
  const loadStats = (overrideUser) => {
    const localUser = overrideUser || (() => {
      try { const s = localStorage.getItem('authUser'); return s ? JSON.parse(s) : null } catch { return null }
    })()
    const curRole = ((localUser && localUser.role) || '').toUpperCase()
    const needsOrgScope = curRole === 'ORGANIZATION_ADMIN' || curRole === 'USER'
    const orgId = needsOrgScope && localUser && localUser.organization ? localUser.organization.id : null

    // Applications - scope by org for ORG_ADMIN
    const appsUrl = orgId ? '/api/applications/org/' + orgId : '/api/applications'
    apiFetch(appsUrl)
      .then(r => r.json())
      .then(d => {
        const transformed = transformApplicationList(d)
        const apps = transformed.applications || (Array.isArray(d) ? d : [])
        setStatApps(apps.length)
        setStatActiveApps(apps.filter(a => (a.status || '').toUpperCase() === 'ACTIVE').length)
        setStatInactiveApps(apps.filter(a => (a.status || '').toUpperCase() === 'INACTIVE').length)
        setStatAppsFull(apps)
      })
      .catch(() => showToast('Erreur lors du chargement des statistiques.', 'error'))

    // Users - backend already scopes by org for ORG_ADMIN
    apiFetch('/api/users')
      .then(r => r.json())
      .then(d => {
        if (d.success) setStatUsers(d.users.length)
        else if (Array.isArray(d)) setStatUsers(d.length)
      })
      .catch(() => showToast('Erreur lors du chargement des utilisateurs.', 'error'))

    // Organisations
    if (needsOrgScope) {
      setStatOrgs(1)
      apiFetch(appsUrl)
        .then(r => r.json())
        .then(d => {
          const transformed = transformApplicationList(d)
          const apps = transformed.applications || (Array.isArray(d) ? d : [])
          const orgName = localUser.organization ? localUser.organization.name : 'Mon organisation'
          setStatOrgsData([{ id: orgId, name: orgName, count: apps.length }])
        })
        .catch(() => { setStatOrgsData([]); showToast('Erreur lors du chargement des applications.', 'error') })
    } else {
      apiFetch('/api/organizations')
        .then(r => r.json())
        .then(res => {
          const orgs = Array.isArray(res) ? res : (res && Array.isArray(res.organizations) ? res.organizations : [])
          setStatOrgs(orgs.length)
          setAllOrgsAdmin(orgs)
          apiFetch('/api/applications')
            .then(r => r.json())
            .then(d => {
              const apps = (d.applications || [])
              const countMap = {}
              orgs.forEach(o => { countMap[o.id] = 0 })
              apps.forEach(a => {
                const oid = a.organizationId || (a.organization && a.organization.id)
                if (oid && countMap[oid] !== undefined) countMap[oid]++
              })
              const chartData = orgs.map(o => ({ id: o.id, name: o.name, count: countMap[o.id] || 0 })).sort((a, b) => b.count - a.count)
              setStatOrgsData(chartData)
            })
            .catch(() => showToast('Erreur lors du chargement des données du graphique.', 'error'))
        })
        .catch(() => showToast('Erreur lors du chargement des organisations.', 'error'))
    }
  }

  /* ══════════════════════════════════════════════
     UTILITIES
  ══════════════════════════════════════════════ */
  const getInitials = (name) => {
    if (!name) return '?'
    const parts = name.trim().split(/\s+/)
    return parts.length >= 2 ? (parts[0][0] + parts[1][0]).toUpperCase() : parts[0].substring(0, 2).toUpperCase()
  }

  const statusColor = (status) => status === 'ACTIVE' ? '#006233' : (status === 'MAINTENANCE' ? '#8a6d00' : '#D21034')
  const statusBg = (status) => status === 'ACTIVE' ? '#e8f5e9' : (status === 'MAINTENANCE' ? '#fff8e0' : '#fde8ec')
  const statusLabel = (status) => status === 'ACTIVE' ? 'Actif' : (status === 'MAINTENANCE' ? 'Maintenance' : (status || 'Inconnu'))

  /* ══════════════════════════════════════════════
     NAVIGATION
  ══════════════════════════════════════════════ */
  const navigate_section = (page) => {
    setCurrentSection(page)
    if (page === 'applications') { loadApplications(); loadAllDeps() }
    else if (page === 'organizations') {
      if (isGlobalAdmin) { setOrgMgmtView('list'); loadOrgMgmt() }
      else { setOrgView('list'); loadOrgApps(); loadAllDeps() }
    }
    else if (page === 'users') loadUsers()
    else if (page === 'manage-applications') { loadAdminApps(); loadAllDeps() }
    else if (page === 'manage-org-admins') loadOrgAdmins()
    else if (page === 'notifications') loadNotifications()
    else if (page === 'messages') { loadInbox(); loadSentMessages() }
    else if (page === 'dashboard') loadStats()
  }

  /* ══════════════════════════════════════════════
     APPLICATIONS (read-only browse)
  ══════════════════════════════════════════════ */
  const loadApplications = () => {
    const curRole = (authUser?.role || '').toUpperCase()
    const needsOrgScope = curRole === 'ORGANIZATION_ADMIN' || curRole === 'USER'
    const orgId = needsOrgScope && authUser.organization ? authUser.organization.id : null
    const url = orgId ? '/api/applications/org/' + orgId : '/api/applications'
    apiFetch(url)
      .then(r => r.json())
      .then(d => {
        const transformed = transformApplicationList(d)
        const apps = transformed.applications || (Array.isArray(d) ? d : [])
        setAllApps(apps)
        const cats = [...new Set(apps.map(a => a.category).filter(Boolean))]
        setAppsCategories(cats)
      })
      .catch(() => showToast('Erreur lors du chargement des applications.', 'error'))
      .finally(() => setAppsLoaded(true))
  }

  const filteredApps = allApps.filter(a => {
    const matchK = !appsFilterKeyword || (a.name || '').toLowerCase().includes(appsFilterKeyword.toLowerCase()) || (a.description || '').toLowerCase().includes(appsFilterKeyword.toLowerCase())
    const matchS = !appsFilterStatus || (a.status || '').toLowerCase() === appsFilterStatus.toLowerCase()
    const matchC = !appsFilterCategory || (a.category || '').toLowerCase() === appsFilterCategory.toLowerCase()
    return matchK && matchS && matchC
  })

  const showAppDetail = (appId) => {
    setAppsView('detail')
    apiFetch('/api/applications/' + appId)
      .then(r => r.json())
      .then(d => {
        const transformed = transformApplicationSingle(d)
        if (transformed.success) setSelectedApp(transformed.application)
      })
      .catch(() => showToast('Erreur lors du chargement des détails.', 'error'))
  }

  const openAppForm = (app) => {
    if (app) {
      const techStr = Array.isArray(app.technologies) ? app.technologies.map(t => t.name).join('\n') : (app.technologies || '')
      const depStr = typeof app.dependencies === 'string' ? app.dependencies : ''
      setAppsFormData({ id: app.id, name: app.name || '', description: app.description || '', code: app.code || '', version: app.version || '', status: app.status || 'ACTIVE', criticality: app.criticality || 'MEDIUM', hosting_environment: app.hosting_environment || 'Cloud', operating_system_id: app.operating_system_id || '', logoUrl: app.logoUrl || '', technologies: techStr, dependencies: depStr, start_date: app.start_date || '', production_date: app.production_date || '' })
      const existing = allDeps.filter(d => d.sourceApplicationId === app.id)
      resetDepEntries(existing)
    } else {
      setAppsFormData({ id: '', name: '', description: '', code: '', version: '', status: 'ACTIVE', criticality: 'MEDIUM', hosting_environment: 'Cloud', operating_system_id: '', logoUrl: '', technologies: '', dependencies: '', start_date: '', production_date: '' })
      resetDepEntries()
    }
    setLogoFile(null)
    setAppsFormView(true)
  }

  const submitAppForm = async (e) => {
    e.preventDefault()
    setFormErrors({})
    const errors = {}
    if (!appsFormData.name || !appsFormData.name.trim()) errors.name = 'Le nom est requis.'
    if (!appsFormData.code || !appsFormData.code.trim()) errors.code = 'Le code est requis.'
    else if (appsFormData.code.length !== 3 || isNaN(appsFormData.code)) errors.code = 'Le code doit contenir exactement 3 chiffres.'
    if (!appsFormData.logoUrl && !logoFile) errors.logo = 'Le logo est requis.'
    if (Object.keys(errors).length > 0) { setFormErrors(errors); setAppsFormLoading(false); return }
    setAppsFormLoading(true)
    try {
      const orgId = authUser.organization ? authUser.organization.id : null
      if (!orgId) { showToast('Organisation non trouvée.', 'error'); setAppsFormLoading(false); return }
      const payload = { name: appsFormData.name, description: appsFormData.description, code: appsFormData.code, status: appsFormData.status, criticality: appsFormData.criticality, hostingEnvironment: appsFormData.hosting_environment, operatingSystemId: appsFormData.operating_system_id ? parseInt(appsFormData.operating_system_id, 10) : null, organizationId: orgId, technologies: appsFormData.technologies || '', dependencies: appsFormData.dependencies || '', startDate: appsFormData.start_date || null, productionDate: appsFormData.production_date || null }
      const method = appsFormData.id ? 'PUT' : 'POST'
      const url = appsFormData.id ? '/api/applications/' + appsFormData.id : '/api/applications'
      const res = await apiFetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      if (res.ok) {
        const d = await res.json().catch(() => ({}))
        const savedAppId = appsFormData.id || d.id
        if (logoFile && savedAppId) {
          try {
            await uploadAppLogo(savedAppId, logoFile)
            setLogoFile(null)
          } catch (err) {
            showToast('Application sauvegardée mais échec du téléchargement du logo: ' + err.message, 'error')
          }
        }
        if (savedAppId) await saveAppDependencies(savedAppId)
        showToast(appsFormData.id ? 'Application modifiée avec succès !' : 'Application créée avec succès !')
        setAppsFormView(false)
        loadApplications()
        loadAllDeps()
      } else {
        try { const d = await res.json(); showToast('Erreur: ' + (d.error || d.message || 'Échec'), 'error') } catch { showToast('Erreur serveur.', 'error') }
      }
    } catch { showToast('Erreur serveur.', 'error') }
    setAppsFormLoading(false)
  }

  /* ══════════════════════════════════════════════
     USERS
  ══════════════════════════════════════════════ */
  const loadUsers = () => {
    apiFetch('/api/users')
      .then(r => r.json())
      .then(d => {
        let users = []
        if (d.success) users = (d.users || []).map(transformUser)
        else if (Array.isArray(d)) users = d.map(transformUser)
        apiFetch('/api/organizations')
          .then(r => r.json())
          .then(res => {
            const orgs = Array.isArray(res) ? res : (res && Array.isArray(res.organizations) ? res.organizations : [])
            const orgMap = {}
            orgs.forEach(o => { orgMap[o.id] = o.name })
            users = users.map(u => {
              if (u.organization && u.organization.id && orgMap[u.organization.id]) {
                u.organization.name = orgMap[u.organization.id]
              }
              return u
            })
            setAllUsers(users)
          })
          .catch(() => setAllUsers(users))
      })
      .catch(() => showToast('Erreur lors du chargement des utilisateurs.', 'error'))
      .finally(() => setUsersLoaded(true))
  }

  const createOrgUser = async (e) => {
    e.preventDefault()
    setOrgUserFormLoading(true)
    try {
      const oid = authUser.organization ? authUser.organization.id : null
      if (!oid) { showToast('Organisation non trouvée.', 'error'); setOrgUserFormLoading(false); return }
      const payload = { fullName: orgUserFormData.fullName, email: orgUserFormData.email, password: orgUserFormData.password, role: 'USER', permission: orgUserFormData.permission, organizationId: oid }
      const res = await apiFetch('/api/users', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      if (res.ok) {
        showToast('Utilisateur créé avec succès !')
        setOrgUserModalOpen(false)
        setOrgUserFormData({ fullName: '', email: '', password: '', permission: 'VIEW_ONLY' })
        loadUsers()
      } else {
        try { const d = await res.json(); showToast('Erreur: ' + (d.error || d.message || 'Échec'), 'error') } catch { showToast('Erreur serveur.', 'error') }
      }
    } catch { showToast('Erreur serveur.', 'error') }
    setOrgUserFormLoading(false)
  }

  const openEditUser = (u) => {
    setEditUserFormData({
      id: u.id,
      fullName: u.fullName || u.full_name || '',
      email: u.email || '',
      password: '',
      role: u.role || 'USER',
      permission: u.permission || 'VIEW_ONLY'
    })
    setEditUserModalOpen(true)
  }

  const saveEditUserPermission = async (e) => {
    e.preventDefault()
    if (!editUserFormData.id) return
    setEditUserFormLoading(true)
    try {
      const res = await apiFetch('/api/users/' + editUserFormData.id + '/permission', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ permission: editUserFormData.permission })
      })
      if (res.ok) {
        showToast('Permission modifiée avec succès !')
        setEditUserModalOpen(false)
        loadUsers()
      } else {
        try { const d = await res.json(); showToast('Erreur: ' + (d.error || d.message || 'Échec'), 'error') } catch { showToast('Erreur serveur.', 'error') }
      }
    } catch { showToast('Erreur serveur.', 'error') }
    setEditUserFormLoading(false)
  }

  const toggleBlockOrgUser = async (u) => {
    const isActive = u.active !== false
    if (isActive) {
      openConfirm(
        'Bloquer l\'utilisateur',
        `Êtes-vous sûr de vouloir bloquer le compte de "${u.fullName || u.full_name}" ? L'utilisateur ne pourra plus se connecter.`,
        async () => {
          closeConfirm()
          setTogglingUserId(u.id)
          try {
            const res = await apiFetch('/api/users/' + u.id + '/deactivate', { method: 'PUT' })
            if (res.ok) { showToast('Utilisateur bloqué.'); loadUsers() }
            else { try { const d = await res.json(); showToast('Erreur: ' + (d.error || d.message || 'Échec'), 'error') } catch { showToast('Erreur serveur.', 'error') } }
          } catch { showToast('Erreur serveur.', 'error') }
          setTogglingUserId(null)
        }
      )
    } else {
      setTogglingUserId(u.id)
      try {
        const res = await apiFetch('/api/users/' + u.id + '/activate', { method: 'PUT' })
        if (res.ok) { showToast('Utilisateur débloqué.'); loadUsers() }
        else { try { const d = await res.json(); showToast('Erreur: ' + (d.error || d.message || 'Échec'), 'error') } catch { showToast('Erreur serveur.', 'error') } }
      } catch { showToast('Erreur serveur.', 'error') }
      setTogglingUserId(null)
    }
  }

  const deleteOrgUser = async (u) => {
    openConfirm(
      'Supprimer l\'utilisateur',
      `Êtes-vous sûr de vouloir supprimer définitivement l'utilisateur "${u.fullName || u.full_name}" ? Cette action est irréversible.`,
      async () => {
        closeConfirm()
        setTogglingUserId(u.id)
        try {
          const res = await apiFetch('/api/users/' + u.id, { method: 'DELETE' })
          if (res.ok) { showToast('Utilisateur supprimé avec succès.'); loadUsers() }
          else { try { const d = await res.json(); showToast('Erreur: ' + (d.error || d.message || 'Échec'), 'error') } catch { showToast('Erreur serveur.', 'error') } }
        } catch { showToast('Erreur serveur.', 'error') }
        setTogglingUserId(null)
      }
    )
  }

  const filteredUsers = useMemo(() => {
    const isOrgAdminRole = (authUser?.role || '').toUpperCase() === 'ORGANIZATION_ADMIN'
    return allUsers.filter(u => {
      if (isOrgAdminRole && authUser && u.id === authUser.id) return false
      const matchK = !usersFilterKeyword || (u.fullName || u.full_name || '').toLowerCase().includes(usersFilterKeyword.toLowerCase()) || (u.email || '').toLowerCase().includes(usersFilterKeyword.toLowerCase())
      const matchR = !usersFilterRole || (u.role || '').toLowerCase() === usersFilterRole.toLowerCase()
      return matchK && matchR
    })
  }, [allUsers, authUser, usersFilterKeyword, usersFilterRole])

  /* ══════════════════════════════════════════════
     ORG APPS (for ORGANIZATION_ADMIN)
  ══════════════════════════════════════════════ */
  const loadOrgApps = () => {
    if (!authUser) return
    const orgId = authUser.organization ? authUser.organization.id : null
    if (!orgId) { setOrgApps([]); return }
    apiFetch('/api/applications/org/' + orgId)
      .then(r => r.json())
      .then(d => {
        const transformed = transformApplicationList(d)
        if (transformed.success) setOrgApps(transformed.applications)
        else setOrgApps([])
      })
      .catch(() => setOrgApps([]))
  }

  const showOrgAppForm = (appId) => {
    apiFetch('/api/applications/all').then(r => r.json()).then(d => {
      const t = transformApplicationList(d)
      setAllDepApps(t.applications || (Array.isArray(d) ? d : []))
    }).catch(() => {})
    if (appId) {
      const app = orgApps.find(a => a.id === appId)
      if (app) {
        const techStr = Array.isArray(app.technologies) ? app.technologies.map(t => t.name).join('\n') : (app.technologies || '')
        const depStr = typeof app.dependencies === 'string' ? app.dependencies : ''
        setOrgFormData({ id: app.id, name: app.name || '', description: app.description || '', code: app.code || '', version: app.version || '', status: app.status || 'ACTIVE', criticality: app.criticality || 'MEDIUM', hosting_environment: app.hosting_environment || 'Cloud', operating_system_id: app.operating_system_id || '', logoUrl: app.logoUrl || '', technologies: techStr, dependencies: depStr, start_date: app.start_date || '', production_date: app.production_date || '' })
        setOrgFormTitle("Modifier l'application")
        const existing = allDeps.filter(d => d.sourceApplicationId === app.id)
        resetDepEntries(existing)
      }
    } else {
      setOrgFormData({ id: '', name: '', description: '', code: '', version: '', status: 'ACTIVE', criticality: 'MEDIUM', hosting_environment: 'Cloud', operating_system_id: '', logoUrl: '', technologies: '', dependencies: '', start_date: '', production_date: '' })
      setOrgFormTitle('Nouvelle Application')
      resetDepEntries()
    }
    setLogoFile(null)
    setOrgView('form')
  }

  const showOrgAppDetail = (appId) => {
    setOrgView('detail')
    apiFetch('/api/applications/' + appId)
      .then(r => r.json())
      .then(d => {
        const transformed = transformApplicationSingle(d)
        if (transformed.success) setSelectedOrgApp(transformed.application)
      })
      .catch(() => showToast('Erreur lors du chargement des détails.', 'error'))
  }

  const saveOrgApp = async (e) => {
    e.preventDefault()
    if (!authUser) return
    const orgId = authUser.organization ? authUser.organization.id : null
    if (!orgId) { showToast('Erreur: Organisation introuvable.', 'error'); return }
    setFormErrors({})
    const errors = {}
    if (!orgFormData.name || !orgFormData.name.trim()) errors.name = 'Le nom est requis.'
    if (!orgFormData.code || !orgFormData.code.trim()) errors.code = 'Le code est requis.'
    else if (orgFormData.code.length !== 3 || isNaN(orgFormData.code)) errors.code = 'Le code doit contenir exactement 3 chiffres.'
    if (!orgFormData.logoUrl && !logoFile) errors.logo = 'Le logo est requis.'
    if (Object.keys(errors).length > 0) { setFormErrors(errors); return }
    setOrgFormLoading(true)
    const payload = buildApplicationPayload(orgFormData, orgId)
    const url = orgFormData.id ? '/api/applications/' + orgFormData.id : '/api/applications'
    const method = orgFormData.id ? 'PUT' : 'POST'
    try {
      const res = await apiFetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      const d = await res.json()
      if (d.success) {
        const savedId = orgFormData.id || d.id
        if (logoFile) {
          try {
            await uploadAppLogo(savedId, logoFile)
            setLogoFile(null)
          } catch (err) {
            showToast('Application sauvegardée mais échec du logo: ' + err.message, 'error')
          }
        }
        if (savedId) await saveAppDependencies(savedId)
        showToast('Application enregistrée avec succès !'); setOrgView('list'); loadOrgApps(); loadAllDeps()
      }
      else showToast('Erreur: ' + (d.error || d.message || 'Échec'), 'error')
    } catch { showToast('Erreur serveur lors de la sauvegarde.', 'error') }
    setOrgFormLoading(false)
  }

  /* ══════════════════════════════════════════════
     GLOBAL_ADMIN — MANAGE APPLICATIONS
  ══════════════════════════════════════════════ */
  const loadAdminApps = () => {
    // Load organisations for dropdown if not loaded
    if (allOrgsAdmin.length === 0) {
      apiFetch('/api/organizations').then(r => r.json()).then(res => {
        const orgs = Array.isArray(res) ? res : (res && Array.isArray(res.organizations) ? res.organizations : [])
        setAllOrgsAdmin(orgs)
      }).catch(() => showToast('Erreur lors du chargement des organisations.', 'error'))
    }
    apiFetch('/api/applications')
      .then(r => r.json())
      .then(d => {
        const transformed = transformApplicationList(d)
        if (transformed.success) setAdminApps(transformed.applications || [])
        else if (Array.isArray(d)) setAdminApps(d.map(transformApplication))
      })
      .catch(() => showToast('Erreur lors du chargement des applications.', 'error'))
      .finally(() => setAdminAppsLoaded(true))
  }

  const filteredAdminApps = useMemo(() => adminApps.filter(a => {
    const matchK = !adminAppsFilterKeyword || (a.name || '').toLowerCase().includes(adminAppsFilterKeyword.toLowerCase())
    const matchS = !adminAppsFilterStatus || (a.status || '').toLowerCase() === adminAppsFilterStatus.toLowerCase()
    const matchO = !adminAppsFilterOrg || (a.organization && String(a.organization.id) === String(adminAppsFilterOrg))
    return matchK && matchS && matchO
  }), [adminApps, adminAppsFilterKeyword, adminAppsFilterStatus, adminAppsFilterOrg])

  const showAdminAppDetail = (appId) => {
    setAdminAppsView('detail')
    apiFetch('/api/applications/' + appId)
      .then(r => r.json())
      .then(d => {
        const t = transformApplicationSingle(d)
        if (t.success) setSelectedAdminApp(t.application)
      })
      .catch(() => showToast('Erreur lors du chargement des détails.', 'error'))
  }

  const openAdminAppForm = (app = null) => {
    if (app) {
      const techStr = Array.isArray(app.technologies) ? app.technologies.map(t => t.name).join('\n') : (app.technologies || '')
      const depStr = typeof app.dependencies === 'string' ? app.dependencies : ''
      setAdminAppFormData({
        id: app.id, name: app.name || '', description: app.description || '',
        code: app.code || '', version: app.version || '', status: app.status || 'ACTIVE',
        criticality: app.criticality || 'MEDIUM', hosting_environment: app.hosting_environment || 'Cloud',
        operating_system_id: app.operating_system_id || '',
        organizationId: app.organization ? app.organization.id : '',
        logoUrl: app.logoUrl || '',
        technologies: techStr, dependencies: depStr,
        start_date: app.start_date || '', production_date: app.production_date || ''
      })
      setAdminAppFormTitle("Modifier l'application")
      const existing = allDeps.filter(d => d.sourceApplicationId === app.id)
      resetDepEntries(existing)
    } else {
      setAdminAppFormData({ id: '', name: '', description: '', code: '', version: '', status: 'ACTIVE', criticality: 'MEDIUM', hosting_environment: 'Cloud', operating_system_id: '', organizationId: '', logoUrl: '', technologies: '', dependencies: '', start_date: '', production_date: '' })
      setAdminAppFormTitle('Nouvelle Application')
      resetDepEntries()
    }
    setLogoFile(null)
    setAdminAppsView('form')
  }

  const saveAdminApp = async (e) => {
    e.preventDefault()
    setFormErrors({})
    const errors = {}
    if (!adminAppFormData.name || !adminAppFormData.name.trim()) errors.name = 'Le nom est requis.'
    if (!adminAppFormData.code || !adminAppFormData.code.trim()) errors.code = 'Le code est requis.'
    else if (adminAppFormData.code.length !== 3 || isNaN(adminAppFormData.code)) errors.code = 'Le code doit contenir exactement 3 chiffres.'
    if (!adminAppFormData.logoUrl && !logoFile) errors.logo = 'Le logo est requis.'
    if (Object.keys(errors).length > 0) { setFormErrors(errors); return }
    const orgId = parseInt(adminAppFormData.organizationId, 10)
    if (!orgId) { showToast('Veuillez sélectionner une organisation.', 'error'); return }
    setAdminAppFormLoading(true)
    const payload = buildApplicationPayload(adminAppFormData, orgId)
    const url = adminAppFormData.id ? '/api/applications/' + adminAppFormData.id : '/api/applications'
    const method = adminAppFormData.id ? 'PUT' : 'POST'
    try {
      const res = await apiFetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      const d = await res.json()
      if (d.success) {
        const savedId = adminAppFormData.id || d.id
        if (logoFile) {
          try {
            await uploadAppLogo(savedId, logoFile)
            setLogoFile(null)
          } catch (err) {
            showToast('Application sauvegardée mais échec du logo: ' + err.message, 'error')
          }
        }
        if (savedId) await saveAppDependencies(savedId)
        showToast(adminAppFormData.id ? 'Application modifiée !' : 'Application créée !')
        setAdminAppsView('list')
        loadAdminApps()
        loadStats()
        loadAllDeps()
      } else showToast('Erreur: ' + (d.error || d.message || 'Échec'), 'error')
    } catch { showToast('Erreur serveur.', 'error') }
    setAdminAppFormLoading(false)
  }

  const deleteAdminApp = (app) => {
    openConfirm(
      'Supprimer l\'application',
      `Êtes-vous sûr de vouloir supprimer "${app.name}" ? Cette action est irréversible.`,
      async () => {
        closeConfirm()
        try {
          const res = await apiFetch('/api/applications/' + app.id, { method: 'DELETE' })
          if (res.status === 204 || res.ok) { showToast('Application supprimée.'); loadAdminApps(); loadStats(); loadAllDeps() }
          else if (res.status === 409) { try { const d = await res.json(); showToast(d.error || d.message || 'Cette application ne peut pas être supprimée car elle est requise par une autre application.', 'error') } catch { showToast('Cette application ne peut pas être supprimée car elle est requise par une autre application.', 'error') } }
          else { try { const d = await res.json(); showToast('Erreur: ' + (d.error || d.message || 'Échec'), 'error') } catch { showToast('Erreur serveur.', 'error') } }
        } catch { showToast('Erreur serveur.', 'error') }
      }
    )
  }

  const deleteUserApp = (app) => {
    openConfirm(
      'Supprimer l\'application',
      `Êtes-vous sûr de vouloir supprimer "${app.name}" ? Cette action est irréversible.`,
      async () => {
        closeConfirm()
        try {
          const res = await apiFetch('/api/applications/' + app.id, { method: 'DELETE' })
          if (res.status === 204 || res.ok) { showToast('Application supprimée.'); setAppsView('list'); loadApplications(); loadStats(); loadAllDeps() }
          else { try { const d = await res.json(); showToast('Erreur: ' + (d.error || d.message || 'Échec'), 'error') } catch { showToast('Erreur serveur.', 'error') } }
        } catch { showToast('Erreur serveur.', 'error') }
      }
    )
  }

  /* ══════════════════════════════════════════════
     GLOBAL_ADMIN — MANAGE ORG ADMINS
  ══════════════════════════════════════════════ */
  const loadOrgAdmins = () => {
    if (allOrgsAdmin.length === 0) {
      apiFetch('/api/organizations').then(r => r.json()).then(res => {
        const orgs = Array.isArray(res) ? res : (res && Array.isArray(res.organizations) ? res.organizations : [])
        setAllOrgsAdmin(orgs)
      }).catch(() => showToast('Erreur lors du chargement des organisations.', 'error'))
    }
    apiFetch('/api/users')
      .then(r => r.json())
      .then(d => {
        let users = []
        if (d.success) users = (d.users || []).map(transformUser)
        else if (Array.isArray(d)) users = d.map(transformUser)
        // Filter only ORGANIZATION_ADMIN
        const admins = users.filter(u => (u.role || '').toUpperCase() === 'ORGANIZATION_ADMIN')
        // Enrich with org names
        apiFetch('/api/organizations').then(r => r.json()).then(res => {
          const orgs = Array.isArray(res) ? res : (res && Array.isArray(res.organizations) ? res.organizations : [])
          const orgMap = {}
          orgs.forEach(o => { orgMap[o.id] = o.name })
          admins.forEach(u => {
            if (u.organization && u.organization.id && orgMap[u.organization.id]) {
              u.organization.name = orgMap[u.organization.id]
            }
          })
          setOrgAdmins([...admins])
        }).catch(() => setOrgAdmins(admins))
      })
      .catch(() => showToast('Erreur lors du chargement des administrateurs.', 'error'))
      .finally(() => setOrgAdminsLoaded(true))
  }

  const filteredOrgAdmins = orgAdmins.filter(u => {
    const name = u.fullName || u.full_name || ''
    return !orgAdminsFilter ||
      name.toLowerCase().includes(orgAdminsFilter.toLowerCase()) ||
      (u.email || '').toLowerCase().includes(orgAdminsFilter.toLowerCase())
  })

  const createOrgAdmin = async (e) => {
    e.preventDefault()
    if (!orgAdminFormData.organizationId) { showToast('Veuillez sélectionner une organisation.', 'error'); return }
    setOrgAdminFormLoading(true)
    try {
      const payload = {
        fullName: orgAdminFormData.fullName,
        email: orgAdminFormData.email,
        password: orgAdminFormData.password,
        role: 'ORGANIZATION_ADMIN',
        organizationId: parseInt(orgAdminFormData.organizationId, 10)
      }
      const res = await apiFetch('/api/users', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      if (res.ok) {
        showToast('Admin d\'organisation créé avec succès !')
        setOrgAdminModalOpen(false)
        setOrgAdminFormData({ fullName: '', email: '', password: '', organizationId: '' })
        loadOrgAdmins()
      } else {
        try { const d = await res.json(); showToast('Erreur: ' + (d.error || d.message || 'Échec'), 'error') } catch { showToast('Erreur serveur.', 'error') }
      }
    } catch { showToast('Erreur serveur.', 'error') }
    setOrgAdminFormLoading(false)
  }

  const toggleBlockOrgAdmin = async (u) => {
    const isActive = u.active !== false
    if (isActive) {
      openConfirm(
        'Bloquer le compte',
        `Êtes-vous sûr de vouloir bloquer le compte de "${u.fullName || u.full_name}" ? L'utilisateur ne pourra plus se connecter.`,
        async () => {
          closeConfirm()
          setTogglingUserId(u.id)
          try {
            const res = await apiFetch('/api/users/' + u.id + '/deactivate', { method: 'PUT' })
            if (res.ok) { showToast('Compte bloqué.'); loadOrgAdmins() }
            else { try { const d = await res.json(); showToast('Erreur: ' + (d.error || d.message || 'Échec'), 'error') } catch { showToast('Erreur serveur.', 'error') } }
          } catch { showToast('Erreur serveur.', 'error') }
          setTogglingUserId(null)
        }
      )
    } else {
      setTogglingUserId(u.id)
      try {
        const res = await apiFetch('/api/users/' + u.id + '/activate', { method: 'PUT' })
        if (res.ok) { showToast('Compte débloqué.'); loadOrgAdmins() }
        else { try { const d = await res.json(); showToast('Erreur: ' + (d.error || d.message || 'Échec'), 'error') } catch { showToast('Erreur serveur.', 'error') } }
      } catch { showToast('Erreur serveur.', 'error') }
      setTogglingUserId(null)
    }
  }

  const deleteOrgAdmin = async (u) => {
    openConfirm(
      'Supprimer l\'administrateur',
      `Êtes-vous sûr de vouloir supprimer définitivement l'administrateur "${u.fullName || u.full_name}" ? Cette action est irréversible.`,
      async () => {
        closeConfirm()
        setTogglingUserId(u.id) // using togglingUserId to disable buttons during delete
        try {
          const res = await apiFetch('/api/users/' + u.id, { method: 'DELETE' })
          if (res.ok) { showToast('Administrateur supprimé avec succès.'); loadOrgAdmins() }
          else { try { const d = await res.json(); showToast('Erreur: ' + (d.error || d.message || 'Échec'), 'error') } catch { showToast('Erreur serveur.', 'error') } }
        } catch { showToast('Erreur serveur.', 'error') }
        setTogglingUserId(null)
      }
    )
  }

  /* ══════════════════════════════════════════════
     GLOBAL_ADMIN — Manage Organizations
  ══════════════════════════════════════════════ */
  const loadOrgMgmt = () => {
    apiFetch('/api/organizations')
      .then(r => r.json())
      .then(res => {
        const orgs = Array.isArray(res) ? res : (res && Array.isArray(res.organizations) ? res.organizations : [])
        apiFetch('/api/applications')
          .then(r => r.json())
          .then(d => {
            const transformed = transformApplicationList(d)
            const apps = transformed.applications || (Array.isArray(d) ? d : [])
            const orgMap = {}
            orgs.forEach(org => {
              orgMap[org.id] = { id: org.id, name: org.name || '—', description: org.description || 'Aucune description disponible.', apps: [], memberCount: 0 }
            })
            apps.forEach(app => {
              const oid = app.organizationId || (app.organization && app.organization.id)
              if (oid && orgMap[oid]) orgMap[oid].apps.push(app)
            })
            setAllOrgsAdmin(Object.values(orgMap))
          })
          .catch(() => {
            const orgMap = {}
            orgs.forEach(org => { orgMap[org.id] = { id: org.id, name: org.name || '—', description: org.description || 'Aucune description disponible.', apps: [], memberCount: 0 } })
            setAllOrgsAdmin(Object.values(orgMap))
          })
      })
      .catch(() => showToast('Erreur lors du chargement des organisations.', 'error'))
      .finally(() => setOrgMgmtLoaded(true))
  }

  const openOrgMgmtForm = (org = null) => {
    if (org) {
      setOrgMgmtFormData({ id: org.id, name: org.name, description: org.description === 'Aucune description disponible.' ? '' : org.description })
      setOrgMgmtFormTitle("Modifier l'organisation")
    } else {
      setOrgMgmtFormData({ id: '', name: '', description: '' })
      setOrgMgmtFormTitle('Nouvelle Organisation')
    }
    setOrgMgmtView('form')
  }

  const saveOrgMgmt = async (e) => {
    e.preventDefault()
    if (!orgMgmtFormData.name.trim()) { showToast('Le nom est obligatoire.', 'error'); return }
    setOrgMgmtFormLoading(true)
    const payload = { name: orgMgmtFormData.name, description: orgMgmtFormData.description }
    const url = orgMgmtFormData.id ? '/api/organizations/' + orgMgmtFormData.id : '/api/organizations'
    const method = orgMgmtFormData.id ? 'PUT' : 'POST'
    try {
      const res = await apiFetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      if (res.ok) {
        showToast(orgMgmtFormData.id ? 'Organisation modifiée !' : 'Organisation créée !')
        setOrgMgmtView('list')
        loadOrgMgmt()
      } else {
        try { const d = await res.json(); showToast('Erreur: ' + (d.error || d.message || 'Échec'), 'error') } catch { showToast('Erreur serveur.', 'error') }
      }
    } catch { showToast('Erreur serveur.', 'error') }
    setOrgMgmtFormLoading(false)
  }

  const showOrgMgmtDetail = (orgId) => {
    const org = allOrgsAdmin.find(o => o.id === orgId)
    if (!org) return
    setOrgMgmtSelectedOrg(org)
    setOrgMgmtView('detail')
  }

  const deleteOrgMgmt = (org) => {
    openConfirm(
      "Supprimer l'organisation",
      `Êtes-vous sûr de vouloir supprimer "${org.name}" ? Cette action est irréversible.`,
      async () => {
        closeConfirm()
        try {
          const res = await apiFetch('/api/organizations/' + org.id, { method: 'DELETE' })
          if (res.status === 204 || res.ok) { showToast('Organisation supprimée.'); setOrgMgmtView('list'); loadOrgMgmt() }
          else { try { const d = await res.json(); showToast('Erreur: ' + (d.error || d.message || 'Échec'), 'error') } catch { showToast('Erreur serveur.', 'error') } }
        } catch { showToast('Erreur serveur.', 'error') }
      }
    )
  }

  /* ══════════════════════════════════════════════
     CONTACT FORM
  ══════════════════════════════════════════════ */
  const submitContactForm = async (e) => {
    e.preventDefault()
    const message = contactFormData.message
    if (!message) { showToast('Veuillez remplir le message.', 'error'); return }
    setContactFormLoading(true)
    try {
      const res = await apiFetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message }) })
      const d = await res.json()
      if (d.success) { showToast('Your request has been sent successfully and will be processed shortly.'); setContactFormData({ message: '' }) }
      else showToast('Erreur: ' + (d.error || d.message || 'Échec'), 'error')
    } catch { showToast('Erreur serveur.', 'error') }
    setContactFormLoading(false)
  }

  /* ── Search ── */
  const searchTimerRef = useRef(null)
  const handleSearch = () => {
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current)
    searchTimerRef.current = setTimeout(() => {
      const q = searchQueryRef.current.toLowerCase()
      if (!q) { setSearchResults([]); setSearchResultsOpen(false); return }
      const results = allApps.filter(a => (a.name || '').toLowerCase().includes(q) || (a.description || '').toLowerCase().includes(q))
      setSearchResults(results)
      setSearchResultsOpen(true)
    }, 300)
  }

  /* ── Logout ── */
  const handleLogout = async () => {
    openConfirm('Déconnexion', 'Voulez-vous vraiment vous déconnecter ?', async () => {
      closeConfirm()
      clearAuthToken()
      localStorage.removeItem('authUser')
      const { logout } = await import('../utils/auth.js')
      logout()
    })
  }

  /* ── Notifications loader ── */
  const loadNotifications = () => {
    setNotifLoading(true)
    apiFetch('/api/notifications')
      .then(r => r.json())
      .then(d => {
        if (Array.isArray(d)) setNotifItems(d)
        else setNotifItems([])
      })
      .catch(() => setNotifItems([]))
      .finally(() => { setNotifLoading(false); loadNotifUnreadCount() })
  }

  const loadNotifUnreadCount = () => {
    apiFetch('/api/notifications/unread-count')
      .then(r => r.json())
      .then(d => setNotifUnreadCount(d.count || 0))
      .catch(() => {})
  }

  const markNotifRead = (id) => {
    setNotifItems(prev => prev.map(n => n.id === id ? { ...n, read: true } : n))
    setNotifUnreadCount(prev => Math.max(0, prev - 1))
    apiFetch('/api/notifications/' + id + '/read', { method: 'PUT' })
      .catch(() => { loadNotifications(); loadNotifUnreadCount() })
  }

  const markAllRead = async () => {
    const unread = notifItems.filter(n => !n.read)
    setNotifItems(prev => prev.map(n => ({ ...n, read: true })))
    setNotifUnreadCount(0)
    await Promise.all(unread.map(n => apiFetch('/api/notifications/' + n.id + '/read', { method: 'PUT' }).catch(() => {})))
    showToast('Toutes les notifications ont été marquées comme lues.', 'info')
    loadNotifications()
    loadNotifUnreadCount()
  }

  /* ── Periodic unread notification count refresh ── */
  useEffect(() => {
    loadNotifUnreadCount()
    const interval = setInterval(loadNotifUnreadCount, 3000)
    return () => clearInterval(interval)
  }, [])

  /* ── Private Messages ── */
  const loadInbox = () => {
    getInbox()
      .then(d => setInboxItems(Array.isArray(d) ? d : []))
      .catch(() => setInboxItems([]))
  }

  const loadSentMessages = () => {
    getSentMessages()
      .then(d => setSentItems(Array.isArray(d) ? d : []))
      .catch(() => setSentItems([]))
  }

  const loadMsgUnreadCount = () => {
    getUnreadMessageCount()
      .then(d => setMsgUnreadCount(d.count || 0))
      .catch(() => {})
  }

  const handleSendMsg = async (e) => {
    e.preventDefault()
    if (!composeForm.recipientEmail || !composeForm.subject || !composeForm.content) {
      showToast('Veuillez remplir tous les champs.', 'error')
      return
    }
    setComposeLoading(true)
    try {
      const searchRes = await apiFetch('/api/users/search?q=' + encodeURIComponent(composeForm.recipientEmail))
      const searchData = await searchRes.json()
      let foundUser = null
      if (Array.isArray(searchData)) {
        foundUser = searchData.find(u => (u.email || '').toLowerCase() === composeForm.recipientEmail.toLowerCase())
      } else if (searchData.success && Array.isArray(searchData.users)) {
        foundUser = searchData.users.find(u => (u.email || '').toLowerCase() === composeForm.recipientEmail.toLowerCase())
      }
      if (!foundUser) {
        showToast('Destinataire introuvable avec cet email.', 'error')
        setComposeLoading(false)
        return
      }
      await sendMessage(foundUser.id, composeForm.subject, composeForm.content)
      showToast('Message envoyé avec succès !')
      setComposeForm({ recipientEmail: '', subject: '', content: '' })
      setMsgView('inbox')
      loadInbox()
      loadSentMessages()
      loadMsgUnreadCount()
    } catch (err) {
      showToast('Erreur: ' + (err.message || 'Échec'), 'error')
    }
    setComposeLoading(false)
  }

  const handleMsgRead = (id) => {
    setInboxItems(prev => prev.map(m => m.id === id ? { ...m, read: true } : m))
    setMsgUnreadCount(prev => Math.max(0, prev - 1))
    markMessageRead(id)
      .catch(() => { loadInbox(); loadMsgUnreadCount() })
  }

  const setMsgComposeReply = (msg) => {
    setComposeForm({ recipientEmail: msg.senderEmail, subject: 'Re: ' + msg.subject, content: '' })
    setMsgView('compose')
  }

  /* ── Periodic unread message count refresh ── */
  useEffect(() => {
    loadMsgUnreadCount()
    const interval = setInterval(loadMsgUnreadCount, 10000)
    return () => clearInterval(interval)
  }, [])

  if (!authUser) return null

  const userFullName = authUser.fullName || authUser.full_name || ''
  const userInitials = getInitials(userFullName)
  const orgName = authUser.organization ? authUser.organization.name : ''
  const role = (authUser.role || '').toUpperCase()
  const isGlobalAdmin = role === 'GLOBAL_ADMIN'
  const isOrgAdmin = role === 'ORGANIZATION_ADMIN'
  const isUser = role === 'USER'
  const canWriteApps = isUser && (authUser.permission || '').toUpperCase() === 'VIEW_AND_EDIT'

  /* ══════════════════════════════════════════════
     MENU ITEMS per role
  ══════════════════════════════════════════════ */
  let menuItems = []
  if (isGlobalAdmin) {
    menuItems = [
      { id: 'dashboard', icon: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6', label: 'TABLEAU DE BORD' },
      { id: 'applications', icon: 'M12 18h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z', label: 'APPLICATIONS' },
      { id: 'organizations', icon: 'M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4', label: 'ORGANISATIONS' },
      { id: 'manage-applications', icon: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4', label: 'GÉRER LES APPLICATIONS' },
      { id: 'manage-org-admins', icon: 'M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z', label: 'GESTION ADMINS' },
      { id: 'notifications', icon: 'M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9', label: 'NOTIFICATIONS' },
      { id: 'messages', icon: 'M22 12c0 5.523-4.477 10-10 10S2 17.523 2 12 6.477 2 12 2s10 4.477 10 10z M8 9h8M8 13h6M8 17h4', label: 'MESSAGES' }
    ]
  } else if (isOrgAdmin) {
    menuItems = [
      { id: 'dashboard', icon: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6', label: 'TABLEAU DE BORD' },
      { id: 'organizations', icon: 'M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4', label: 'APPLICATIONS' },
      { id: 'users', icon: 'M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z', label: 'UTILISATEURS' },
      { id: 'contact', icon: 'M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z', label: 'CONTACT' },
      { id: 'notifications', icon: 'M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9', label: 'NOTIFICATIONS' },
      { id: 'messages', icon: 'M22 12c0 5.523-4.477 10-10 10S2 17.523 2 12 6.477 2 12 2s10 4.477 10 10z M8 9h8M8 13h6M8 17h4', label: 'MESSAGES' }
    ]
  } else {
    menuItems = [
      { id: 'dashboard', icon: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6', label: 'TABLEAU DE BORD' },
      { id: 'applications', icon: 'M12 18h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z', label: 'APPLICATIONS' },
      { id: 'notifications', icon: 'M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9', label: 'NOTIFICATIONS' },
      { id: 'messages', icon: 'M22 12c0 5.523-4.477 10-10 10S2 17.523 2 12 6.477 2 12 2s10 4.477 10 10z M8 9h8M8 13h6M8 17h4', label: 'MESSAGES' }
    ]
  }

  /* ── Dynamic notifications ── */
  const filteredNotifs = notifItems.filter(n => {
    if (notifFilter === 'all') return true
    if (notifFilter === 'unread') return !n.read
    return true
  })

  /* ─── Computed donut data ─── */
  const donutActive = typeof statActiveApps === 'number' ? statActiveApps : 0
  const donutInactive = typeof statInactiveApps === 'number' ? statInactiveApps : 0
  const donutMaint = typeof statApps === 'number' ? Math.max(0, statApps - donutActive - donutInactive) : 0

  /* ══════════════════════════════════════════════════════════════
     RENDER
  ══════════════════════════════════════════════════════════════ */
  return (
    <>
      {/* Toast */}
      <Toast msg={toast.msg} type={toast.type} onClose={() => setToast({ msg: '', type: 'success' })} />

      {/* Confirm Modal */}
      <ConfirmModal
        open={confirm.open}
        title={confirm.title}
        message={confirm.message}
        onConfirm={confirm.onConfirm}
        onCancel={closeConfirm}
      />

      {/* Create Org Admin Modal */}
      {orgAdminModalOpen && (
        <div key="create-org-admin-modal" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 2000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ background: 'var(--white)', borderRadius: 'var(--radius-lg)', padding: '32px', maxWidth: '480px', width: '92%', boxShadow: 'var(--shadow-lg)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
              <div style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--gray-900)' }}>Créer un Admin d'Organisation</div>
              <button onClick={() => { setOrgAdminFormData({ fullName: '', email: '', password: '', organizationId: '' }); setOrgAdminModalOpen(false) }} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--gray-500)', fontSize: '1.4rem', lineHeight: 1 }}>×</button>
            </div>
            <form onSubmit={createOrgAdmin} autoComplete="off" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label className="form-label">Nom complet <span className="form-required">*</span></label>
                <input type="text" className="form-control" required placeholder="Ex: Ahmed Ould Mohamed"
                  value={orgAdminFormData.fullName}
                  onChange={e => setOrgAdminFormData({ ...orgAdminFormData, fullName: e.target.value })} />
              </div>
              <div>
                <label className="form-label">Email <span className="form-required">*</span></label>
                <input type="email" className="form-control" required placeholder="ahmed@organisation.mr"
                  value={orgAdminFormData.email}
                  onChange={e => setOrgAdminFormData({ ...orgAdminFormData, email: e.target.value })} />
              </div>
              <div>
                <label className="form-label">Mot de passe <span className="form-required">*</span></label>
                <input type="password" className="form-control" required placeholder="Minimum 8 caractères" autoComplete="new-password"
                  value={orgAdminFormData.password}
                  onChange={e => setOrgAdminFormData({ ...orgAdminFormData, password: e.target.value })} />
              </div>
              <div>
                <label className="form-label">Organisation <span className="form-required">*</span></label>
                <select className="form-control" required
                  value={orgAdminFormData.organizationId}
                  onChange={e => setOrgAdminFormData({ ...orgAdminFormData, organizationId: e.target.value })}>
                  <option value="">— Sélectionner une organisation —</option>
                  {allOrgsAdmin.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
                </select>
              </div>
              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '8px' }}>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setOrgAdminFormData({ fullName: '', email: '', password: '', organizationId: '' }); setOrgAdminModalOpen(false) }}>Annuler</button>
                <button type="submit" className="btn btn-primary" disabled={orgAdminFormLoading} style={{ opacity: orgAdminFormLoading ? 0.7 : 1 }}>
                  {orgAdminFormLoading ? <><span className="btn-spinner"></span>Création...</> : 'Créer le compte'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create User Modal (for ORG_ADMIN) */}
      {orgUserModalOpen && (
        <div key="create-user-modal" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 2000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ background: 'var(--white)', borderRadius: 'var(--radius-lg)', padding: '32px', maxWidth: '480px', width: '92%', boxShadow: 'var(--shadow-lg)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
              <div style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--gray-900)' }}>Créer un Utilisateur</div>
              <button onClick={() => { setOrgUserFormData({ fullName: '', email: '', password: '', permission: 'VIEW_ONLY' }); setOrgUserModalOpen(false) }} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--gray-500)', fontSize: '1.4rem', lineHeight: 1 }}>×</button>
            </div>
            <form onSubmit={createOrgUser} autoComplete="off" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label className="form-label">Nom complet <span className="form-required">*</span></label>
                <input type="text" className="form-control" required placeholder="Ex: Mohamed Ahmed"
                  value={orgUserFormData.fullName}
                  onChange={e => setOrgUserFormData({ ...orgUserFormData, fullName: e.target.value })} />
              </div>
              <div>
                <label className="form-label">Email <span className="form-required">*</span></label>
                <input type="email" className="form-control" required placeholder="mohamed@organisation.mr"
                  value={orgUserFormData.email}
                  onChange={e => setOrgUserFormData({ ...orgUserFormData, email: e.target.value })} />
              </div>
              <div>
                <label className="form-label">Mot de passe <span className="form-required">*</span></label>
                <input type="password" className="form-control" required placeholder="Minimum 8 caractères" autoComplete="new-password"
                  value={orgUserFormData.password}
                  onChange={e => setOrgUserFormData({ ...orgUserFormData, password: e.target.value })} />
              </div>
              <div>
                <label className="form-label">Permission <span className="form-required">*</span></label>
                <select className="form-control" required
                  value={orgUserFormData.permission}
                  onChange={e => setOrgUserFormData({ ...orgUserFormData, permission: e.target.value })}>
                  <option value="VIEW_ONLY">Consultation seule (VIEW_ONLY)</option>
                  <option value="VIEW_AND_EDIT">Consultation et Modification (VIEW_AND_EDIT)</option>
                </select>
              </div>
              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '8px' }}>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setOrgUserFormData({ fullName: '', email: '', password: '', permission: 'VIEW_ONLY' }); setOrgUserModalOpen(false) }}>Annuler</button>
                <button type="submit" className="btn btn-primary" disabled={orgUserFormLoading} style={{ opacity: orgUserFormLoading ? 0.7 : 1 }}>
                  {orgUserFormLoading ? <><span className="btn-spinner"></span>Création...</> : 'Créer le compte'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit User Modal (for ORG_ADMIN) — permission only */}
      {editUserModalOpen && (
        <div key="edit-user-modal" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 2000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ background: 'var(--white)', borderRadius: 'var(--radius-lg)', padding: '32px', maxWidth: '480px', width: '92%', boxShadow: 'var(--shadow-lg)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
              <div style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--gray-900)' }}>Modifier la permission</div>
              <button onClick={() => { setEditUserFormData({ id: '', fullName: '', email: '', password: '', role: 'USER', permission: 'VIEW_ONLY' }); setEditUserModalOpen(false) }} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--gray-500)', fontSize: '1.4rem', lineHeight: 1 }}>×</button>
            </div>
            <form onSubmit={saveEditUserPermission} autoComplete="off" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ background: 'var(--gray-50)', border: '1px solid var(--gray-200)', borderRadius: 'var(--radius-md)', padding: '16px', marginBottom: '4px' }}>
                <div style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--gray-900)', marginBottom: '4px' }}>{editUserFormData.fullName}</div>
                <div style={{ fontSize: '0.88rem', color: 'var(--gray-600)' }}>{editUserFormData.email}</div>
              </div>
              <div>
                <label className="form-label">Permission</label>
                <select className="form-control"
                  value={editUserFormData.permission}
                  onChange={e => setEditUserFormData({ ...editUserFormData, permission: e.target.value })}>
                  <option value="VIEW_ONLY">Consultation seule (VIEW_ONLY)</option>
                  <option value="VIEW_AND_EDIT">Consultation et Modification (VIEW_AND_EDIT)</option>
                </select>
              </div>
              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '8px' }}>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setEditUserFormData({ id: '', fullName: '', email: '', password: '', role: 'USER', permission: 'VIEW_ONLY' }); setEditUserModalOpen(false) }}>Annuler</button>
                <button type="submit" className="btn btn-primary" disabled={editUserFormLoading} style={{ opacity: editUserFormLoading ? 0.7 : 1 }}>
                  {editUserFormLoading ? <><span className="btn-spinner"></span>Enregistrement...</> : 'Enregistrer les modifications'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="app-layout">
        {/* ── TOPBAR ── */}
        <header className="topbar">
          <div className="topbar-left">
            <div className="topbar-logo">
              <img src={logoUrl} alt="RIM" width="30" height="30" />
            </div>
            <span className="topbar-title">RAE</span>
          </div>
          <div className="topbar-right">
            <div className="topbar-user" onClick={() => setProfileOpen(true)}>
              <div className="topbar-avatar">{userInitials}</div>
              <div className="topbar-user-info">
                <span className="topbar-user-name">{userFullName || '-'}</span>
                <span className="topbar-user-role">{authUser.role || '-'}{authUser._menuType !== 'admin' ? <span> • {orgName || 'Admin'}</span> : null}</span>
              </div>
            </div>
            <div className="topbar-chevron" onClick={() => setProfileOpen(true)}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </div>
          </div>
        </header>

        <ProfileModal isOpen={profileOpen} user={authUser} onClose={() => setProfileOpen(false)} onLogout={handleLogout} />

        <div className="app-body">
          {/* ── SIDEBAR ── */}
          <aside className="sidebar">
            <nav className="sidebar-menu">
              {menuItems.map(item => (
                <button
                  key={item.id}
                  className={`menu-item${currentSection === item.id ? ' active' : ''}`}
                  onClick={() => {
                    if (item.path) {
                      navigate(item.path)
                    } else {
                      navigate_section(item.id)
                    }
                  }}
                >
                  <svg className="menu-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d={item.icon} />
                  </svg>
                  <span>{item.label}</span>
                  {item.id === 'notifications' && notifUnreadCount > 0 && (
                    <span className="menu-badge" style={{ background: '#D21034' }}>{notifUnreadCount}</span>
                  )}
                  {item.id === 'messages' && msgUnreadCount > 0 && (
                    <span className="menu-badge" style={{ background: '#2563EB' }}>{msgUnreadCount}</span>
                  )}
                </button>
              ))}
            </nav>
            <div className="sidebar-footer">
              <div className="sidebar-emblem">
                <img src={logoUrl} alt="RIM" width="36" height="36" />
              </div>
              <div className="sidebar-footer-text">
                <strong>RÉPUBLIQUE ISLAMIQUE<br />DE MAURITANIE</strong><br />
                Honneur — Fraternité — Justice
              </div>
            </div>
          </aside>

          {/* ── MAIN CONTENT ── */}
          <main className="main-content">

            {/* ═══════════════════════════════════════
                DASHBOARD
            ═══════════════════════════════════════ */}
            <section className={`page-section${currentSection === 'dashboard' ? ' active' : ''}`}>
              <div className="section-header">
                <div>
                  <div className="section-title">Bienvenue, {userFullName || '-'}</div>
                  <div className="section-subtitle">Voici un aperçu de la plateforme des services et applications en Mauritanie.</div>
                </div>
                <div style={{ padding: '8px 14px', border: '1px solid var(--gray-300)', borderRadius: 'var(--radius-sm)', color: 'var(--gray-600)', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem', background: 'var(--white)', flexShrink: 0 }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></svg>
                  <span>{currentDate}</span>
                </div>
              </div>

              {/* Search */}
              <div className="search-wrap">
                <div className="search-bar">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--gray-500)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg>
                  <input type="text" placeholder="Rechercher une application..." value={searchQuery} onChange={(e) => { searchQueryRef.current = e.target.value; setSearchQuery(e.target.value); handleSearch() }} onKeyDown={(e) => e.key === 'Enter' && handleSearch()} />
                  <button id="search-btn" onClick={handleSearch}>Rechercher</button>
                </div>
                <div className={`search-results${searchResultsOpen ? ' open' : ''}`}>
                  {searchResults.map(app => (
                    <div key={app.id} className="search-result-item" onClick={() => { setSearchResultsOpen(false); navigate_section('applications'); setTimeout(() => showAppDetail(app.id), 100) }}>
                      <div style={{ fontWeight: 700, color: 'var(--gray-900)' }}>{app.name}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--gray-600)' }}>{app.description ? app.description.substring(0, 80) + '...' : ''}</div>
                    </div>
                  ))}
                  {searchResults.length === 0 && searchResultsOpen && <div style={{ padding: '12px 16px', color: 'var(--gray-500)' }}>Aucun résultat.</div>}
                </div>
              </div>

              {/* ── Stats Grid — GLOBAL_ADMIN gets 5 live cards ── */}
              {isGlobalAdmin ? (
                <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))' }}>
                  <div className="stat-card">
                    <div className="stat-icon" style={{ background: 'var(--gold-light)', color: '#8a6d00' }}>
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 00-3-3.87" /><path d="M16 3.13a4 4 0 010 7.75" /></svg>
                    </div>
                    <div><div className="stat-value">{statUsers}</div><div className="stat-label">Total utilisateurs</div></div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-icon" style={{ background: 'var(--green-light)', color: 'var(--green)' }}>
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="3" width="20" height="14" rx="2" ry="2" /><line x1="8" y1="21" x2="16" y2="21" /><line x1="12" y1="17" x2="12" y2="21" /></svg>
                    </div>
                    <div><div className="stat-value">{statApps}</div><div className="stat-label">Total applications</div></div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-icon" style={{ background: '#e8f5e9', color: '#006233' }}>
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
                    </div>
                    <div><div className="stat-value" style={{ color: '#006233' }}>{statActiveApps}</div><div className="stat-label">Applications actives</div></div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-icon" style={{ background: 'var(--red-light)', color: 'var(--red)' }}>
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><line x1="15" y1="9" x2="9" y2="15" /><line x1="9" y1="9" x2="15" y2="15" /></svg>
                    </div>
                    <div><div className="stat-value" style={{ color: 'var(--red)' }}>{statInactiveApps}</div><div className="stat-label">Applications inactives</div></div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-icon" style={{ background: 'var(--gold-light)', color: '#8a6d00' }}>
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z" /><polyline points="9 22 9 12 15 12 15 22" /></svg>
                    </div>
                    <div><div className="stat-value">{statOrgs}</div><div className="stat-label">Organisations</div></div>
                  </div>
                </div>
              ) : isOrgAdmin ? (
                <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))' }}>
                  <div className="stat-card">
                    <div className="stat-icon" style={{ background: 'var(--gold-light)', color: '#8a6d00' }}>
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 00-3-3.87" /><path d="M16 3.13a4 4 0 010 7.75" /></svg>
                    </div>
                    <div><div className="stat-value">{statUsers}</div><div className="stat-label">Utilisateurs</div></div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-icon" style={{ background: 'var(--green-light)', color: 'var(--green)' }}>
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="3" width="20" height="14" rx="2" ry="2" /><line x1="8" y1="21" x2="16" y2="21" /><line x1="12" y1="17" x2="12" y2="21" /></svg>
                    </div>
                    <div><div className="stat-value">{statApps}</div><div className="stat-label">Applications</div></div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-icon" style={{ background: '#e8f5e9', color: '#006233' }}>
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
                    </div>
                    <div><div className="stat-value" style={{ color: '#006233' }}>{statActiveApps}</div><div className="stat-label">Actives</div></div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-icon" style={{ background: 'var(--red-light)', color: 'var(--red)' }}>
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><line x1="15" y1="9" x2="9" y2="15" /><line x1="9" y1="9" x2="15" y2="15" /></svg>
                    </div>
                    <div><div className="stat-value" style={{ color: 'var(--red)' }}>{statInactiveApps}</div><div className="stat-label">Inactives</div></div>
                  </div>
                </div>
              ) : (
                <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))' }}>
                  <div className="stat-card">
                    <div className="stat-icon" style={{ background: 'var(--green-light)', color: 'var(--green)' }}>
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="3" width="20" height="14" rx="2" ry="2" /><line x1="8" y1="21" x2="16" y2="21" /><line x1="12" y1="17" x2="12" y2="21" /></svg>
                    </div>
                    <div><div className="stat-value">{statApps}</div><div className="stat-label">Applications</div></div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-icon" style={{ background: '#e8f5e9', color: '#006233' }}>
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
                    </div>
                    <div><div className="stat-value" style={{ color: '#006233' }}>{statActiveApps}</div><div className="stat-label">Actives</div></div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-icon" style={{ background: 'var(--red-light)', color: 'var(--red)' }}>
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><line x1="15" y1="9" x2="9" y2="15" /><line x1="9" y1="9" x2="15" y2="15" /></svg>
                    </div>
                    <div><div className="stat-value" style={{ color: 'var(--red)' }}>{statInactiveApps}</div><div className="stat-label">Inactives</div></div>
                  </div>
                </div>
              )}

              {/* ── Charts (GLOBAL_ADMIN richer layout) ── */}
              {isGlobalAdmin ? (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginTop: '4px' }}>
                  {/* Donut */}
                  <div className="chart-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                      <h3 style={{ margin: 0, color: 'var(--gray-900)', fontSize: '1rem', fontWeight: 700 }}>Répartition des applications</h3>
                      <span className="section-badge badge-green" style={{ fontSize: '0.72rem', padding: '4px 10px' }}>Par statut</span>
                    </div>
                    <DonutChart active={donutActive} inactive={donutInactive} maintenance={donutMaint} />
                  </div>
                  {/* Bar chart per org */}
                  <div className="chart-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                      <h3 style={{ margin: 0, color: 'var(--gray-900)', fontSize: '1rem', fontWeight: 700 }}>Applications par organisation</h3>
                      <span className="section-badge badge-gold" style={{ fontSize: '0.72rem', padding: '4px 10px' }}>{statOrgsData.length} orgs</span>
                    </div>
                    <OrgBarChart orgs={statOrgsData} />
                  </div>
                </div>
              ) : (
                <div className="chart-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                    <h3 style={{ margin: 0, color: 'var(--gray-900)', fontSize: '1rem', fontWeight: 700 }}>Répartition des applications</h3>
                    <span className="section-badge badge-green" style={{ fontSize: '0.72rem', padding: '4px 10px' }}>Par statut</span>
                  </div>
                  <DonutChart active={donutActive} inactive={donutInactive} maintenance={donutMaint} />
                </div>
              )}

              <div className="main-footer">
                <span>RAE — Référentiel des Applications et Services en Mauritanie</span>
                <span>&copy; 2026 Tous droits réservés</span>
              </div>
            </section>

            {/* ═══════════════════════════════════════
                APPLICATIONS (read-only browse)
            ═══════════════════════════════════════ */}
            <section className={`page-section${currentSection === 'applications' ? ' active' : ''}`}>
              {appsFormView && canWriteApps ? (
                <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
                  <div className="section-header">
                    <div>
                      <div className="section-title">{appsFormData.id ? "Modifier l'application" : 'Nouvelle Application'}</div>
                      <div className="section-subtitle">{appsFormData.id ? 'Modifiez les informations de votre application.' : 'Créez une nouvelle application pour votre organisation.'}</div>
                    </div>
                    <button className="btn btn-ghost btn-sm" onClick={() => setAppsFormView(false)}>Annuler</button>
                  </div>
                  <form onSubmit={submitAppForm} style={{ display: 'flex', flexDirection: 'column', gap: '16px', maxWidth: '600px' }}>
                    <div><label className="form-label">Nom <span className="form-required">*</span></label><input type="text" className="form-control" required value={appsFormData.name} onChange={e => setAppsFormData({ ...appsFormData, name: e.target.value })} />{formErrors.name && <span className="form-error">{formErrors.name}</span>}</div>
                    <div><label className="form-label">Description</label><textarea className="form-control" rows="3" value={appsFormData.description} onChange={e => setAppsFormData({ ...appsFormData, description: e.target.value })}></textarea></div>
                    <div><label className="form-label">Code <span className="form-required">*</span></label><input type="text" className="form-control" required maxLength="3" title="Le code doit contenir exactement 3 chiffres." value={appsFormData.code} onChange={e => setAppsFormData({ ...appsFormData, code: e.target.value })} />{formErrors.code && <span className="form-error">{formErrors.code}</span>}</div>
                    <div><label className="form-label">Statut</label><select className="form-control" value={appsFormData.status} onChange={e => setAppsFormData({ ...appsFormData, status: e.target.value })}><option value="ACTIVE">Actif</option><option value="INACTIVE">Inactif</option><option value="MAINTENANCE">Maintenance</option></select></div>
                    <div><label className="form-label">Criticité</label><select className="form-control" value={appsFormData.criticality} onChange={e => setAppsFormData({ ...appsFormData, criticality: e.target.value })}><option value="LOW">Faible</option><option value="MEDIUM">Moyenne</option><option value="HIGH">Haute</option><option value="CRITICAL">Critique</option></select></div>
                    <div><label className="form-label">Hébergement</label><input type="text" className="form-control" value={appsFormData.hosting_environment} onChange={e => setAppsFormData({ ...appsFormData, hosting_environment: e.target.value })} /></div>
                    <div><label className="form-label">Système d'exploitation</label><select className="form-control" value={appsFormData.operating_system_id} onChange={e => setAppsFormData({ ...appsFormData, operating_system_id: e.target.value })}><option value="">-- Sélectionner --</option>{operatingSystems.map(os => <option key={os.id} value={os.id}>{os.name}</option>)}</select></div>
                    <div><label className="form-label">Date de démarrage</label><input type="date" className="form-control" value={appsFormData.start_date} onChange={e => setAppsFormData({ ...appsFormData, start_date: e.target.value })} /></div>
                    <div><label className="form-label">Date de mise en production</label><input type="date" className="form-control" value={appsFormData.production_date} onChange={e => setAppsFormData({ ...appsFormData, production_date: e.target.value })} /></div>
                    <div><label className="form-label">Logo <span className="form-required">*</span></label><div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>{appsFormData.logoUrl && !logoFile ? <><img src={appsFormData.logoUrl} alt="" style={{ width: 56, height: 56, borderRadius: 8, objectFit: 'cover' }} /><button type="button" className="btn btn-ghost btn-sm" onClick={async () => { try { await removeAppLogo(appsFormData.id); setAppsFormData(f => ({ ...f, logoUrl: '' })); showToast('Logo supprimé') } catch { showToast('Erreur', 'error') } }}>Supprimer</button></> : null}{logoFile ? <><img src={URL.createObjectURL(logoFile)} alt="" style={{ width: 56, height: 56, borderRadius: 8, objectFit: 'cover' }} /><button type="button" className="btn btn-ghost btn-sm" onClick={() => setLogoFile(null)}>Annuler</button></> : null}<label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>{appsFormData.logoUrl ? 'Changer' : 'Choisir'}<input type="file" accept="image/*" style={{ display: 'none' }} onChange={e => { if (e.target.files[0]) setLogoFile(e.target.files[0]) }} /></label></div>{formErrors.logo && <span className="form-error">{formErrors.logo}</span>}</div>
                    <div><label className="form-label">Technologies Utilisées</label><textarea className="form-control" rows="3" placeholder="Saisissez les technologies une par ligne (ex: Spring Boot&#10;React&#10;PostgreSQL)" value={appsFormData.technologies} onChange={e => setAppsFormData({ ...appsFormData, technologies: e.target.value })}></textarea></div>
                    <div>
  <label className="form-label">Dépendances</label>
  {depEntries.length === 0 && <div style={{ color: 'var(--gray-500)', fontSize: '0.85rem', marginBottom: '8px' }}>Aucune dépendance définie.</div>}
  {depEntries.map((entry, i) => (
    <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', marginBottom: '8px', padding: '8px', border: '1px solid var(--gray-200)', borderRadius: '6px', background: 'var(--gray-50)' }}>
      <div style={{ flex: 2, minWidth: 0 }}>
        <select className="form-control" required style={{ fontSize: '0.82rem' }} value={entry.targetAppId} onChange={e => handleDepChange(i, 'targetAppId', e.target.value)}>
          <option value="">— Sélectionner —</option>
          {allApps.filter(a => a.id !== appsFormData.id).map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <input type="text" className="form-control" required placeholder="Type de relation" style={{ fontSize: '0.82rem' }} value={entry.relationshipType} onChange={e => handleDepChange(i, 'relationshipType', e.target.value)} />
      </div>
      <div style={{ flex: 2, minWidth: 0 }}>
        <textarea className="form-control" rows="1" placeholder="Description (optionnelle)" style={{ fontSize: '0.82rem', resize: 'vertical' }} value={entry.description} onChange={e => handleDepChange(i, 'description', e.target.value)} />
      </div>
      <button type="button" className="btn btn-ghost btn-sm" onClick={() => removeDepEntry(i)} style={{ flexShrink: 0, color: 'var(--red)', padding: '4px 8px' }}>✕</button>
    </div>
  ))}
  <button type="button" className="btn btn-outline btn-sm" onClick={addDepEntry}>
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ marginRight: '4px' }}><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
    Ajouter une dépendance
  </button>
</div>
                    <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => setAppsFormView(false)}>Annuler</button>
                      <button type="submit" className="btn btn-primary" disabled={appsFormLoading} style={{ opacity: appsFormLoading ? 0.7 : 1 }}>{appsFormLoading ? <><span className="btn-spinner"></span>Enregistrement...</> : (appsFormData.id ? 'Enregistrer' : 'Créer')}</button>
                    </div>
                  </form>
                </div>
              ) : appsView === 'list' && (
                <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
                  <div className="section-header">
                    <div>
                      <div className="section-title">Applications</div>
                      <div className="section-subtitle">Liste des applications disponibles sur la plateforme.</div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <button className={`btn btn-sm ${appsShowTableView ? 'btn-ghost' : 'btn-outline'}`} onClick={() => setAppsShowTableView(false)}
                        title="Vue cartes">🟦</button>
                      <button className={`btn btn-sm ${appsShowTableView ? 'btn-outline' : 'btn-ghost'}`} onClick={() => setAppsShowTableView(true)}
                        title="Vue tableau A-Z">📋</button>
                      {canWriteApps && (
                        <button className="btn btn-primary" onClick={() => openAppForm()}>
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '6px' }}><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
                          + Nouvelle Application
                        </button>
                      )}
                      <span className="section-badge badge-green">{filteredApps.length} application{filteredApps.length > 1 ? 's' : ''}</span>
                    </div>
                  </div>
                  <div className="filters-bar">
                    <input type="text" className="form-control" placeholder="Filtrer les applications..." value={appsFilterKeyword} onChange={(e) => setAppsFilterKeyword(e.target.value)} />
                    <select className="form-control" value={appsFilterStatus} onChange={(e) => setAppsFilterStatus(e.target.value)} style={{ flex: '0 1 auto' }}>
                      <option value="">Tous les statuts</option>
                      <option value="active">Actif</option>
                      <option value="inactive">Inactif</option>
                      <option value="maintenance">Maintenance</option>
                    </select>
                    {!isGlobalAdmin && (
                      <select className="form-control" value={appsFilterCategory} onChange={(e) => setAppsFilterCategory(e.target.value)} style={{ flex: '0 1 auto' }}>
                        <option value="">Toutes les catégories</option>
                        {appsCategories.map(c => <option key={c} value={c}>{c}</option>)}
                      </select>
                    )}
                  </div>
                  {(() => {
                    const sorted = [...filteredApps].sort((a, b) => (a.name || '').localeCompare(b.name || ''))
                    if (appsShowTableView) {
                      return (
                        <div className="table-container">
                          <table className="table">
                            <thead>
                              <tr><th>Nom</th><th>Code</th><th>Statut</th><th>Organisation</th><th>Hébergement</th></tr>
                            </thead>
                            <tbody>
                              {!appsLoaded
                                ? <tr><td colSpan="5" style={{ padding: '40px', textAlign: 'center', color: 'var(--gray-500)' }}><span className="page-spinner"></span> Chargement des applications...</td></tr>
                                : sorted.length === 0
                                  ? <tr><td colSpan="5" style={{ padding: '40px', textAlign: 'center', color: 'var(--gray-500)' }}>Aucune application trouvée.</td></tr>
                                  : sorted.map(app => (
                                    <tr key={app.id} onClick={() => showAppDetail(app.id)} style={{ cursor: 'pointer' }}>
                                      <td style={{ fontWeight: 700 }}>{app.name || '—'}</td>
                                      <td>{app.code || '—'}</td>
                                      <td><span className={`tag tag-${(app.status || '').toLowerCase() === 'active' ? 'active' : (app.status || '').toLowerCase() === 'maintenance' ? 'maintenance' : 'inactive'}`}>{statusLabel(app.status)}</span></td>
                                      <td style={{ color: 'var(--gray-600)' }}>{app.organization ? app.organization.name : '—'}</td>
                                      <td style={{ color: 'var(--gray-600)', fontSize: '0.85rem' }}>{app.hosting_environment || '—'}</td>
                                    </tr>
                                  ))
                              }
                            </tbody>
                          </table>
                        </div>
                      )
                    }
                    return (
                      <div className="cards-grid">
                        {!appsLoaded && <div className="empty-state"><div className="empty-state-icon"><span className="page-spinner" style={{marginRight: 0, width: '40px', height: '40px'}}></span></div><div className="empty-state-text">Chargement des applications...</div></div>}
                        {sorted.map(app => {
                          const orgName2 = app.organization ? app.organization.name : '—'
                          const depsCount = allDeps.filter(d => d.sourceApplicationId === app.id || d.targetApplicationId === app.id).length
                          return (
                            <div key={app.id} onClick={() => showAppDetail(app.id)} className="card card-hover" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '12px', position: 'relative' }}>
                              <div style={{ position: 'absolute', top: '20px', right: '20px' }}>
                                <span className={`tag tag-${(app.status || '').toLowerCase() === 'active' ? 'active' : (app.status || '').toLowerCase() === 'maintenance' ? 'maintenance' : 'inactive'}`}>{statusLabel(app.status)}</span>
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginTop: '8px' }}>
                                <AppLogo src={app.logoUrl} alt={app.name} size={64} />
                                <div style={{ fontWeight: 800, color: 'var(--gray-900)', fontSize: '1.2rem', lineHeight: 1.2, wordBreak: 'break-word' }}>{app.name || '—'}</div>
                              </div>
                              <div style={{ color: 'var(--gray-600)', fontSize: '0.95rem', lineHeight: 1.5, flex: 1, marginTop: '4px' }}>{app.description ? (app.description.length > 80 ? app.description.substring(0, 80) + '…' : app.description) : '—'}</div>
                              <div style={{ fontSize: '0.9rem', color: 'var(--gray-500)' }}>Démarrage : {app.start_date || '—'}</div>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '12px', borderTop: '1px solid #f1f5f9', paddingTop: '14px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: '#eff6ff', padding: '6px 12px', borderRadius: '8px', border: '1px solid #bfdbfe' }}>
                                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M3 21h18"/><path d="M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16"/><path d="M9 21v-4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v4"/></svg>
                                  <span style={{ fontSize: '0.9rem', color: '#1e3a8a', fontWeight: 800 }}>{orgName2}</span>
                                </div>
                                <span style={{ fontSize: '0.85rem', color: '#334155', background: '#f8fafc', padding: '6px 12px', borderRadius: '8px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px', border: '1px solid #e2e8f0', boxShadow: '0 1px 2px rgba(0,0,0,0.02)' }}>
                                  {depsCount} Dépendance{depsCount !== 1 ? 's' : ''} 
                                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#8b5cf6" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>
                                </span>
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    )
                  })()}
                </div>
              )}

              {appsView === 'detail' && selectedApp && (
                <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px', flexShrink: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                      <button className="btn-back" onClick={() => setAppsView('list')} style={{ background: '#fff', border: '1px solid var(--gray-200)', borderRadius: '24px', padding: '6px 16px', display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600, color: 'var(--gray-700)' }}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="19" y1="12" x2="5" y2="12" /><polyline points="12 19 5 12 12 5" /></svg>
                        Retour
                      </button>
                      <div style={{ background: '#e8f5e9', padding: '12px', borderRadius: '12px', color: '#2e7d32', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <AppLogo src={selectedApp.logoUrl} alt={selectedApp.name} size={32} />
                      </div>
                      <div>
                        <div style={{ fontSize: '1.4rem', fontWeight: 700, color: 'var(--gray-900)' }}>{selectedApp.name || 'Application'}</div>
                        <div style={{ fontSize: '0.9rem', color: 'var(--gray-500)' }}>Détails de l'application</div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <button onClick={() => {
                        const element = document.getElementById('app-detail-export');
                        if (!element) return;
                        html2pdf().set({
                          margin: 10,
                          filename: `${selectedApp.name || 'Application'}.pdf`,
                          image: { type: 'jpeg', quality: 0.98 },
                          html2canvas: { scale: 2, useCORS: true },
                          jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
                        }).from(element).save();
                      }} className="btn btn-outline btn-sm" style={{ display: 'flex', alignItems: 'center', gap: '6px', background: '#fff', border: '1px solid var(--gray-200)', color: 'var(--gray-700)', padding: '6px 16px', borderRadius: '24px', fontWeight: 600 }}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                        Exporter
                      </button>
                      <span className={`tag tag-${(selectedApp.status || '').toLowerCase() === 'active' ? 'active' : (selectedApp.status || '').toLowerCase() === 'maintenance' ? 'maintenance' : 'inactive'}`} style={{ fontSize: '0.85rem', padding: '6px 16px', borderRadius: '24px' }}>{selectedApp.status || 'INCONNU'}</span>
                    </div>
                  </div>
                  <div id="app-detail-export" style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '20px', paddingBottom: '20px' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                      <div style={{ background: '#fff', borderRadius: '12px', padding: '24px', boxShadow: '0 2px 8px rgba(0,0,0,0.03)', border: '1px solid var(--gray-100)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px', fontWeight: 600, color: 'var(--gray-900)' }}>
                          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#2e7d32" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>
                          Description
                        </div>
                        <p style={{ color: 'var(--gray-600)', fontSize: '0.95rem', lineHeight: 1.6, margin: 0 }}>{selectedApp.description || 'Aucune description disponible.'}</p>
                      </div>
                      <div style={{ background: '#fff', borderRadius: '12px', padding: '24px', boxShadow: '0 2px 8px rgba(0,0,0,0.03)', border: '1px solid var(--gray-100)', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                        <div style={{ display: 'grid', gridTemplateColumns: '180px 1fr', alignItems: 'center' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', color: 'var(--gray-600)', fontSize: '0.9rem' }}>
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg>
                            Code & Version
                          </div>
                          <div style={{ fontWeight: 600, color: 'var(--gray-900)' }}>{(selectedApp.code || '—') + ' (v' + (selectedApp.version || '1.0') + ')'}</div>
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: '180px 1fr', alignItems: 'center' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', color: 'var(--gray-600)', fontSize: '0.9rem' }}>
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#2e7d32" strokeWidth="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
                            Organisation
                          </div>
                          <div style={{ fontWeight: 600, color: 'var(--gray-900)' }}>{selectedApp.organization ? selectedApp.organization.name : '—'}</div>
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: '180px 1fr', alignItems: 'center' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', color: 'var(--gray-600)', fontSize: '0.9rem' }}>
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#2e7d32" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
                            Criticité
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600, color: 'var(--gray-900)' }}>
                            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: selectedApp.criticality === 'CRITICAL' ? 'var(--red)' : (selectedApp.criticality === 'HAUTE' ? '#ff9800' : '#ffb300') }}></span>
                            {selectedApp.criticality || '—'}
                          </div>
                        </div>
                      </div>
                    </div>
                    <div style={{ background: '#fff', borderRadius: '12px', padding: '24px', boxShadow: '0 2px 8px rgba(0,0,0,0.03)', border: '1px solid var(--gray-100)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '24px', fontWeight: 600, color: 'var(--gray-900)' }}>
                        <div style={{ background: '#e3f2fd', padding: '6px', borderRadius: '8px', color: '#1976d2', display: 'flex' }}>
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>
                        </div>
                        Environnement & Technologies
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', marginBottom: '24px' }}>
                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#1976d2" strokeWidth="2" style={{ marginTop: '2px' }}><rect x="2" y="2" width="20" height="8" rx="2" ry="2"/><rect x="2" y="14" width="20" height="8" rx="2" ry="2"/><line x1="6" y1="6" x2="6.01" y2="6"/><line x1="6" y1="18" x2="6.01" y2="18"/></svg>
                          <div>
                            <div style={{ fontSize: '0.85rem', color: 'var(--gray-500)', marginBottom: '4px' }}>Hébergement</div>
                            <div style={{ fontWeight: 600, color: 'var(--gray-900)' }}>{selectedApp.hosting_environment || '—'}</div>
                          </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#7e57c2" strokeWidth="2" style={{ marginTop: '2px' }}><rect x="2" y="3" width="20" height="14" rx="2" ry="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>
                          <div>
                            <div style={{ fontSize: '0.85rem', color: 'var(--gray-500)', marginBottom: '4px' }}>Système d'exploitation</div>
                            <div style={{ fontWeight: 600, color: 'var(--gray-900)' }}>{selectedApp.operating_system ? selectedApp.operating_system.name || selectedApp.operating_system : '—'}</div>
                          </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#1976d2" strokeWidth="2" style={{ marginTop: '2px' }}><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                          <div>
                            <div style={{ fontSize: '0.85rem', color: 'var(--gray-500)', marginBottom: '4px' }}>Date de démarrage</div>
                            <div style={{ fontWeight: 600, color: 'var(--gray-900)' }}>{selectedApp.start_date || '—'}</div>
                          </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#7e57c2" strokeWidth="2" style={{ marginTop: '2px' }}><path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"/><path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/></svg>
                          <div>
                            <div style={{ fontSize: '0.85rem', color: 'var(--gray-500)', marginBottom: '4px' }}>Mise en production</div>
                            <div style={{ fontWeight: 600, color: 'var(--gray-900)' }}>{selectedApp.production_date || '—'}</div>
                          </div>
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: '12px' }}>
                        <button className="btn" style={{ background: '#e8f5e9', color: '#2e7d32', border: 'none', fontWeight: 600, padding: '8px 24px', borderRadius: '8px' }}>Détails</button>
                        {canWriteApps && (
                          <>
                            <button className="btn" style={{ background: '#fff3e0', color: '#ef6c00', border: 'none', fontWeight: 600, padding: '8px 24px', borderRadius: '8px' }} onClick={() => { setAppsView('list'); openAppForm(selectedApp) }}>Modifier</button>
                            <button className="btn" style={{ background: '#ffebee', color: '#c62828', border: 'none', fontWeight: 600, padding: '8px 24px', borderRadius: '8px' }} onClick={() => deleteUserApp(selectedApp)}>Supprimer</button>
                          </>
                        )}
                      </div>
                    </div>
                    <div style={{ background: '#fff', borderRadius: '12px', padding: '24px', boxShadow: '0 2px 8px rgba(0,0,0,0.03)', border: '1px solid var(--gray-100)', flex: 1, display: 'flex', flexDirection: 'column' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontWeight: 600, color: 'var(--gray-900)' }}>
                          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#2e7d32" strokeWidth="2"><line x1="12" y1="2" x2="12" y2="22"/><line x1="22" y1="12" x2="2" y2="12"/><line x1="19" y1="5" x2="5" y2="19"/><line x1="5" y1="5" x2="19" y2="19"/></svg>
                          Dépendances
                        </div>
                        <div style={{ display: 'flex', gap: '8px' }}>
                          <button onClick={() => setDepsViewMode('graph')} style={{ display: 'flex', alignItems: 'center', gap: '6px', background: depsViewMode === 'graph' ? '#e8f5e9' : '#fff', color: depsViewMode === 'graph' ? '#2e7d32' : 'var(--gray-700)', border: depsViewMode === 'graph' ? '1px solid #c8e6c9' : '1px solid var(--gray-200)', borderRadius: '4px', padding: '6px 12px', fontSize: '0.85rem', fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s' }}>
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>
                            Vue graphique
                          </button>
                        </div>
                      </div>
                      <div style={{ flex: 1, position: 'relative', minHeight: '400px', display: 'flex', flexDirection: 'column' }}>
                        {depsViewMode === 'graph' ? (
                          <DependencyGraph currentApp={selectedApp} apps={allApps} dependencies={allDeps} />
                        ) : (
                          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '16px', overflowY: 'auto', padding: '8px' }}>
                            {allDeps.filter(d => d.sourceApplicationId === selectedApp.id || d.targetApplicationId === selectedApp.id).length === 0 ? (
                              <div style={{ color: 'var(--gray-500)', fontSize: '0.95rem', padding: '20px', textAlign: 'center' }}>Aucune dépendance enregistrée.</div>
                            ) : (
                              allDeps.filter(d => d.sourceApplicationId === selectedApp.id || d.targetApplicationId === selectedApp.id).map(dep => {
                                const isSource = dep.sourceApplicationId === selectedApp.id;
                                const otherAppId = isSource ? dep.targetApplicationId : dep.sourceApplicationId;
                                const otherApp = allApps.find(a => a.id === otherAppId);
                                if (!otherApp) return null;
                                
                                return (
                                  <div key={dep.id} style={{ display: 'flex', alignItems: 'center', background: '#f8fafc', border: '1px solid var(--gray-200)', borderRadius: '12px', padding: '16px 24px', gap: '20px', justifyContent: 'space-between' }}>
                                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', flex: 1 }}>
                                      <AppLogo src={selectedApp.logoUrl} alt={selectedApp.name} size={48} />
                                      <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--gray-700)', textAlign: 'center' }}>{selectedApp.name}</span>
                                    </div>
                                    
                                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flex: 2, position: 'relative' }}>
                                      <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#1976d2', background: '#e3f2fd', padding: '4px 12px', borderRadius: '16px', zIndex: 1 }}>
                                        {dep.type || 'Dépendance'}
                                      </div>
                                      <div style={{ width: '100%', height: '2px', background: 'var(--gray-300)', position: 'absolute', top: '50%', zIndex: 0 }}></div>
                                      <div style={{ position: 'absolute', right: isSource ? 0 : 'auto', left: isSource ? 'auto' : 0, top: '50%', transform: 'translateY(-50%)' }}>
                                        <svg width="24" height="24" viewBox="0 0 24 24" fill="var(--gray-300)" stroke="none" transform={isSource ? '' : 'rotate(180)'}>
                                          <path d="M9 18l6-6-6-6z" />
                                        </svg>
                                      </div>
                                      {dep.description && (
                                        <div style={{ fontSize: '0.8rem', color: 'var(--gray-500)', marginTop: '8px', textAlign: 'center', background: '#fff', padding: '2px 8px', borderRadius: '4px', zIndex: 1 }}>
                                          {dep.description}
                                        </div>
                                      )}
                                    </div>
                        
                                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', flex: 1 }}>
                                      <AppLogo src={otherApp.logoUrl} alt={otherApp.name} size={48} />
                                      <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--gray-700)', textAlign: 'center' }}>{otherApp.name}</span>
                                    </div>
                                  </div>
                                );
                              })
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </section>

            {/* ═══════════════════════════════════════
                UTILISATEURS (global list)
            ═══════════════════════════════════════ */}
            <section className={`page-section${currentSection === 'users' ? ' active' : ''}`}>
              <div className="section-header">
                <div>
                  <div className="section-title">Gérer les Utilisateurs</div>
                  <div className="section-subtitle">Liste {isOrgAdmin ? 'des utilisateurs de votre organisation.' : 'complète des utilisateurs enregistrés sur la plateforme.'}</div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  {isOrgAdmin && (
                    <button className="btn btn-primary" onClick={() => { setOrgUserFormData({ fullName: '', email: '', password: '', permission: 'VIEW_ONLY' }); setOrgUserModalOpen(true) }}>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '6px' }}><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
                      + Nouvel Utilisateur
                    </button>
                  )}
                  <span className="section-badge badge-blue">{filteredUsers.length} utilisateur{filteredUsers.length > 1 ? 's' : ''}</span>
                </div>
              </div>
              <div className="filters-bar">
                <input type="text" className="form-control" placeholder="Rechercher un utilisateur..." value={usersFilterKeyword} onChange={(e) => setUsersFilterKeyword(e.target.value)} />
                <select className="form-control" value={usersFilterRole} onChange={(e) => setUsersFilterRole(e.target.value)} style={{ flex: '0 1 auto' }}>
                  <option value="">Tous les rôles</option>
                  {!isOrgAdmin && <option value="GLOBAL_ADMIN">Global Admin</option>}
                  <option value="ORGANIZATION_ADMIN">Org Admin</option>
                  <option value="USER">Utilisateur</option>
                </select>
              </div>
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>ID</th><th>Nom complet</th><th>Email</th><th>Rôle</th>
                      {!isOrgAdmin && <th>Organisation</th>}
                      <th>Statut</th>
                      <th style={{ textAlign: 'center' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {!usersLoaded
                      ? <tr><td colSpan={isOrgAdmin ? "6" : "7"} style={{ padding: '40px', textAlign: 'center', color: 'var(--gray-500)' }}><span className="page-spinner"></span> Chargement des utilisateurs...</td></tr>
                      : filteredUsers.length === 0
                        ? <tr><td colSpan={isOrgAdmin ? "6" : "7"} style={{ padding: '40px', textAlign: 'center', color: 'var(--gray-500)' }}>Aucun utilisateur trouvé.</td></tr>
                        : filteredUsers.map(u => {
                          const uOrgName = u.organization ? u.organization.name : (u.organizationName || '—')
                          const uInitials = (() => { const p = (u.fullName || u.full_name || '').trim().split(/\s+/); return p.length >= 2 ? (p[0][0] + p[1][0]).toUpperCase() : p[0]?.substring(0, 2).toUpperCase() || '?' })()
                          const isActive = u.active !== false
                          return (
                            <tr key={u.id}>
                              <td style={{ color: 'var(--gray-500)', fontWeight: 600 }}>#{u.id || '-'}</td>
                              <td>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                  <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: isActive ? 'var(--green)' : 'var(--gray-400)', color: 'var(--white)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', fontWeight: 700, flexShrink: 0 }}>{uInitials}</div>
                                  <span style={{ fontWeight: 700, color: 'var(--gray-900)' }}>{u.fullName || u.full_name || '-'}</span>
                                </div>
                              </td>
                              <td style={{ color: 'var(--gray-600)' }}>{u.email || '-'}</td>
                              <td><span className={`tag ${(u.role || '').toUpperCase() === 'GLOBAL_ADMIN' ? 'tag-admin' : (u.role || '').toUpperCase() === 'ORGANIZATION_ADMIN' ? 'tag-active' : 'tag-user'}`}>{u.role || '-'}</span></td>
                              {!isOrgAdmin && <td style={{ color: 'var(--gray-600)', fontWeight: 500 }}>{uOrgName}</td>}
                              <td><span className={`tag ${isActive ? 'tag-active' : 'tag-inactive'}`}>{isActive ? 'Actif' : 'Bloqué'}</span></td>
                              <td style={{ textAlign: 'center' }}>
                                {isOrgAdmin ? (
                                  <div style={{ display: 'flex', gap: '4px', justifyContent: 'center' }}>
                                    <button onClick={() => openEditUser(u)} className="btn btn-ghost btn-sm" style={{ fontSize: '0.72rem' }}>Modifier</button>
                                    <button
                                      className="btn btn-sm"
                                      disabled={togglingUserId === u.id}
                                      style={{ background: isActive ? 'var(--red-light)' : '#e8f5e9', color: isActive ? 'var(--red)' : 'var(--green)', border: '1px solid ' + (isActive ? 'var(--red)' : 'var(--green)'), padding: '4px 8px', fontSize: '0.72rem', fontWeight: 700, cursor: togglingUserId === u.id ? 'not-allowed' : 'pointer', opacity: togglingUserId === u.id ? 0.6 : 1 }}
                                      onClick={() => toggleBlockOrgUser(u)}
                                    >{togglingUserId === u.id ? <><span className="btn-spinner"></span>...</> : (isActive ? 'Bloquer' : 'Débloquer')}</button>
                                    <button
                                      className="btn btn-sm"
                                      disabled={togglingUserId === u.id}
                                      style={{ background: 'transparent', color: 'var(--red)', border: 'none', padding: '4px', borderRadius: 'var(--radius-sm)', cursor: togglingUserId === u.id ? 'not-allowed' : 'pointer', opacity: togglingUserId === u.id ? 0.6 : 1, display: 'flex', alignItems: 'center' }}
                                      onClick={() => deleteOrgUser(u)}
                                      title="Supprimer l'utilisateur"
                                    >
                                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>
                                    </button>
                                  </div>
                                ) : (
                                  <button onClick={() => alert(`Nom: ${u.fullName || u.full_name || '-'}\nEmail: ${u.email || '-'}\nRôle: ${u.role || '-'}\nOrg: ${uOrgName}\nPermission: ${u.permission || '—'}`)} className="btn btn-ghost btn-sm">Voir</button>
                                )}
                              </td>
                            </tr>
                          )
                        })
                    }
                  </tbody>
                </table>
              </div>
            </section>

            {/* ═══════════════════════════════════════
                ORGANISATIONS
            ═══════════════════════════════════════ */}
            <section className={`page-section${currentSection === 'organizations' ? ' active' : ''}`}>
              {isGlobalAdmin ? (
                /* ── GLOBAL_ADMIN: Organization Management ── */
                orgMgmtView === 'list' ? (
                  <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
                    <div className="section-header">
                      <div>
                        <div className="section-title">Gérer les Organisations</div>
                        <div className="section-subtitle">Liste complète des organisations enregistrées sur la plateforme.</div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <button onClick={() => openOrgMgmtForm()} className="btn btn-primary">+ Nouvelle Organisation</button>
                        <span className="section-badge badge-gold">{allOrgsAdmin.length} organisation{allOrgsAdmin.length > 1 ? 's' : ''}</span>
                      </div>
                    </div>
                    <div className="filters-bar">
                      <input type="text" className="form-control" placeholder="Rechercher une organisation..." value={orgMgmtFilter} onChange={(e) => setOrgMgmtFilter(e.target.value)} />
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '24px', flex: 1, overflowY: 'auto', paddingBottom: '20px' }}>
                      {!orgMgmtLoaded && <div className="empty-state" style={{ width: '100%' }}><div className="empty-state-icon"><span className="page-spinner" style={{marginRight: 0, width: '40px', height: '40px'}}></span></div><div className="empty-state-text">Chargement des organisations...</div></div>}
                      {(allOrgsAdmin.filter(o => !orgMgmtFilter || o.name.toLowerCase().includes(orgMgmtFilter.toLowerCase()) || (o.description || '').toLowerCase().includes(orgMgmtFilter.toLowerCase()))).length === 0 && allOrgsAdmin.length > 0 && <div className="empty-state" style={{ width: '100%' }}><div className="empty-state-icon">🔍</div><div className="empty-state-text">Aucune organisation trouvée.</div></div>}
                      {allOrgsAdmin.filter(o => !orgMgmtFilter || o.name.toLowerCase().includes(orgMgmtFilter.toLowerCase()) || (o.description || '').toLowerCase().includes(orgMgmtFilter.toLowerCase())).map(org => {
                        const appCount = (org.apps || []).length
                        return (
                          <div key={org.id} onClick={() => showOrgMgmtDetail(org.id)} className="card card-hover" style={{ flex: '1 1 310px', maxWidth: '400px', background: 'white', borderRadius: '18px', padding: '20px', boxShadow: '0 8px 22px rgba(0, 0, 0, 0.08)', display: 'flex', flexDirection: 'column', cursor: 'pointer' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                              <div style={{ color: '#8b7644' }}>
                                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
                              </div>
                              <div style={{ background: '#f7efdb', color: '#6d5c2e', padding: '6px 12px', borderRadius: '20px', fontSize: '13px', fontWeight: 600 }}>
                                {appCount} app{appCount !== 1 ? 's' : ''}
                              </div>
                            </div>

                            <div style={{ marginTop: '16px', flex: 1 }}>
                              <h2 style={{ fontSize: '24px', fontWeight: 800, color: '#111', wordBreak: 'break-word', margin: 0, lineHeight: 1.2 }}>{org.name}</h2>
                              <p style={{ marginTop: '8px', fontSize: '15px', color: '#666', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden', wordBreak: 'break-word', margin: 0, lineHeight: 1.5 }}>
                                {org.description || 'Aucune description'}
                              </p>
                            </div>

                            <hr style={{ margin: '20px 0 16px 0', border: 'none', borderTop: '1px solid #e5e7eb' }} />

                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                              <button onClick={(e) => { e.stopPropagation(); showOrgMgmtDetail(org.id) }} style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 14px', fontSize: '14px', color: 'white', borderRadius: '30px', background: 'linear-gradient(90deg, #1c57b6, #2b8bf5)', fontWeight: 600, border: 'none', cursor: 'pointer', transition: 'all 0.2s', boxShadow: '0 4px 10px rgba(28, 87, 182, 0.3)' }}>
                                Voir <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
                              </button>

                              <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                                <button onClick={(e) => { e.stopPropagation(); openOrgMgmtForm(org) }} style={{ padding: '6px 12px', fontSize: '13px', background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '25px', color: '#475569', fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s' }}>
                                  Modifier
                                </button>
                                <button onClick={(e) => { e.stopPropagation(); deleteOrgMgmt(org) }} style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '13px', color: '#be123c', background: 'transparent', fontWeight: 600, border: 'none', cursor: 'pointer', transition: 'all 0.2s' }}>
                                  Supprimer <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>
                                </button>
                              </div>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                ) : orgMgmtView === 'detail' && orgMgmtSelectedOrg ? (
                  <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '20px', flexShrink: 0 }}>
                      <button className="btn-back" onClick={() => setOrgMgmtView('list')}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="19" y1="12" x2="5" y2="12" /><polyline points="12 19 5 12 12 5" /></svg>
                        Retour
                      </button>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: '1.6rem', fontWeight: 700, color: 'var(--gray-900)' }}>{orgMgmtSelectedOrg.name}</div>
                        <div style={{ fontSize: '0.9rem', color: 'var(--gray-600)', marginTop: '4px' }}>{(orgMgmtSelectedOrg.apps || []).length} application{(orgMgmtSelectedOrg.apps || []).length > 1 ? 's' : ''} enregistrée{(orgMgmtSelectedOrg.apps || []).length > 1 ? 's' : ''}</div>
                      </div>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button className="btn btn-outline btn-sm" onClick={() => openOrgMgmtForm(orgMgmtSelectedOrg)}>Modifier</button>
                        <button className="btn btn-sm" style={{ background: 'var(--red)', color: 'var(--white)', border: 'none' }} onClick={() => deleteOrgMgmt(orgMgmtSelectedOrg)}>Supprimer</button>
                      </div>
                    </div>
                    <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '18px' }}>
                      <div className="detail-section">
                        <div className="detail-section-title">Description</div>
                        <p style={{ color: 'var(--gray-700)', fontSize: '0.95rem', lineHeight: 1.7 }}>{orgMgmtSelectedOrg.description}</p>
                      </div>
                      <div className="detail-section">
                        <div className="detail-section-title">Applications de l'organisation</div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: '16px' }}>
                          {(orgMgmtSelectedOrg.apps || []).length === 0
                            ? <span style={{ color: 'var(--gray-500)', fontSize: '0.9rem' }}>Aucune application enregistrée.</span>
                            : orgMgmtSelectedOrg.apps.map(app => (
                              <div key={app.id} onClick={() => { showAdminAppDetail(app.id); setCurrentSection('manage-applications') }} className="card card-hover" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '12px', position: 'relative', cursor: 'pointer' }}>
                                <div style={{ position: 'absolute', top: '20px', right: '20px' }}>
                                  <span className={`tag tag-${(app.status || '').toLowerCase() === 'active' ? 'active' : (app.status || '').toLowerCase() === 'maintenance' ? 'maintenance' : 'inactive'}`}>{statusLabel(app.status)}</span>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginTop: '8px' }}>
                                  {app.logoUrl
                                    ? <img src={app.logoUrl} alt="" style={{ width: 64, height: 64, borderRadius: 12, objectFit: 'cover', flexShrink: 0 }} />
                                    : <div style={{ width: 64, height: 64, borderRadius: 12, background: 'var(--green-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--green)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="3" width="20" height="14" rx="2" ry="2" /><line x1="8" y1="21" x2="16" y2="21" /><line x1="12" y1="17" x2="12" y2="21" /></svg>
                                      </div>}
                                  <div style={{ fontWeight: 800, color: 'var(--gray-900)', fontSize: '1.2rem', lineHeight: 1.2, wordBreak: 'break-word' }}>{app.name || '—'}</div>
                                </div>
                                <div style={{ color: 'var(--gray-600)', fontSize: '0.95rem', lineHeight: 1.5, flex: 1, marginTop: '4px' }}>{app.description ? (app.description.length > 80 ? app.description.substring(0, 80) + '…' : app.description) : '—'}</div>
                                <div style={{ fontSize: '0.9rem', color: 'var(--gray-500)' }}>Démarrage : {app.start_date || '—'}</div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '12px', borderTop: '1px solid #f1f5f9', paddingTop: '14px', flexWrap: 'wrap', gap: '10px' }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: '#eff6ff', padding: '6px 12px', borderRadius: '8px', border: '1px solid #bfdbfe' }}>
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M3 21h18"/><path d="M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16"/><path d="M9 21v-4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v4"/></svg>
                                    <span style={{ fontSize: '0.9rem', color: '#1e3a8a', fontWeight: 800 }}>{orgMgmtSelectedOrg.name}</span>
                                  </div>
                                  <span style={{ fontSize: '0.85rem', color: '#334155', background: '#f8fafc', padding: '6px 12px', borderRadius: '8px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px', border: '1px solid #e2e8f0', boxShadow: '0 1px 2px rgba(0,0,0,0.02)' }}>
                                    {(() => {
                                      const depsCount = allDeps.filter(d => d.sourceApplicationId === app.id || d.targetApplicationId === app.id).length;
                                      return `${depsCount} Dépendance${depsCount !== 1 ? 's' : ''}`;
                                    })()} 
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#8b5cf6" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>
                                  </span>
                                </div>
                              </div>
                            ))
                          }
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, width: '100%' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '20px', flexShrink: 0 }}>
                      <button className="btn-back" onClick={() => setOrgMgmtView('list')}>Annuler</button>
                      <div className="section-title" style={{ margin: 0, fontSize: '1.4rem' }}>{orgMgmtFormTitle}</div>
                    </div>
                    <div className="card" style={{ flex: 1, overflowY: 'auto', padding: '28px' }}>
                      <form onSubmit={saveOrgMgmt} style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '600px' }}>
                        <div>
                          <label className="form-label">Nom de l'organisation <span className="form-required">*</span></label>
                          <input type="text" className="form-control" required value={orgMgmtFormData.name} onChange={(e) => setOrgMgmtFormData({ ...orgMgmtFormData, name: e.target.value })} placeholder="Ex: AN-ETAT" />
                        </div>
                        <div>
                          <label className="form-label">Description</label>
                          <textarea className="form-control" rows="5" value={orgMgmtFormData.description} onChange={(e) => setOrgMgmtFormData({ ...orgMgmtFormData, description: e.target.value })} placeholder="Décrivez brièvement le rôle ou l'entité de cette organisation..."></textarea>
                        </div>
                        <div style={{ display: 'flex', gap: '12px', marginTop: '8px' }}>
                          <button type="submit" className="btn btn-primary" disabled={orgMgmtFormLoading}>{orgMgmtFormLoading ? <><span className="btn-spinner"></span>Enregistrement...</> : 'Enregistrer'}</button>
                          <button type="button" className="btn btn-ghost" onClick={() => setOrgMgmtView('list')}>Annuler</button>
                        </div>
                      </form>
                    </div>
                  </div>
                )
              ) : (
                /* ── ORG_ADMIN / USER: My Organisation apps ── */
                orgView === 'list' ? (
                  <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, width: '100%' }}>
                    <div className="section-header">
                      <div>
                        <div className="section-title">Applications</div>
                        <div className="section-subtitle">Gérez les applications de votre organisation.</div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <button className={`btn btn-sm ${orgShowTableView ? 'btn-ghost' : 'btn-outline'}`} onClick={() => setOrgShowTableView(false)}
                          title="Vue cartes">🟦</button>
                        <button className={`btn btn-sm ${orgShowTableView ? 'btn-outline' : 'btn-ghost'}`} onClick={() => setOrgShowTableView(true)}
                          title="Vue tableau A-Z">📋</button>
                        {isOrgAdmin && <button onClick={() => showOrgAppForm(null)} className="btn btn-primary">+ Nouvelle Application</button>}
                      </div>
                    </div>
                    <div className="filters-bar">
                      <input type="text" className="form-control" placeholder="Filtrer par nom..." value={orgAppsFilterKeyword} onChange={(e) => setOrgAppsFilterKeyword(e.target.value)} />
                      <select className="form-control" value={orgAppsFilterStatus} onChange={(e) => setOrgAppsFilterStatus(e.target.value)} style={{ flex: '0 1 auto' }}>
                        <option value="">Tous les statuts</option>
                        <option value="ACTIVE">Actif</option>
                        <option value="INACTIVE">Inactif</option>
                        <option value="MAINTENANCE">Maintenance</option>
                      </select>
                    </div>
                    {(() => {
                      const filtered = orgApps.filter(a => {
                        const matchK = !orgAppsFilterKeyword || (a.name || '').toLowerCase().includes(orgAppsFilterKeyword.toLowerCase())
                        const matchS = !orgAppsFilterStatus || (a.status || '').toLowerCase() === orgAppsFilterStatus.toLowerCase()
                        return matchK && matchS
                      })
                      const sorted = [...filtered].sort((a, b) => (a.name || '').localeCompare(b.name || ''))
                      if (orgShowTableView) {
                        return (
                          <div style={{ flex: 1, overflowY: 'auto' }}>
                            <table className="table" style={{ width: '100%' }}>
                              <thead>
                                <tr><th>Nom</th><th>Code</th><th>Statut</th><th>Organisation</th><th style={{ width: 90 }}></th></tr>
                              </thead>
                              <tbody>
                                {sorted.length === 0 && <tr><td colSpan="5" style={{ textAlign: 'center', padding: '32px', color: 'var(--gray-500)' }}>Aucune application trouvée.</td></tr>}
                                {sorted.map(app => (
                                  <tr key={app.id} onClick={() => showOrgAppDetail(app.id)} style={{ cursor: 'pointer' }}>
                                    <td style={{ fontWeight: 700 }}>{app.name || '—'}</td>
                                    <td>{app.code || '—'}</td>
                                    <td><span className={`tag tag-${(app.status || '').toLowerCase() === 'active' ? 'active' : (app.status || '').toLowerCase() === 'maintenance' ? 'maintenance' : 'inactive'}`}>{statusLabel(app.status)}</span></td>
                                    <td>{app.organization ? app.organization.name : '—'}</td>
                                    <td><button onClick={(e) => { e.stopPropagation(); showOrgAppForm(app.id) }} className="btn btn-ghost btn-sm">Éditer</button></td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )
                      }
                      return (
                        <div className="cards-grid">
                          {sorted.length === 0 && <div className="empty-state"><div className="empty-state-icon">🔍</div><div className="empty-state-text">Aucune application trouvée pour votre organisation.</div></div>}
                          {sorted.map(app => {
                            const oOrgName = app.organization ? app.organization.name : '—'
                            const depsCount = allDeps.filter(d => d.sourceApplicationId === app.id || d.targetApplicationId === app.id).length
                            return (
                              <div key={app.id} onClick={() => showOrgAppDetail(app.id)} className="card card-hover" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '12px', position: 'relative' }}>
                                <div style={{ position: 'absolute', top: '20px', right: '20px' }}>
                                  <span className={`tag tag-${(app.status || '').toLowerCase() === 'active' ? 'active' : (app.status || '').toLowerCase() === 'maintenance' ? 'maintenance' : 'inactive'}`}>{statusLabel(app.status)}</span>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginTop: '8px' }}>
                                  <AppLogo src={app.logoUrl} alt={app.name} size={64} />
                                  <div style={{ fontWeight: 800, color: 'var(--gray-900)', fontSize: '1.2rem', lineHeight: 1.2, wordBreak: 'break-word' }}>{app.name || '—'}</div>
                                </div>
                                <div style={{ color: 'var(--gray-600)', fontSize: '0.95rem', lineHeight: 1.5, flex: 1, marginTop: '4px' }}>{app.description ? (app.description.length > 80 ? app.description.substring(0, 80) + '…' : app.description) : '—'}</div>
                                <div style={{ fontSize: '0.9rem', color: 'var(--gray-500)' }}>Démarrage : {app.start_date || '—'}</div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '12px', borderTop: '1px solid #f1f5f9', paddingTop: '14px' }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: '#eff6ff', padding: '6px 12px', borderRadius: '8px', border: '1px solid #bfdbfe' }}>
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M3 21h18"/><path d="M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16"/><path d="M9 21v-4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v4"/></svg>
                                    <span style={{ fontSize: '0.9rem', color: '#1e3a8a', fontWeight: 800 }}>{oOrgName}</span>
                                  </div>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                    <span style={{ fontSize: '0.85rem', color: '#334155', background: '#f8fafc', padding: '6px 12px', borderRadius: '8px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px', border: '1px solid #e2e8f0', boxShadow: '0 1px 2px rgba(0,0,0,0.02)' }}>
                                      {depsCount} Dépendance{depsCount !== 1 ? 's' : ''} 
                                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#8b5cf6" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>
                                    </span>
                                    {isOrgAdmin && <button onClick={(e) => { e.stopPropagation(); showOrgAppForm(app.id) }} className="btn btn-ghost btn-sm" style={{ padding: '6px 12px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '6px', fontWeight: 600, color: '#475569' }}>Éditer</button>}
                                  </div>
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      )
                    })()}
                  </div>
                ) : orgView === 'detail' && selectedOrgApp ? (
                  <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '20px', flexShrink: 0 }}>
                      <button className="btn-back" onClick={() => setOrgView('list')}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="19" y1="12" x2="5" y2="12" /><polyline points="12 19 5 12 12 5" /></svg>
                        Retour
                      </button>
                      <AppLogo src={selectedOrgApp.logoUrl} alt={selectedOrgApp.name} size={84} />
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: '1.6rem', fontWeight: 700, color: 'var(--gray-900)' }}>{selectedOrgApp.name || '—'}</div>
                        <div style={{ fontSize: '0.9rem', color: 'var(--gray-600)', marginTop: '4px' }}>{selectedOrgApp.hosting_environment || 'Non défini'}</div>
                      </div>
                      {isOrgAdmin && <button onClick={() => showOrgAppForm(selectedOrgApp.id)} className="btn btn-outline btn-sm" style={{ marginRight: '8px' }}>Éditer</button>}
                      <span className={`tag tag-${(selectedOrgApp.status || '').toLowerCase() === 'active' ? 'active' : (selectedOrgApp.status || '').toLowerCase() === 'maintenance' ? 'maintenance' : 'inactive'}`} style={{ fontSize: '0.85rem', padding: '6px 16px' }}>{selectedOrgApp.status || 'INCONNU'}</span>
                    </div>
                    <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '18px' }}>
                      <div className="detail-grid">
                        <div className="detail-section">
                          <div className="detail-section-title">Description</div>
                          <p style={{ color: 'var(--gray-700)', fontSize: '0.95rem', lineHeight: 1.7 }}>{selectedOrgApp.description || 'Aucune description disponible.'}</p>
                        </div>
                        <div className="detail-section" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                          <div><div className="detail-info-label">Code & Version</div><div className="detail-info-value">{(selectedOrgApp.code || '—') + ' (v' + (selectedOrgApp.version || '1.0') + ')'}</div></div>
                          <div><div className="detail-info-label">Organisation</div><div className="detail-info-value">{selectedOrgApp.organization ? selectedOrgApp.organization.name : '—'}</div></div>
                          <div><div className="detail-info-label">Criticité</div><div className="detail-info-value" style={{ color: selectedOrgApp.criticality === 'CRITICAL' ? 'var(--red)' : (selectedOrgApp.criticality === 'HIGH' ? '#8a6d00' : '#8a6d00') }}>{selectedOrgApp.criticality || '—'}</div></div>
                        </div>
                      </div>
                      <div className="detail-section">
                        <div className="detail-section-title">Environnement & Technologies</div>
                        <div className="detail-info-grid">
                          <div><div className="detail-info-label">Hébergement</div><div className="detail-info-value">{selectedOrgApp.hosting_environment || '—'}</div></div>
                          <div><div className="detail-info-label">Système d'Exploitation</div><div className="detail-info-value">{selectedOrgApp.operating_system || '—'}</div></div>
                          <div><div className="detail-info-label">Date de Démarrage</div><div className="detail-info-value">{selectedOrgApp.start_date || '—'}</div></div>
                          <div><div className="detail-info-label">Mise en Production</div><div className="detail-info-value">{selectedOrgApp.production_date || '—'}</div></div>
                        </div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', paddingTop: '16px', borderTop: '1px solid var(--gray-100)', marginTop: '12px' }}>
                          {selectedOrgApp.technologies && selectedOrgApp.technologies.length > 0
                            ? selectedOrgApp.technologies.map(t => <span key={t.name} className="tech-tag">{t.name} (v{t.version})</span>)
                            : <span style={{ color: 'var(--gray-500)', fontSize: '0.9rem' }}>Aucune technologie enregistrée.</span>}
                        </div>
                      </div>
                      <div className="detail-section">
                        <div className="detail-section-title">Dépendances</div>
                        <DependencyGraph currentApp={selectedOrgApp} apps={orgApps} dependencies={allDeps} />
                      </div>
                    </div>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, width: '100%' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '20px', flexShrink: 0 }}>
                      <button className="btn-back" onClick={() => setOrgView('list')}>Annuler</button>
                      <div className="section-title" style={{ margin: 0, fontSize: '1.4rem' }}>{orgFormTitle}</div>
                    </div>
                    <div className="card" style={{ flex: 1, overflowY: 'auto', padding: '24px' }}>
                      <form id="org-app-form" onSubmit={saveOrgApp} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                        <div style={{ gridColumn: '1 / -1' }}>
                          <label className="form-label">Nom de l'application <span className="form-required">*</span></label>
                          <input type="text" className="form-control" required value={orgFormData.name} onChange={(e) => setOrgFormData({ ...orgFormData, name: e.target.value })} />{formErrors.name && <span className="form-error">{formErrors.name}</span>}
                        </div>
                        <div style={{ gridColumn: '1 / -1' }}>
                          <label className="form-label">Description *</label>
                          <textarea className="form-control" required value={orgFormData.description} onChange={(e) => setOrgFormData({ ...orgFormData, description: e.target.value })}></textarea>
                        </div>
                        <div>
                          <label className="form-label">Code interne <span className="form-required">*</span></label>
                          <input type="text" className="form-control" placeholder="Ex: 352" required maxLength="3" title="Le code doit contenir exactement 3 chiffres." value={orgFormData.code} onChange={(e) => setOrgFormData({ ...orgFormData, code: e.target.value })} />{formErrors.code && <span className="form-error">{formErrors.code}</span>}
                        </div>
                        <div>
                          <label className="form-label">Version</label>
                          <input type="text" className="form-control" placeholder="Ex: 1.0" value={orgFormData.version} onChange={(e) => setOrgFormData({ ...orgFormData, version: e.target.value })} />
                        </div>
                        <div>
                          <label className="form-label">Statut *</label>
                          <select className="form-control" required value={orgFormData.status} onChange={(e) => setOrgFormData({ ...orgFormData, status: e.target.value })}>
                            <option value="ACTIVE">Actif</option>
                            <option value="MAINTENANCE">En maintenance</option>
                            <option value="INACTIVE">Inactif</option>
                          </select>
                        </div>
                        <div>
                          <label className="form-label">Criticité *</label>
                          <select className="form-control" required value={orgFormData.criticality} onChange={(e) => setOrgFormData({ ...orgFormData, criticality: e.target.value })}>
                            <option value="LOW">Faible (LOW)</option>
                            <option value="MEDIUM">Moyenne (MEDIUM)</option>
                            <option value="HIGH">Haute (HIGH)</option>
                            <option value="CRITICAL">Critique (CRITICAL)</option>
                          </select>
                        </div>
                        <div>
                          <label className="form-label">Environnement *</label>
                          <select className="form-control" required value={orgFormData.hosting_environment} onChange={(e) => setOrgFormData({ ...orgFormData, hosting_environment: e.target.value })}>
                            <option value="Cloud">Cloud</option>
                            <option value="On Premise">On Premise</option>
                            <option value="Hybrid">Hybride</option>
                          </select>
                        </div>
                        <div>
                          <label className="form-label">Système d'exploitation</label>
                          <select className="form-control" value={orgFormData.operating_system_id} onChange={(e) => setOrgFormData({ ...orgFormData, operating_system_id: e.target.value })}>
                            <option value="">-- Sélectionner --</option>
                            {operatingSystems.map(os => <option key={os.id} value={os.id}>{os.name}</option>)}
                          </select>
                        </div>
                        <div>
                          <label className="form-label">Date de démarrage</label>
                          <input type="date" className="form-control" value={orgFormData.start_date} onChange={(e) => setOrgFormData({ ...orgFormData, start_date: e.target.value })} />
                        </div>
                        <div>
                          <label className="form-label">Date de mise en production</label>
                          <input type="date" className="form-control" value={orgFormData.production_date} onChange={(e) => setOrgFormData({ ...orgFormData, production_date: e.target.value })} />
                        </div>
                        <div style={{ gridColumn: '1 / -1' }}>
                          <label className="form-label">Logo <span className="form-required">*</span></label>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                            {orgFormData.logoUrl && !logoFile && <><img src={orgFormData.logoUrl} alt="" style={{ width: 56, height: 56, borderRadius: 8, objectFit: 'cover' }} /><button type="button" className="btn btn-ghost btn-sm" onClick={async () => { try { await removeAppLogo(orgFormData.id); setOrgFormData(f => ({ ...f, logoUrl: '' })); showToast('Logo supprimé') } catch { showToast('Erreur', 'error') } }}>Supprimer</button></>}
                            {logoFile && <><img src={URL.createObjectURL(logoFile)} alt="" style={{ width: 56, height: 56, borderRadius: 8, objectFit: 'cover' }} /><button type="button" className="btn btn-ghost btn-sm" onClick={() => setLogoFile(null)}>Annuler</button></>}
                            <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>{orgFormData.logoUrl ? 'Changer' : 'Choisir'}<input type="file" accept="image/*" style={{ display: 'none' }} onChange={e => { if (e.target.files[0]) setLogoFile(e.target.files[0]) }} /></label>
                          </div>{formErrors.logo && <span className="form-error">{formErrors.logo}</span>}
                        </div>
                        <div style={{ gridColumn: '1 / -1' }}>
                          <label className="form-label">Technologies Utilisées</label>
                          <textarea className="form-control" rows="3" placeholder="Saisissez les technologies une par ligne (ex: Spring Boot&#10;React&#10;PostgreSQL)" value={orgFormData.technologies} onChange={e => setOrgFormData({ ...orgFormData, technologies: e.target.value })}></textarea>
                        </div>
                        <div style={{ gridColumn: '1 / -1' }}>
                          <label className="form-label">Dépendances</label>
                          {depEntries.length === 0 && <div style={{ color: 'var(--gray-500)', fontSize: '0.85rem', marginBottom: '8px' }}>Aucune dépendance définie.</div>}
                          {depEntries.map((entry, i) => (
                            <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', marginBottom: '8px', padding: '8px', border: '1px solid var(--gray-200)', borderRadius: '6px', background: 'var(--gray-50)' }}>
                              <div style={{ flex: 2, minWidth: 0 }}>
                                <select className="form-control" required style={{ fontSize: '0.82rem' }} value={entry.targetAppId} onChange={e => handleDepChange(i, 'targetAppId', e.target.value)}>
                                  <option value="">— Sélectionner —</option>
                                  {allDepApps.filter(a => a.id !== orgFormData.id).map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
                                </select>
                              </div>
                              <div style={{ flex: 1, minWidth: 0 }}>
                                <input type="text" className="form-control" required placeholder="Type de relation" style={{ fontSize: '0.82rem' }} value={entry.relationshipType} onChange={e => handleDepChange(i, 'relationshipType', e.target.value)} />
                              </div>
                              <div style={{ flex: 2, minWidth: 0 }}>
                                <textarea className="form-control" rows="1" placeholder="Description (optionnelle)" style={{ fontSize: '0.82rem', resize: 'vertical' }} value={entry.description} onChange={e => handleDepChange(i, 'description', e.target.value)} />
                              </div>
                              <button type="button" className="btn btn-ghost btn-sm" onClick={() => removeDepEntry(i)} style={{ flexShrink: 0, color: 'var(--red)', padding: '4px 8px' }}>✕</button>
                            </div>
                          ))}
                          <button type="button" className="btn btn-outline btn-sm" onClick={addDepEntry}>
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ marginRight: '4px' }}><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
                            Ajouter une dépendance
                          </button>
                        </div>
                        <div style={{ gridColumn: '1 / -1', display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '8px' }}>
                          <button type="button" className="btn btn-ghost" onClick={() => setOrgView('list')}>Annuler</button>
                          <button type="submit" className="btn btn-primary" disabled={orgFormLoading}>{orgFormLoading ? <><span className="btn-spinner"></span>Enregistrement...</> : 'Enregistrer'}</button>
                        </div>
                      </form>
                    </div>
                  </div>
                )
              )}
            </section>

            {/* ═══════════════════════════════════════
                GLOBAL_ADMIN — GÉRER LES APPLICATIONS
            ═══════════════════════════════════════ */}
            {isGlobalAdmin && (
              <section className={`page-section${currentSection === 'manage-applications' ? ' active' : ''}`}>

                {/* ── List view ── */}
                {adminAppsView === 'list' && (
                  <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
                    <div className="section-header">
                      <div>
                        <div className="section-title">Gérer les Applications</div>
                        <div className="section-subtitle">Toutes les applications de toutes les organisations.</div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <button className={`btn btn-sm ${!adminShowTableView ? 'btn-ghost' : 'btn-outline'}`} onClick={() => setAdminShowTableView(true)}
                          title="Vue tableau">📋</button>
                        <button className={`btn btn-sm ${adminShowTableView ? 'btn-ghost' : 'btn-outline'}`} onClick={() => setAdminShowTableView(false)}
                          title="Vue cartes">🟦</button>
                        <button onClick={() => openAdminAppForm()} className="btn btn-primary">
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '6px' }}><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
                          Nouvelle Application
                        </button>
                      </div>
                    </div>

                    {/* Filters */}
                    <div className="filters-bar">
                      <input type="text" className="form-control" placeholder="Rechercher une application..." value={adminAppsFilterKeyword} onChange={e => setAdminAppsFilterKeyword(e.target.value)} />
                      <select className="form-control" value={adminAppsFilterStatus} onChange={e => setAdminAppsFilterStatus(e.target.value)} style={{ flex: '0 1 auto' }}>
                        <option value="">Tous les statuts</option>
                        <option value="active">Actif</option>
                        <option value="inactive">Inactif</option>
                        <option value="maintenance">Maintenance</option>
                      </select>
                      <select className="form-control" value={adminAppsFilterOrg} onChange={e => setAdminAppsFilterOrg(e.target.value)} style={{ flex: '0 1 auto' }}>
                        <option value="">Toutes les organisations</option>
                        {allOrgsAdmin.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
                      </select>
                    </div>

                    {(() => {
                      const sorted = [...filteredAdminApps].sort((a, b) => (a.name || '').localeCompare(b.name || ''))
                      if (adminShowTableView) {
                        return (
                          <div className="table-container">
                            <table className="table">
                              <thead>
                                <tr>
                                  <th>ID</th>
                                  <th>Application</th>
                                  <th>Organisation</th>
                                  <th>Statut</th>
                                  <th>Criticité</th>
                                  <th>Hébergement</th>
                                  <th style={{ textAlign: 'center' }}>Actions</th>
                                </tr>
                              </thead>
                              <tbody>
                                {!adminAppsLoaded
                                  ? <tr><td colSpan="7" style={{ padding: '40px', textAlign: 'center', color: 'var(--gray-500)' }}>⏳ Chargement des applications...</td></tr>
                                  : sorted.length === 0
                                    ? <tr><td colSpan="7" style={{ padding: '40px', textAlign: 'center', color: 'var(--gray-500)' }}>Aucune application trouvée.</td></tr>
                                    : sorted.map(app => {
                                      const oName = app.organization ? app.organization.name : '—'
                                      const st = (app.status || '').toUpperCase()
                                      return (
                                        <tr key={app.id} onClick={() => showAdminAppDetail(app.id)} style={{ cursor: 'pointer' }}>
                                          <td style={{ color: 'var(--gray-500)', fontWeight: 600 }}>#{app.id}</td>
                                          <td>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                                <AppLogo src={app.logoUrl} alt={app.name} size={68} />
                                              <div>
                                                <div style={{ fontWeight: 700, color: 'var(--gray-900)', fontSize: '0.9rem' }}>{app.name || '—'}</div>
                                                <div style={{ fontSize: '0.75rem', color: 'var(--gray-500)' }}>{app.code || '—'}</div>
                                              </div>
                                            </div>
                                          </td>
                                          <td style={{ color: 'var(--gray-600)', fontWeight: 500 }}>{oName}</td>
                                          <td>
                                            <span className={`tag tag-${st === 'ACTIVE' ? 'active' : st === 'MAINTENANCE' ? 'maintenance' : 'inactive'}`}>
                                              {statusLabel(app.status)}
                                            </span>
                                          </td>
                                          <td>
                                            <span style={{ fontSize: '0.8rem', fontWeight: 700, color: app.criticality === 'CRITICAL' ? 'var(--red)' : app.criticality === 'HIGH' ? '#8a6d00' : '#8a6d00' }}>
                                              {app.criticality || '—'}
                                            </span>
                                          </td>
                                          <td style={{ color: 'var(--gray-600)', fontSize: '0.85rem' }}>{app.hosting_environment || '—'}</td>
                                          <td>
                                            <div style={{ display: 'flex', gap: '6px', justifyContent: 'center', flexWrap: 'wrap' }}>
                                              <button className="btn btn-ghost btn-sm" onClick={(e) => { e.stopPropagation(); showAdminAppDetail(app.id) }}>Détails</button>
                                              <button className="btn btn-outline btn-sm" onClick={(e) => { e.stopPropagation(); openAdminAppForm(app) }}>Modifier</button>
                                              <button className="btn btn-sm" style={{ background: 'var(--red-light)', color: 'var(--red)', border: '1px solid var(--red)', padding: '5px 12px', borderRadius: 'var(--radius-sm)', fontWeight: 700, cursor: 'pointer', fontSize: '0.78rem' }} onClick={(e) => { e.stopPropagation(); deleteAdminApp(app) }}>Supprimer</button>
                                            </div>
                                          </td>
                                        </tr>
                                      )
                                    })
                                }
                              </tbody>
                            </table>
                          </div>
                        )
                      }
                      return (
                        <div className="cards-grid">
                          {sorted.length === 0 && <div className="empty-state"><div className="empty-state-icon">🔍</div><div className="empty-state-text">Aucune application trouvée.</div></div>}
                          {sorted.map(app => {
                            const oName = app.organization ? app.organization.name : '—'
                            const depsCount = allDeps.filter(d => d.sourceApplicationId === app.id || d.targetApplicationId === app.id).length
                            return (
                              <div key={app.id} onClick={() => showAdminAppDetail(app.id)} className="card card-hover" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '12px', position: 'relative' }}>
                                <div style={{ position: 'absolute', top: '20px', right: '20px' }}>
                                  <span className={`tag tag-${(app.status || '').toLowerCase() === 'active' ? 'active' : (app.status || '').toLowerCase() === 'maintenance' ? 'maintenance' : 'inactive'}`}>{statusLabel(app.status)}</span>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginTop: '8px' }}>
                                  <AppLogo src={app.logoUrl} alt={app.name} size={64} />
                                  <div style={{ fontWeight: 800, color: 'var(--gray-900)', fontSize: '1.2rem', lineHeight: 1.2, wordBreak: 'break-word' }}>{app.name || '—'}</div>
                                </div>
                                <div style={{ color: 'var(--gray-600)', fontSize: '0.95rem', lineHeight: 1.5, flex: 1, minHeight: 0, marginTop: '4px' }}>{app.description ? (app.description.length > 80 ? app.description.substring(0, 80) + '…' : app.description) : '—'}</div>
                                <div style={{ fontSize: '0.9rem', color: 'var(--gray-500)' }}>Démarrage : {app.start_date || '—'}</div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '12px', borderTop: '1px solid #f1f5f9', paddingTop: '14px' }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: '#eff6ff', padding: '6px 12px', borderRadius: '8px', border: '1px solid #bfdbfe' }}>
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M3 21h18"/><path d="M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16"/><path d="M9 21v-4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v4"/></svg>
                                    <span style={{ fontSize: '0.9rem', color: '#1e3a8a', fontWeight: 800 }}>{oName}</span>
                                  </div>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                    <span style={{ fontSize: '0.85rem', color: '#334155', background: '#f8fafc', padding: '6px 12px', borderRadius: '8px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px', border: '1px solid #e2e8f0', boxShadow: '0 1px 2px rgba(0,0,0,0.02)' }}>
                                      {depsCount} Dépendance{depsCount !== 1 ? 's' : ''} 
                                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#8b5cf6" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>
                                    </span>
                                    <button onClick={(e) => { e.stopPropagation(); openAdminAppForm(app) }} className="btn btn-ghost btn-sm" style={{ padding: '6px 12px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '6px', fontWeight: 600, color: '#475569' }}>Éditer</button>
                                  </div>
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      )
                    })()}

                    {/* Count badge */}
                    <div style={{ padding: '12px 0', color: 'var(--gray-500)', fontSize: '0.82rem' }}>
                      {filteredAdminApps.length} application{filteredAdminApps.length > 1 ? 's' : ''} affichée{filteredAdminApps.length > 1 ? 's' : ''} sur {adminApps.length}
                    </div>
                  </div>
                )}

                {/* ── Detail view ── */}
                {adminAppsView === 'detail' && selectedAdminApp && (
                  <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '20px', flexShrink: 0 }}>
                      <button className="btn-back" onClick={() => setAdminAppsView('list')}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="19" y1="12" x2="5" y2="12" /><polyline points="12 19 5 12 12 5" /></svg>
                        Retour
                      </button>
                      <AppLogo src={selectedAdminApp.logoUrl} alt={selectedAdminApp.name} size={84} />
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: '1.6rem', fontWeight: 700, color: 'var(--gray-900)' }}>{selectedAdminApp.name || '—'}</div>
                        <div style={{ fontSize: '0.88rem', color: 'var(--gray-500)', marginTop: '4px' }}>
                          {selectedAdminApp.organization ? selectedAdminApp.organization.name : '—'} · {selectedAdminApp.code || '—'} · v{selectedAdminApp.version || '1.0'}
                        </div>
                      </div>
                      <button className="btn btn-outline btn-sm" onClick={() => openAdminAppForm(selectedAdminApp)} style={{ marginRight: '8px' }}>Modifier</button>
                      <span className={`tag tag-${(selectedAdminApp.status || '').toLowerCase() === 'active' ? 'active' : (selectedAdminApp.status || '').toLowerCase() === 'maintenance' ? 'maintenance' : 'inactive'}`} style={{ fontSize: '0.85rem', padding: '6px 16px' }}>
                        {selectedAdminApp.status || 'INCONNU'}
                      </span>
                    </div>

                    <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '18px' }}>
                      <div className="detail-grid">
                        <div className="detail-section">
                          <div className="detail-section-title">Description</div>
                          <p style={{ color: 'var(--gray-700)', fontSize: '0.95rem', lineHeight: 1.7 }}>{selectedAdminApp.description || 'Aucune description disponible.'}</p>
                        </div>
                        <div className="detail-section" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                          <div><div className="detail-info-label">Organisation</div><div className="detail-info-value">{selectedAdminApp.organization ? selectedAdminApp.organization.name : '—'}</div></div>
                          <div><div className="detail-info-label">Code & Version</div><div className="detail-info-value">{(selectedAdminApp.code || '—') + ' (v' + (selectedAdminApp.version || '1.0') + ')'}</div></div>
                          <div><div className="detail-info-label">Criticité</div><div className="detail-info-value" style={{ color: selectedAdminApp.criticality === 'CRITICAL' ? 'var(--red)' : selectedAdminApp.criticality === 'HIGH' ? '#8a6d00' : '#8a6d00' }}>{selectedAdminApp.criticality || '—'}</div></div>
                        </div>
                      </div>
                      <div className="detail-section">
                        <div className="detail-section-title">Environnement & Technologies</div>
                        <div className="detail-info-grid">
                          <div><div className="detail-info-label">Hébergement</div><div className="detail-info-value">{selectedAdminApp.hosting_environment || '—'}</div></div>
                          <div><div className="detail-info-label">Système d'Exploitation</div><div className="detail-info-value">{selectedAdminApp.operating_system || '—'}</div></div>
                          <div><div className="detail-info-label">Date de Démarrage</div><div className="detail-info-value">{selectedAdminApp.start_date || '—'}</div></div>
                          <div><div className="detail-info-label">Mise en Production</div><div className="detail-info-value">{selectedAdminApp.production_date || '—'}</div></div>
                        </div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', paddingTop: '16px', borderTop: '1px solid var(--gray-100)', marginTop: '12px' }}>
                          {selectedAdminApp.technologies && selectedAdminApp.technologies.length > 0
                            ? selectedAdminApp.technologies.map(t => <span key={t.name} className="tech-tag">{t.name} (v{t.version})</span>)
                            : <span style={{ color: 'var(--gray-500)', fontSize: '0.9rem' }}>Aucune technologie enregistrée.</span>}
                        </div>
                      </div>
                      <div className="detail-section">
                        <div className="detail-section-title">Dépendances</div>
                        <DependencyGraph currentApp={selectedAdminApp} apps={adminApps} dependencies={allDeps} />
                      </div>
                    </div>
                  </div>
                )}

                {/* ── Form view (Create / Edit) ── */}
                {adminAppsView === 'form' && (
                  <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, width: '100%' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '20px', flexShrink: 0 }}>
                      <button className="btn-back" onClick={() => setAdminAppsView('list')}>Annuler</button>
                      <div className="section-title" style={{ margin: 0, fontSize: '1.4rem' }}>{adminAppFormTitle}</div>
                    </div>
                    <div className="card" style={{ flex: 1, overflowY: 'auto', padding: '28px' }}>
                      <form onSubmit={saveAdminApp} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                        <div style={{ gridColumn: '1 / -1' }}>
                          <label className="form-label">Nom de l'application <span className="form-required">*</span></label>
                          <input type="text" className="form-control" required value={adminAppFormData.name} onChange={e => setAdminAppFormData({ ...adminAppFormData, name: e.target.value })} />{formErrors.name && <span className="form-error">{formErrors.name}</span>}
                        </div>
                        <div style={{ gridColumn: '1 / -1' }}>
                          <label className="form-label">Description <span className="form-required">*</span></label>
                          <textarea className="form-control" required rows="3" value={adminAppFormData.description} onChange={e => setAdminAppFormData({ ...adminAppFormData, description: e.target.value })}></textarea>
                        </div>
                        <div>
                          <label className="form-label">Code interne <span className="form-required">*</span></label>
                          <input type="text" className="form-control" placeholder="Ex: 352" required maxLength="3" title="Le code doit contenir exactement 3 chiffres." value={adminAppFormData.code} onChange={e => setAdminAppFormData({ ...adminAppFormData, code: e.target.value })} />{formErrors.code && <span className="form-error">{formErrors.code}</span>}
                        </div>
                        <div>
                          <label className="form-label">Version</label>
                          <input type="text" className="form-control" placeholder="Ex: 1.0" value={adminAppFormData.version} onChange={e => setAdminAppFormData({ ...adminAppFormData, version: e.target.value })} />
                        </div>
                        <div>
                          <label className="form-label">Statut <span className="form-required">*</span></label>
                          <select className="form-control" required value={adminAppFormData.status} onChange={e => setAdminAppFormData({ ...adminAppFormData, status: e.target.value })}>
                            <option value="ACTIVE">Actif</option>
                            <option value="MAINTENANCE">En maintenance</option>
                            <option value="INACTIVE">Inactif</option>
                          </select>
                        </div>
                        <div>
                          <label className="form-label">Criticité <span className="form-required">*</span></label>
                          <select className="form-control" required value={adminAppFormData.criticality} onChange={e => setAdminAppFormData({ ...adminAppFormData, criticality: e.target.value })}>
                            <option value="LOW">Faible (LOW)</option>
                            <option value="MEDIUM">Moyenne (MEDIUM)</option>
                            <option value="HIGH">Haute (HIGH)</option>
                            <option value="CRITICAL">Critique (CRITICAL)</option>
                          </select>
                        </div>
                        <div>
                          <label className="form-label">Environnement d'hébergement <span className="form-required">*</span></label>
                          <select className="form-control" required value={adminAppFormData.hosting_environment} onChange={e => setAdminAppFormData({ ...adminAppFormData, hosting_environment: e.target.value })}>
                            <option value="Cloud">Cloud</option>
                            <option value="On Premise">On Premise</option>
                            <option value="Hybrid">Hybride</option>
                          </select>
                        </div>
                        <div>
                          <label className="form-label">Système d'exploitation</label>
                          <select className="form-control" value={adminAppFormData.operating_system_id} onChange={e => setAdminAppFormData({ ...adminAppFormData, operating_system_id: e.target.value })}>
                            <option value="">-- Sélectionner --</option>
                            {operatingSystems.map(os => <option key={os.id} value={os.id}>{os.name}</option>)}
                          </select>
                        </div>
                        <div>
                          <label className="form-label">Date de démarrage</label>
                          <input type="date" className="form-control" value={adminAppFormData.start_date} onChange={e => setAdminAppFormData({ ...adminAppFormData, start_date: e.target.value })} />
                        </div>
                        <div>
                          <label className="form-label">Date de mise en production</label>
                          <input type="date" className="form-control" value={adminAppFormData.production_date} onChange={e => setAdminAppFormData({ ...adminAppFormData, production_date: e.target.value })} />
                        </div>
                        <div style={{ gridColumn: '1 / -1' }}>
                          <label className="form-label">Organisation <span className="form-required">*</span></label>
                          <select className="form-control" required value={adminAppFormData.organizationId} onChange={e => setAdminAppFormData({ ...adminAppFormData, organizationId: e.target.value })}>
                            <option value="">— Sélectionner une organisation —</option>
                            {allOrgsAdmin.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
                          </select>
                        </div>
                        <div style={{ gridColumn: '1 / -1' }}>
                          <label className="form-label">Logo <span className="form-required">*</span></label>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                            {adminAppFormData.logoUrl && !logoFile && <><img src={adminAppFormData.logoUrl} alt="" style={{ width: 56, height: 56, borderRadius: 8, objectFit: 'cover' }} /><button type="button" className="btn btn-ghost btn-sm" onClick={async () => { try { await removeAppLogo(adminAppFormData.id); setAdminAppFormData(f => ({ ...f, logoUrl: '' })); showToast('Logo supprimé') } catch { showToast('Erreur', 'error') } }}>Supprimer</button></>}
                            {logoFile && <><img src={URL.createObjectURL(logoFile)} alt="" style={{ width: 56, height: 56, borderRadius: 8, objectFit: 'cover' }} /><button type="button" className="btn btn-ghost btn-sm" onClick={() => setLogoFile(null)}>Annuler</button></>}
                            <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>{adminAppFormData.logoUrl ? 'Changer' : 'Choisir'}<input type="file" accept="image/*" style={{ display: 'none' }} onChange={e => { if (e.target.files[0]) setLogoFile(e.target.files[0]) }} /></label>
                          </div>{formErrors.logo && <span className="form-error">{formErrors.logo}</span>}
                        </div>
                        <div style={{ gridColumn: '1 / -1' }}>
                          <label className="form-label">Technologies Utilisées</label>
                          <textarea className="form-control" rows="3" placeholder="Saisissez les technologies une par ligne (ex: Spring Boot&#10;React&#10;PostgreSQL)" value={adminAppFormData.technologies} onChange={e => setAdminAppFormData({ ...adminAppFormData, technologies: e.target.value })}></textarea>
                        </div>
                        <div style={{ gridColumn: '1 / -1' }}>
                          <label className="form-label">Dépendances</label>
                          {depEntries.length === 0 && <div style={{ color: 'var(--gray-500)', fontSize: '0.85rem', marginBottom: '8px' }}>Aucune dépendance définie.</div>}
                          {depEntries.map((entry, i) => (
                            <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', marginBottom: '8px', padding: '8px', border: '1px solid var(--gray-200)', borderRadius: '6px', background: 'var(--gray-50)' }}>
                              <div style={{ flex: 2, minWidth: 0 }}>
                                <select className="form-control" required style={{ fontSize: '0.82rem' }} value={entry.targetAppId} onChange={e => handleDepChange(i, 'targetAppId', e.target.value)}>
                                  <option value="">— Sélectionner —</option>
                                  {adminApps.filter(a => a.id !== adminAppFormData.id).map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
                                </select>
                              </div>
                              <div style={{ flex: 1, minWidth: 0 }}>
                                <input type="text" className="form-control" required placeholder="Type de relation" style={{ fontSize: '0.82rem' }} value={entry.relationshipType} onChange={e => handleDepChange(i, 'relationshipType', e.target.value)} />
                              </div>
                              <div style={{ flex: 2, minWidth: 0 }}>
                                <textarea className="form-control" rows="1" placeholder="Description (optionnelle)" style={{ fontSize: '0.82rem', resize: 'vertical' }} value={entry.description} onChange={e => handleDepChange(i, 'description', e.target.value)} />
                              </div>
                              <button type="button" className="btn btn-ghost btn-sm" onClick={() => removeDepEntry(i)} style={{ flexShrink: 0, color: 'var(--red)', padding: '4px 8px' }}>✕</button>
                            </div>
                          ))}
                          <button type="button" className="btn btn-outline btn-sm" onClick={addDepEntry}>
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ marginRight: '4px' }}><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
                            Ajouter une dépendance
                          </button>
                        </div>
                        <div style={{ gridColumn: '1 / -1', display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '8px' }}>
                          <button type="button" className="btn btn-ghost" onClick={() => setAdminAppsView('list')}>Annuler</button>
                          <button type="submit" className="btn btn-primary" disabled={adminAppFormLoading}>
                            {adminAppFormLoading ? <><span className="btn-spinner"></span>Enregistrement...</> : (adminAppFormData.id ? "Enregistrer les modifications" : "Créer l'application")}
                          </button>
                        </div>
                      </form>
                    </div>
                  </div>
                )}
              </section>
            )}

            {/* ═══════════════════════════════════════
                GLOBAL_ADMIN — ADMINS D'ORGANISATION
            ═══════════════════════════════════════ */}
            {isGlobalAdmin && (
              <section className={`page-section${currentSection === 'manage-org-admins' ? ' active' : ''}`}>
                <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
                  <div className="section-header">
                    <div>
                      <div className="section-title">Gestion Admins</div>
                      <div className="section-subtitle">Gérez les comptes administrateurs d'organisation de la plateforme.</div>
                    </div>
                    <button className="btn btn-primary" onClick={() => {
                      // load orgs if needed
                      if (allOrgsAdmin.length === 0) {
                        apiFetch('/api/organizations').then(r => r.json()).then(res => { const orgs = Array.isArray(res) ? res : (res && Array.isArray(res.organizations) ? res.organizations : []); if (orgs.length) setAllOrgsAdmin(orgs) }).catch(() => { })
                      }
                      setOrgAdminFormData({ fullName: '', email: '', password: '', organizationId: '' })
                      setOrgAdminModalOpen(true)
                    }}>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '6px' }}><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
                      Créer un Admin
                    </button>
                  </div>

                  {/* Stats */}
                  <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(1, 1fr)', marginBottom: '4px' }}>
                    <div className="stat-card">
                      <div className="stat-icon" style={{ background: 'var(--gold-light)', color: '#8a6d00' }}>
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" /><circle cx="9" cy="7" r="4" /></svg>
                      </div>
                      <div><div className="stat-value">{orgAdmins.length}</div><div className="stat-label">Total admins</div></div>
                    </div>
                  </div>

                  {/* Filter */}
                  <div className="filters-bar">
                    <input type="text" className="form-control" placeholder="Rechercher par nom ou email..." value={orgAdminsFilter} onChange={e => setOrgAdminsFilter(e.target.value)} />
                  </div>

                  {/* Table */}
                  <div className="table-container">
                    <table className="table">
                      <thead>
                        <tr>
                          <th>ID</th>
                          <th>Nom complet</th>
                          <th>Email</th>
                          <th>Organisation</th>
                          <th>Statut</th>
                          <th style={{ textAlign: 'center' }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {!orgAdminsLoaded
                          ? <tr><td colSpan="7" style={{ padding: '40px', textAlign: 'center', color: 'var(--gray-500)' }}><span className="page-spinner"></span> Chargement...</td></tr>
                          : filteredOrgAdmins.length === 0
                            ? <tr><td colSpan="7" style={{ padding: '40px', textAlign: 'center', color: 'var(--gray-500)' }}>Aucun admin trouvé.</td></tr>
                            : filteredOrgAdmins.map(u => {
                              const uName = u.fullName || u.full_name || '-'
                              const uOrg = u.organization ? u.organization.name : '—'
                              const ini = getInitials(uName)
                              const isActive = u.active !== false
                              return (
                                <tr key={u.id}>
                                  <td style={{ color: 'var(--gray-500)', fontWeight: 600 }}>#{u.id || '-'}</td>
                                  <td>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                      <div style={{ width: '34px', height: '34px', borderRadius: '50%', background: isActive ? 'var(--green)' : 'var(--gray-400)', color: 'var(--white)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', fontWeight: 700, flexShrink: 0 }}>{ini}</div>
                                      <div>
                                        <div style={{ fontWeight: 700, color: 'var(--gray-900)', fontSize: '0.9rem' }}>{uName}</div>
                                        <div style={{ fontSize: '0.75rem', color: 'var(--gray-500)' }}>ORGANIZATION_ADMIN</div>
                                      </div>
                                    </div>
                                  </td>
                                  <td style={{ color: 'var(--gray-600)' }}>{u.email || '-'}</td>
                                  <td style={{ color: 'var(--gray-600)', fontWeight: 500 }}>{uOrg}</td>
                                  <td><span className={`tag ${isActive ? 'tag-active' : 'tag-inactive'}`}>{isActive ? 'Actif' : 'Bloqué'}</span></td>
                                  <td>
                                    <div style={{ display: 'flex', gap: '6px', justifyContent: 'center', flexWrap: 'wrap' }}>
                                      <button
                                        className="btn btn-sm"
                                        disabled={togglingUserId === u.id}
                                        style={{ background: isActive ? 'var(--red-light)' : '#e8f5e9', color: isActive ? 'var(--red)' : 'var(--green)', border: '1px solid ' + (isActive ? 'var(--red)' : 'var(--green)'), padding: '5px 12px', borderRadius: 'var(--radius-sm)', fontWeight: 700, cursor: togglingUserId === u.id ? 'not-allowed' : 'pointer', fontSize: '0.78rem', opacity: togglingUserId === u.id ? 0.6 : 1 }}
                                        onClick={() => toggleBlockOrgAdmin(u)}
                                      >
                                        {togglingUserId === u.id ? <><span className="btn-spinner"></span>...</> : (isActive ? 'Bloquer' : 'Débloquer')}
                                      </button>
                                      <button
                                        className="btn btn-sm"
                                        disabled={togglingUserId === u.id}
                                        style={{ background: 'transparent', color: 'var(--red)', border: 'none', padding: '5px 8px', borderRadius: 'var(--radius-sm)', fontWeight: 600, cursor: togglingUserId === u.id ? 'not-allowed' : 'pointer', fontSize: '0.78rem', opacity: togglingUserId === u.id ? 0.6 : 1, display: 'flex', alignItems: 'center', gap: '4px' }}
                                        onClick={() => deleteOrgAdmin(u)}
                                        title="Supprimer l'administrateur"
                                      >
                                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              )
                            })
                        }
                      </tbody>
                    </table>
                  </div>
                </div>
              </section>
            )}

            {/* ═══════════════════════════════════════
                NOTIFICATIONS
            ═══════════════════════════════════════ */}
            <section className={`page-section${currentSection === 'notifications' ? ' active' : ''}`}>
              <div className="section-header">
                <div>
                  <div className="section-title">Centre de Notifications</div>
                  <div className="section-subtitle">Consultez et gérez vos notifications système.</div>
                </div>
                <button onClick={markAllRead} className="btn btn-outline btn-sm">✓ Tout marquer comme lu</button>
              </div>
              <div className="notif-filters">
                {[
                  { key: 'all', label: 'Toutes' },
                  { key: 'unread', label: 'Non lues' },
                  { key: 'info', label: 'Info' },
                  { key: 'warning', label: 'Alertes' },
                  { key: 'success', label: 'Succès' }
                ].map(f => (
                  <button key={f.key} className={`notif-filter-btn${notifFilter === f.key ? ' active' : ''}`} onClick={() => setNotifFilter(f.key)}>
                    {f.label}
                  </button>
                ))}
              </div>
              <div className="notif-list">
                {notifLoading
                  ? <div style={{ padding: '40px', textAlign: 'center', color: 'var(--gray-500)' }}><span className="page-spinner"></span> Chargement des notifications...</div>
                  : filteredNotifs.length === 0
                    ? <div style={{ padding: '40px', textAlign: 'center', color: 'var(--gray-500)' }}>Aucune notification.</div>
                    : filteredNotifs.map((n, i) => {
                      const timeStr = n.createdAt ? new Date(n.createdAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : ''
                      return (
                        <div key={n.id || i} className={`notif-item${n.read ? '' : ' unread'}`} style={{ borderLeftColor: n.read ? 'var(--gray-300)' : 'var(--red)' }}>
                          <div className="notif-icon-box" style={{ background: n.read ? '#f0f0f0' : 'var(--red-light)', color: n.read ? 'var(--gray-500)' : 'var(--red)' }}>ℹ️</div>
                          <div className="notif-content" onClick={() => !n.read && markNotifRead(n.id)} style={{ cursor: n.read ? 'default' : 'pointer' }}>
                            <div className="notif-header">
                              <span className="notif-title">Notification</span>
                              <span className="notif-time">{timeStr || '—'}</span>
                            </div>
                            <p className="notif-msg">{n.message || '—'}</p>
                            {n.senderEmail && (
                              <div style={{ fontSize: '0.78rem', color: 'var(--gray-500)', marginTop: '4px' }}>
                                De: {n.senderEmail}
                              </div>
                            )}
                          </div>
                          {!n.read && (
                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                              <div className="notif-dot" style={{ background: 'var(--red)' }} title="Non lue"></div>
                              <button onClick={(e) => { e.stopPropagation(); markNotifRead(n.id) }} className="btn btn-ghost btn-sm" style={{ fontSize: '0.68rem', padding: '2px 6px', whiteSpace: 'nowrap' }}>Marquer lue</button>
                            </div>
                          )}
                        </div>
                      )
                    })
                }
              </div>
            </section>

            {/* ═══════════════════════════════════════
                MESSAGES (Private Messaging)
            ═══════════════════════════════════════ */}
            <section className={`page-section${currentSection === 'messages' ? ' active' : ''}`}>
              <div className="section-header">
                <div>
                  <div className="section-title">Messagerie Privée</div>
                  <div className="section-subtitle">Échangez des messages directement avec les autres utilisateurs.</div>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button onClick={() => setMsgView('inbox')} className={`btn btn-sm ${msgView === 'inbox' ? 'btn-primary' : 'btn-outline'}`}>
                    Boîte de réception {msgUnreadCount > 0 && <span style={{ marginLeft: 6, background: 'var(--red)', color: '#fff', borderRadius: 10, padding: '1px 7px', fontSize: '0.7rem' }}>{msgUnreadCount}</span>}
                  </button>
                  <button onClick={() => setMsgView('sent')} className={`btn btn-sm ${msgView === 'sent' ? 'btn-primary' : 'btn-outline'}`}>Messages envoyés</button>
                  <button onClick={() => setMsgView('compose')} className="btn btn-sm btn-primary">Nouveau message</button>
                </div>
              </div>

              {msgView === 'inbox' && (
                <div className="notif-list">
                  {msgLoading
                    ? <div style={{ padding: '40px', textAlign: 'center', color: 'var(--gray-500)' }}><span className="page-spinner"></span> Chargement...</div>
                    : inboxItems.length === 0
                      ? <div style={{ padding: '40px', textAlign: 'center', color: 'var(--gray-500)' }}>Aucun message reçu.</div>
                      : inboxItems.map((m, i) => {
                          const timeStr = m.createdAt ? new Date(m.createdAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : ''
                          return (
                            <div key={m.id || i} className={`notif-item${m.read ? '' : ' unread'}`} style={{ borderLeftColor: m.read ? 'var(--gray-300)' : '#2563EB' }}>
                              <div className="notif-icon-box" style={{ background: m.read ? '#f0f0f0' : '#DBEAFE', color: m.read ? 'var(--gray-500)' : '#2563EB' }}>
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 12c0 5.523-4.477 10-10 10S2 17.523 2 12 6.477 2 12 2s10 4.477 10 10z" /><path d="M8 9h8M8 13h6M8 17h4" /></svg>
                              </div>
                              <div className="notif-content" onClick={() => !m.read && handleMsgRead(m.id)} style={{ cursor: m.read ? 'default' : 'pointer' }}>
                                <div className="notif-header">
                                  <span className="notif-title">{m.subject || '(Sans objet)'}</span>
                                  <span className="notif-time">{timeStr || '—'}</span>
                                </div>
                                <p className="notif-msg">{m.content || '—'}</p>
                                {m.senderEmail && (
                                  <div style={{ fontSize: '0.78rem', color: 'var(--gray-500)', marginTop: '4px' }}>
                                    De: {m.senderEmail}
                                  </div>
                                )}
                              </div>
                              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                                {!m.read && (
                                  <button onClick={(e) => { e.stopPropagation(); handleMsgRead(m.id) }} className="btn btn-ghost btn-sm" style={{ fontSize: '0.68rem', padding: '2px 6px', whiteSpace: 'nowrap', color: '#2563EB' }}>Marquer lue</button>
                                )}
                                <button onClick={() => setMsgComposeReply(m)} className="btn btn-ghost btn-sm" title="Répondre" style={{ fontSize: '0.78rem', padding: '4px 8px' }}>
                                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" /></svg>
                                  Répondre
                                </button>
                              </div>
                            </div>
                          )
                        })
                  }
                </div>
              )}

              {msgView === 'sent' && (
                <div className="notif-list">
                  {msgLoading
                    ? <div style={{ padding: '40px', textAlign: 'center', color: 'var(--gray-500)' }}><span className="page-spinner"></span> Chargement...</div>
                    : sentItems.length === 0
                      ? <div style={{ padding: '40px', textAlign: 'center', color: 'var(--gray-500)' }}>Aucun message envoyé.</div>
                      : sentItems.map((m, i) => {
                          const timeStr = m.createdAt ? new Date(m.createdAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : ''
                          return (
                            <div key={m.id || i} className="notif-item" style={{ borderLeftColor: 'var(--gray-300)' }}>
                              <div className="notif-icon-box" style={{ background: '#f0f0f0', color: 'var(--gray-500)' }}>
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 12c0 5.523-4.477 10-10 10S2 17.523 2 12 6.477 2 12 2s10 4.477 10 10z" /><path d="M12 8v4M12 16h.01" /></svg>
                              </div>
                              <div className="notif-content">
                                <div className="notif-header">
                                  <span className="notif-title">{m.subject || '(Sans objet)'}</span>
                                  <span className="notif-time">{timeStr || '—'}</span>
                                </div>
                                <p className="notif-msg">{m.content || '—'}</p>
                                {m.recipientEmail && (
                                  <div style={{ fontSize: '0.78rem', color: 'var(--gray-500)', marginTop: '4px' }}>
                                    À: {m.recipientEmail}
                                  </div>
                                )}
                              </div>
                            </div>
                          )
                        })
                  }
                </div>
              )}

              {msgView === 'compose' && (
                <div className="card" style={{ padding: '24px', maxWidth: 600 }}>
                  <form onSubmit={handleSendMsg} autoComplete="off" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    <div>
                      <label className="form-label">Destinataire (email) <span className="form-required">*</span></label>
                      <input type="email" className="form-control" required placeholder="email@organisation.mr"
                        value={composeForm.recipientEmail}
                        onChange={e => setComposeForm({ ...composeForm, recipientEmail: e.target.value })} />
                    </div>
                    <div>
                      <label className="form-label">Objet <span className="form-required">*</span></label>
                      <input type="text" className="form-control" required placeholder="Objet du message"
                        value={composeForm.subject}
                        onChange={e => setComposeForm({ ...composeForm, subject: e.target.value })} />
                    </div>
                    <div>
                      <label className="form-label">Message <span className="form-required">*</span></label>
                      <textarea className="form-control" required rows={6} placeholder="Écrivez votre message ici..."
                        value={composeForm.content}
                        onChange={e => setComposeForm({ ...composeForm, content: e.target.value })} />
                    </div>
                    <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
                      <button type="button" className="btn btn-ghost" onClick={() => setMsgView('inbox')}>Annuler</button>
                      <button type="submit" className="btn btn-primary" disabled={composeLoading} style={{ opacity: composeLoading ? 0.7 : 1 }}>
                        {composeLoading ? <><span className="btn-spinner"></span> Envoi...</> : 'Envoyer'}
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </section>

            {/* ═══════════════════════════════════════
                CONTACT
            ═══════════════════════════════════════ */}
            <section className={`page-section${currentSection === 'contact' ? ' active' : ''}`}>
              <div className="section-header">
                <div>
                  <div className="section-title">Nous Contacter</div>
                  <div className="section-subtitle">Envoyez-nous un message via le formulaire ci-dessous.</div>
                </div>
              </div>
              <div style={{ flex: 1, overflowY: 'auto', display: 'flex', gap: '24px' }}>
                <div style={{ flex: 2 }}>
                  <div className="card" style={{ padding: '28px' }}>
                    <form id="dashboard-contact-form" onSubmit={submitContactForm}>
                      <div className="form-group">
                        <label className="form-label">Message <span className="form-required">*</span></label>
                        <textarea className="form-control" required rows="6" placeholder="Écrivez votre message ici..."
                          value={contactFormData.message}
                          onChange={e => setContactFormData({ ...contactFormData, message: e.target.value })}></textarea>
                      </div>
                      <button type="submit" className="btn btn-primary" disabled={contactFormLoading}>
                        {contactFormLoading ? <><span className="btn-spinner"></span>Envoi...</> : <><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="22" y1="2" x2="11" y2="13" /><polygon points="22 2 15 22 11 13 2 9 22 2" /></svg> Envoyer le message</>}
                      </button>
                    </form>
                  </div>
                </div>
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <div className="card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    <div style={{ fontWeight: 700, color: 'var(--gray-900)', fontSize: '1.05rem' }}>Informations</div>
                    {[
                      { bg: 'var(--green-light)', icon: 'M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z', label: 'Email', val: 'contact@rae.gov.mr' },
                      { bg: 'var(--gold-light)', icon: 'M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 01-6-6 19.79 19.79 0 01-3.07-8.67A2 2 0 014.11 2h3a2 2 0 012 1.72 12.84 12.84 0 00.7 2.81 2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45 12.84 12.84 0 002.81.7A2 2 0 0122 16.92z', label: 'Téléphone', val: '+222 45 25 XX XX' },
                      { bg: 'var(--gold-light)', icon: 'M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z', label: 'Adresse', val: 'AN-ETAT, Nouakchott\nRépublique Islamique de Mauritanie' },
                      { bg: 'var(--green-light)', icon: 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z', label: 'Horaires', val: 'Dim - Jeu: 08h00 - 16h00' }
                    ].map(item => (
                      <div key={item.label} style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                        <div style={{ width: '36px', height: '36px', borderRadius: 'var(--radius-sm)', background: item.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--green)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={item.icon} /></svg>
                        </div>
                        <div>
                          <div style={{ fontWeight: 700, color: 'var(--gray-900)', fontSize: '0.85rem' }}>{item.label}</div>
                          <div style={{ color: 'var(--gray-600)', fontSize: '0.82rem', whiteSpace: 'pre-line' }}>{item.val}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div style={{ background: 'linear-gradient(135deg, var(--green), var(--green-dark))', borderRadius: 'var(--radius-md)', padding: '24px', color: 'var(--white)' }}>
                    <div style={{ fontWeight: 700, fontSize: '1.05rem', marginBottom: '8px' }}>Besoin d'aide rapide ?</div>
                    <p style={{ fontSize: '0.85rem', opacity: 0.9, lineHeight: 1.5, margin: 0 }}>Consultez notre page d'information pour en savoir plus sur la plateforme RAE.</p>
                    <button onClick={() => navigate('/react/information')} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', marginTop: '14px', background: 'rgba(255,255,255,0.2)', color: 'var(--white)', padding: '10px 20px', borderRadius: 'var(--radius-sm)', fontWeight: 700, border: '1px solid rgba(255,255,255,0.3)', cursor: 'pointer', fontSize: '0.85rem', fontFamily: 'var(--font)', transition: 'background 0.2s' }}
                      onMouseOver={e => e.currentTarget.style.background = 'rgba(255,255,255,0.3)'}
                      onMouseOut={e => e.currentTarget.style.background = 'rgba(255,255,255,0.2)'}>
                      En savoir plus &rarr;
                    </button>
                  </div>
                </div>
              </div>
            </section>

          </main>
        </div>
      </div>
    </>
  )
}

export default DashboardPage
