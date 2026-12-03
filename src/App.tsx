import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'

// Each kind of visitor only downloads its own pages
const AuthenticatedApp = lazy(() => import('@/AuthenticatedApp'))
const PublicSharePage = lazy(() => import('@/pages/PublicSharePage'))

function PageLoading() {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary" />
    </div>
  )
}

function App() {
  return (
    <Suspense fallback={<PageLoading />}>
      <Routes>
        {/* Share links are opened without an account: no Keycloak there */}
        <Route path="/s/:token" element={<PublicSharePage />} />
        <Route path="/*" element={<AuthenticatedApp />} />
      </Routes>
    </Suspense>
  )
}

export default App
