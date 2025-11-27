import axios from 'axios'

const API_BASE_URL = 'http://localhost:8000/api'

const api = axios.create({
  baseURL: API_BASE_URL,
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

export const authAPI = {
  adminLogin: (credentials) => api.post('/auth/admin/login', credentials),
  cashierLogin: (credentials) => api.post('/auth/cashier/login', credentials),
  getMe: () => api.get('/auth/me'),
  logout: () => api.post('/auth/logout'),
}

export const productsAPI = {
  getProducts: (params) => api.get('/products', { params }),
  getProduct: (id) => api.get(`/products/${id}`),
  createProduct: (product) => api.post('/products', product),
  updateProduct: (id, product) => api.put(`/products/${id}`, product),
  deleteProduct: (id) => api.delete(`/products/${id}`),
  getCategories: () => api.get('/products/categories'),
  createCategory: (category) => api.post('/products/categories', category),
  getLowStockProducts: () => api.get('/products/low-stock/alert'),
}

export const transactionsAPI = {
  createTransaction: (transaction) => api.post('/transactions', transaction),
  getTransactions: (params) => api.get('/transactions', { params }),
  getTransaction: (id) => api.get(`/transactions/${id}`),
  getTransactionByNumber: (number) => api.get(`/transactions/number/${number}`),
  cancelTransaction: (id) => api.put(`/transactions/${id}/cancel`),
  getDailyStats: (date) => api.get('/transactions/stats/daily', { params: { target_date: date } }),
}

export const barcodeAPI = {
  generateBarcode: (productId, type = 'code128') =>
    api.get(`/barcode/generate/${productId}`, { params: { barcode_type: type } }),
  scanBarcode: (barcodeData) => api.get(`/barcode/scan/${barcodeData}`),
  bulkGenerateBarcodes: (productIds, type = 'code128') =>
    api.post('/barcode/bulk-generate', productIds, { params: { barcode_type: type } }),
}

export const adminAPI = {
  getDashboardStats: () => api.get('/admin/dashboard'),
  getUsers: (params) => api.get('/admin/users', { params }),
  getSalesReport: (startDate, endDate) =>
    api.get('/admin/sales-report', { params: { start_date: startDate, end_date: endDate } }),
  getInventoryReport: (lowStockOnly = false) =>
    api.get('/admin/inventory-report', { params: { low_stock_only: lowStockOnly } }),
  getInventoryMovements: (params) => api.get('/admin/inventory-movements', { params }),
  createInventoryAdjustment: (adjustment) => api.post('/admin/inventory-adjustment', adjustment),
  exportTransactions: (startDate, endDate, format = 'csv') =>
    api.get('/admin/export/transactions', {
      params: { start_date: startDate, end_date: endDate, format }
    }),
}

export const staffAPI = {
  getCashiers: (params) => api.get('/staff/cashiers', { params }),
  createCashier: (cashier) => api.post('/staff/cashiers', cashier),
  updateCashier: (id, data) => api.patch(`/staff/cashiers/${id}`, data),
  deleteCashier: (id) => api.delete(`/staff/cashiers/${id}`),
  regeneratePhrase: (id) => api.post(`/staff/cashiers/${id}/regenerate-phrase`),
  getCashierStats: () => api.get('/staff/cashiers/stats'),
}

export default api