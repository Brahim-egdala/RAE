import React from 'react'

function PublicFooter() {
  return (
    <footer className="public-footer">
      <strong>RAE</strong> — Référentiel des Applications et Services en Mauritanie &copy; {new Date().getFullYear()}
    </footer>
  )
}

export default PublicFooter
