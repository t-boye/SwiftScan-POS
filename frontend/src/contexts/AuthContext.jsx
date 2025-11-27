import { createContext, useContext, useState, useEffect } from 'react'
import { authAPI } from '../services/api'
import toast from 'react-hot-toast'

const AuthContext = createContext()

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('token')
    const userData = localStorage.getItem('user')

    if (token && userData) {
      setUser(JSON.parse(userData))
    }
    setIsLoading(false)
  }, [])

  const adminLogin = async (credentials) => {
    try {
      const response = await authAPI.adminLogin(credentials)
      const { access_token, user_type } = response.data

      localStorage.setItem('token', access_token)
      localStorage.setItem('user_type', user_type)

      const userResponse = await authAPI.getMe()
      const userData = userResponse.data

      localStorage.setItem('user', JSON.stringify(userData))
      setUser(userData)

      toast.success('Admin login successful!')
      return { success: true }
    } catch (error) {
      const message = error.response?.data?.detail || 'Admin login failed'
      toast.error(message)
      return { success: false, message }
    }
  }

  const cashierLogin = async (credentials) => {
    try {
      const response = await authAPI.cashierLogin(credentials)
      const { access_token, user_type } = response.data

      localStorage.setItem('token', access_token)
      localStorage.setItem('user_type', user_type)

      const userResponse = await authAPI.getMe()
      const userData = userResponse.data

      localStorage.setItem('user', JSON.stringify(userData))
      setUser(userData)

      toast.success('Cashier login successful!')
      return { success: true }
    } catch (error) {
      const message = error.response?.data?.detail || 'Cashier login failed'
      toast.error(message)
      return { success: false, message }
    }
  }

  const logout = async () => {
    try {
      await authAPI.logout()
    } catch (error) {
      // Continue with logout even if API call fails
    }
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    localStorage.removeItem('user_type')
    setUser(null)
    toast.success('Logged out successfully')
  }

  const value = {
    user,
    isLoading,
    adminLogin,
    cashierLogin,
    logout,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}