import React from "react"
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom"
import { PreloaderProvider, usePreloader } from "./context/PreloaderContext"
import { Layout } from "./components/Layout"
import { HomePage } from "./pages/HomePage"
import { Case1Page } from "./pages/Case1Page"
import { Case2Page } from "./pages/Case2Page"
import { Case3Page } from "./pages/Case3Page"
import { PrivacyPage } from "./pages/PrivacyPage"
import { CopyrightPage } from "./pages/CopyrightPage"

const AppRoutes: React.FC = () => {
  const { displayedLocation } = usePreloader()

  return (
    <Layout>
      <Routes location={displayedLocation}>
        <Route path="/" element={<HomePage />} />
        <Route path="/case" element={<Navigate to="/case-1" replace />} />
        <Route path="/case-1" element={<Case1Page />} />
        <Route path="/case-2" element={<Case2Page />} />
        <Route path="/case-3" element={<Case3Page />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/copyright" element={<CopyrightPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  )
}

export const App: React.FC = () => {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <PreloaderProvider>
        <AppRoutes />
      </PreloaderProvider>
    </BrowserRouter>
  )
}

export default App
