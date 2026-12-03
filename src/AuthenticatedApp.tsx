import { ProtectedRoute } from '@/components/ProtectedRoute'
import { AuthProvider } from '@/contexts/AuthProvider'
import { lazy } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'

const FileManager = lazy(() => import('@/pages/FileManager'))
const AdminPage = lazy(() => import('@/pages/AdminPage'))

/**
 * Pages of the signed-in user: sign-in through Keycloak first.
 */
export default function AuthenticatedApp() {
  return (
    <AuthProvider>
      <ProtectedRoute>
        <Routes>
          <Route path="/" element={<FileManager />} />
          <Route path="/admin" element={<AdminPage />} />
          {/* Sign-in happens on Keycloak's page: old /login links go home */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </ProtectedRoute>
    </AuthProvider>
  )
}
