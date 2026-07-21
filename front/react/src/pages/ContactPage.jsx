import React, { useState } from 'react'
import PublicNavbar from '../components/PublicNavbar.jsx'
import PublicFooter from '../components/PublicFooter.jsx'
import { apiFetch } from '../utils/api.js'
import { logoUrl } from '../utils/assets.js'

function ContactPage() {
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [formLoading, setFormLoading] = useState(false)
  const [successMsg, setSuccessMsg] = useState('')
  const [errorMsg, setErrorMsg] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSuccessMsg('')
    setErrorMsg('')
    setFormLoading(true)
    try {
      const res = await apiFetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, message })
      })
      const d = await res.json()
      if (d.success) {
        setSuccessMsg('Votre message a été envoyé avec succès.')
        setEmail('')
        setMessage('')
      } else {
        setErrorMsg(d.message || 'Échec de l\'envoi du message.')
      }
    } catch {
      setErrorMsg('Erreur serveur lors de l\'envoi du message.')
    } finally {
      setFormLoading(false)
    }
  }

  return (
    <div className="public-page">
      <PublicNavbar activePage="contact" />
      <div className="public-banner">
        <div className="public-banner-emblem">
          <img src={logoUrl} alt="RIM" width="56" height="56" />
        </div>
        <div className="public-banner-title">Nous Contacter</div>
      </div>
      <div className="public-content">
        <div className="contact-card">
          <p style={{ color: 'var(--gray-600)', marginBottom: '28px', fontSize: '0.95rem' }}>
            Veuillez remplir le formulaire ci-dessous pour nous envoyer votre message.
          </p>
          {successMsg && (
            <div style={{ padding: '12px 16px', borderRadius: '6px', marginBottom: '20px', background: '#d4edda', color: '#155724', border: '1px solid #c3e6cb', fontSize: '0.9rem' }}>
              {successMsg}
            </div>
          )}
          {errorMsg && (
            <div style={{ padding: '12px 16px', borderRadius: '6px', marginBottom: '20px', background: '#f8d7da', color: '#721c24', border: '1px solid #f5c6cb', fontSize: '0.9rem' }}>
              {errorMsg}
            </div>
          )}
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label" htmlFor="email">
                Email <span className="form-required">*</span>
              </label>
              <input
                type="email"
                name="email"
                id="email"
                className="form-control"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Votre adresse email"
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="message">
                Message <span className="form-required">*</span>
              </label>
              <textarea
                name="message"
                id="message"
                className="form-control"
                rows={6}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Écrivez votre message ici..."
              ></textarea>
            </div>
            <div style={{ display: 'flex', justifyContent: 'center', marginTop: '8px' }}>
              <button type="submit" className="btn btn-primary" disabled={formLoading} style={{ padding: '12px 36px', opacity: formLoading ? 0.65 : 1, cursor: formLoading ? 'not-allowed' : 'pointer' }}>
                {formLoading ? (
                  <span className="btn-spinner" />
                ) : (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
                )}
                Envoyer
              </button>
            </div>
          </form>
        </div>
      </div>
      <PublicFooter />
    </div>
  )
}

export default ContactPage
