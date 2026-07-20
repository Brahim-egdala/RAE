import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import ProfileModal from '../components/ProfileModal.jsx'
import { transformUser, apiFetch, clearAuthToken } from '../utils/api.js'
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

function GererUtilisateursPage() {
  const navigate = useNavigate()
  const [authUser, setAuthUser] = useState(null)
  const [profileOpen, setProfileOpen] = useState(false)
  const [allUsers, setAllUsers] = useState([])
  const [filterKeyword, setFilterKeyword] = useState('')
  const [filterRole, setFilterRole] = useState('')
  const [filterOrg, setFilterOrg] = useState('')
  const [orgOptions, setOrgOptions] = useState([])

  /* ── User creation modal (for ORG_ADMIN) ── */
  const [createUserModalOpen, setCreateUserModalOpen] = useState(false)
  const [createUserFormData, setCreateUserFormData] = useState({ fullName: '', email: '', password: '', permission: 'VIEW_ONLY' })
  const [createUserFormLoading, setCreateUserFormLoading] = useState(false)

  /* ── Edit permission modal ── */
  const [editPermModalOpen, setEditPermModalOpen] = useState(false)
  const [editPermTarget, setEditPermTarget] = useState(null)
  const [editPermValue, setEditPermValue] = useState('VIEW_ONLY')
  const [editPermLoading, setEditPermLoading] = useState(false)

  /* ── Block/Unblock loading tracking ── */
  const [togglingUserId, setTogglingUserId] = useState(null)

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
    loadUsers()
  }, [])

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
            const orgNames = []
            users.forEach(u => {
              const on = u.organization ? u.organization.name : null
              if (on && !orgNames.includes(on)) orgNames.push(on)
            })
            setOrgOptions(orgNames.sort())
          })
          .catch(() => {
            setAllUsers(users)
            const orgNames = []
            users.forEach(u => {
              const on = u.organization ? u.organization.name : null
              if (on && !orgNames.includes(on)) orgNames.push(on)
            })
            setOrgOptions(orgNames.sort())
          })
      })
      .catch(() => {})
  }

  const createUser = async (e) => {
    e.preventDefault()
    const oid = authUser.organization ? authUser.organization.id : null
    if (!oid) { showToast('Organisation non trouvée.', 'error'); return }
    setCreateUserFormLoading(true)
    try {
      const payload = { fullName: createUserFormData.fullName, email: createUserFormData.email, password: createUserFormData.password, role: 'USER', permission: createUserFormData.permission, organizationId: oid }
      const res = await apiFetch('/api/users', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      if (res.ok) {
        showToast('Utilisateur créé avec succès !')
        setCreateUserModalOpen(false)
        setCreateUserFormData({ fullName: '', email: '', password: '', permission: 'VIEW_ONLY' })
        loadUsers()
      } else {
        try { const d = await res.json(); showToast('Erreur: ' + (d.error || d.message || 'Échec'), 'error') } catch { showToast('Erreur serveur.', 'error') }
      }
    } catch { showToast('Erreur serveur.', 'error') }
    setCreateUserFormLoading(false)
  }

  const toggleBlockUser = async (u) => {
    const isActive = u.active !== false
    const action = isActive ? 'bloquer' : 'débloquer'
    openConfirm(
      `${isActive ? 'Bloquer' : 'Débloquer'} l'utilisateur`,
      `Êtes-vous sûr de vouloir ${action} le compte de "${u.fullName || u.full_name}" ?`,
      async () => {
        closeConfirm()
        setTogglingUserId(u.id)
        try {
          const endpoint = isActive ? '/deactivate' : '/activate'
          const res = await apiFetch('/api/users/' + u.id + endpoint, { method: 'PUT' })
          if (res.ok) { showToast(`Utilisateur ${isActive ? 'bloqué' : 'débloqué'}.`); loadUsers() }
          else { try { const d = await res.json(); showToast('Erreur: ' + (d.error || d.message || 'Échec'), 'error') } catch { showToast('Erreur serveur.', 'error') } }
        } catch { showToast('Erreur serveur.', 'error') }
        setTogglingUserId(null)
      }
    )
  }

  const openEditPermission = (u) => {
    setEditPermTarget(u)
    setEditPermValue(u.permission || 'VIEW_ONLY')
    setEditPermModalOpen(true)
  }

  const savePermission = async (e) => {
    e.preventDefault()
    if (!editPermTarget) return
    setEditPermLoading(true)
    try {
      const res = await apiFetch('/api/users/' + editPermTarget.id + '/permission', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ permission: editPermValue })
      })
      if (res.ok) {
        showToast('Permission modifiée avec succès !')
        setEditPermModalOpen(false)
        setEditPermTarget(null)
        loadUsers()
      } else {
        try { const d = await res.json(); showToast('Erreur: ' + (d.error || d.message || 'Échec'), 'error') } catch { showToast('Erreur serveur.', 'error') }
      }
    } catch { showToast('Erreur serveur.', 'error') }
    setEditPermLoading(false)
  }

  const getInitials = (name) => {
    if (!name) return '?'
    const parts = name.trim().split(/\s+/)
    return parts.length >= 2 ? (parts[0][0] + parts[1][0]).toUpperCase() : parts[0].substring(0, 2).toUpperCase()
  }

  const filteredUsers = allUsers.filter(u => {
    const matchK = !filterKeyword || (u.fullName || u.full_name || '').toLowerCase().includes(filterKeyword.toLowerCase()) || (u.email || '').toLowerCase().includes(filterKeyword.toLowerCase())
    const matchR = !filterRole || (u.role || '').toLowerCase() === filterRole.toLowerCase()
    const matchO = !filterOrg || (u.organization && u.organization.name === filterOrg)
    return matchK && matchR && matchO
  })

  const role = (authUser?.role || '').toUpperCase()
  const isGlobalAdmin = role === 'GLOBAL_ADMIN'
  const isOrgAdmin = role === 'ORGANIZATION_ADMIN'

  const handleLogout = async () => {
    if (window.confirm('Déconnecter ?')) {
      clearAuthToken()
      localStorage.removeItem('authUser')
      const { logout } = await import('../utils/auth.js')
      logout()
    }
  }

  if (!authUser) return null

  const userFullName = authUser.fullName || authUser.full_name || ''
  const userInitials = getInitials(userFullName)
  const orgName = authUser.organization ? authUser.organization.name : (authUser.organizationName || '')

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
                  className={`menu-item${item.id === 'users' ? ' active' : ''}`}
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
            <div className="section-header">
              <div>
                <div className="section-title">Gérer les Utilisateurs</div>
                <div className="section-subtitle">Liste complète des utilisateurs enregistrés sur la plateforme RAE.</div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                {(isOrgAdmin || isGlobalAdmin) && (
                  <button onClick={() => { setCreateUserFormData({ fullName: '', email: '', password: '', permission: 'VIEW_ONLY' }); setCreateUserModalOpen(true) }} className="btn btn-primary">
                    + Créer un Utilisateur
                  </button>
                )}
                <span className="section-badge badge-blue">{allUsers.length} utilisateur{allUsers.length > 1 ? 's' : ''}</span>
              </div>
            </div>

            <div className="filters-bar">
              <input type="text" className="form-control" placeholder="Rechercher un utilisateur par nom ou email..." value={filterKeyword} onChange={(e) => setFilterKeyword(e.target.value)} />
              <select className="form-control" value={filterRole} onChange={(e) => setFilterRole(e.target.value)} style={{ flex: '0 1 auto' }}>
                <option value="">Tous les rôles</option>
                <option value="GLOBAL_ADMIN">GLOBAL_ADMIN</option>
                <option value="ORGANIZATION_ADMIN">ORGANIZATION_ADMIN</option>
                <option value="USER">Utilisateur</option>
              </select>
              <select className="form-control" value={filterOrg} onChange={(e) => setFilterOrg(e.target.value)} style={{ flex: '0 1 auto' }}>
                <option value="">Toutes les organisations</option>
                {orgOptions.map(o => <option key={o} value={o}>{o}</option>)}
              </select>
            </div>

            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Nom complet</th>
                    <th>Email</th>
                    <th>Rôle</th>
                    <th>Permission</th>
                    <th>Organisation</th>
                    <th style={{ textAlign: 'center' }}>Statut</th>
                    <th style={{ textAlign: 'center' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {allUsers.length === 0
                    ? <tr><td colSpan="8" style={{ padding: '40px', textAlign: 'center', color: 'var(--gray-500)' }}>⏳ Chargement des utilisateurs...</td></tr>
                    : filteredUsers.length === 0
                      ? <tr><td colSpan="8" style={{ padding: '40px', textAlign: 'center', color: 'var(--gray-500)' }}>Aucun utilisateur trouvé.</td></tr>
                      : filteredUsers.map(u => {
                        const uOrgName = u.organization ? u.organization.name : (u.organizationName || '—')
                        const ini = getInitials(u.fullName || u.full_name || '')
                        const isActive = u.active !== false
                        const uRole = (u.role || '').toUpperCase()
                        return (
                          <tr key={u.id}>
                            <td style={{ color: 'var(--gray-500)', fontWeight: 600 }}>#{u.id || '-'}</td>
                            <td>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: isActive ? 'var(--green)' : 'var(--gray-400)', color: 'var(--white)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', fontWeight: 700, flexShrink: 0 }}>{ini}</div>
                                <span style={{ fontWeight: 700, color: 'var(--gray-900)' }}>{u.fullName || u.full_name || '-'}</span>
                              </div>
                            </td>
                            <td style={{ color: 'var(--gray-600)' }}>{u.email || '-'}</td>
                            <td>
                              <span className={`tag ${uRole === 'GLOBAL_ADMIN' ? 'tag-admin' : uRole === 'ORGANIZATION_ADMIN' ? 'tag-admin' : 'tag-user'}`}>
                                {u.role || '-'}
                              </span>
                            </td>
                            <td style={{ color: 'var(--gray-600)' }}>{u.permission || '-'}</td>
                            <td style={{ color: 'var(--gray-600)', fontWeight: 500 }}>{uOrgName}</td>
                            <td style={{ textAlign: 'center' }}>
                              <span className={`tag ${isActive ? 'tag-active' : 'tag-inactive'}`}>{isActive ? 'Actif' : 'Bloqué'}</span>
                            </td>
                            <td style={{ textAlign: 'center' }}>
                              <div style={{ display: 'flex', gap: '6px', justifyContent: 'center', flexWrap: 'wrap' }}>
                                {(isOrgAdmin || isGlobalAdmin) && uRole !== 'GLOBAL_ADMIN' && (
                                  <>
                                    <button
                                      className="btn btn-ghost btn-sm"
                                      onClick={() => openEditPermission(u)}
                                      style={{ fontWeight: 600 }}
                                    >
                                      Modifier
                                    </button>
                                    <button
                                      className="btn btn-sm"
                                      disabled={togglingUserId === u.id}
                                      style={{ background: isActive ? 'var(--red-light)' : '#e8f5e9', color: isActive ? 'var(--red)' : 'var(--green)', border: '1px solid ' + (isActive ? 'var(--red)' : 'var(--green)'), padding: '5px 12px', borderRadius: 'var(--radius-sm)', fontWeight: 700, cursor: togglingUserId === u.id ? 'not-allowed' : 'pointer', fontSize: '0.78rem', opacity: togglingUserId === u.id ? 0.6 : 1 }}
                                      onClick={() => toggleBlockUser(u)}
                                    >
                                      {togglingUserId === u.id ? <><span className="btn-spinner"></span>...</> : (isActive ? 'Bloquer' : 'Débloquer')}
                                    </button>
                                  </>
                                )}
                              </div>
                            </td>
                          </tr>
                        )
                      })
                  }
                </tbody>
              </table>
            </div>

            <div className="main-footer">
              <span>RAE — Référentiel des Applications et Services en Mauritanie</span>
              <span>&copy; 2026 Tous droits réservés</span>
            </div>
          </main>
        </div>
      </div>

      {/* ── Edit Permission Modal ── */}
      {editPermModalOpen && editPermTarget && (
        <div key="edit-perm-modal" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 2000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ background: 'var(--white)', borderRadius: 'var(--radius-lg)', padding: '32px', maxWidth: '440px', width: '92%', boxShadow: 'var(--shadow-lg)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
              <div style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--gray-900)' }}>Modifier la permission</div>
              <button onClick={() => { setEditPermModalOpen(false); setEditPermTarget(null) }} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--gray-500)', fontSize: '1.4rem', lineHeight: 1 }}>×</button>
            </div>
            <div style={{ marginBottom: '16px', padding: '12px 16px', background: 'var(--gray-50)', borderRadius: 'var(--radius-md)', display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <span style={{ fontSize: '0.85rem', color: 'var(--gray-500)', fontWeight: 600 }}>Utilisateur</span>
              <span style={{ fontWeight: 700, color: 'var(--gray-900)' }}>{editPermTarget.fullName || editPermTarget.full_name || '-'}</span>
              <span style={{ fontSize: '0.85rem', color: 'var(--gray-600)' }}>{editPermTarget.email || '-'}</span>
            </div>
            <form onSubmit={savePermission} autoComplete="off" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label className="form-label">Permission <span className="form-required">*</span></label>
                <select className="form-control" required
                  value={editPermValue}
                  onChange={e => setEditPermValue(e.target.value)}>
                  <option value="VIEW_ONLY">Consultation seule (VIEW_ONLY)</option>
                  <option value="VIEW_AND_EDIT">Consultation et Modification (VIEW_AND_EDIT)</option>
                </select>
              </div>
              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '8px' }}>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setEditPermModalOpen(false); setEditPermTarget(null) }}>Annuler</button>
                <button type="submit" className="btn btn-primary" disabled={editPermLoading} style={{ opacity: editPermLoading ? 0.7 : 1 }}>
                  {editPermLoading ? <><span className="btn-spinner"></span>Enregistrement...</> : 'Enregistrer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Create User Modal ── */}
      {createUserModalOpen && (
        <div key="create-user-modal" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 2000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ background: 'var(--white)', borderRadius: 'var(--radius-lg)', padding: '32px', maxWidth: '480px', width: '92%', boxShadow: 'var(--shadow-lg)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
              <div style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--gray-900)' }}>Créer un Utilisateur</div>
              <button onClick={() => { setCreateUserFormData({ fullName: '', email: '', password: '', permission: 'VIEW_ONLY' }); setCreateUserModalOpen(false) }} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--gray-500)', fontSize: '1.4rem', lineHeight: 1 }}>×</button>
            </div>
            <form onSubmit={createUser} autoComplete="off" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label className="form-label">Nom complet <span className="form-required">*</span></label>
                <input type="text" className="form-control" required placeholder="Ex: Mohamed Ahmed"
                  value={createUserFormData.fullName}
                  onChange={e => setCreateUserFormData({ ...createUserFormData, fullName: e.target.value })} />
              </div>
              <div>
                <label className="form-label">Email <span className="form-required">*</span></label>
                <input type="email" className="form-control" required placeholder="mohamed@organisation.mr"
                  value={createUserFormData.email}
                  onChange={e => setCreateUserFormData({ ...createUserFormData, email: e.target.value })} />
              </div>
              <div>
                <label className="form-label">Mot de passe <span className="form-required">*</span></label>
                <input type="password" className="form-control" required placeholder="Minimum 8 caractères" autoComplete="new-password"
                  value={createUserFormData.password}
                  onChange={e => setCreateUserFormData({ ...createUserFormData, password: e.target.value })} />
              </div>
              <div>
                <label className="form-label">Permission <span className="form-required">*</span></label>
                <select className="form-control" required
                  value={createUserFormData.permission}
                  onChange={e => setCreateUserFormData({ ...createUserFormData, permission: e.target.value })}>
                  <option value="VIEW_ONLY">Consultation seule (VIEW_ONLY)</option>
                  <option value="VIEW_AND_EDIT">Consultation et Modification (VIEW_AND_EDIT)</option>
                </select>
              </div>
              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '8px' }}>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setCreateUserFormData({ fullName: '', email: '', password: '', permission: 'VIEW_ONLY' }); setCreateUserModalOpen(false) }}>Annuler</button>
                <button type="submit" className="btn btn-primary" disabled={createUserFormLoading} style={{ opacity: createUserFormLoading ? 0.7 : 1 }}>
                  {createUserFormLoading ? <><span className="btn-spinner"></span>Création...</> : 'Créer le compte'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}

export default GererUtilisateursPage
