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

        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '40px', flexWrap: 'wrap', background: 'var(--white)', borderRadius: '16px', boxShadow: '0 2px 12px rgba(0,0,0,0.08)', padding: '28px 32px' }}>
          <img src={logoUrl} alt="RAE" width="56" height="56" />
          <div>
            <div style={{ fontSize: '0.85rem', color: 'var(--gray-500)', textTransform: 'uppercase', letterSpacing: '1px' }}>République Islamique de Mauritanie</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--green)' }}>Référentiel des Applications et Services</div>
          </div>
        </div>

        <div style={{ background: 'var(--white)', borderRadius: '16px', boxShadow: '0 2px 12px rgba(0,0,0,0.08)', padding: '32px', marginBottom: '24px' }}>
          <h2 style={{ color: 'var(--green)', fontSize: '1.4rem', fontWeight: 700, marginBottom: '16px' }}>
            Qu'est-ce que le RAE ?
          </h2>
          <p style={{ color: 'var(--gray-700)', lineHeight: 1.9, margin: 0 }}>
            Le <strong style={{ color: 'var(--green)' }}>Référentiel des Applications et Services (RAE)</strong> est une plateforme web
            centralisée de gouvernance du patrimoine applicatif public. Porté par l'Agence Numérique
            de l'État (AN-ETAT), le RAE permet d'inventorier, de documenter, de cartographier et de
            piloter l'ensemble des applications informatiques de l'administration mauritanienne.
            Face à l'absence d'une vision consolidée du patrimoine applicatif de l'État, le RAE
            centralise les informations, cartographie les dépendances, suit les technologies et
            soutient les décisions stratégiques d'évolution du système d'information de l'État.
          </p>
        </div>

        <div style={{ background: 'var(--white)', borderRadius: '16px', boxShadow: '0 2px 12px rgba(0,0,0,0.08)', padding: '32px', marginBottom: '24px' }}>
          <h2 style={{ color: 'var(--green)', fontSize: '1.4rem', fontWeight: 700, marginBottom: '16px' }}>
            Problématique
          </h2>
          <p style={{ color: 'var(--gray-700)', lineHeight: 1.9, marginBottom: '12px' }}>
            L'absence d'une vision centralisée des applications de l'État entraîne plusieurs difficultés majeures :
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '10px' }}>
            {[
              'Manque de visibilité globale sur les applications existantes',
              'Duplication de fonctionnalités entre administrations',
              'Difficulté à identifier les interdépendances entre systèmes',
              'Faible maîtrise des technologies et de leur obsolescence',
              'Complexité dans la gestion de la sécurité',
              'Absence de standardisation des échanges inter-applicatifs',
              'Difficulté à piloter la modernisation du SI de l\'État'
            ].map((item, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', background: '#f9fafb', borderRadius: '10px', padding: '12px 16px' }}>
                <span style={{ color: 'var(--green)', fontWeight: 700, flexShrink: 0 }}>•</span>
                <span style={{ color: 'var(--gray-700)', fontSize: '0.95rem', lineHeight: 1.5 }}>{item}</span>
              </div>
            ))}
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '24px', marginBottom: '24px' }}>
          <div style={{ background: 'var(--white)', borderRadius: '16px', boxShadow: '0 2px 12px rgba(0,0,0,0.08)', padding: '28px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
              <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: 'var(--green-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem' }}>🎯</div>
              <h3 style={{ color: 'var(--green)', fontSize: '1.2rem', fontWeight: 700, margin: 0 }}>Objectifs</h3>
            </div>
            <ul style={{ color: 'var(--gray-700)', lineHeight: 2.2, paddingLeft: '18px', margin: 0 }}>
              <li>Centraliser les informations des applications de l'État</li>
              <li>Cartographier les dépendances et flux inter-applicatifs</li>
              <li>Suivre les technologies et leurs versions</li>
              <li>Améliorer la sécurité et la gestion de l'obsolescence</li>
              <li>Renforcer l'interopérabilité entre les systèmes</li>
              <li>Soutenir les décisions stratégiques du SI de l'État</li>
            </ul>
          </div>

          <div style={{ background: 'var(--white)', borderRadius: '16px', boxShadow: '0 2px 12px rgba(0,0,0,0.08)', padding: '28px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
              <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: 'var(--green-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem' }}>⚙️</div>
              <h3 style={{ color: 'var(--green)', fontSize: '1.2rem', fontWeight: 700, margin: 0 }}>Fonctionnalités</h3>
            </div>
            <ul style={{ color: 'var(--gray-700)', lineHeight: 2.2, paddingLeft: '18px', margin: 0 }}>
              <li>Gestion complète des applications</li>
              <li>Recherche avancée multi-critères</li>
              <li>Cartographie interactive des dépendances</li>
              <li>Tableaux de bord et indicateurs visuels</li>
              <li>Gestion des utilisateurs et des rôles</li>
              <li>Messagerie interne et notifications</li>
            </ul>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'center', marginTop: '8px' }}>
          <button
            className="btn btn-primary"
            onClick={() => navigate('/react/login')}
            style={{ padding: '12px 36px', fontSize: '1rem' }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
            Retour à la connexion
          </button>
        </div>

      </div>
      <PublicFooter />
    </div>
  )
}

export default InformationAboutPage
