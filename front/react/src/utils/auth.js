import Keycloak from 'keycloak-js'

const keycloak = new Keycloak({
  url: 'http://localhost:8080',
  realm: 'rae',
  clientId: 'rae-frontend'
})

let initPromise = null

export async function initKeycloak() {
  if (initPromise) return initPromise
  initPromise = (async () => {
    try {
      return await keycloak.init({
        onLoad: 'check-sso',
        checkLoginIframe: false,
        pkceMethod: 'S256'
      })
    } catch {
      return false
    }
  })()
  return initPromise
}

export function getKeycloak() {
  return keycloak
}

export async function getAccessToken() {
  if (!initPromise) return null
  await initPromise
  try {
    await keycloak.updateToken(30)
    return keycloak.token
  } catch {
    return null
  }
}

export function login() {
  keycloak.login({ redirectUri: window.location.origin + '/react/login' })
}

export function logout() {
  keycloak.logout({ redirectUri: window.location.origin + '/react/login' })
}
