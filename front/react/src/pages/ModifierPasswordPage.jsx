import { useEffect } from 'react'

function ModifierPasswordPage() {
  useEffect(() => {
    window.location.href = 'http://localhost:8080/realms/rae/login-actions/reset-credentials?client_id=rae-frontend'
  }, [])
  return null
}

export default ModifierPasswordPage
