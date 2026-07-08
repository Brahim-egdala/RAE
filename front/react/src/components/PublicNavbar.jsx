import React from 'react'
import { useNavigate } from 'react-router-dom'
import { logoUrl } from '../utils/assets.js'

function PublicNavbar({ activePage }) {
  const navigate = useNavigate()

  return (
    <header className="public-topbar">
      <div className="public-logo-wrap">
        <div className="public-logo">
          <img src={logoUrl} alt="RIM" width="34" height="34" />
        </div>
        <span className="public-brand">RAE</span>
      </div>
      <nav className="public-nav">
        <button
          className={`public-nav-link${activePage === 'information' ? ' active' : ''}`}
          onClick={() => navigate('/react/information')}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>
          <span className="text">Info RAE</span>
        </button>
        <button
          className={`public-nav-link${activePage === 'login' ? ' active' : ''}`}
          onClick={() => navigate('/react/login')}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><polyline points="10 17 15 12 10 7"/><line x1="15" y1="12" x2="3" y2="12"/></svg>
          <span className="text">Connexion</span>
        </button>
        <button
          className={`public-nav-link${activePage === 'contact' ? ' active' : ''}`}
          onClick={() => navigate('/react/contact')}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
          <span className="text">Contact</span>
        </button>
      </nav>
    </header>
  )
}

export default PublicNavbar
