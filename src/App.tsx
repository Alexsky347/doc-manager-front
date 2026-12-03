import { ProtectedRoute } from '@/components/ProtectedRoute'
import { AuthProvider } from '@/contexts/AuthProvider'
import AdminPage from '@/pages/AdminPage'
import FileManager from '@/pages/FileManager'
import PublicSharePage from '@/pages/PublicSharePage'
import { Navigate, Route, Routes } from 'react-router-dom'

function App() {
  return (
    <Routes>
      {/* Share links are opened without an account: no Keycloak there */}
      <Route path="/s/:token" element={<PublicSharePage />} />
      <Route
        path="/*"
        element={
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
        }
      />
    </Routes>
  )
}

export default App
