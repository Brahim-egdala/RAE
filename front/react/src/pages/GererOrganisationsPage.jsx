import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import ProfileModal from '../components/ProfileModal.jsx'
import { transformApplicationList, transformUser, apiFetch, clearAuthToken } from '../utils/api.js'
import { logoUrl } from '../utils/assets.js'

/* ─────────────────────────────────────────────────────────────
   Confirm Modal Helper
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
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', zIndex: 2000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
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
   Toast Notification Helper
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

function GererOrganisationsPage() {
  const navigate = useNavigate()
  const [authUser, setAuthUser] = useState(null)
  const [profileOpen, setProfileOpen] = useState(false)
  const [allOrgs, setAllOrgs] = useState([])
  const [allApps, setAllApps] = useState([])
  const [filterKeyword, setFilterKeyword] = useState('')
  const [view, setView] = useState('list') // 'list' | 'detail' | 'form'

  /* ── Org Admin creation ── */
  const [orgAdminModalOpen, setOrgAdminModalOpen] = useState(false)
  const [orgAdminFormData, setOrgAdminFormData] = useState({ fullName: '', email: '', password: '', organizationId: '' })
  const [orgAdminFormLoading, setOrgAdminFormLoading] = useState(false)
  const [orgAdmins, setOrgAdmins] = useState([])
  const [orgAdminsFilter, setOrgAdminsFilter] = useState('')

  /* ── selected org for detail view ── */
  const [selectedOrg, setSelectedOrg] = useState(null)

  /* Form state */
  const [formData, setFormData] = useState({ id: '', name: '', description: '' })
  const [formTitle, setFormTitle] = useState('Nouvelle Organisation')
  const [formLoading, setFormLoading] = useState(false)

  /* Alert / Modal State */
  const [toast, setToast] = useState({ msg: '', type: 'success' })
  const [confirm, setConfirm] = useState({ open: false, title: '', message: '', onConfirm: null })

  const showToast = (msg, type = 'success') => setToast({ msg, type })
  const openConfirm = (title, message, onConfirm) => setConfirm({ open: true, title, message, onConfirm })
  const closeConfirm = () => setConfirm({ ...confirm, open: false })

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
    loadOrganizations()
    loadOrgAdmins()
  }, [])

  const loadOrganizations = () => {
    apiFetch('/api/organizations')
      .then(r => r.json())
      .then(res => {
        const orgs = Array.isArray(res) ? res : (res && Array.isArray(res.organizations) ? res.organizations : [])
        apiFetch('/api/applications')
          .then(r => r.json())
          .then(d => {
            const transformed = transformApplicationList(d)
            const apps = transformed.applications || (Array.isArray(d) ? d : [])
            setAllApps(apps)
            const orgMap = {}
            orgs.forEach(org => {
              orgMap[org.id] = {
                id: org.id,
                name: org.name || '—',
                description: org.description || 'Aucune description disponible.',
                apps: [],
                memberCount: 0
              }
            })
            apps.forEach(app => {
              const orgId = app.organization ? app.organization.id : null
              if (orgId && orgMap[orgId]) {
                orgMap[orgId].apps.push(app)
              }
            })
            setAllOrgs(Object.values(orgMap))
          })
          .catch(() => {
            const orgMap = {}
            orgs.forEach(org => {
              orgMap[org.id] = {
                id: org.id,
                name: org.name || '—',
                description: org.description || 'Aucune description disponible.',
                apps: [],
                memberCount: 0
              }
            })
            setAllOrgs(Object.values(orgMap))
          })
      })
      .catch(() => {
        showToast('Erreur lors du chargement des organisations.', 'error')
      })
  }

  const loadOrgAdmins = () => {
    apiFetch('/api/users')
      .then(r => r.json())
      .then(d => {
        let users = []
        if (d.success) users = (d.users || []).map(transformUser)
        else if (Array.isArray(d)) users = d.map(transformUser)
        const admins = users.filter(u => (u.role || '').toUpperCase() === 'ORGANIZATION_ADMIN')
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
      .catch(() => {})
  }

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

  const filteredOrgs = allOrgs.filter(o =>
    !filterKeyword || o.name.toLowerCase().includes(filterKeyword.toLowerCase()) || o.description.toLowerCase().includes(filterKeyword.toLowerCase())
  )

  const filteredOrgAdmins = orgAdmins.filter(u => {
    const name = u.fullName || u.full_name || ''
    return !orgAdminsFilter ||
      name.toLowerCase().includes(orgAdminsFilter.toLowerCase()) ||
      (u.email || '').toLowerCase().includes(orgAdminsFilter.toLowerCase())
  })

  const showOrgDetail = (orgId) => {
    const org = allOrgs.find(o => o.id === orgId)
    if (!org) return
    setSelectedOrg(org)
    setView('detail')
  }

  const openForm = (org = null) => {
    if (org) {
      setFormData({
        id: org.id,
        name: org.name,
        description: org.description === 'Aucune description disponible.' ? '' : org.description
      })
      setFormTitle('Modifier l\'organisation')
    } else {
      setFormData({ id: '', name: '', description: '' })
      setFormTitle('Nouvelle Organisation')
    }
    setView('form')
  }

  const saveOrg = async (e) => {
    e.preventDefault()
    if (!formData.name.trim()) {
      showToast('Le nom de l\'organisation est obligatoire.', 'error')
      return
    }
    setFormLoading(true)
    const payload = {
      name: formData.name,
      description: formData.description
    }
    const url = formData.id ? `/api/organizations/${formData.id}` : '/api/organizations'
    const method = formData.id ? 'PUT' : 'POST'
    try {
      const res = await apiFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
      if (res.ok) {
        showToast(formData.id ? 'Organisation modifiée avec succès !' : 'Organisation créée avec succès !')
        setView('list')
        loadOrganizations()
      } else {
        const d = await res.json()
        showToast(d.error || d.message || 'Erreur lors de la sauvegarde.', 'error')
      }
    } catch {
      showToast('Une erreur serveur est survenue.', 'error')
    }
    setFormLoading(false)
  }

  const deleteOrg = (org) => {
    openConfirm(
      'Supprimer l\'organisation',
      `Êtes-vous sûr de vouloir supprimer "${org.name}" ? Toutes ses applications associées seront détachées de cette organisation. Cette action est irréversible.`,
      async () => {
        closeConfirm()
        try {
          const res = await apiFetch(`/api/organizations/${org.id}`, { method: 'DELETE' })
          if (res.status === 204 || res.ok) {
            showToast('Organisation supprimée avec succès !')
            setView('list')
            loadOrganizations()
          } else {
            showToast('Impossible de supprimer cette organisation.', 'error')
          }
        } catch {
          showToast('Une erreur serveur est survenue.', 'error')
        }
      }
    )
  }

  const statusLabel = (status) => status === 'ACTIVE' ? 'Actif' : (status === 'MAINTENANCE' ? 'Maintenance' : (status || 'Inconnu'))
  const totalMembers = allOrgs.reduce((sum, o) => sum + o.apps.length, 0)

  const handleLogout = async () => {
    openConfirm('Déconnexion', 'Voulez-vous vraiment vous déconnecter ?', async () => {
      closeConfirm()
      clearAuthToken()
      localStorage.removeItem('authUser')
      const { logout } = await import('../utils/auth.js')
      logout()
    })
  }

  const getInitials = (name) => {
    if (!name) return '?'
    const parts = name.trim().split(/\s+/)
    return parts.length >= 2 ? (parts[0][0] + parts[1][0]).toUpperCase() : parts[0].substring(0, 2).toUpperCase()
  }

  if (!authUser) return null

  const userFullName = authUser.fullName || authUser.full_name || ''
  const userInitials = getInitials(userFullName)
  const orgName = authUser.organization ? authUser.organization.name : (authUser.organizationName || '')
  const role = (authUser.role || '').toUpperCase()
  const isGlobalAdmin = role === 'GLOBAL_ADMIN'
  const isOrgAdmin = role === 'ORGANIZATION_ADMIN'

  const menuItems = [
    { id: 'dashboard', icon: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6', label: 'TABLEAU DE BORD', path: '/react/dashboard' },
    { id: 'applications', icon: 'M12 18h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z', label: 'APPLICATIONS', path: '/react/dashboard' },
    { id: 'organizations', icon: 'M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4', label: 'ORGANISATIONS', path: '/react/gerer-organisations' },
    { id: 'contact', icon: 'M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z', label: 'CONTACT', path: '/react/dashboard' },
    { id: 'users', icon: 'M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z', label: 'UTILISATEURS', path: '/react/gerer-utilisateurs' },
    { id: 'notifications', icon: 'M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9', label: 'NOTIFICATIONS', path: '/react/dashboard' }
  ]

  return (
    <>
      <Toast msg={toast.msg} type={toast.type} onClose={() => setToast({ msg: '', type: 'success' })} />
      <ConfirmModal
        open={confirm.open}
        title={confirm.title}
        message={confirm.message}
        onConfirm={confirm.onConfirm}
        onCancel={closeConfirm}
      />

      <div className="app-layout">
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
          <aside className="sidebar">
            <nav className="sidebar-menu">
              {menuItems.map(item => (
                <button
                  key={item.id}
                  className={`menu-item${item.id === 'organizations' ? ' active' : ''}`}
                  onClick={() => navigate(item.path)}
                >
                  <svg className="menu-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d={item.icon} />
                  </svg>
                  <span>{item.label}</span>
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

          <main className="main-content">

            {/* ── LIST VIEW ── */}
            {view === 'list' && (
              <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
                <div className="section-header">
                  <div>
                    <div className="section-title">Gérer les Organisations</div>
                    <div className="section-subtitle">Liste complète des organisations enregistrées sur la plateforme RAE.</div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    {isGlobalAdmin && (
                      <>
                        <button onClick={() => { setOrgAdminFormData({ fullName: '', email: '', password: '', organizationId: '' }); setOrgAdminModalOpen(true) }} className="btn btn-outline">
                          + Créer un Admin
                        </button>
                        <button onClick={() => openForm()} className="btn btn-primary">
                          + Nouvelle Organisation
                        </button>
                      </>
                    )}
                    <span className="section-badge badge-gold">{allOrgs.length} organisation{allOrgs.length > 1 ? 's' : ''}</span>
                  </div>
                </div>

                <div className="filters-bar">
                  <input type="text" className="form-control" placeholder="Rechercher une organisation..." value={filterKeyword} onChange={(e) => setFilterKeyword(e.target.value)} />
                </div>

                <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
                  <div className="stat-card">
                    <div className="stat-icon" style={{ background: 'var(--gold-light)', color: '#8a6d00' }}>
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/></svg>
                    </div>
                    <div>
                      <div className="stat-value">{allOrgs.length}</div>
                      <div className="stat-label">Total organisations</div>
                    </div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-icon" style={{ background: 'var(--green-light)', color: 'var(--green)' }}>
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="3" width="20" height="14" rx="2" ry="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>
                    </div>
                    <div>
                      <div className="stat-value">{allApps.length}</div>
                      <div className="stat-label">Applications totales</div>
                    </div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-icon" style={{ background: 'var(--gold-light)', color: '#8a6d00' }}>
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>
                    </div>
                    <div>
                      <div className="stat-value">{totalMembers}</div>
                      <div className="stat-label">Membres total</div>
                    </div>
                  </div>
                </div>

                <div className="cards-grid">
                  {allOrgs.length === 0 && <div className="empty-state"><div className="empty-state-icon">⏳</div><div className="empty-state-text">Chargement des organisations...</div></div>}
                  {filteredOrgs.length === 0 && allOrgs.length > 0 && <div className="empty-state"><div className="empty-state-icon">🔍</div><div className="empty-state-text">Aucune organisation trouvée.</div></div>}
                  {filteredOrgs.map(org => {
                    const appCount = org.apps.length
                    return (
                      <div key={org.id} onClick={() => showOrgDetail(org.id)} className="card card-hover" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '14px', position: 'relative' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#8a6d00" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
                          <span className="tag tag-maintenance">{appCount} app{appCount > 1 ? 's' : ''}</span>
                        </div>
                        <div style={{ fontWeight: 800, color: 'var(--gray-900)', fontSize: '1.15rem', lineHeight: 1.3 }}>{org.name}</div>
                        <div style={{ color: 'var(--gray-600)', fontSize: '0.9rem', lineHeight: 1.5, flex: 1 }}>{org.description.length > 100 ? org.description.substring(0, 100) + '…' : org.description}</div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '8px', borderTop: '1px solid var(--gray-200)', paddingTop: '14px' }}>
                          <span style={{ fontSize: '0.85rem', color: 'var(--gray-600)', fontWeight: 600 }}>
                            {appCount} application{appCount > 1 ? 's' : ''}
                          </span>
                          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                            {isGlobalAdmin && (
                              <>
                                <button className="btn btn-ghost btn-sm" style={{ padding: '4px 8px' }} onClick={(e) => { e.stopPropagation(); openForm(org) }}>Modifier</button>
                                <button className="btn btn-sm" style={{ background: 'var(--red-light)', color: 'var(--red)', border: '1px solid var(--red)', padding: '4px 8px', fontSize: '0.78rem' }} onClick={(e) => { e.stopPropagation(); deleteOrg(org) }}>Supprimer</button>
                              </>
                            )}
                            <span style={{ fontSize: '0.82rem', color: 'var(--green)', fontWeight: 700, marginLeft: '4px' }}>Voir &rarr;</span>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>

                {/* ── ORG ADMIN LIST (visible only to GA) ── */}
                {isGlobalAdmin && (
                  <div style={{ marginTop: '32px' }}>
                    <div className="section-header">
                      <div>
                        <div className="section-title">Admins d'Organisation</div>
                        <div className="section-subtitle">Comptes administrateurs rattachés aux organisations.</div>
                      </div>
                      <span className="section-badge badge-blue">{orgAdmins.length} admin{orgAdmins.length > 1 ? 's' : ''}</span>
                    </div>
                    <div className="filters-bar">
                      <input type="text" className="form-control" placeholder="Rechercher un admin par nom ou email..." value={orgAdminsFilter} onChange={e => setOrgAdminsFilter(e.target.value)} />
                    </div>
                    <div className="table-container">
                      <table className="table">
                        <thead>
                          <tr>
                            <th>ID</th>
                            <th>Nom complet</th>
                            <th>Email</th>
                            <th>Organisation</th>
                            <th style={{ textAlign: 'center' }}>Statut</th>
                          </tr>
                        </thead>
                        <tbody>
                          {orgAdmins.length === 0
                            ? <tr><td colSpan="5" style={{ padding: '40px', textAlign: 'center', color: 'var(--gray-500)' }}>⏳ Chargement...</td></tr>
                            : filteredOrgAdmins.length === 0
                              ? <tr><td colSpan="5" style={{ padding: '40px', textAlign: 'center', color: 'var(--gray-500)' }}>Aucun admin trouvé.</td></tr>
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
                                        <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: isActive ? 'var(--green)' : 'var(--gray-400)', color: 'var(--white)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', fontWeight: 700, flexShrink: 0 }}>{ini}</div>
                                        <span style={{ fontWeight: 700, color: 'var(--gray-900)' }}>{uName}</span>
                                      </div>
                                    </td>
                                    <td style={{ color: 'var(--gray-600)' }}>{u.email || '-'}</td>
                                    <td style={{ color: 'var(--gray-600)', fontWeight: 500 }}>{uOrg}</td>
                                    <td style={{ textAlign: 'center' }}><span className={`tag ${isActive ? 'tag-active' : 'tag-inactive'}`}>{isActive ? 'Actif' : 'Bloqué'}</span></td>
                                  </tr>
                                )
                              })
                          }
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ── DETAIL VIEW ── */}
            {view === 'detail' && selectedOrg && (
              <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '20px', flexShrink: 0 }}>
                  <button className="btn-back" onClick={() => setView('list')}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
                    Retour
                  </button>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '1.6rem', fontWeight: 700, color: 'var(--gray-900)' }}>{selectedOrg.name}</div>
                    <div style={{ fontSize: '0.9rem', color: 'var(--gray-600)', marginTop: '4px' }}>{selectedOrg.apps.length} application{selectedOrg.apps.length > 1 ? 's' : ''} enregistrée{selectedOrg.apps.length > 1 ? 's' : ''}</div>
                  </div>
                  {isGlobalAdmin && (
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button className="btn btn-outline btn-sm" onClick={() => openForm(selectedOrg)}>Modifier</button>
                      <button className="btn btn-sm" style={{ background: 'var(--red)', color: 'var(--white)', border: 'none' }} onClick={() => deleteOrg(selectedOrg)}>Supprimer</button>
                    </div>
                  )}
                </div>
                <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '18px' }}>
                  <div className="detail-section">
                    <div className="detail-section-title">Description</div>
                    <p style={{ color: 'var(--gray-700)', fontSize: '0.95rem', lineHeight: 1.7 }}>{selectedOrg.description}</p>
                  </div>
                  <div className="detail-section">
                    <div className="detail-section-title">Applications de l'organisation</div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '12px' }}>
                      {selectedOrg.apps.length === 0
                        ? <span style={{ color: 'var(--gray-500)', fontSize: '0.9rem' }}>Aucune application enregistrée.</span>
                        : selectedOrg.apps.map(app => (
                          <div key={app.id} className="card" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                              {app.logoUrl
                                ? <img src={app.logoUrl} alt="" style={{ width: 28, height: 28, borderRadius: 6, objectFit: 'cover', flexShrink: 0 }} />
                                : <div style={{ width: 28, height: 28, borderRadius: 6, background: 'var(--green-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--green)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="3" width="20" height="14" rx="2" ry="2" /><line x1="8" y1="21" x2="16" y2="21" /><line x1="12" y1="17" x2="12" y2="21" /></svg>
                                  </div>}
                              <span style={{ fontWeight: 700, color: 'var(--gray-900)', fontSize: '0.95rem', flex: 1 }}>{app.name || '—'}</span>
                              <span className={`tag tag-${(app.status || '').toLowerCase() === 'active' ? 'active' : (app.status || '').toLowerCase() === 'maintenance' ? 'maintenance' : 'inactive'}`} style={{ fontSize: '0.72rem' }}>{statusLabel(app.status)}</span>
                            </div>
                            <div style={{ color: 'var(--gray-600)', fontSize: '0.82rem', lineHeight: 1.4 }}>{app.description ? (app.description.length > 80 ? app.description.substring(0, 80) + '…' : app.description) : '—'}</div>
                            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '4px' }}>
                              <span className="tech-tag" style={{ background: 'var(--gold-light)', color: '#8a6d00', border: 'none' }}>v{app.version || '1.0'}</span>
                              <span className="tech-tag" style={{ background: 'var(--gold-light)', color: '#8a6d00', border: 'none' }}>{app.criticality || '—'}</span>
                            </div>
                          </div>
                        ))
                      }
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ── FORM VIEW (Create/Update) ── */}
            {view === 'form' && (
              <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, width: '100%' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '20px', flexShrink: 0 }}>
                  <button className="btn-back" onClick={() => setView(formData.id ? 'detail' : 'list')}>Annuler</button>
                  <div className="section-title" style={{ margin: 0, fontSize: '1.4rem' }}>{formTitle}</div>
                </div>
                <div className="card" style={{ flex: 1, overflowY: 'auto', padding: '28px' }}>
                  <form onSubmit={saveOrg} style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '600px' }}>
                    <div>
                      <label className="form-label">Nom de l'organisation <span className="form-required">*</span></label>
                      <input
                        type="text"
                        className="form-control"
                        required
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder="Ex: AN-ETAT"
                      />
                    </div>
                    <div>
                      <label className="form-label">Description</label>
                      <textarea
                        className="form-control"
                        rows="5"
                        value={formData.description}
                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        placeholder="Décrivez brièvement le rôle ou l'entité de cette organisation..."
                      ></textarea>
                    </div>
                    <div style={{ display: 'flex', gap: '12px', marginTop: '8px' }}>
                      <button type="submit" className="btn btn-primary" disabled={formLoading}>
                        {formLoading ? <><span className="btn-spinner"></span>Enregistrement...</> : 'Enregistrer'}
                      </button>
                      <button type="button" className="btn btn-ghost" onClick={() => setView(formData.id ? 'detail' : 'list')}>
                        Annuler
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            <div className="main-footer">
              <span>RAE — Référentiel des Applications et Services en Mauritanie</span>
              <span>&copy; 2026 Tous droits réservés</span>
            </div>
          </main>
        </div>
      </div>

      {/* ── Create Org Admin Modal ── */}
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
                  {allOrgs.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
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
    </>
  )
}

export default GererOrganisationsPage
