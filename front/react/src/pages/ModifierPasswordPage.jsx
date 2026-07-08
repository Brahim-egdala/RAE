import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import PublicNavbar from '../components/PublicNavbar.jsx'
import PublicFooter from '../components/PublicFooter.jsx'
import { logoUrl } from '../utils/assets.js'

function ModifierPasswordPage() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [formLoading, setFormLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setFormLoading(true)
    try {
      const res = await fetch('/api/auth/reset-password-request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      })
      const d = await res.json()
      if (d.success) {
        alert('Your request has been sent successfully and will be processed shortly.')
        setEmail('')
      } else {
        alert('Erreur: ' + (d.message || 'Échec de la demande.'))
      }
    } catch {
      alert('Erreur serveur lors de la demande de réinitialisation.')
    } finally {
      setFormLoading(false)
    }
  }

  return (
    <div className="public-page">
      <PublicNavbar activePage="login" />
      <div className="public-banner">
        <div className="public-banner-emblem">
          <img src={logoUrl} alt="RIM" width="56" height="56" />
        </div>
        <div className="public-banner-title">Mot de passe oublié</div>
      </div>
      <div className="public-content">
        <div className="contact-card">
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label" htmlFor="id_email">
                Mail <span className="form-required">*</span>
              </label>
              <input
                type="email"
                name="email"
                id="id_email"
                className="form-control"
                autoComplete="email"
                maxLength={256}
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="votre.email@exemple.com"
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'center', marginTop: '8px' }}>
              <button type="submit" className="btn btn-primary" disabled={formLoading} style={{ padding: '12px 36px', opacity: formLoading ? 0.65 : 1, cursor: formLoading ? 'not-allowed' : 'pointer' }}>
                {formLoading ? (
                  <span className="btn-spinner" />
                ) : (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                )}
                Demande de changement de mot de passe
              </button>
            </div>
          </form>

          <div className="reset-info-box">
            <h2 className="reset-info-title">Réinitialisation</h2>
            <p className="reset-info-text">
              Saisissez votre adresse email. Nous vous enverrons un lien pour changer votre mot de passe.
            </p>
          </div>
        </div>
      </div>
      <PublicFooter />
    </div>
  )
}

export default ModifierPasswordPage
