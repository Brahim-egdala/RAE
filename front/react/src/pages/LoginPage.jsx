import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import PublicNavbar from '../components/PublicNavbar.jsx'
import PublicFooter from '../components/PublicFooter.jsx'
import { transformUser, setAuthToken } from '../utils/api.js'
import { logoUrl } from '../utils/assets.js'

function LoginPage() {
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [inputReady, setInputReady] = useState(false)
  const [formLoading, setFormLoading] = useState(false)

  useEffect(() => {
    setUsername('')
    setPassword('')
    setShowPassword(false)
    const timer = setTimeout(() => setInputReady(true), 100)
    return () => clearTimeout(timer)
  }, [])

  const fetchOrganization = async (orgId) => {
    try {
      const res = await fetch('/api/organizations/' + orgId)
      if (res.ok) return await res.json()
    } catch { /* ignore */ }
    return null
  }

  const handleLogin = async (e) => {
    e.preventDefault()
    setErrorMessage('')
    setFormLoading(true)
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      })
      const data = await res.json()
      if (data.success) {
        let user = data.user
        if (user.organizationId) {
          const org = await fetchOrganization(user.organizationId)
          if (org) user.organization = org
        }
        localStorage.setItem('authUser', JSON.stringify(transformUser(user)))
        setAuthToken(data.token)
        setUsername('')
        setPassword('')
        setShowPassword(false)
        navigate('/react/dashboard')
      } else {
        setErrorMessage(data.message || 'Email ou mot de passe invalide')
      }
    } catch {
      setErrorMessage('Email ou mot de passe invalide')
    } finally {
      setFormLoading(false)
    }
  }

  const handleRetry = () => {
    setErrorMessage('')
    setUsername('')
    setPassword('')
    setShowPassword(false)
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

              <form onSubmit={handleLogin} autoComplete="off">
                {errorMessage ? (
                  <div className="error-box">
                    <div>{errorMessage}</div>
                    <button type="button" onClick={handleRetry}>Réessayer</button>
                  </div>
                ) : null}

                <div className="form-group">
                  <label className="form-label" htmlFor="id_username">
                    Mail <span className="form-required">*</span>
                  </label>
                  <input
                    type="text"
                    name="username"
                    id="id_username"
                    className="form-control"
                    autoCapitalize="none"
                    autoComplete="off"
                    maxLength={256}
                    required
                    readOnly={!inputReady}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    onClick={(e) => { if (!inputReady) setInputReady(true) }}
                    placeholder="votre.email@exemple.com"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="id_password">
                    Mot de passe <span className="form-required">*</span>
                  </label>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    id="id_password"
                    className="form-control"
                    required
                    autoComplete="new-password"
                    readOnly={!inputReady}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onClick={(e) => { if (!inputReady) setInputReady(true) }}
                    placeholder="Votre mot de passe"
                  />
                  <div style={{ marginTop: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <input
                      type="checkbox"
                      id="password-visibility"
                      checked={showPassword}
                      onChange={(e) => setShowPassword(e.target.checked)}
                      style={{ cursor: 'pointer' }}
                    />
                    <label htmlFor="password-visibility" style={{ fontSize: '0.85rem', color: 'var(--gray-600)', cursor: 'pointer' }}>
                      Afficher le mot de passe
                    </label>
                  </div>
                </div>

                <button type="submit" className="btn btn-primary" disabled={formLoading} style={{ width: '100%', justifyContent: 'center', padding: '12px', opacity: formLoading ? 0.65 : 1, cursor: formLoading ? 'not-allowed' : 'pointer' }}>
                  {formLoading ? (
                    <span className="btn-spinner" />
                  ) : (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><polyline points="10 17 15 12 10 7"/><line x1="15" y1="12" x2="3" y2="12"/></svg>
                  )}
                  Connexion
                </button>
              </form>

              <div className="login-links">
                <button className="login-link-btn login-link-btn-primary" onClick={() => navigate('/react/modifier-password')}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                  Mot de passe oublié ?
                </button>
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
