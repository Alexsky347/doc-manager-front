import { ProtectedRoute } from '@/components/ProtectedRoute'
import FileManager from '@/pages/FileManager'
import { Navigate, Route, Routes } from 'react-router-dom'

function App() {
  return (
    <Routes>
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <FileManager />
          </ProtectedRoute>
        }
      />
      {/* Sign-in happens on Keycloak's page: old /login links go home */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
