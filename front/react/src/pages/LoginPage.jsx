import React, { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import PublicNavbar from '../components/PublicNavbar.jsx'
import PublicFooter from '../components/PublicFooter.jsx'
import { initKeycloak, getKeycloak, login, logout } from '../utils/auth.js'
import { transformUser, setAuthToken } from '../utils/api.js'
import { logoUrl } from '../utils/assets.js'

function LoginPage() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showForgotMsg, setShowForgotMsg] = useState(false)

  const finalizeLogin = useCallback(async (authenticated) => {
    if (!authenticated) {
      setLoading(false)
      return
    }
    try {
      const kc = getKeycloak()
      const token = kc?.token
      const res = await fetch('/api/auth/me', {
        headers: token ? { 'Authorization': `Bearer ${token}` } : {}
      })
      if (!res.ok) {
        const text = await res.text()
        if (text.includes('ACCOUNT_SUSPENDED')) {
          setError('Votre compte a été suspendu. Veuillez contacter l\'administrateur.')
          try { logout() } catch {}
          return
        } else if (text.includes('Utilisateur introuvable')) {
          setError('Aucun compte associé à cet email. Contactez un administrateur.')
        } else {
          setError('Erreur de connexion')
        }
        setLoading(false)
        return
      }
      const userData = await res.json()
      let user = userData
      if (user.organizationId) {
        try {
          const orgRes = await fetch('/api/organizations/' + user.organizationId)
          if (orgRes.ok) {
            const org = await orgRes.json()
            user.organization = org
          }
        } catch { /* ignore */ }
      }
      if (kc?.token) setAuthToken(kc.token)
      localStorage.setItem('authUser', JSON.stringify(transformUser(user)))
      navigate('/react/dashboard', { replace: true })
    } catch {
      setError('Erreur de connexion au serveur')
      setLoading(false)
    }
  }, [navigate])

  useEffect(() => {
    initKeycloak().then(finalizeLogin)
  }, [finalizeLogin])

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
        <PublicNavbar activePage="login" />
        <div className="login-wrapper">
          <div className="login-container">
            <div className="login-brand-section" style={{ width: '100%', justifyContent: 'center', alignItems: 'center', display: 'flex', flexDirection: 'column' }}>
              <div className="login-brand-emblem">
                <img src={logoUrl} alt="RIM" width="100" height="100" />
              </div>
              <div style={{ marginTop: '20px', color: 'var(--gray-500)' }}>Connexion en cours...</div>
            </div>
          </div>
        </div>
        <PublicFooter />
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <PublicNavbar activePage="login" />
      <div className="login-wrapper">
        <div className="login-container">
          <div className="login-form-section">
            <div className="login-card">
              <div className="login-card-title">Connexion</div>
              <div className="login-card-subtitle">Accédez à votre espace RAE</div>

              {error ? (
                <div className="error-box" style={{ marginBottom: '16px' }}>
                  <div>{error}</div>
                </div>
              ) : null}

              <button type="button" className="btn btn-primary" onClick={login} style={{ width: '100%', justifyContent: 'center', padding: '12px' }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><polyline points="10 17 15 12 10 7"/><line x1="15" y1="12" x2="3" y2="12"/></svg>
                Se connecter
              </button>

              <div className="login-links">
                <button className="login-link-btn login-link-btn-primary" onClick={() => setShowForgotMsg(prev => !prev)}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                  Mot de passe oublié ?
                </button>
                {showForgotMsg && (
                  <div style={{ fontSize: '0.82rem', color: 'var(--gray-600)', textAlign: 'center', padding: '8px 12px', background: '#f0f4ff', borderRadius: '8px', border: '1px solid #d0d9f7', lineHeight: 1.6 }}>
                    Pour réinitialiser votre mot de passe, veuillez{' '}
                    <button onClick={() => navigate('/react/contact')} style={{ color: '#1976d2', background: 'none', border: 'none', padding: 0, fontWeight: 600, cursor: 'pointer', textDecoration: 'underline', fontSize: 'inherit' }}>
                      contacter administrateur
                    </button>.
                  </div>
                )}
                <button className="login-link-btn login-link-btn-outline" onClick={() => navigate('/react/information')}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>
                  En savoir plus
                </button>
              </div>
            </div>
          </div>

          <div className="login-brand-section">
            <div className="login-brand-emblem">
              <img src={logoUrl} alt="RIM" width="100" height="100" />
            </div>
            <div className="login-brand-title">
              RÉPUBLIQUE ISLAMIQUE<br />DE MAURITANIE
            </div>
            <div className="login-brand-subtitle">
              Référentiel des Applications et Services<br />
              Honneur — Fraternité — Justice
            </div>
          </div>
        </div>
      </div>
      <PublicFooter />
    </div>
  )
}

export default LoginPage
