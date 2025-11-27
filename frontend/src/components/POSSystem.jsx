import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from 'react-query'
import { productsAPI, transactionsAPI, barcodeAPI } from '../services/api'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import ReceiptPrinter from './ReceiptPrinter'
import {
  Search,
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  CreditCard,
  DollarSign,
  Smartphone,
  Scan,
  Package,
  Receipt
} from 'lucide-react'

const POSSystem = () => {
  const [cart, setCart] = useState([])
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('')
  const [showCheckout, setShowCheckout] = useState(false)
  const [barcodeInput, setBarcodeInput] = useState('')
  const [completedTransaction, setCompletedTransaction] = useState(null)
  const [showReceipt, setShowReceipt] = useState(false)

  const queryClient = useQueryClient()

  const { register, handleSubmit, reset, watch } = useForm({
    defaultValues: {
      payment_method: 'cash',
      customer_name: '',
      customer_phone: '',
      discount_amount: 0,
      tax_amount: 0
    }
  })

  const { data: products = [], isLoading: loadingProducts } = useQuery(
    ['products', { search: searchQuery, category_id: selectedCategory, active_only: true }],
    () => productsAPI.getProducts({ search: searchQuery, category_id: selectedCategory, active_only: true }),
    {
      select: (response) => response.data,
      keepPreviousData: true
    }
  )

  const { data: categories = [] } = useQuery(
    'categories',
    () => productsAPI.getCategories(),
    {
      select: (response) => response.data
    }
  )

  const createTransactionMutation = useMutation(
    transactionsAPI.createTransaction,
    {
      onSuccess: (response) => {
        toast.success('Transaction completed successfully!')
        setCompletedTransaction(response.data)
        setShowReceipt(true)
        setCart([])
        setShowCheckout(false)
        reset()
        queryClient.invalidateQueries('products')
      },
      onError: (error) => {
        const message = error.response?.data?.detail || 'Transaction failed'
        toast.error(message)
      }
    }
  )

  const scanBarcodeMutation = useMutation(
    barcodeAPI.scanBarcode,
    {
      onSuccess: (response) => {
        const product = response.data
        addToCart(product)
        setBarcodeInput('')
        toast.success(`Added ${product.name} to cart`)
      },
      onError: () => {
        toast.error('Product not found')
        setBarcodeInput('')
      }
    }
  )

  const addToCart = (product) => {
    setCart(currentCart => {
      const existingItem = currentCart.find(item => item.product_id === product.id)
      if (existingItem) {
        if (existingItem.quantity >= product.quantity_in_stock) {
          toast.error('Not enough stock available')
          return currentCart
        }
        return currentCart.map(item =>
          item.product_id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        )
      } else {
        if (product.quantity_in_stock < 1) {
          toast.error('Product out of stock')
          return currentCart
        }
        return [...currentCart, {
          product_id: product.id,
          name: product.name,
          sku: product.sku,
          price: parseFloat(product.price),
          quantity: 1,
          max_quantity: product.quantity_in_stock
        }]
      }
    })
  }

  const updateCartQuantity = (productId, newQuantity) => {
    if (newQuantity <= 0) {
      removeFromCart(productId)
      return
    }

    setCart(currentCart =>
      currentCart.map(item => {
        if (item.product_id === productId) {
          if (newQuantity > item.max_quantity) {
            toast.error('Not enough stock available')
            return item
          }
          return { ...item, quantity: newQuantity }
        }
        return item
      })
    )
  }

  const removeFromCart = (productId) => {
    setCart(currentCart => currentCart.filter(item => item.product_id !== productId))
  }

  const handleBarcodeSubmit = (e) => {
    e.preventDefault()
    if (barcodeInput.trim()) {
      scanBarcodeMutation.mutate(barcodeInput.trim())
    }
  }

  const calculateTotal = () => {
    const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0)
    const discountAmount = parseFloat(watch('discount_amount') || 0)
    const taxAmount = parseFloat(watch('tax_amount') || 0)
    return {
      subtotal,
      discount: discountAmount,
      tax: taxAmount,
      total: subtotal - discountAmount + taxAmount
    }
  }

  const onCheckout = (data) => {
    if (cart.length === 0) {
      toast.error('Cart is empty')
      return
    }

    const totals = calculateTotal()
    const transactionData = {
      items: cart.map(item => ({
        product_id: item.product_id,
        quantity: item.quantity,
        unit_price: item.price
      })),
      total_amount: totals.total,
      tax_amount: totals.tax,
      discount_amount: totals.discount,
      payment_method: data.payment_method,
      customer_name: data.customer_name || null,
      customer_phone: data.customer_phone || null
    }

    createTransactionMutation.mutate(transactionData)
  }

  const totals = calculateTotal()

  return (
    <div className="max-w-7xl mx-auto p-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Products Section */}
        <div className="lg:col-span-2">
          <div className="card">
            <div className="flex flex-col sm:flex-row gap-4 mb-6">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                  <input
                    type="text"
                    placeholder="Search products..."
                    className="input-field pl-10"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
              </div>
              <select
                className="input-field w-full sm:w-48"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
              >
                <option value="">All Categories</option>
                {categories.map(category => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Barcode Scanner */}
            <form onSubmit={handleBarcodeSubmit} className="mb-6">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Scan className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                  <input
                    type="text"
                    placeholder="Scan or enter barcode..."
                    className="input-field pl-10"
                    value={barcodeInput}
                    onChange={(e) => setBarcodeInput(e.target.value)}
                  />
                </div>
                <button type="submit" className="btn-primary">
                  Scan
                </button>
              </div>
            </form>

            {/* Products Grid */}
            {loadingProducts ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                <p className="mt-2 text-gray-600">Loading products...</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {products.map(product => (
                  <div
                    key={product.id}
                    className="border rounded-lg p-4 hover:shadow-md transition-shadow cursor-pointer"
                    onClick={() => addToCart(product)}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-medium text-gray-900 truncate">{product.name}</h3>
                      <Package className="h-4 w-4 text-gray-400" />
                    </div>
                    <p className="text-sm text-gray-600 mb-2">SKU: {product.sku}</p>
                    <div className="flex items-center justify-between">
                      <span className="text-lg font-bold text-blue-600">
                        ${parseFloat(product.price).toFixed(2)}
                      </span>
                      <span className={`text-sm px-2 py-1 rounded ${
                        product.quantity_in_stock > 0
                          ? 'bg-green-100 text-green-700'
                          : 'bg-red-100 text-red-700'
                      }`}>
                        Stock: {product.quantity_in_stock}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Cart Section */}
        <div className="lg:col-span-1">
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold flex items-center">
                <ShoppingCart className="h-5 w-5 mr-2" />
                Cart ({cart.length})
              </h2>
              {cart.length > 0 && (
                <button
                  onClick={() => setCart([])}
                  className="text-red-600 hover:text-red-700"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>

            {cart.length === 0 ? (
              <p className="text-gray-500 text-center py-8">Cart is empty</p>
            ) : (
              <>
                <div className="space-y-3 mb-4 max-h-64 overflow-y-auto">
                  {cart.map(item => (
                    <div key={item.product_id} className="flex items-center justify-between p-3 bg-gray-50 rounded">
                      <div className="flex-1">
                        <h4 className="font-medium text-sm">{item.name}</h4>
                        <p className="text-xs text-gray-600">${item.price.toFixed(2)} each</p>
                      </div>
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => updateCartQuantity(item.product_id, item.quantity - 1)}
                          className="p-1 rounded hover:bg-gray-200"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-8 text-center text-sm">{item.quantity}</span>
                        <button
                          onClick={() => updateCartQuantity(item.product_id, item.quantity + 1)}
                          className="p-1 rounded hover:bg-gray-200"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                        <button
                          onClick={() => removeFromCart(item.product_id)}
                          className="p-1 rounded hover:bg-red-100 text-red-600 ml-2"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Totals */}
                <div className="border-t pt-4 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Subtotal:</span>
                    <span>${totals.subtotal.toFixed(2)}</span>
                  </div>
                  {totals.discount > 0 && (
                    <div className="flex justify-between text-sm text-green-600">
                      <span>Discount:</span>
                      <span>-${totals.discount.toFixed(2)}</span>
                    </div>
                  )}
                  {totals.tax > 0 && (
                    <div className="flex justify-between text-sm">
                      <span>Tax:</span>
                      <span>${totals.tax.toFixed(2)}</span>
                    </div>
                  )}
                  <div className="flex justify-between font-bold text-lg border-t pt-2">
                    <span>Total:</span>
                    <span>${totals.total.toFixed(2)}</span>
                  </div>
                </div>

                <button
                  onClick={() => setShowCheckout(true)}
                  className="w-full btn-primary mt-4"
                  disabled={cart.length === 0}
                >
                  Checkout
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Checkout Modal */}
      {showCheckout && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold mb-4">Complete Transaction</h3>
            <form onSubmit={handleSubmit(onCheckout)} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Payment Method
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <label className="flex items-center">
                    <input
                      {...register('payment_method')}
                      type="radio"
                      value="cash"
                      className="sr-only"
                    />
                    <div className={`flex items-center justify-center p-3 border rounded cursor-pointer ${
                      watch('payment_method') === 'cash' ? 'border-blue-500 bg-blue-50' : 'border-gray-300'
                    }`}>
                      <DollarSign className="h-4 w-4 mr-1" />
                      Cash
                    </div>
                  </label>
                  <label className="flex items-center">
                    <input
                      {...register('payment_method')}
                      type="radio"
                      value="card"
                      className="sr-only"
                    />
                    <div className={`flex items-center justify-center p-3 border rounded cursor-pointer ${
                      watch('payment_method') === 'card' ? 'border-blue-500 bg-blue-50' : 'border-gray-300'
                    }`}>
                      <CreditCard className="h-4 w-4 mr-1" />
                      Card
                    </div>
                  </label>
                  <label className="flex items-center">
                    <input
                      {...register('payment_method')}
                      type="radio"
                      value="mobile"
                      className="sr-only"
                    />
                    <div className={`flex items-center justify-center p-3 border rounded cursor-pointer ${
                      watch('payment_method') === 'mobile' ? 'border-blue-500 bg-blue-50' : 'border-gray-300'
                    }`}>
                      <Smartphone className="h-4 w-4 mr-1" />
                      Mobile
                    </div>
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Discount ($)
                  </label>
                  <input
                    {...register('discount_amount')}
                    type="number"
                    step="0.01"
                    min="0"
                    className="input-field"
                    placeholder="0.00"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Tax ($)
                  </label>
                  <input
                    {...register('tax_amount')}
                    type="number"
                    step="0.01"
                    min="0"
                    className="input-field"
                    placeholder="0.00"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Customer Name (Optional)
                </label>
                <input
                  {...register('customer_name')}
                  type="text"
                  className="input-field"
                  placeholder="Enter customer name"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Customer Phone (Optional)
                </label>
                <input
                  {...register('customer_phone')}
                  type="tel"
                  className="input-field"
                  placeholder="Enter customer phone"
                />
              </div>

              <div className="bg-gray-50 p-4 rounded">
                <div className="flex justify-between font-bold text-lg">
                  <span>Total Amount:</span>
                  <span>${totals.total.toFixed(2)}</span>
                </div>
              </div>

              <div className="flex space-x-3">
                <button
                  type="button"
                  onClick={() => setShowCheckout(false)}
                  className="flex-1 btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createTransactionMutation.isLoading}
                  className="flex-1 btn-primary disabled:opacity-50"
                >
                  {createTransactionMutation.isLoading ? 'Processing...' : 'Complete Sale'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Receipt Modal */}
      {showReceipt && completedTransaction && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <div className="text-center mb-6">
              <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-green-100 mb-4">
                <Receipt className="h-6 w-6 text-green-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Transaction Completed!
              </h3>
              <p className="text-sm text-gray-600">
                Receipt #{completedTransaction.transaction_number}
              </p>
              <p className="text-lg font-bold text-green-600 mt-2">
                Total: ${parseFloat(completedTransaction.total_amount).toFixed(2)}
              </p>
            </div>

            <div className="mb-6">
              <ReceiptPrinter
                transaction={completedTransaction}
                onClose={() => setShowReceipt(false)}
              />
            </div>

            <div className="flex space-x-3">
              <button
                onClick={() => setShowReceipt(false)}
                className="flex-1 btn-secondary"
              >
                Close
              </button>
              <button
                onClick={() => {
                  setShowReceipt(false)
                  // Start new transaction
                  setCart([])
                  setCompletedTransaction(null)
                }}
                className="flex-1 btn-primary"
              >
                New Transaction
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default POSSystem