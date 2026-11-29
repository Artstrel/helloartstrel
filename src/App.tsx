import React, { Suspense, lazy } from "react"
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom"
import { PreloaderProvider, usePreloader } from "./context/PreloaderContext"
import { Layout } from "./components/Layout"

const HomePage = lazy(() =>
  import("./pages/HomePage").then((m) => ({ default: m.HomePage }))
)
const Case1Page = lazy(() =>
  import("./pages/Case1Page").then((m) => ({ default: m.Case1Page }))
)
const Case2Page = lazy(() =>
  import("./pages/Case2Page").then((m) => ({ default: m.Case2Page }))
)
const Case3Page = lazy(() =>
  import("./pages/Case3Page").then((m) => ({ default: m.Case3Page }))
)
const PrivacyPage = lazy(() =>
  import("./pages/PrivacyPage").then((m) => ({ default: m.PrivacyPage }))
)
const CopyrightPage = lazy(() =>
  import("./pages/CopyrightPage").then((m) => ({ default: m.CopyrightPage }))
)

const AppRoutes: React.FC = () => {
  const { displayedLocation } = usePreloader()

  return (
    <Layout>
      <Suspense fallback={null}>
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
      </Suspense>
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
