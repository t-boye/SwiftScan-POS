import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from 'react-query'
import { Toaster } from 'react-hot-toast'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import Login from './components/Login'
import CashierPOS from './components/CashierPOS'
import AdminDashboard from './components/AdminDashboard'
import ProductManagement from './components/ProductManagement'
import TransactionHistory from './components/TransactionHistory'
import StaffManagement from './components/StaffManagement'
import Navbar from './components/Navbar'

const queryClient = new QueryClient()

function ProtectedRoute({ children, adminOnly = false }) {
  const { user } = useAuth()

  if (!user) {
    return <Navigate to="/login" replace />
  }

  if (adminOnly && user.type !== 'admin') {
    return <Navigate to="/pos" replace />
  }

  return children
}

function AppRoutes() {
  const { user } = useAuth()

  return (
    <div className="min-h-screen bg-gray-50">
      {user && <Navbar />}
      <div className={user ? "pt-16" : ""}>
        <Routes>
          <Route
            path="/login"
            element={user ? <Navigate to={user.type === 'admin' ? "/admin" : "/pos"} replace /> : <Login />}
          />
          <Route
            path="/pos"
            element={
              <ProtectedRoute>
                <CashierPOS />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedRoute adminOnly>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/products"
            element={
              <ProtectedRoute adminOnly>
                <ProductManagement />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/transactions"
            element={
              <ProtectedRoute adminOnly>
                <TransactionHistory />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/staff"
            element={
              <ProtectedRoute adminOnly>
                <StaffManagement />
              </ProtectedRoute>
            }
          />
          <Route
            path="/"
            element={<Navigate to={user ? (user.type === 'admin' ? "/admin" : "/pos") : "/login"} replace />}
          />
        </Routes>
      </div>
    </div>
  )
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Router>
        <AuthProvider>
          <AppRoutes />
          <Toaster position="top-right" />
        </AuthProvider>
      </Router>
    </QueryClientProvider>
  )
}

export default App
