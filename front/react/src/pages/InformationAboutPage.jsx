import React from 'react'
import { useNavigate } from 'react-router-dom'
import PublicNavbar from '../components/PublicNavbar.jsx'
import PublicFooter from '../components/PublicFooter.jsx'
import { logoUrl } from '../utils/assets.js'

function InformationAboutPage() {
  const navigate = useNavigate()

  return (
    <div className="public-page">
      <PublicNavbar activePage="information" />
      <div className="public-banner">
        <div className="public-banner-emblem">
          <img src={logoUrl} alt="RIM" width="56" height="56" />
        </div>
        <div className="public-banner-title">À propos du RAE</div>
      </div>
      <div className="public-content">
        <div className="contact-card">
          <h2 style={{
            color: 'var(--green)',
            fontSize: '1.8rem',
            fontWeight: 800,
            lineHeight: 1.3,
            marginBottom: '24px',
            borderLeft: '4px solid var(--green)',
            paddingLeft: '16px'
          }}>
            À propos du Référentiel des<br />Applications de l'État
          </h2>

          <div style={{ color: 'var(--gray-700)', fontSize: '1rem', lineHeight: 1.8, marginBottom: '32px' }}>
            <p style={{ marginBottom: '16px' }}>
              Le <strong style={{ color: 'var(--green)' }}>Référentiel des Applications de l'État (RAE)</strong> est la plateforme centrale et
              sécurisée conçue pour unifier et simplifier l'accès à l'ensemble des services numériques de
              l'administration en Mauritanie.
            </p>
            <p>
              Notre mission est d'offrir aux usagers et aux agents de l'État une expérience fluide, sécurisée et
              centralisée pour toutes leurs démarches en ligne.
            </p>
          </div>

          <button
            className="btn btn-primary"
            onClick={() => navigate('/react/login')}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
            Retour
          </button>
        </div>
      </div>
      <PublicFooter />
    </div>
  )
}

export default InformationAboutPage
