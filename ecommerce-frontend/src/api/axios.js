import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' }
})

// Attach JWT token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Handle 401 responses globally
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

// ========== Auth ==========
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
}

// ========== Users ==========
export const userAPI = {
  getProfile: (id) => api.get(`/users/${id}`),
  updateProfile: (id, data) => api.put(`/users/${id}`, data),
  getAllUsers: () => api.get('/users'),
}

// ========== Products ==========
export const productAPI = {
  getAll: () => api.get('/products'),
  getById: (id) => api.get(`/products/${id}`),
  search: (nom) => api.get(`/products/search?nom=${encodeURIComponent(nom)}`),
  filter: (params) => {
    const query = new URLSearchParams()
    if (params.categorieId) query.append('categorieId', params.categorieId)
    if (params.prixMin) query.append('prixMin', params.prixMin)
    if (params.prixMax) query.append('prixMax', params.prixMax)
    if (params.disponible !== undefined) query.append('disponible', params.disponible)
    return api.get(`/products/filter?${query.toString()}`)
  },
  create: (data) => api.post('/products', data),
  update: (id, data) => api.put(`/products/${id}`, data),
  delete: (id) => api.delete(`/products/${id}`),
}

// ========== Categories ==========
export const categoryAPI = {
  getAll: () => api.get('/categories'),
  getById: (id) => api.get(`/categories/${id}`),
  create: (data) => api.post('/categories', data),
  delete: (id) => api.delete(`/categories/${id}`),
}

// ========== Orders ==========
export const orderAPI = {
  create: (data) => api.post('/orders', data),
  getById: (id) => api.get(`/orders/${id}`),
  getUserOrders: (userId) => api.get(`/orders/user/${userId}`),
  getAll: () => api.get('/orders'),
  updateStatus: (id, statut) => api.put(`/orders/${id}/status?statut=${statut}`),
  cancel: (id) => api.put(`/orders/${id}/cancel`),
  generateReport: () => api.post('/orders/report/revenue'),
}

export default api
