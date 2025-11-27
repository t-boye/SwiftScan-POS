import { useState } from 'react'
import { useQuery } from 'react-query'
import { transactionsAPI } from '../services/api'
import { format } from 'date-fns'
import ReceiptPrinter from './ReceiptPrinter'
import {
  Search,
  Filter,
  Eye,
  Download,
  Calendar,
  DollarSign,
  CreditCard,
  Smartphone,
  Receipt,
  X
} from 'lucide-react'

const TransactionHistory = () => {
  const [searchQuery, setSearchQuery] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('')
  const [selectedTransaction, setSelectedTransaction] = useState(null)
  const [showDetailModal, setShowDetailModal] = useState(false)

  const { data: transactions = [], isLoading } = useQuery(
    ['transactions', { start_date: startDate, end_date: endDate, payment_method: paymentMethod }],
    () => transactionsAPI.getTransactions({
      start_date: startDate || undefined,
      end_date: endDate || undefined,
      payment_method: paymentMethod || undefined
    }),
    {
      select: (response) => response.data,
      keepPreviousData: true
    }
  )

  const { data: transactionDetail } = useQuery(
    ['transaction-detail', selectedTransaction?.id],
    () => transactionsAPI.getTransaction(selectedTransaction.id),
    {
      enabled: !!selectedTransaction,
      select: (response) => response.data,
      onSuccess: (data) => {
        setSelectedTransaction(data)
        setShowDetailModal(true)
      }
    }
  )

  const handleViewDetails = (transaction) => {
    setSelectedTransaction(transaction)
  }

  const getPaymentMethodIcon = (method) => {
    switch (method) {
      case 'cash':
        return <DollarSign className="h-4 w-4" />
      case 'card':
        return <CreditCard className="h-4 w-4" />
      case 'mobile':
        return <Smartphone className="h-4 w-4" />
      default:
        return <DollarSign className="h-4 w-4" />
    }
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-800'
      case 'pending':
        return 'bg-yellow-100 text-yellow-800'
      case 'cancelled':
        return 'bg-red-100 text-red-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  const filteredTransactions = transactions.filter(transaction =>
    transaction.transaction_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
    transaction.customer_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    transaction.user?.full_name?.toLowerCase().includes(searchQuery.toLowerCase())
  )

  return (
    <div className="max-w-7xl mx-auto p-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Transaction History</h1>
          <p className="text-gray-600">View and manage all transactions</p>
        </div>
        <button className="btn-primary flex items-center mt-4 sm:mt-0">
          <Download className="h-4 w-4 mr-2" />
          Export
        </button>
      </div>

      {/* Filters */}
      <div className="card mb-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="lg:col-span-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <input
                type="text"
                placeholder="Search transactions..."
                className="input-field pl-10"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>
          <div>
            <input
              type="date"
              className="input-field"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              placeholder="Start Date"
            />
          </div>
          <div>
            <input
              type="date"
              className="input-field"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              placeholder="End Date"
            />
          </div>
          <div>
            <select
              className="input-field"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
            >
              <option value="">All Payments</option>
              <option value="cash">Cash</option>
              <option value="card">Card</option>
              <option value="mobile">Mobile</option>
            </select>
          </div>
        </div>
      </div>

      {/* Transactions Table */}
      <div className="card">
        {isLoading ? (
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-2 text-gray-600">Loading transactions...</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Transaction
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Date & Time
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Customer
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Amount
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Payment
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredTransactions.map(transaction => (
                  <tr key={transaction.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <Receipt className="h-8 w-8 text-gray-400 mr-3" />
                        <div>
                          <div className="text-sm font-medium text-gray-900">
                            {transaction.transaction_number}
                          </div>
                          <div className="text-sm text-gray-500">
                            {transaction.user?.full_name || transaction.user?.username}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        {format(new Date(transaction.created_at), 'MMM dd, yyyy')}
                      </div>
                      <div className="text-sm text-gray-500">
                        {format(new Date(transaction.created_at), 'hh:mm a')}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        {transaction.customer_name || 'Walk-in Customer'}
                      </div>
                      {transaction.customer_phone && (
                        <div className="text-sm text-gray-500">
                          {transaction.customer_phone}
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 font-medium">
                        ${parseFloat(transaction.total_amount).toFixed(2)}
                      </div>
                      {transaction.discount_amount > 0 && (
                        <div className="text-sm text-green-600">
                          Discount: ${parseFloat(transaction.discount_amount).toFixed(2)}
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        {getPaymentMethodIcon(transaction.payment_method)}
                        <span className="ml-2 text-sm text-gray-900 capitalize">
                          {transaction.payment_method}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusColor(transaction.payment_status)}`}>
                        {transaction.payment_status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <button
                        onClick={() => handleViewDetails(transaction)}
                        className="text-blue-600 hover:text-blue-900 flex items-center"
                      >
                        <Eye className="h-4 w-4 mr-1" />
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {filteredTransactions.length === 0 && (
              <div className="text-center py-8">
                <Receipt className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">No transactions found</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Transaction Detail Modal */}
      {showDetailModal && selectedTransaction && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-screen overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold">Transaction Details</h3>
              <button onClick={() => setShowDetailModal(false)}>
                <X className="h-5 w-5 text-gray-400" />
              </button>
            </div>

            <div className="space-y-6">
              {/* Transaction Info */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Transaction Number</label>
                  <p className="mt-1 text-sm text-gray-900">{selectedTransaction.transaction_number}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Date & Time</label>
                  <p className="mt-1 text-sm text-gray-900">
                    {format(new Date(selectedTransaction.created_at), 'MMM dd, yyyy hh:mm a')}
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Cashier</label>
                  <p className="mt-1 text-sm text-gray-900">
                    {selectedTransaction.user?.full_name || selectedTransaction.user?.username}
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Payment Method</label>
                  <p className="mt-1 text-sm text-gray-900 capitalize flex items-center">
                    {getPaymentMethodIcon(selectedTransaction.payment_method)}
                    <span className="ml-2">{selectedTransaction.payment_method}</span>
                  </p>
                </div>
                {selectedTransaction.customer_name && (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Customer Name</label>
                      <p className="mt-1 text-sm text-gray-900">{selectedTransaction.customer_name}</p>
                    </div>
                    {selectedTransaction.customer_phone && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700">Customer Phone</label>
                        <p className="mt-1 text-sm text-gray-900">{selectedTransaction.customer_phone}</p>
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Items */}
              <div>
                <h4 className="text-md font-medium text-gray-900 mb-3">Items Purchased</h4>
                <div className="border rounded-lg overflow-hidden">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Product</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Qty</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Price</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {selectedTransaction.items?.map(item => (
                        <tr key={item.id}>
                          <td className="px-4 py-2 text-sm text-gray-900">
                            {item.product?.name}
                            <div className="text-xs text-gray-500">SKU: {item.product?.sku}</div>
                          </td>
                          <td className="px-4 py-2 text-sm text-gray-900">{item.quantity}</td>
                          <td className="px-4 py-2 text-sm text-gray-900">
                            ${parseFloat(item.unit_price).toFixed(2)}
                          </td>
                          <td className="px-4 py-2 text-sm text-gray-900 font-medium">
                            ${parseFloat(item.total_price).toFixed(2)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Totals */}
              <div className="border-t pt-4">
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Subtotal:</span>
                    <span className="text-sm text-gray-900">
                      ${(
                        parseFloat(selectedTransaction.total_amount) +
                        parseFloat(selectedTransaction.discount_amount) -
                        parseFloat(selectedTransaction.tax_amount)
                      ).toFixed(2)}
                    </span>
                  </div>
                  {selectedTransaction.discount_amount > 0 && (
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Discount:</span>
                      <span className="text-sm text-green-600">
                        -${parseFloat(selectedTransaction.discount_amount).toFixed(2)}
                      </span>
                    </div>
                  )}
                  {selectedTransaction.tax_amount > 0 && (
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Tax:</span>
                      <span className="text-sm text-gray-900">
                        ${parseFloat(selectedTransaction.tax_amount).toFixed(2)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between font-bold text-lg border-t pt-2">
                    <span>Total:</span>
                    <span>${parseFloat(selectedTransaction.total_amount).toFixed(2)}</span>
                  </div>
                </div>
              </div>

              {selectedTransaction.notes && (
                <div>
                  <label className="block text-sm font-medium text-gray-700">Notes</label>
                  <p className="mt-1 text-sm text-gray-900">{selectedTransaction.notes}</p>
                </div>
              )}
            </div>

            <div className="flex space-x-3 pt-6">
              <button
                onClick={() => setShowDetailModal(false)}
                className="flex-1 btn-secondary"
              >
                Close
              </button>
              <ReceiptPrinter
                transaction={selectedTransaction}
                onClose={() => setShowDetailModal(false)}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default TransactionHistory