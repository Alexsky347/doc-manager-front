import { ProtectedRoute } from '@/components/ProtectedRoute'
import Gallery from '@/pages/Gallery'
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
            <Gallery />
          </ProtectedRoute>
        }
      />
    </Routes>
  )
}

export default App
