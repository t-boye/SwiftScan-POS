import { useState, useEffect } from 'react'
import {
  Package, Plus, Search, Filter, Edit3, Trash2,
  BarChart3, AlertTriangle, CheckCircle, X,
  Scan, QrCode, Eye, Download, Upload, Settings
} from 'lucide-react'
import api from '../services/api'

const ProductManagement = () => {
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('')
  const [showAddModal, setShowAddModal] = useState(false)
  const [editingProduct, setEditingProduct] = useState(null)
  const [selectedProducts, setSelectedProducts] = useState([])

  useEffect(() => {
    fetchProducts()
    fetchCategories()
  }, [])

  const fetchProducts = async () => {
    try {
      const response = await api.get('/products')
      setProducts(response.data)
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

  const ProductCard = ({ product }) => (
    <div className="card-modern group hover:shadow-2xl transition-all duration-300">
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <input
            type="checkbox"
            checked={selectedProducts.includes(product.id)}
            onChange={(e) => {
              if (e.target.checked) {
                setSelectedProducts([...selectedProducts, product.id])
              } else {
                setSelectedProducts(selectedProducts.filter(id => id !== product.id))
              }
            }}
            className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
          />
          <div className="w-12 h-12 bg-gradient-to-br from-blue-100 to-blue-200 rounded-xl flex items-center justify-center">
            <Package className="w-6 h-6 text-blue-600" />
          </div>
        </div>
        <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
          <button
            onClick={() => generateBarcode(product.id)}
            className="btn-ghost btn-sm p-2"
            title="Generate Barcode"
          >
            <QrCode className="w-4 h-4" />
          </button>
          <button
            onClick={() => setEditingProduct(product)}
            className="btn-ghost btn-sm p-2"
            title="Edit Product"
          >
            <Edit3 className="w-4 h-4" />
          </button>
          <button
            onClick={() => deleteProduct(product.id)}
            className="btn-ghost btn-sm p-2 text-red-600 hover:text-red-700"
            title="Delete Product"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="space-y-3">
        <div>
          <h3 className="font-semibold text-gray-800 group-hover:text-blue-600 transition-colors duration-200">
            {product.name}
          </h3>
          <p className="text-sm text-gray-500">{product.description || 'No description'}</p>
        </div>

        <div className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <p className="text-gray-500">SKU</p>
            <p className="font-medium">{product.sku}</p>
          </div>
          <div>
            <p className="text-gray-500">Price</p>
            <p className="font-medium text-green-600">${parseFloat(product.price).toFixed(2)}</p>
          </div>
          <div>
            <p className="text-gray-500">Stock</p>
            <p className={`font-medium ${product.quantity_in_stock <= product.minimum_stock_level ? 'text-red-600' : 'text-gray-800'}`}>
              {product.quantity_in_stock}
            </p>
          </div>
          <div>
            <p className="text-gray-500">Category</p>
            <p className="font-medium">
              {categories.find(c => c.id === product.category_id)?.name || 'Uncategorized'}
            </p>
          </div>
        </div>

        {product.barcode && (
          <div className="pt-2 border-t border-gray-100">
            <p className="text-xs text-gray-500">Barcode</p>
            <p className="text-sm font-mono">{product.barcode}</p>
          </div>
        )}

        <div className="flex items-center justify-between pt-2">
          <div className="flex items-center gap-2">
            {product.is_active ? (
              <span className="badge-success">Active</span>
            ) : (
              <span className="badge-gray">Inactive</span>
            )}
            {product.quantity_in_stock <= product.minimum_stock_level && (
              <span className="badge-danger">Low Stock</span>
            )}
          </div>
          <div className="text-xs text-gray-500">
            Updated {new Date(product.updated_at).toLocaleDateString()}
          </div>
        </div>
      </div>
    </div>
  )

  const ProductModal = ({ product, onClose, onSave }) => {
    const [formData, setFormData] = useState({
      name: product?.name || '',
      description: product?.description || '',
      sku: product?.sku || '',
      barcode: product?.barcode || '',
      price: product?.price || '',
      cost_price: product?.cost_price || '',
      quantity_in_stock: product?.quantity_in_stock || '',
      minimum_stock_level: product?.minimum_stock_level || '',
      category_id: product?.category_id || '',
      is_active: product?.is_active ?? true,
      product_type: product?.product_type || 'generic' // generic or specific
    })

    const handleSubmit = async (e) => {
      e.preventDefault()
      try {
        if (product) {
          await api.put(`/products/${product.id}`, formData)
        } else {
          await api.post('/products', formData)
        }
        onSave()
        onClose()
      } catch (error) {
        console.error('Error saving product:', error)
      }
    }

    const generateSKU = () => {
      const timestamp = Date.now().toString().slice(-6)
      const random = Math.random().toString(36).substring(2, 5).toUpperCase()
      setFormData(prev => ({ ...prev, sku: `SKU-${timestamp}-${random}` }))
    }

    const generateBarcode = () => {
      const barcode = Math.random().toString().slice(2, 15)
      setFormData(prev => ({ ...prev, barcode }))
    }

    return (
      <div className="modal-overlay">
        <div className="modal-content">
          <div className="modal-header">
            <h3 className="text-lg font-semibold">
              {product ? 'Edit Product' : 'Add New Product'}
            </h3>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="modal-body space-y-4">
            {/* Product Type Selection */}
            <div>
              <label className="input-label">Product Type</label>
              <div className="flex gap-4">
                <label className="flex items-center">
                  <input
                    type="radio"
                    name="product_type"
                    value="generic"
                    checked={formData.product_type === 'generic'}
                    onChange={(e) => setFormData(prev => ({ ...prev, product_type: e.target.value }))}
                    className="mr-2"
                  />
                  Generic Product
                </label>
                <label className="flex items-center">
                  <input
                    type="radio"
                    name="product_type"
                    value="specific"
                    checked={formData.product_type === 'specific'}
                    onChange={(e) => setFormData(prev => ({ ...prev, product_type: e.target.value }))}
                    className="mr-2"
                  />
                  Specific Product
                </label>
              </div>
              <p className="text-xs text-gray-500 mt-1">
                Generic products can have auto-generated codes. Specific products use custom barcodes.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="input-label">Product Name *</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  className="input-field"
                  required
                />
              </div>
              <div>
                <label className="input-label">Category</label>
                <select
                  value={formData.category_id}
                  onChange={(e) => setFormData(prev => ({ ...prev, category_id: e.target.value }))}
                  className="input-field"
                >
                  <option value="">Select Category</option>
                  {categories.map(category => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="input-label">Description</label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                className="input-field"
                rows="3"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="input-label">SKU *</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={formData.sku}
                    onChange={(e) => setFormData(prev => ({ ...prev, sku: e.target.value }))}
                    className="input-field"
                    required
                  />
                  <button
                    type="button"
                    onClick={generateSKU}
                    className="btn-secondary btn-sm"
                    title="Generate SKU"
                  >
                    <Settings className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div>
                <label className="input-label">
                  Barcode {formData.product_type === 'specific' ? '*' : '(Optional)'}
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={formData.barcode}
                    onChange={(e) => setFormData(prev => ({ ...prev, barcode: e.target.value }))}
                    className="input-field"
                    required={formData.product_type === 'specific'}
                  />
                  {formData.product_type === 'generic' && (
                    <button
                      type="button"
                      onClick={generateBarcode}
                      className="btn-secondary btn-sm"
                      title="Generate Barcode"
                    >
                      <QrCode className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="input-label">Price *</label>
                <input
                  type="number"
                  step="0.01"
                  value={formData.price}
                  onChange={(e) => setFormData(prev => ({ ...prev, price: e.target.value }))}
                  className="input-field"
                  required
                />
              </div>
              <div>
                <label className="input-label">Cost Price</label>
                <input
                  type="number"
                  step="0.01"
                  value={formData.cost_price}
                  onChange={(e) => setFormData(prev => ({ ...prev, cost_price: e.target.value }))}
                  className="input-field"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="input-label">Current Stock *</label>
                <input
                  type="number"
                  value={formData.quantity_in_stock}
                  onChange={(e) => setFormData(prev => ({ ...prev, quantity_in_stock: e.target.value }))}
                  className="input-field"
                  required
                />
              </div>
              <div>
                <label className="input-label">Minimum Stock Level</label>
                <input
                  type="number"
                  value={formData.minimum_stock_level}
                  onChange={(e) => setFormData(prev => ({ ...prev, minimum_stock_level: e.target.value }))}
                  className="input-field"
                />
              </div>
            </div>

            <div>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={formData.is_active}
                  onChange={(e) => setFormData(prev => ({ ...prev, is_active: e.target.checked }))}
                  className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
                Product is active
              </label>
            </div>
          </form>

          <div className="modal-footer">
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" onClick={handleSubmit} className="btn-primary">
              {product ? 'Update Product' : 'Add Product'}
            </button>
          </div>
        </div>
      </div>
    )
  }

  const generateBarcode = async (productId) => {
    try {
      const response = await api.get(`/barcode/generate/${productId}`)
      // Handle barcode generation result
      console.log('Barcode generated:', response.data)
    } catch (error) {
      console.error('Error generating barcode:', error)
    }
  }

  const deleteProduct = async (productId) => {
    if (window.confirm('Are you sure you want to delete this product?')) {
      try {
        await api.delete(`/products/${productId}`)
        fetchProducts()
      } catch (error) {
        console.error('Error deleting product:', error)
      }
    }
  }

  const bulkActions = [
    { label: 'Generate Barcodes', action: 'generate_barcodes', icon: QrCode },
    { label: 'Export Selected', action: 'export', icon: Download },
    { label: 'Delete Selected', action: 'delete', icon: Trash2, danger: true }
  ]

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 p-6">
        <div className="max-w-7xl mx-auto">
          <div className="loading-skeleton h-8 w-64 mb-6"></div>
          <div className="grid-responsive grid-4">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="loading-skeleton h-64 rounded-2xl"></div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 p-4 lg:p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl lg:text-4xl font-bold text-gray-800 flex items-center gap-3">
              <Package className="w-8 h-8 text-blue-600" />
              Product Management
            </h1>
            <p className="text-gray-600 mt-1">Manage your inventory and product catalog</p>
          </div>
          <button
            onClick={() => setShowAddModal(true)}
            className="btn-primary flex items-center gap-2"
          >
            <Plus className="w-5 h-5" />
            Add Product
          </button>
        </div>

        {/* Filters and Search */}
        <div className="card-modern">
          <div className="flex flex-col lg:flex-row gap-4 items-center justify-between">
            <div className="flex flex-col sm:flex-row gap-4 w-full lg:w-auto">
              <div className="search-container flex-1 lg:w-80">
                <input
                  type="text"
                  placeholder="Search products, SKU, or barcode..."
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
            </div>

            {selectedProducts.length > 0 && (
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-600">
                  {selectedProducts.length} selected
                </span>
                {bulkActions.map((action) => (
                  <button
                    key={action.action}
                    className={`btn-sm ${action.danger ? 'btn-danger' : 'btn-secondary'} flex items-center gap-1`}
                  >
                    <action.icon className="w-4 h-4" />
                    {action.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Product Stats */}
        <div className="grid-responsive grid-4">
          <div className="stats-card">
            <div className="flex items-center justify-between">
              <div>
                <p className="stats-card-label">Total Products</p>
                <p className="stats-card-value">{products.length}</p>
              </div>
              <Package className="w-8 h-8 text-blue-600" />
            </div>
          </div>
          <div className="stats-card">
            <div className="flex items-center justify-between">
              <div>
                <p className="stats-card-label">Active Products</p>
                <p className="stats-card-value">{products.filter(p => p.is_active).length}</p>
              </div>
              <CheckCircle className="w-8 h-8 text-green-600" />
            </div>
          </div>
          <div className="stats-card">
            <div className="flex items-center justify-between">
              <div>
                <p className="stats-card-label">Low Stock</p>
                <p className="stats-card-value text-red-600">
                  {products.filter(p => p.quantity_in_stock <= p.minimum_stock_level).length}
                </p>
              </div>
              <AlertTriangle className="w-8 h-8 text-red-600" />
            </div>
          </div>
          <div className="stats-card">
            <div className="flex items-center justify-between">
              <div>
                <p className="stats-card-label">Categories</p>
                <p className="stats-card-value">{categories.length}</p>
              </div>
              <BarChart3 className="w-8 h-8 text-purple-600" />
            </div>
          </div>
        </div>

        {/* Products Grid */}
        {filteredProducts.length > 0 ? (
          <div className="grid-responsive grid-4">
            {filteredProducts.map(product => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="card-modern text-center py-12">
            <Package className="w-16 h-16 mx-auto mb-4 text-gray-400" />
            <h3 className="text-lg font-semibold text-gray-600 mb-2">
              {searchTerm || selectedCategory ? 'No products found' : 'No products yet'}
            </h3>
            <p className="text-gray-500 mb-4">
              {searchTerm || selectedCategory
                ? 'Try adjusting your search or filter criteria'
                : 'Get started by adding your first product'
              }
            </p>
            {!searchTerm && !selectedCategory && (
              <button
                onClick={() => setShowAddModal(true)}
                className="btn-primary"
              >
                <Plus className="w-5 h-5 mr-2" />
                Add Your First Product
              </button>
            )}
          </div>
        )}

        {/* Modals */}
        {showAddModal && (
          <ProductModal
            onClose={() => setShowAddModal(false)}
            onSave={() => {
              fetchProducts()
              setShowAddModal(false)
            }}
          />
        )}

        {editingProduct && (
          <ProductModal
            product={editingProduct}
            onClose={() => setEditingProduct(null)}
            onSave={() => {
              fetchProducts()
              setEditingProduct(null)
            }}
          />
        )}
      </div>
    </div>
  )
}

export default ProductManagement