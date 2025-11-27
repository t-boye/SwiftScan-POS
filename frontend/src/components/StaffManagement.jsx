import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from 'react-query'
import { useForm } from 'react-hook-form'
import { staffAPI } from '../services/api'
import toast from 'react-hot-toast'
import {
  Users,
  Plus,
  Edit3,
  Trash2,
  Eye,
  EyeOff,
  RefreshCw,
  Clock,
  UserCheck,
  UserX,
  Copy,
  Shield,
  Calendar
} from 'lucide-react'

const StaffManagement = () => {
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [editingCashier, setEditingCashier] = useState(null)
  const [showInactive, setShowInactive] = useState(false)
  const [visiblePasswords, setVisiblePasswords] = useState({})

  const queryClient = useQueryClient()

  const { register, handleSubmit, reset, formState: { errors } } = useForm()

  // Fetch cashiers
  const { data: cashiers = [], isLoading } = useQuery(
    ['cashiers', showInactive],
    () => staffAPI.getCashiers(showInactive ? {} : { active_only: true }),
    {
      select: (response) => response.data,
      refetchInterval: 30000 // Refresh every 30 seconds
    }
  )

  // Fetch stats
  const { data: stats } = useQuery(
    'cashier-stats',
    () => staffAPI.getCashierStats(),
    {
      select: (response) => response.data
    }
  )

  // Create cashier mutation
  const createCashierMutation = useMutation(
    staffAPI.createCashier,
    {
      onSuccess: (response) => {
        const data = response.data
        toast.success(`Cashier created! Secret phrase: ${data.secret_phrase}`)
        queryClient.invalidateQueries('cashiers')
        queryClient.invalidateQueries('cashier-stats')
        setShowCreateModal(false)
        reset()
      },
      onError: (error) => {
        const message = error.response?.data?.detail || 'Failed to create cashier'
        toast.error(message)
      }
    }
  )

  // Update cashier mutation
  const updateCashierMutation = useMutation(
    ({ id, data }) => staffAPI.updateCashier(id, data),
    {
      onSuccess: () => {
        toast.success('Cashier updated successfully')
        queryClient.invalidateQueries('cashiers')
        queryClient.invalidateQueries('cashier-stats')
        setEditingCashier(null)
      },
      onError: (error) => {
        const message = error.response?.data?.detail || 'Failed to update cashier'
        toast.error(message)
      }
    }
  )

  // Delete cashier mutation
  const deleteCashierMutation = useMutation(
    staffAPI.deleteCashier,
    {
      onSuccess: () => {
        toast.success('Cashier deactivated successfully')
        queryClient.invalidateQueries('cashiers')
        queryClient.invalidateQueries('cashier-stats')
      },
      onError: (error) => {
        const message = error.response?.data?.detail || 'Failed to deactivate cashier'
        toast.error(message)
      }
    }
  )

  // Regenerate phrase mutation
  const regeneratePhraseMutation = useMutation(
    staffAPI.regeneratePhrase,
    {
      onSuccess: (response) => {
        const data = response.data
        toast.success(`New secret phrase: ${data.new_secret_phrase}`)
        queryClient.invalidateQueries('cashiers')
      },
      onError: (error) => {
        const message = error.response?.data?.detail || 'Failed to regenerate phrase'
        toast.error(message)
      }
    }
  )

  const onCreateCashier = (data) => {
    createCashierMutation.mutate({
      cashier_name: data.cashier_name,
      secret_phrase: data.secret_phrase || undefined
    })
  }

  const togglePasswordVisibility = (cashierId) => {
    setVisiblePasswords(prev => ({
      ...prev,
      [cashierId]: !prev[cashierId]
    }))
  }

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text)
    toast.success('Copied to clipboard!')
  }

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString()
  }

  const isExpired = (dateString) => {
    return new Date(dateString) < new Date()
  }

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto p-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-64 mb-6"></div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-32 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto p-6">
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Staff Management</h1>
            <p className="text-gray-600">Manage cashier accounts and permissions</p>
          </div>
          <button
            onClick={() => setShowCreateModal(true)}
            className="btn-primary flex items-center"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Cashier
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Active Cashiers</p>
                <p className="text-2xl font-bold text-gray-900">{stats.active_cashiers}</p>
              </div>
              <div className="p-3 rounded-full bg-blue-100">
                <UserCheck className="h-6 w-6 text-blue-600" />
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Transactions Today</p>
                <p className="text-2xl font-bold text-gray-900">{stats.transactions_today}</p>
              </div>
              <div className="p-3 rounded-full bg-green-100">
                <Shield className="h-6 w-6 text-green-600" />
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Top Performer</p>
                <p className="text-lg font-bold text-gray-900">
                  {stats.top_performers?.[0]?.cashier_name || 'None'}
                </p>
                {stats.top_performers?.[0] && (
                  <p className="text-sm text-gray-600">
                    ${stats.top_performers[0].total_sales?.toFixed(2)} sales
                  </p>
                )}
              </div>
              <div className="p-3 rounded-full bg-purple-100">
                <Calendar className="h-6 w-6 text-purple-600" />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="card mb-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <h2 className="text-lg font-semibold text-gray-900">Cashier Accounts</h2>
            <label className="flex items-center">
              <input
                type="checkbox"
                checked={showInactive}
                onChange={(e) => setShowInactive(e.target.checked)}
                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <span className="ml-2 text-sm text-gray-600">Show inactive</span>
            </label>
          </div>
          <div className="text-sm text-gray-500">
            Total: {cashiers.length} cashiers
          </div>
        </div>
      </div>

      {/* Cashiers Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Cashier
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Secret Phrase
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Created
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Expires
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {cashiers.map((cashier) => (
                <tr key={cashier.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <Users className="h-5 w-5 text-gray-400 mr-3" />
                      <div>
                        <div className="text-sm font-medium text-gray-900">
                          {cashier.cashier_name}
                        </div>
                        <div className="text-sm text-gray-500">ID: {cashier.id}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <span className="text-sm font-mono text-gray-900 mr-2">
                        {visiblePasswords[cashier.id] ? cashier.secret_phrase : '••••••••'}
                      </span>
                      <button
                        onClick={() => togglePasswordVisibility(cashier.id)}
                        className="text-gray-400 hover:text-gray-600 mr-2"
                      >
                        {visiblePasswords[cashier.id] ?
                          <EyeOff className="h-4 w-4" /> :
                          <Eye className="h-4 w-4" />
                        }
                      </button>
                      <button
                        onClick={() => copyToClipboard(cashier.secret_phrase)}
                        className="text-gray-400 hover:text-gray-600"
                      >
                        <Copy className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        cashier.is_active
                          ? isExpired(cashier.expires_at)
                            ? 'bg-yellow-100 text-yellow-800'
                            : 'bg-green-100 text-green-800'
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {cashier.is_active
                          ? isExpired(cashier.expires_at)
                            ? 'Expired'
                            : 'Active'
                          : 'Inactive'
                        }
                      </span>
                      {isExpired(cashier.expires_at) && cashier.is_active && (
                        <Clock className="h-4 w-4 text-yellow-500 ml-2" />
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {formatDate(cashier.created_at)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    <span className={isExpired(cashier.expires_at) ? 'text-red-600' : ''}>
                      {formatDate(cashier.expires_at)}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div className="flex items-center space-x-2">
                      {cashier.is_active ? (
                        <>
                          <button
                            onClick={() => updateCashierMutation.mutate({
                              id: cashier.id,
                              data: { extend_hours: 8 }
                            })}
                            className="text-blue-600 hover:text-blue-900"
                            title="Extend session"
                          >
                            <Clock className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => regeneratePhraseMutation.mutate(cashier.id)}
                            className="text-green-600 hover:text-green-900"
                            title="Regenerate phrase"
                          >
                            <RefreshCw className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => updateCashierMutation.mutate({
                              id: cashier.id,
                              data: { is_active: false }
                            })}
                            className="text-red-600 hover:text-red-900"
                            title="Deactivate"
                          >
                            <UserX className="h-4 w-4" />
                          </button>
                        </>
                      ) : (
                        <button
                          onClick={() => updateCashierMutation.mutate({
                            id: cashier.id,
                            data: { is_active: true, extend_hours: 8 }
                          })}
                          className="text-green-600 hover:text-green-900"
                          title="Reactivate"
                        >
                          <UserCheck className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Cashier Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold mb-4">Create New Cashier</h3>
            <form onSubmit={handleSubmit(onCreateCashier)} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Cashier Name *
                </label>
                <input
                  {...register('cashier_name', { required: 'Cashier name is required' })}
                  type="text"
                  className="input-field"
                  placeholder="Enter cashier name"
                />
                {errors.cashier_name && (
                  <p className="text-red-500 text-sm mt-1">{errors.cashier_name.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Secret Phrase (Optional)
                </label>
                <input
                  {...register('secret_phrase')}
                  type="text"
                  className="input-field"
                  placeholder="Leave empty to auto-generate"
                />
                <p className="text-sm text-gray-500 mt-1">
                  If left empty, a secure phrase will be automatically generated
                </p>
              </div>

              <div className="flex space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateModal(false)
                    reset()
                  }}
                  className="flex-1 btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createCashierMutation.isLoading}
                  className="flex-1 btn-primary disabled:opacity-50"
                >
                  {createCashierMutation.isLoading ? 'Creating...' : 'Create Cashier'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default StaffManagement