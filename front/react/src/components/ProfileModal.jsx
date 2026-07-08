import React from 'react'

function ProfileModal({ isOpen, user, onClose, onLogout }) {
  if (!user) return null

  const names = (user.fullName || '').trim().split(/\s+/)
  const initials = names.length >= 2
    ? (names[0][0] + names[1][0]).toUpperCase()
    : (names[0] || '?').substring(0, 2).toUpperCase()

  const handleOverlayClick = (e) => {
    if (e.target === e.currentTarget) onClose()
  }

  return (
    <div
      className={`modal-overlay${isOpen ? ' active' : ''}`}
      onClick={handleOverlayClick}
    >
      <div className="modal-box">
        <button className="modal-close" onClick={onClose}>&times;</button>
        <div className="modal-avatar">{initials}</div>
        <div className="modal-name">{user.fullName || '-'}</div>
        <div className="modal-email">{user.email || '-'}</div>
        <div className="modal-info-grid">
          <div className="modal-info-item"><label>Rôle</label><span>{user.role || '-'}</span></div>
          <div className="modal-info-item"><label>Organisation</label><span>{user.organization ? user.organization.name : '-'}</span></div>
          <div className="modal-info-item full"><label>Description</label><span>{user.organization && user.organization.description ? user.organization.description : 'Aucune description'}</span></div>
          <div className="modal-info-item"><label>ID</label><span>{user.id || '-'}</span></div>
          <div className="modal-info-item"><label>Email</label><span>{user.email || '-'}</span></div>
        </div>
        <button className="btn-logout" onClick={onLogout}>Déconnexion</button>
      </div>
    </div>
  )
}

export default ProfileModal
