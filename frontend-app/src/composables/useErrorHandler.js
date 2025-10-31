import { ref } from 'vue'

// Error type definitions
const ErrorTypes = {
  NETWORK_ERROR: 'NETWORK_ERROR',
  TIMEOUT_ERROR: 'TIMEOUT_ERROR',
  SERVER_ERROR: 'SERVER_ERROR',
  CLIENT_ERROR: 'CLIENT_ERROR',
  AUTH_ERROR: 'AUTH_ERROR',
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  PERMISSION_ERROR: 'PERMISSION_ERROR',
  NOT_FOUND_ERROR: 'NOT_FOUND_ERROR'
}

// Unified error message mapping
const ErrorMessages = {
  [ErrorTypes.NETWORK_ERROR]: 'Network connection error, please check your network connection',
  [ErrorTypes.TIMEOUT_ERROR]: 'Request timeout, please try again later',
  [ErrorTypes.SERVER_ERROR]: 'Server error, please try again later',
  [ErrorTypes.CLIENT_ERROR]: '',
  [ErrorTypes.AUTH_ERROR]: 'Authentication failed, please log in again',
  [ErrorTypes.VALIDATION_ERROR]: 'Data validation error, please check your input',
  [ErrorTypes.PERMISSION_ERROR]: 'Insufficient permissions, unable to perform this operation',
  [ErrorTypes.NOT_FOUND_ERROR]: 'The requested resource does not exist',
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

// Extract error type and message from API error
const extractErrorFromApi = (error) => {
  const { response, code, message } = error
  let errorType = ErrorTypes.CLIENT_ERROR
  let customMessage = null
  
  // Network error handling
  if (!response) {
    if (code === 'ECONNABORTED' || message === 'Network Error') {
      errorType = ErrorTypes.NETWORK_ERROR
    } else if (code === 'TIMEOUT') {
      errorType = ErrorTypes.TIMEOUT_ERROR
    }
  } else {
    // HTTP status code error handling
    const status = response.status
    
    if (status === 401) {
      errorType = ErrorTypes.AUTH_ERROR
    } else if (status === 403) {
      errorType = ErrorTypes.PERMISSION_ERROR
      customMessage = response.data?.error_message || 'Access denied: insufficient permissions'
    } else if (status === 404) {
      errorType = ErrorTypes.NOT_FOUND_ERROR
      customMessage = response.data?.error_message || 'The requested resource does not exist'
    } else if (status === 422) {
      errorType = ErrorTypes.VALIDATION_ERROR
      // Extract validation error messages from response
      if (response.data?.errors) {
        customMessage = Object.values(response.data.errors).flat().join(', ')
      } else if (response.data?.error_message) {
        customMessage = response.data.error_message
      }
    } else if (status >= 500) {
      errorType = ErrorTypes.SERVER_ERROR
    }
  }
  
  // If API response has custom error message, use it
  if (response?.data?.error_message && !customMessage) {
    customMessage = response.data.error_message
  }
  
  return createStandardError(errorType, error, customMessage)
}

// Error handling composable
export const useErrorHandler = () => {
  const error = ref({ message: '' })
  const successMessage = ref(null)
  
  // Show error
  const showError = (errorObj, customMessage = null) => {
    if (typeof errorObj === 'string') {
      error.value = {
        type: ErrorTypes.CLIENT_ERROR,
        message: errorObj,
        timestamp: new Date().toISOString()
      }
    } else if (errorObj?.response) {
      error.value = extractErrorFromApi(errorObj)
    } else if (errorObj?.type) {
      error.value = errorObj
    } else {
      error.value = createStandardError(ErrorTypes.CLIENT_ERROR, errorObj, customMessage)
    }
    
    // Automatically clear error message
    setTimeout(() => {
      error.value = { message: '' }
    }, 5000)
  }
  
  // Show success message
  const showSuccess = (message) => {
    successMessage.value = message
    
    // Automatically clear success message
    setTimeout(() => {
      successMessage.value = null
    }, 3000)
  }
  
  // Clear error
  const clearError = () => {
    error.value = { message: '' }
  }
  
  // Clear success message
  const clearSuccess = () => {
    successMessage.value = null
  }
  
  // Handle API error
  const handleApiError = (error, customMessage = null) => {
    showError(error, customMessage)
  }
  
  // Handle permission error
  const handlePermissionError = (message = 'Insufficient permissions, unable to perform this operation') => {
    showError({ type: ErrorTypes.PERMISSION_ERROR, message })
  }

  // Handle validation error
  const handleValidationError = (message = 'Data validation error, please check your input') => {
    showError({ type: ErrorTypes.VALIDATION_ERROR, message })
  }

  // Handle authentication error
  const handleAuthError = (message = 'Authentication failed, please log in again') => {
    showError({ type: ErrorTypes.AUTH_ERROR, message })
  }
  
  return {
    error,
    successMessage,
    showError,
    showSuccess,
    clearError,
    clearSuccess,
    handleApiError,
    handlePermissionError,
    handleValidationError,
    handleAuthError,
    ErrorTypes
  }
}

export default useErrorHandler