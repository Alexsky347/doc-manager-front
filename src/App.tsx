import { ProtectedRoute } from '@/components/ProtectedRoute'
import FileManager from '@/pages/FileManager'
import Login from '@/pages/Login'
import { Route, Routes } from 'react-router-dom'

function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <FileManager />
          </ProtectedRoute>
        }
      />
    </Routes>
  )
}

export default App
