import React from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import LoginPage from './pages/LoginPage.jsx'
import DashboardPage from './pages/DashboardPage.jsx'
import GererUtilisateursPage from './pages/GererUtilisateursPage.jsx'
import GererOrganisationsPage from './pages/GererOrganisationsPage.jsx'
import ContactPage from './pages/ContactPage.jsx'
import InformationAboutPage from './pages/InformationAboutPage.jsx'
import ModifierPasswordPage from './pages/ModifierPasswordPage.jsx'

function App() {
  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Routes>
        <Route path="/" element={<Navigate to="/react/login" replace />} />
        <Route path="/react/login" element={<LoginPage />} />
        <Route path="/react/dashboard" element={<DashboardPage />} />
        <Route path="/react/gerer-utilisateurs" element={<GererUtilisateursPage />} />
        <Route path="/react/gerer-organisations" element={<GererOrganisationsPage />} />
        <Route path="/react/contact" element={<ContactPage />} />
        <Route path="/react/information" element={<InformationAboutPage />} />
        <Route path="/react/modifier-password" element={<ModifierPasswordPage />} />
        <Route path="*" element={<Navigate to="/react/login" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
