import { getAccessToken, logout } from './auth.js'

export const AUTH_TOKEN_KEY = 'authToken'

export function getAuthToken() {
  return localStorage.getItem(AUTH_TOKEN_KEY)
}

export function setAuthToken(token) {
  if (token) {
    localStorage.setItem(AUTH_TOKEN_KEY, token)
  } else {
    localStorage.removeItem(AUTH_TOKEN_KEY)
  }
}

export function clearAuthToken() {
  localStorage.removeItem(AUTH_TOKEN_KEY)
}

export async function apiFetch(url, options = {}) {
  const token = await getAccessToken().catch(() => null) || getAuthToken()
  const headers = { ...options.headers }
  if (token) {
    headers['Authorization'] = 'Bearer ' + token
  }
  const res = await fetch(url, { ...options, headers })
  if (res.status === 401 || res.status === 403) {
    clearAuthToken()
    localStorage.removeItem('authUser')
    try { logout() } catch {}
    window.location.href = '/react/login'
    throw new Error('Session expirée')
  }
  return res
}

export function transformApplication(app) {
  if (!app) return app
  return {
    ...app,
    organization: app.organizationId || app.organizationName
      ? { id: app.organizationId, name: app.organizationName || '', description: '' }
      : app.organization || null,
    hosting_environment: app.hostingEnvironment || '',
    operating_system_id: app.operatingSystemId,
    operating_system: app.operatingSystemName || '',
    start_date: app.startDate,
    production_date: app.productionDate,
    version: app.version || '',
    category: app.category || '',
    technologies: app.technologies || [],
    dependencies: app.dependencies || ''
  }
}

export function transformApplicationList(data) {
  if (!data) return data
  return {
    ...data,
    applications: (data.applications || []).map(transformApplication)
  }
}

export function transformApplicationSingle(data) {
  if (!data) return data
  return {
    ...data,
    application: transformApplication(data.application)
  }
}

export function transformUser(user) {
  if (!user) return user
  const role = (user.role || '').toUpperCase()
  let menuType = 'user'
  if (role === 'GLOBAL_ADMIN') menuType = 'admin'
  else if (role === 'ORGANIZATION_ADMIN') menuType = 'org_admin'
  return {
    ...user,
    full_name: user.fullName || '',
    permission: user.permission || '',
    organization: user.organization
      ? user.organization
      : user.organizationId
        ? { id: user.organizationId, name: user.organizationName || '', description: user.organizationDescription || '' }
        : null,
    _menuType: menuType
  }
}

export function transformUserList(data) {
  if (!data) return data
  return {
    ...data,
    users: (data.users || []).map(transformUser)
  }
}

export async function uploadAppLogo(appId, file) {
  const formData = new FormData()
  formData.append('file', file)
  const res = await apiFetch(`/api/applications/${appId}/logo`, {
    method: 'POST',
    body: formData
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.message || 'Erreur lors du téléchargement du logo')
  }
  return res.json()
}

export async function removeAppLogo(appId) {
  const res = await apiFetch(`/api/applications/${appId}/logo`, {
    method: 'DELETE'
  })
  if (!res.ok) {
    throw new Error('Erreur lors de la suppression du logo')
  }
  return res.json()
}

/* ══════════════════════════════════════════════
   Private Messaging API
══════════════════════════════════════════════ */
export async function sendMessage(recipientId, subject, content) {
  const res = await apiFetch('/api/private-messages', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ recipientId, subject, content })
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.message || "Erreur lors de l'envoi du message")
  }
  return res.json()
}

export async function getInbox() {
  const res = await apiFetch('/api/private-messages/inbox')
  if (!res.ok) throw new Error('Erreur lors du chargement de la boîte de réception')
  return res.json()
}

export async function getSentMessages() {
  const res = await apiFetch('/api/private-messages/sent')
  if (!res.ok) throw new Error('Erreur lors du chargement des messages envoyés')
  return res.json()
}

export async function markMessageRead(id) {
  const res = await apiFetch(`/api/private-messages/${id}/read`, { method: 'PUT' })
  if (!res.ok) throw new Error('Erreur lors du marquage du message')
  return res.json()
}

export async function getUnreadMessageCount() {
  const res = await apiFetch('/api/private-messages/unread-count')
  if (!res.ok) throw new Error('Erreur lors du comptage')
  return res.json()
}

export function buildApplicationPayload(formData, orgId) {
  const payload = {
    name: formData.name,
    description: formData.description || '',
    code: formData.code || '',
    status: formData.status || 'ACTIVE',
    criticality: formData.criticality || 'MEDIUM',
    hostingEnvironment: formData.hosting_environment || formData.hostingEnvironment || 'Cloud',
    organizationId: orgId,
    technologies: formData.technologies || '',
    dependencies: formData.dependencies || '',
    startDate: formData.start_date || null,
    productionDate: formData.production_date || null
  }
  if (formData.logoUrl) {
	payload.logoUrl = formData.logoUrl
  }
  if (formData.operating_system_id || formData.operatingSystemId) {
	payload.operatingSystemId = parseInt(formData.operating_system_id || formData.operatingSystemId, 10)
  }
  return payload
}

/* ══════════════════════════════════════════════
   Dependency Graph API
══════════════════════════════════════════════ */
export async function getDependencies() {
  const res = await apiFetch('/api/dependencies')
  if (!res.ok) throw new Error('Erreur lors du chargement des dépendances')
  return res.json()
}

export async function createDependency(sourceAppId, targetAppId, relationshipType, description) {
  const res = await apiFetch('/api/dependencies', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sourceApplicationId: sourceAppId, targetApplicationId: targetAppId, relationshipType: relationshipType || '', description: description || '' })
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.message || "Erreur lors de la création de la dépendance")
  }
  return res.json()
}

export async function createDependenciesBatch(requests) {
  const res = await apiFetch('/api/dependencies/batch', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(requests)
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.message || "Erreur lors de la création des dépendances")
  }
  return res.json()
}

export async function deleteDependency(id) {
  const res = await apiFetch(`/api/dependencies/${id}`, { method: 'DELETE' })
  if (!res.ok) throw new Error('Erreur lors de la suppression de la dépendance')
}
