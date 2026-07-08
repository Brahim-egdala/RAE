import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import ProfileModal from '../components/ProfileModal.jsx'
import { transformUser, apiFetch, clearAuthToken } from '../utils/api.js'
import { logoUrl } from '../utils/assets.js'

function GererUtilisateursPage() {
  const navigate = useNavigate()
  const [authUser, setAuthUser] = useState(null)
  const [profileOpen, setProfileOpen] = useState(false)
  const [allUsers, setAllUsers] = useState([])
  const [filterKeyword, setFilterKeyword] = useState('')
  const [filterRole, setFilterRole] = useState('')
  const [filterOrg, setFilterOrg] = useState('')
  const [orgOptions, setOrgOptions] = useState([])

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

  const admins = allUsers.filter(u => (u.role || '').toUpperCase() === 'ADMIN').length
  const regularUsers = allUsers.length - admins

  const handleLogout = async () => {
    if (window.confirm('Déconnecter ?')) {
      try { await apiFetch('/api/auth/logout', { method: 'POST' }) } catch {}
      clearAuthToken()
      localStorage.removeItem('authUser')
      navigate('/react/login')
    }
  }

  if (!authUser) return null

  const userFullName = authUser.fullName || authUser.full_name || ''
  const userInitials = getInitials(userFullName)
  const orgName = authUser.organization ? authUser.organization.name : (authUser.organizationName || '')
  const role = (authUser.role || '').toUpperCase()
  const isGlobalAdmin = role === 'GLOBAL_ADMIN'
  const isOrgAdmin = role === 'ORGANIZATION_ADMIN'
  const isAdmin = isGlobalAdmin || isOrgAdmin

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
                <span className="topbar-user-role">{authUser.role || '-'} • {orgName || 'Admin'}</span>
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
              <span className="section-badge badge-blue">{allUsers.length} utilisateur{allUsers.length > 1 ? 's' : ''}</span>
            </div>

            <div className="filters-bar">
              <input type="text" className="form-control" placeholder="Rechercher un utilisateur par nom ou email..." value={filterKeyword} onChange={(e) => setFilterKeyword(e.target.value)} />
              <select className="form-control" value={filterRole} onChange={(e) => setFilterRole(e.target.value)} style={{ flex: '0 1 auto' }}>
                <option value="">Tous les rôles</option>
                <option value="ADMIN">Admin</option>
                <option value="USER">Utilisateur</option>
              </select>
              <select className="form-control" value={filterOrg} onChange={(e) => setFilterOrg(e.target.value)} style={{ flex: '0 1 auto' }}>
                <option value="">Toutes les organisations</option>
                {orgOptions.map(o => <option key={o} value={o}>{o}</option>)}
              </select>
            </div>

            <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
              <div className="stat-card">
                <div className="stat-icon" style={{ background: 'var(--gold-light)', color: '#8a6d00' }}>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>
                </div>
                <div>
                  <div className="stat-value">{allUsers.length}</div>
                  <div className="stat-label">Total utilisateurs</div>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon" style={{ background: 'var(--green-light)', color: 'var(--green)' }}>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
                </div>
                <div>
                  <div className="stat-value">{admins}</div>
                  <div className="stat-label">Administrateurs</div>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon" style={{ background: 'var(--gold-light)', color: '#8a6d00' }}>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                </div>
                <div>
                  <div className="stat-value">{regularUsers}</div>
                  <div className="stat-label">Utilisateurs standard</div>
                </div>
              </div>
            </div>

            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Nom complet</th>
                    <th>Email</th>
                    <th>Rôle</th>
                    <th>Organisation</th>
                    <th style={{ textAlign: 'center' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {allUsers.length === 0
                    ? <tr><td colSpan="6" style={{ padding: '40px', textAlign: 'center', color: 'var(--gray-500)' }}>⏳ Chargement des utilisateurs...</td></tr>
                    : filteredUsers.length === 0
                      ? <tr><td colSpan="6" style={{ padding: '40px', textAlign: 'center', color: 'var(--gray-500)' }}>Aucun utilisateur trouvé.</td></tr>
                      : filteredUsers.map(u => {
                        const uOrgName = u.organization ? u.organization.name : (u.organizationName || '—')
                        const ini = getInitials(u.fullName || u.full_name || '')
                        return (
                          <tr key={u.id}>
                            <td style={{ color: 'var(--gray-500)', fontWeight: 600 }}>#{u.id || '-'}</td>
                            <td>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'var(--green)', color: 'var(--white)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', fontWeight: 700, flexShrink: 0 }}>{ini}</div>
                                <span style={{ fontWeight: 700, color: 'var(--gray-900)' }}>{u.fullName || u.full_name || '-'}</span>
                              </div>
                            </td>
                            <td style={{ color: 'var(--gray-600)' }}>{u.email || '-'}</td>
                            <td><span className={`tag ${(u.role || '').toUpperCase() === 'ADMIN' ? 'tag-admin' : 'tag-user'}`}>{u.role || '-'}</span></td>
                            <td style={{ color: 'var(--gray-600)', fontWeight: 500 }}>{uOrgName}</td>
                            <td style={{ textAlign: 'center' }}>
                              <button onClick={() => alert(`Détail utilisateur\n\nNom: ${u.fullName || u.full_name || '-'}\nEmail: ${u.email || '-'}\nRôle: ${u.role || '-'}\nOrganisation: ${u.organization ? u.organization.name : '-'}`)} className="btn btn-ghost btn-sm">Voir</button>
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
    </>
  )
}

export default GererUtilisateursPage
