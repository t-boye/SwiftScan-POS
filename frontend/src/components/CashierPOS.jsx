import { useState, useEffect, useRef } from 'react'
import {
  ShoppingCart, Scan, Search, Plus, Minus, Trash2,
  Calculator, CreditCard, DollarSign, Receipt,
  Package, User, Percent, Tag, Clock, Check,
  Camera, X, AlertCircle, Settings, Grid3x3
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import api from '../services/api'
import ReceiptPrinter from './ReceiptPrinter'

const CashierPOS = () => {
  const { user } = useAuth()
  const [products, setProducts] = useState([])
  const [cart, setCart] = useState([])
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('')
  const [categories, setCategories] = useState([])
  const [scannerActive, setScannerActive] = useState(false)
  const [customer, setCustomer] = useState({ name: '', phone: '' })
  const [discount, setDiscount] = useState({ type: 'none', value: 0 })
  const [paymentMethod, setPaymentMethod] = useState('cash')
  const [transactionType, setTransactionType] = useState('sale')
  const [receiptType, setReceiptType] = useState('print')
  const [showReceipt, setShowReceipt] = useState(false)
  const [currentTransaction, setCurrentTransaction] = useState(null)
  const [loading, setLoading] = useState(true)
  const scannerRef = useRef(null)

  useEffect(() => {
    fetchProducts()
    fetchCategories()
  }, [])

  const fetchProducts = async () => {
    try {
      const response = await api.get('/products')
      setProducts(response.data.filter(p => p.is_active))
    } catch (error) {
      console.error('Error fetching products:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchCategories = async () => {
    try {
      const response = await api.get('/products/categories')
      setCategories(response.data)
    } catch (error) {
      console.error('Error fetching categories:', error)
    }
  }

  const filteredProducts = products.filter(product => {
    const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         product.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (product.barcode && product.barcode.toLowerCase().includes(searchTerm.toLowerCase()))
    const matchesCategory = selectedCategory === '' || product.category_id === parseInt(selectedCategory)
    return matchesSearch && matchesCategory
  })

  const addToCart = (product) => {
    const existingItem = cart.find(item => item.id === product.id)
    if (existingItem) {
      if (existingItem.quantity < product.quantity_in_stock) {
        setCart(cart.map(item =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1, total: (item.quantity + 1) * item.price }
            : item
        ))
      } else {
        alert('Insufficient stock')
      }
    } else {
      setCart([...cart, {
        id: product.id,
        name: product.name,
        sku: product.sku,
        price: parseFloat(product.price),
        quantity: 1,
        total: parseFloat(product.price),
        max_stock: product.quantity_in_stock
      }])
    }
  }

  const removeFromCart = (productId) => {
    setCart(cart.filter(item => item.id !== productId))
  }

  const updateQuantity = (productId, newQuantity) => {
    if (newQuantity === 0) {
      removeFromCart(productId)
      return
    }

    const product = cart.find(item => item.id === productId)
    if (newQuantity <= product.max_stock) {
      setCart(cart.map(item =>
        item.id === productId
          ? { ...item, quantity: newQuantity, total: newQuantity * item.price }
          : item
      ))
    } else {
      alert('Insufficient stock')
    }
  }

  const calculateSubtotal = () => {
    return cart.reduce((sum, item) => sum + item.total, 0)
  }

  const calculateDiscount = () => {
    const subtotal = calculateSubtotal()

    switch (discount.type) {
      case 'none':
        return 0
      case 'percentage':
        return (subtotal * discount.value) / 100
      case 'fixed':
        return Math.min(discount.value, subtotal)
      case 'senior':
        return (subtotal * 10) / 100 // 10% senior discount
      case 'employee':
        return (subtotal * 15) / 100 // 15% employee discount
      case 'student':
        return (subtotal * 5) / 100 // 5% student discount
      default:
        return 0
    }
  }

  const calculateTax = () => {
    const subtotal = calculateSubtotal()
    const discountAmount = calculateDiscount()
    return (subtotal - discountAmount) * 0.08 // 8% tax
  }

  const calculateTotal = () => {
    return calculateSubtotal() - calculateDiscount() + calculateTax()
  }

  const handleScan = async (scannedCode) => {
    try {
      const response = await api.get(`/barcode/scan/${scannedCode}`)
      const product = response.data
      addToCart(product)
      setScannerActive(false)
    } catch (error) {
      console.error('Product not found:', error)
      alert('Product not found. Please try manual search.')
    }
  }

  const processTransaction = async () => {
    if (cart.length === 0) {
      alert('Cart is empty')
      return
    }

    try {
      const transactionData = {
        items: cart.map(item => ({
          product_id: item.id,
          quantity: item.quantity,
          unit_price: item.price
        })),
        total_amount: calculateTotal(),
        tax_amount: calculateTax(),
        discount_amount: calculateDiscount(),
        discount_type: discount.type,
        payment_method: paymentMethod,
        transaction_type: transactionType,
        receipt_type: receiptType,
        customer_name: customer.name || null,
        customer_phone: customer.phone || null
      }

      const response = await api.post('/transactions', transactionData)

      // Enhance transaction data for receipt
      const enhancedTransaction = {
        ...response.data,
        items: cart,
        subtotal: calculateSubtotal(),
        discount_amount: calculateDiscount(),
        tax_amount: calculateTax(),
        total_amount: calculateTotal(),
        payment_method: paymentMethod,
        transaction_type: transactionType,
        receipt_type: receiptType,
        customer: customer,
        timestamp: new Date().toISOString()
      }

      setCurrentTransaction(enhancedTransaction)

      // Handle receipt generation based on type
      if (receiptType === 'print' || receiptType === 'both') {
        printReceipt(enhancedTransaction)
      }

      if (receiptType === 'digital' || receiptType === 'both') {
        setShowReceipt(true)
      }

      // Clear cart and form
      setCart([])
      setCustomer({ name: '', phone: '' })
      setDiscount({ type: 'none', value: 0 })
      setTransactionType('sale')
      setReceiptType('print')

      // Refresh products to update stock
      fetchProducts()

      // Show success message
      alert(`Transaction completed successfully! Receipt ${receiptType === 'print' ? 'printed' : receiptType === 'digital' ? 'ready for viewing' : 'printed and ready for viewing'}.`)

    } catch (error) {
      console.error('Transaction error:', error)
      alert('Transaction failed. Please try again.')
    }
  }

  const printReceipt = (transaction) => {
    // Create a print-friendly receipt
    const printContent = `
      <div style="font-family: monospace; max-width: 300px; margin: 0 auto;">
        <div style="text-align: center; border-bottom: 1px solid #000; padding-bottom: 10px; margin-bottom: 10px;">
          <h2>SwiftScan POS</h2>
          <p>Receipt #${transaction.transaction_number || transaction.id}</p>
          <p>${new Date(transaction.timestamp).toLocaleString()}</p>
        </div>

        <div style="margin-bottom: 10px;">
          <strong>Customer:</strong> ${transaction.customer?.name || 'Walk-in Customer'}<br/>
          <strong>Cashier:</strong> ${user?.username || 'System'}<br/>
          <strong>Type:</strong> ${transaction.transaction_type?.toUpperCase()}<br/>
          <strong>Payment:</strong> ${transaction.payment_method?.toUpperCase()}
        </div>

        <table style="width: 100%; border-bottom: 1px solid #000; margin-bottom: 10px;">
          <thead>
            <tr style="border-bottom: 1px solid #000;">
              <th style="text-align: left; padding: 5px;">Item</th>
              <th style="text-align: right; padding: 5px;">Qty</th>
              <th style="text-align: right; padding: 5px;">Price</th>
              <th style="text-align: right; padding: 5px;">Total</th>
            </tr>
          </thead>
          <tbody>
            ${transaction.items.map(item => `
              <tr>
                <td style="padding: 5px;">${item.name}</td>
                <td style="text-align: right; padding: 5px;">${item.quantity}</td>
                <td style="text-align: right; padding: 5px;">$${item.price.toFixed(2)}</td>
                <td style="text-align: right; padding: 5px;">$${item.total.toFixed(2)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>

        <div style="text-align: right; margin-bottom: 10px;">
          <div>Subtotal: $${transaction.subtotal.toFixed(2)}</div>
          ${transaction.discount_amount > 0 ? `<div>Discount: -$${transaction.discount_amount.toFixed(2)}</div>` : ''}
          <div>Tax: $${transaction.tax_amount.toFixed(2)}</div>
          <div style="font-weight: bold; border-top: 1px solid #000; padding-top: 5px;">
            Total: $${transaction.total_amount.toFixed(2)}
          </div>
        </div>

        <div style="text-align: center; border-top: 1px solid #000; padding-top: 10px;">
          <p>Thank you for your business!</p>
          <p>Visit us again soon</p>
        </div>
      </div>
    `

    const printWindow = window.open('', '_blank')
    printWindow.document.write(`
      <html>
        <head>
          <title>Receipt #${transaction.transaction_number || transaction.id}</title>
          <style>
            @media print {
              body { margin: 0; padding: 20px; }
              .no-print { display: none; }
            }
          </style>
        </head>
        <body onload="window.print(); window.close();">
          ${printContent}
        </body>
      </html>
    `)
    printWindow.document.close()
  }

  const ProductCard = ({ product }) => (
    <div
      className="pos-product-card"
      onClick={() => addToCart(product)}
    >
      <div className="w-full h-24 bg-gradient-to-br from-blue-100 to-blue-200 rounded-lg flex items-center justify-center mb-3">
        <Package className="w-8 h-8 text-blue-600" />
      </div>
      <h3 className="font-semibold text-sm text-gray-800 mb-1 group-hover:text-blue-600 transition-colors duration-200">
        {product.name}
      </h3>
      <p className="text-xs text-gray-500 mb-2">{product.sku}</p>
      <div className="flex items-center justify-between">
        <span className="font-bold text-green-600">${parseFloat(product.price).toFixed(2)}</span>
        <span className="text-xs text-gray-500">Stock: {product.quantity_in_stock}</span>
      </div>
    </div>
  )

  const CartItem = ({ item }) => (
    <div className="bg-white p-4 rounded-xl border border-gray-200 hover:border-blue-300 transition-all duration-200 shadow-sm hover:shadow-md">
      {/* Product Header */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1">
          <h4 className="font-semibold text-gray-800 text-sm leading-tight">{item.name}</h4>
          <p className="text-xs text-gray-500 mt-1">SKU: {item.sku}</p>
        </div>
        <button
          onClick={() => removeFromCart(item.id)}
          className="p-1 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-full transition-all duration-200"
          title="Remove item"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Price per unit */}
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm text-gray-600">Unit Price:</span>
        <span className="font-medium text-green-600">${item.price.toFixed(2)}</span>
      </div>

      {/* Quantity Controls */}
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm text-gray-600">Quantity:</span>
        <div className="flex items-center gap-2">
          <button
            onClick={() => updateQuantity(item.id, item.quantity - 1)}
            className="w-8 h-8 rounded-full bg-gray-100 hover:bg-red-100 text-gray-600 hover:text-red-600 flex items-center justify-center transition-all duration-200"
            disabled={item.quantity <= 1}
          >
            <Minus className="w-3 h-3" />
          </button>
          <span className="w-12 text-center font-semibold text-gray-800 bg-gray-50 py-1 rounded-lg">
            {item.quantity}
          </span>
          <button
            onClick={() => updateQuantity(item.id, item.quantity + 1)}
            className="w-8 h-8 rounded-full bg-gray-100 hover:bg-green-100 text-gray-600 hover:text-green-600 flex items-center justify-center transition-all duration-200"
            disabled={item.quantity >= item.max_stock}
          >
            <Plus className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Total Price */}
      <div className="flex items-center justify-between pt-3 border-t border-gray-100">
        <span className="text-sm font-medium text-gray-700">Total:</span>
        <span className="text-lg font-bold text-blue-600">${item.total.toFixed(2)}</span>
      </div>

      {/* Stock indicator */}
      {item.max_stock <= 5 && (
        <div className="mt-2 text-xs text-amber-600 bg-amber-50 px-2 py-1 rounded-full text-center">
          Only {item.max_stock} left in stock
        </div>
      )}
    </div>
  )

  const Scanner = () => (
    <div className="modal-overlay">
      <div className="modal-content max-w-md">
        <div className="modal-header">
          <h3 className="text-lg font-semibold">Barcode Scanner</h3>
          <button onClick={() => setScannerActive(false)}>
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="modal-body">
          <div className="scanner-container h-64 mb-4">
            <div className="scanner-overlay">
              <div className="scanner-viewfinder">
                <div className="scanner-corner border-t-4 border-l-4 top-0 left-0"></div>
                <div className="scanner-corner border-t-4 border-r-4 top-0 right-0"></div>
                <div className="scanner-corner border-b-4 border-l-4 bottom-0 left-0"></div>
                <div className="scanner-corner border-b-4 border-r-4 bottom-0 right-0"></div>
              </div>
              <p className="text-white text-center mt-4">Position barcode within the frame</p>
            </div>
          </div>
          <div className="space-y-3">
            <input
              type="text"
              placeholder="Or enter barcode/SKU manually..."
              className="input-field"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && e.target.value.trim()) {
                  handleScan(e.target.value.trim())
                  e.target.value = ''
                }
              }}
              autoFocus
            />
            <p className="text-sm text-gray-500 text-center">
              Press Enter after typing the code
            </p>
          </div>
        </div>
      </div>
    </div>
  )

  if (loading) {
    return (
      <div className="pos-container">
        <div className="flex items-center justify-center h-full">
          <div className="loading-spinner"></div>
          <span className="ml-2">Loading POS...</span>
        </div>
      </div>
    )
  }

  return (
    <div className="pos-container">
      <div className="flex h-screen">
        {/* Sidebar - Cart */}
        <div className="pos-sidebar">
          <div className="p-4 border-b border-gray-200">
            <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
              <ShoppingCart className="w-6 h-6 text-blue-600" />
              Shopping Cart
            </h2>
            <p className="text-sm text-gray-500">{cart.length} items</p>
          </div>

          {/* Cart Items */}
          <div className="flex-1 overflow-y-auto p-3 space-y-4 scrollbar-modern bg-gray-50">
            {cart.length > 0 ? (
              cart.map(item => (
                <CartItem key={item.id} item={item} />
              ))
            ) : (
              <div className="text-center py-8 text-gray-500">
                <ShoppingCart className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p>Cart is empty</p>
                <p className="text-sm">Scan or add products to start</p>
              </div>
            )}
          </div>

          {/* Cart Summary */}
          {cart.length > 0 && (
            <div className="p-4 border-t border-gray-200 space-y-3">
              {/* Customer Info */}
              <div className="space-y-2">
                <input
                  type="text"
                  placeholder="Customer name (optional)"
                  value={customer.name}
                  onChange={(e) => setCustomer(prev => ({ ...prev, name: e.target.value }))}
                  className="input-field"
                />
                <input
                  type="text"
                  placeholder="Phone number (optional)"
                  value={customer.phone}
                  onChange={(e) => setCustomer(prev => ({ ...prev, phone: e.target.value }))}
                  className="input-field"
                />
              </div>

              {/* Discount */}
              <div className="space-y-2">
                <label className="input-label">Discount</label>
                <div className="flex gap-2">
                  <select
                    value={discount.type}
                    onChange={(e) => setDiscount(prev => ({ ...prev, type: e.target.value }))}
                    className="input-field w-32"
                  >
                    <option value="none">No Discount</option>
                    <option value="percentage">Percentage (%)</option>
                    <option value="fixed">Fixed Amount ($)</option>
                    <option value="senior">Senior Discount</option>
                    <option value="employee">Employee Discount</option>
                    <option value="student">Student Discount</option>
                  </select>
                  {discount.type !== 'none' && (
                    <input
                      type="number"
                      placeholder={discount.type === 'percentage' ? '0-100' : '0.00'}
                      value={discount.value}
                      onChange={(e) => setDiscount(prev => ({ ...prev, value: parseFloat(e.target.value) || 0 }))}
                      className="input-field"
                      min="0"
                      max={discount.type === 'percentage' ? '100' : undefined}
                      step={discount.type === 'percentage' ? '1' : '0.01'}
                    />
                  )}
                </div>
                {discount.type === 'senior' && <p className="text-xs text-gray-500">10% discount for customers 65+</p>}
                {discount.type === 'employee' && <p className="text-xs text-gray-500">15% employee discount</p>}
                {discount.type === 'student' && <p className="text-xs text-gray-500">5% student discount</p>}
              </div>

              {/* Transaction Type */}
              <div className="space-y-2">
                <label className="input-label">Transaction Type</label>
                <select
                  value={transactionType}
                  onChange={(e) => setTransactionType(e.target.value)}
                  className="input-field"
                >
                  <option value="sale">Regular Sale</option>
                  <option value="return">Return</option>
                  <option value="exchange">Exchange</option>
                  <option value="refund">Refund</option>
                  <option value="void">Void Transaction</option>
                </select>
              </div>

              {/* Payment Method */}
              <div className="space-y-2">
                <label className="input-label">Payment Method</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setPaymentMethod('cash')}
                    className={`btn ${paymentMethod === 'cash' ? 'btn-primary' : 'btn-secondary'}`}
                  >
                    <DollarSign className="w-4 h-4 mr-1" />
                    Cash
                  </button>
                  <button
                    onClick={() => setPaymentMethod('card')}
                    className={`btn ${paymentMethod === 'card' ? 'btn-primary' : 'btn-secondary'}`}
                  >
                    <CreditCard className="w-4 h-4 mr-1" />
                    Card
                  </button>
                  <button
                    onClick={() => setPaymentMethod('mobile')}
                    className={`btn ${paymentMethod === 'mobile' ? 'btn-primary' : 'btn-secondary'}`}
                  >
                    <User className="w-4 h-4 mr-1" />
                    Mobile Pay
                  </button>
                  <button
                    onClick={() => setPaymentMethod('mixed')}
                    className={`btn ${paymentMethod === 'mixed' ? 'btn-primary' : 'btn-secondary'}`}
                  >
                    <Calculator className="w-4 h-4 mr-1" />
                    Mixed
                  </button>
                </div>
              </div>

              {/* Totals */}
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>Subtotal:</span>
                  <span>${calculateSubtotal().toFixed(2)}</span>
                </div>
                {discount.value > 0 && (
                  <div className="flex justify-between text-red-600">
                    <span>Discount:</span>
                    <span>-${calculateDiscount().toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Tax (8%):</span>
                  <span>${calculateTax().toFixed(2)}</span>
                </div>
                <div className="flex justify-between font-bold text-lg border-t pt-2">
                  <span>Total:</span>
                  <span>${calculateTotal().toFixed(2)}</span>
                </div>
              </div>

              {/* Receipt Options */}
              <div className="space-y-2">
                <label className="input-label">Receipt Options</label>
                <div className="flex gap-2">
                  <button
                    onClick={() => setReceiptType('print')}
                    className={`btn flex-1 ${receiptType === 'print' ? 'btn-primary' : 'btn-secondary'}`}
                  >
                    <Receipt className="w-4 h-4 mr-1" />
                    Print
                  </button>
                  <button
                    onClick={() => setReceiptType('digital')}
                    className={`btn flex-1 ${receiptType === 'digital' ? 'btn-primary' : 'btn-secondary'}`}
                  >
                    <Settings className="w-4 h-4 mr-1" />
                    Digital
                  </button>
                  <button
                    onClick={() => setReceiptType('both')}
                    className={`btn flex-1 ${receiptType === 'both' ? 'btn-primary' : 'btn-secondary'}`}
                  >
                    <Plus className="w-4 h-4 mr-1" />
                    Both
                  </button>
                </div>
              </div>

              <button
                onClick={processTransaction}
                className="btn-primary w-full btn-lg"
                disabled={cart.length === 0}
              >
                <Check className="w-5 h-5 mr-2" />
                Process Payment
              </button>
            </div>
          )}
        </div>

        {/* Main Content - Products */}
        <div className="pos-main">
          {/* Header */}
          <div className="flex flex-col lg:flex-row gap-4 items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold text-gray-800">Point of Sale</h1>
              <p className="text-gray-600">Scan or search for products</p>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setScannerActive(true)}
                className="btn-success flex items-center gap-2"
              >
                <Scan className="w-5 h-5" />
                Scan Barcode
              </button>
              <button
                onClick={() => setCart([])}
                className="btn-secondary flex items-center gap-2"
                disabled={cart.length === 0}
              >
                <Trash2 className="w-5 h-5" />
                Clear Cart
              </button>
            </div>
          </div>

          {/* Search and Filters */}
          <div className="card-modern mb-6">
            <div className="flex flex-col lg:flex-row gap-4">
              <div className="search-container flex-1">
                <input
                  type="text"
                  placeholder="Search products by name, SKU, or barcode..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="search-input"
                />
                <Search className="search-icon" />
              </div>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="input-field lg:w-48"
              >
                <option value="">All Categories</option>
                {categories.map(category => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
              <button
                onClick={() => {
                  setSearchTerm('')
                  setSelectedCategory('')
                }}
                className="btn-secondary"
              >
                Clear Filters
              </button>
            </div>
          </div>

          {/* Products Grid */}
          {filteredProducts.length > 0 ? (
            <div className="pos-product-grid">
              {filteredProducts.map(product => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <div className="card-modern text-center py-12">
              <Package className="w-16 h-16 mx-auto mb-4 text-gray-400" />
              <h3 className="text-lg font-semibold text-gray-600 mb-2">
                {searchTerm || selectedCategory ? 'No products found' : 'No products available'}
              </h3>
              <p className="text-gray-500">
                {searchTerm || selectedCategory
                  ? 'Try adjusting your search or filter criteria'
                  : 'Contact admin to add products'
                }
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Modals */}
      {scannerActive && <Scanner />}

      {showReceipt && currentTransaction && (
        <div className="modal-overlay">
          <div className="modal-content max-w-md">
            <div className="modal-header">
              <h3 className="text-lg font-semibold">Transaction Complete</h3>
              <button onClick={() => setShowReceipt(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="modal-body">
              <div className="text-center mb-4">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3">
                  <Check className="w-8 h-8 text-green-600" />
                </div>
                <h3 className="text-lg font-semibold text-gray-800">Payment Successful!</h3>
                <p className="text-gray-600">Transaction #{currentTransaction.transaction_number}</p>
                <p className="text-2xl font-bold text-green-600 mt-2">
                  ${parseFloat(currentTransaction.total_amount).toFixed(2)}
                </p>
              </div>

              <ReceiptPrinter
                transaction={currentTransaction}
                onClose={() => setShowReceipt(false)}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default CashierPOS