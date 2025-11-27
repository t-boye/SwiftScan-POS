import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useAuth } from '../contexts/AuthContext'
import { ShoppingCart, BarChart3, Users, Shield, Lock, Mail, User, Key, Eye, EyeOff } from 'lucide-react'

const Login = () => {
  const [loginType, setLoginType] = useState('cashier') // 'admin' or 'cashier'
  const [showPassword, setShowPassword] = useState(false)
  const { adminLogin, cashierLogin } = useAuth()
  const { register, handleSubmit, formState: { errors, isSubmitting }, reset } = useForm()

  const onSubmit = async (data) => {
    if (loginType === 'admin') {
      await adminLogin(data)
    } else {
      await cashierLogin(data)
    }
  }

  const switchLoginType = (type) => {
    setLoginType(type)
    reset() // Clear form when switching
    setShowPassword(false) // Reset password visibility
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-100 px-4">
      <div className="max-w-md w-full">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex justify-center items-center space-x-3 mb-6">
            <div className="p-3 bg-blue-600 rounded-full shadow-lg">
              <ShoppingCart className="h-8 w-8 text-white" />
            </div>
            <div className="p-3 bg-indigo-600 rounded-full shadow-lg">
              <BarChart3 className="h-8 w-8 text-white" />
            </div>
          </div>
          <h1 className="text-4xl font-bold text-gray-900 mb-2">SwiftScan POS</h1>
          <p className="text-lg text-gray-600 font-medium">
            {loginType === 'admin' ? 'Administrator Portal' : 'Cashier Portal'}
          </p>
          <p className="text-sm text-gray-500 mt-1">
            Secure access to your point of sale system
          </p>
        </div>

        {/* Login Card */}
        <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-2xl border border-white/50 p-8">
          {/* Login Type Selector */}
          <div className="flex rounded-xl bg-gray-100 p-1.5 mb-6">
            <button
              type="button"
              onClick={() => switchLoginType('cashier')}
              className={`flex-1 flex items-center justify-center px-4 py-3 text-sm font-semibold rounded-lg transition-all duration-200 ${
                loginType === 'cashier'
                  ? 'bg-blue-600 text-white shadow-lg transform scale-105'
                  : 'text-gray-600 hover:text-gray-800 hover:bg-gray-200'
              }`}
            >
              <Users className="h-5 w-5 mr-2" />
              Cashier
            </button>
            <button
              type="button"
              onClick={() => switchLoginType('admin')}
              className={`flex-1 flex items-center justify-center px-4 py-3 text-sm font-semibold rounded-lg transition-all duration-200 ${
                loginType === 'admin'
                  ? 'bg-blue-600 text-white shadow-lg transform scale-105'
                  : 'text-gray-600 hover:text-gray-800 hover:bg-gray-200'
              }`}
            >
              <Shield className="h-5 w-5 mr-2" />
              Administrator
            </button>
          </div>

          <form className="space-y-6" onSubmit={handleSubmit(onSubmit)}>
            <div className="space-y-5">
              {loginType === 'admin' ? (
                <>
                  <div>
                    <label htmlFor="email" className="block text-sm font-semibold text-gray-700 mb-2">
                      Administrator Email
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Mail className="h-5 w-5 text-gray-400" />
                      </div>
                      <input
                        {...register('email', {
                          required: 'Email address is required',
                          pattern: {
                            value: /^\S+@\S+$/i,
                            message: 'Please enter a valid email address'
                          }
                        })}
                        type="email"
                        className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-gray-50 focus:bg-white"
                        placeholder="Enter your email address"
                      />
                    </div>
                    {errors.email && (
                      <p className="mt-2 text-sm text-red-600 flex items-center">
                        <Lock className="h-4 w-4 mr-1" />
                        {errors.email.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="password" className="block text-sm font-semibold text-gray-700 mb-2">
                      Administrator Password
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Lock className="h-5 w-5 text-gray-400" />
                      </div>
                      <input
                        {...register('password', { required: 'Password is required' })}
                        type={showPassword ? 'text' : 'password'}
                        className="w-full pl-10 pr-12 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-gray-50 focus:bg-white"
                        placeholder="Enter your password"
                      />
                      <button
                        type="button"
                        className="absolute inset-y-0 right-0 pr-3 flex items-center"
                        onClick={() => setShowPassword(!showPassword)}
                      >
                        {showPassword ? (
                          <EyeOff className="h-5 w-5 text-gray-400 hover:text-gray-600" />
                        ) : (
                          <Eye className="h-5 w-5 text-gray-400 hover:text-gray-600" />
                        )}
                      </button>
                    </div>
                    {errors.password && (
                      <p className="mt-2 text-sm text-red-600 flex items-center">
                        <Lock className="h-4 w-4 mr-1" />
                        {errors.password.message}
                      </p>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label htmlFor="cashier_name" className="block text-sm font-semibold text-gray-700 mb-2">
                      Cashier Name
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <User className="h-5 w-5 text-gray-400" />
                      </div>
                      <input
                        {...register('cashier_name', { required: 'Your name is required' })}
                        type="text"
                        className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-gray-50 focus:bg-white"
                        placeholder="Enter your full name"
                      />
                    </div>
                    {errors.cashier_name && (
                      <p className="mt-2 text-sm text-red-600 flex items-center">
                        <User className="h-4 w-4 mr-1" />
                        {errors.cashier_name.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="secret_phrase" className="block text-sm font-semibold text-gray-700 mb-2">
                      Secret Phrase
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Key className="h-5 w-5 text-gray-400" />
                      </div>
                      <input
                        {...register('secret_phrase', { required: 'Secret phrase is required' })}
                        type={showPassword ? 'text' : 'password'}
                        className="w-full pl-10 pr-12 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-gray-50 focus:bg-white"
                        placeholder="Enter your secret phrase"
                      />
                      <button
                        type="button"
                        className="absolute inset-y-0 right-0 pr-3 flex items-center"
                        onClick={() => setShowPassword(!showPassword)}
                      >
                        {showPassword ? (
                          <EyeOff className="h-5 w-5 text-gray-400 hover:text-gray-600" />
                        ) : (
                          <Eye className="h-5 w-5 text-gray-400 hover:text-gray-600" />
                        )}
                      </button>
                    </div>
                    {errors.secret_phrase && (
                      <p className="mt-2 text-sm text-red-600 flex items-center">
                        <Key className="h-4 w-4 mr-1" />
                        {errors.secret_phrase.message}
                      </p>
                    )}
                  </div>
                </>
              )}
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full flex items-center justify-center px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold rounded-xl shadow-lg hover:from-blue-700 hover:to-indigo-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transform transition-all duration-200 hover:scale-105"
              >
                {isSubmitting ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                    Signing in...
                  </>
                ) : (
                  <>
                    <Lock className="h-5 w-5 mr-2" />
                    Sign in as {loginType === 'admin' ? 'Administrator' : 'Cashier'}
                  </>
                )}
              </button>
            </div>

            {/* Security Notice */}
            <div className="mt-6 p-4 bg-blue-50 rounded-xl border border-blue-200">
              <div className="flex items-center justify-center space-x-2 text-blue-800">
                <Shield className="h-4 w-4" />
                <p className="text-sm font-medium">Secure Login Protected</p>
              </div>
              <p className="text-xs text-blue-600 text-center mt-1">
                Your credentials are encrypted and secured
              </p>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

export default Login