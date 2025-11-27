import { useState, useEffect } from 'react'
import {
  ShoppingCart, Package, Users, TrendingUp, DollarSign,
  Eye, Plus, Settings, BarChart3, Scan, Receipt,
  AlertTriangle, Calendar, Clock, Activity
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import api from '../services/api'

const AdminDashboard = () => {
  const { user } = useAuth()
  const [stats, setStats] = useState({
    totalSales: 0,
    totalTransactions: 0,
    totalProducts: 0,
    lowStockProducts: 0,
    activeStaff: 0
  })
  const [recentTransactions, setRecentTransactions] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchDashboardData()
  }, [])

  const fetchDashboardData = async () => {
    try {
      setLoading(true)

      // Fetch statistics
      const [
        transactionsRes,
        productsRes,
        staffRes
      ] = await Promise.all([
        api.get('/transactions'),
        api.get('/products'),
        api.get('/staff')
      ])

      const transactions = transactionsRes.data
      const products = productsRes.data
      const staff = staffRes.data

      // Calculate stats
      const totalSales = transactions.reduce((sum, t) => sum + parseFloat(t.total_amount), 0)
      const lowStockProducts = products.filter(p => p.quantity_in_stock <= p.minimum_stock_level).length
      const activeStaff = staff.filter(s => s.is_active).length

      setStats({
        totalSales,
        totalTransactions: transactions.length,
        totalProducts: products.length,
        lowStockProducts,
        activeStaff
      })

      // Set recent transactions (last 5)
      setRecentTransactions(transactions.slice(0, 5))

    } catch (error) {
      console.error('Error fetching dashboard data:', error)
    } finally {
      setLoading(false)
    }
  }

  const quickActions = [
    {
      title: 'Open POS',
      description: 'Start selling',
      icon: <ShoppingCart className="w-6 h-6" />,
      onClick: () => window.open('/pos', '_blank'),
      color: 'from-green-500 to-green-600',
      urgent: true
    },
    {
      title: 'Manage Products',
      description: 'Add & edit products',
      icon: <Package className="w-6 h-6" />,
      onClick: () => window.location.href = '/admin/products',
      color: 'from-blue-500 to-blue-600'
    },
    {
      title: 'Staff Management',
      description: 'Manage cashiers',
      icon: <Users className="w-6 h-6" />,
      onClick: () => window.location.href = '/admin/staff',
      color: 'from-purple-500 to-purple-600'
    },
    {
      title: 'View Transactions',
      description: 'Sales history',
      icon: <Eye className="w-6 h-6" />,
      onClick: () => window.location.href = '/admin/transactions',
      color: 'from-indigo-500 to-indigo-600'
    },
    {
      title: 'Generate Reports',
      description: 'Analytics & insights',
      icon: <BarChart3 className="w-6 h-6" />,
      onClick: () => window.location.href = '/admin/reports',
      color: 'from-cyan-500 to-cyan-600'
    },
    {
      title: 'Barcode Generator',
      description: 'Create product codes',
      icon: <Scan className="w-6 h-6" />,
      onClick: () => window.location.href = '/admin/barcodes',
      color: 'from-orange-500 to-orange-600'
    }
  ]

  const StatCard = ({ title, value, change, icon, color }) => (
    <div className="stats-card group cursor-pointer">
      <div className="flex items-center justify-between">
        <div>
          <p className="stats-card-label">{title}</p>
          <p className="stats-card-value">{value}</p>
          {change && (
            <p className={`stats-card-change ${change >= 0 ? 'stats-card-change-positive' : 'stats-card-change-negative'}`}>
              {change >= 0 ? '+' : ''}{change}% from last week
            </p>
          )}
        </div>
        <div className={`dashboard-card-icon ${color}`}>
          {icon}
        </div>
      </div>
    </div>
  )

  const QuickActionCard = ({ action }) => (
    <button
      onClick={action.onClick}
      className={`btn-quick-action ${action.urgent ? 'ring-2 ring-green-300 ring-opacity-50' : ''}`}
    >
      <div className={`w-8 h-8 rounded-lg bg-gradient-to-r ${action.color} flex items-center justify-center text-white mb-2 group-hover:scale-110 transition-transform duration-200`}>
        {action.icon}
      </div>
      <h3 className="font-semibold text-sm group-hover:text-blue-700 transition-colors duration-200">
        {action.title}
      </h3>
      <p className="text-xs text-gray-500 group-hover:text-blue-600 transition-colors duration-200">
        {action.description}
      </p>
    </button>
  )

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 p-6">
        <div className="max-w-7xl mx-auto space-y-6">
          {/* Loading skeletons */}
          <div className="loading-skeleton h-8 w-64 mb-6"></div>
          <div className="grid-responsive grid-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="loading-skeleton h-32 rounded-2xl"></div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 p-4 lg:p-6 animate-fade-in">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl lg:text-4xl font-bold text-gray-800 flex items-center gap-3">
              <Activity className="w-8 h-8 text-blue-600" />
              Admin Dashboard
            </h1>
            <p className="text-gray-600 mt-1">Welcome back, {user?.username || 'Administrator'}</p>
          </div>
          <div className="flex items-center gap-2 text-sm text-gray-500">
            <Clock className="w-4 h-4" />
            {new Date().toLocaleDateString('en-US', {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric'
            })}
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid-responsive grid-5">
          <StatCard
            title="Today's Sales"
            value={`$${stats.totalSales.toFixed(2)}`}
            change={12.5}
            icon={<DollarSign className="w-6 h-6" />}
            color="bg-gradient-to-br from-green-100 to-green-200 text-green-600"
          />
          <StatCard
            title="Transactions"
            value={stats.totalTransactions}
            change={8.2}
            icon={<Receipt className="w-6 h-6" />}
            color="bg-gradient-to-br from-blue-100 to-blue-200 text-blue-600"
          />
          <StatCard
            title="Products"
            value={stats.totalProducts}
            icon={<Package className="w-6 h-6" />}
            color="bg-gradient-to-br from-purple-100 to-purple-200 text-purple-600"
          />
          <StatCard
            title="Low Stock"
            value={stats.lowStockProducts}
            icon={<AlertTriangle className="w-6 h-6" />}
            color="bg-gradient-to-br from-orange-100 to-orange-200 text-orange-600"
          />
          <StatCard
            title="Active Staff"
            value={stats.activeStaff}
            icon={<Users className="w-6 h-6" />}
            color="bg-gradient-to-br from-cyan-100 to-cyan-200 text-cyan-600"
          />
        </div>

        {/* Quick Actions */}
        <div className="card-modern">
          <div className="card-header">
            <h2 className="card-title">
              <Settings className="w-6 h-6 text-blue-600" />
              Quick Actions
            </h2>
            <p className="card-subtitle">Manage your store efficiently</p>
          </div>
          <div className="grid-responsive grid-3 lg:grid-6">
            {quickActions.map((action, index) => (
              <QuickActionCard key={index} action={action} />
            ))}
          </div>
        </div>

        {/* Recent Activity & Alerts */}
        <div className="grid-responsive grid-2">
          {/* Recent Transactions */}
          <div className="card-modern">
            <div className="card-header">
              <h2 className="card-title">
                <TrendingUp className="w-6 h-6 text-green-600" />
                Recent Transactions
              </h2>
              <button className="btn-secondary btn-sm">
                View All
              </button>
            </div>
            <div className="space-y-3">
              {recentTransactions.length > 0 ? (
                recentTransactions.map((transaction) => (
                  <div key={transaction.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors duration-150">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                        <Receipt className="w-5 h-5 text-blue-600" />
                      </div>
                      <div>
                        <p className="font-medium text-gray-800">
                          {transaction.transaction_number}
                        </p>
                        <p className="text-sm text-gray-500">
                          {transaction.customer_name || 'Walk-in Customer'}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-green-600">
                        ${parseFloat(transaction.total_amount).toFixed(2)}
                      </p>
                      <p className="text-xs text-gray-500">
                        {new Date(transaction.created_at).toLocaleTimeString()}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <Receipt className="w-12 h-12 mx-auto mb-2 opacity-50" />
                  <p>No recent transactions</p>
                </div>
              )}
            </div>
          </div>

          {/* System Alerts */}
          <div className="card-modern">
            <div className="card-header">
              <h2 className="card-title">
                <AlertTriangle className="w-6 h-6 text-amber-600" />
                System Alerts
              </h2>
            </div>
            <div className="space-y-3">
              {stats.lowStockProducts > 0 && (
                <div className="alert-warning">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5" />
                    <span className="font-medium">Low Stock Alert</span>
                  </div>
                  <p className="mt-1">
                    {stats.lowStockProducts} product{stats.lowStockProducts !== 1 ? 's' : ''} running low on stock
                  </p>
                  <button className="btn-warning btn-sm mt-2">
                    View Products
                  </button>
                </div>
              )}

              <div className="alert-info">
                <div className="flex items-center gap-2">
                  <Activity className="w-5 h-5" />
                  <span className="font-medium">System Status</span>
                </div>
                <p className="mt-1">All systems are running smoothly</p>
              </div>

              <div className="alert-success">
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-5 h-5" />
                  <span className="font-medium">Performance</span>
                </div>
                <p className="mt-1">Sales are up 12% from last week</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default AdminDashboard