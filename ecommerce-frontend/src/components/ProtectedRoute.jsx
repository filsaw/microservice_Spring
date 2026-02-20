import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function ProtectedRoute({ children, adminOnly = false }) {
  const { isAuthenticated, isAdmin, loading } = useAuth()

  if (loading) return <div className="spinner" />

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  if (adminOnly && !isAdmin) {
    return (
      <div className="container" style={{ padding: '80px 20px', textAlign: 'center' }}>
        <h2>Accès refusé</h2>
        <p style={{ color: 'var(--gray-500)', marginTop: 8 }}>
          Cette page est réservée aux administrateurs.
        </p>
      </div>
    )
  }

  return children
}
