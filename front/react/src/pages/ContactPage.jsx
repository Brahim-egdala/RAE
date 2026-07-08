import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import PublicNavbar from '../components/PublicNavbar.jsx'
import PublicFooter from '../components/PublicFooter.jsx'
import { apiFetch } from '../utils/api.js'
import { logoUrl } from '../utils/assets.js'

function ContactPage() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [observation, setObservation] = useState('')
  const [formLoading, setFormLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setFormLoading(true)
    try {
      const res = await apiFetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ senderName: email, recipientEmail: email, message: observation })
      })
      const d = await res.json()
      if (d.success) {
        alert('Your request has been sent successfully and will be processed shortly.')
        setEmail('')
        setObservation('')
      } else {
        alert('Erreur: ' + (d.message || 'Échec de l\'envoi.'))
      }
    } catch {
      alert('Erreur serveur lors de l\'envoi du message.')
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
            <div className="form-group">
              <label className="form-label" htmlFor="observation">
                Observation <span className="form-required">*</span>
              </label>
              <textarea
                name="observation"
                id="observation"
                className="form-control"
                rows={6}
                required
                value={observation}
                onChange={(e) => setObservation(e.target.value)}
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
