import axios from 'axios'
import store from '../store'
import networkMonitor from './networkMonitor'

// Error type definitions
const ErrorTypes = {
  NETWORK_ERROR: 'NETWORK_ERROR',
  TIMEOUT_ERROR: 'TIMEOUT_ERROR',
  SERVER_ERROR: 'SERVER_ERROR',
  CLIENT_ERROR: 'CLIENT_ERROR',
  AUTH_ERROR: 'AUTH_ERROR',
  VALIDATION_ERROR: 'VALIDATION_ERROR'
}

// Unified error message mapping
const ErrorMessages = {
  [ErrorTypes.NETWORK_ERROR]: 'Network connection error, please check your network connection',
  [ErrorTypes.TIMEOUT_ERROR]: 'Request timeout, please try again later',
  [ErrorTypes.SERVER_ERROR]: 'Server error, please try again later',
  [ErrorTypes.CLIENT_ERROR]: '',
  [ErrorTypes.AUTH_ERROR]: 'Authentication failed, please log in again',
  [ErrorTypes.VALIDATION_ERROR]: 'Data validation error, please check your input',
  default: ''
}

// Get error message
const getErrorMessage = (errorType, customMessage = null) => {
  if (customMessage) return customMessage
  return ErrorMessages[errorType] || ErrorMessages.default
}

// Create standardized error object
const createStandardError = (errorType, originalError, customMessage = null) => {
  return {
    type: errorType,
    message: getErrorMessage(errorType, customMessage),
    originalError: originalError,
    timestamp: new Date().toISOString(),
    status: originalError?.response?.status,
    data: originalError?.response?.data
  }
}

// Check network connection status
const checkNetworkStatus = () => {
  if (!networkMonitor.checkConnection()) {
    throw createStandardError(ErrorTypes.NETWORK_ERROR, null, 'Network connection unavailable')
  }
}

// Request wrapper with network check
const requestWithNetworkCheck = async (requestFn, maxRetries = 3) => {
  // Check network status
  checkNetworkStatus()
  
  // Use network monitor's retry mechanism
  return networkMonitor.addRetryTask(requestFn, maxRetries)
}

// Create axios instance
const api = axios.create({
  baseURL: 'http://localhost:3333',
  timeout: 10000
})

// Add detailed request interceptor logs
api.interceptors.request.use(
  config => {
    // API Request
    
    // Ensure authentication state is initialized
    if (!store.state.isInitialized) {
      store.initAuth()
    }
    
    if (store.state.token) {
      config.headers['X-Authorization'] = store.state.token
    }
    
    // Add request timestamp
    config.metadata = { startTime: new Date() }
    
    return config
  },
  error => {
    // API Request Error
    // Request configuration error
    const standardError = createStandardError(ErrorTypes.CLIENT_ERROR, error)
    return Promise.reject(standardError)
  }
)

// Add detailed response interceptor logs
api.interceptors.response.use(
  response => {
    // API Response
    // Record request duration
    if (response.config.metadata?.startTime) {
      const endTime = new Date()
      const duration = endTime - response.config.metadata.startTime
      console.log(`API Request ${response.config.url} completed in ${duration}ms`)
    }
    
    return response
  },
  error => {
    const { response, code, message } = error
    let errorType = ErrorTypes.CLIENT_ERROR
    let customMessage = null
    
    // Network error handling
    if (!response) {
      if (code === 'ECONNABORTED' || message === 'Network Error') {
        errorType = ErrorTypes.NETWORK_ERROR
        
        // Trigger network error event
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('network-error', {
            detail: { error: error, type: errorType }
          }))
        }
      } else if (code === 'TIMEOUT') {
        errorType = ErrorTypes.TIMEOUT_ERROR
      }
    } else {
      // HTTP status code error handling
      const status = response.status
      
      if (status === 401) {
        errorType = ErrorTypes.AUTH_ERROR
        console.warn('Authentication token expired or invalid')
        
        // Clear authentication status
        store.clearAuth()
        
        // If not currently on login page, redirect to login page
        if (window.location.pathname !== '/login') {
          window.location.replace('/login')
        }
      } else if (status === 403) {
        errorType = ErrorTypes.AUTH_ERROR
        customMessage = 'Access denied: insufficient permissions'
      } else if (status === 422) {
        errorType = ErrorTypes.VALIDATION_ERROR
        // Extract validation error messages from response
        if (response.data?.errors) {
          customMessage = Object.values(response.data.errors).flat().join(', ')
        } else if (response.data?.message) {
          customMessage = response.data.message
        }
      } else if (status >= 400 && status < 500) {
        errorType = ErrorTypes.CLIENT_ERROR
        if (response.data?.error_message) {
          customMessage = response.data.error_message
        } else if (response.data?.message) {
          customMessage = response.data.message
        }
      } else if (status >= 500) {
        errorType = ErrorTypes.SERVER_ERROR
      }
    }
    
    // Create standardized error object
    const standardError = createStandardError(errorType, error, customMessage)
    
    // Log error (can be sent to error monitoring service in production)
    console.error('API Error:', standardError)
    
    return Promise.reject(standardError)
  }
)

// Enhanced API methods with network check
const enhancedApi = {
  ...api,
  
  async get(url, config = {}) {
    return requestWithNetworkCheck(() => api.get(url, config))
  },
  
  async post(url, data = {}, config = {}) {
    return requestWithNetworkCheck(() => api.post(url, data, config))
  },
  
  async put(url, data = {}, config = {}) {
    return requestWithNetworkCheck(() => api.put(url, data, config))
  },
  
  async delete(url, config = {}) {
    return requestWithNetworkCheck(() => api.delete(url, config))
  },
  
  async patch(url, data = {}, config = {}) {
    return requestWithNetworkCheck(() => api.patch(url, data, config))
  }
}

// Export error types and utility functions
enhancedApi.ErrorTypes = ErrorTypes
enhancedApi.getErrorMessage = getErrorMessage
enhancedApi.createStandardError = createStandardError
enhancedApi.checkNetworkStatus = checkNetworkStatus
enhancedApi.requestWithNetworkCheck = requestWithNetworkCheck

export default enhancedApi