import { ref, onMounted, onUnmounted } from 'vue'
import networkMonitor from '../utils/networkMonitor'

/**
 * Network error handling composable function
 * Provides network status monitoring, error handling, and retry functionality
 */
export function useNetworkError(options = {}) {
  const {
    autoRetry = true,
    maxRetries = 3,
    retryDelay = 2000,
    showNetworkStatus = true
  } = options
  
  const isOnline = ref(networkMonitor.checkConnection())
  const networkError = ref(null)
  const retryCount = ref(0)
  const isRetrying = ref(false)
  
  // Network status change listener
  const handleNetworkChange = (event, online) => {
    isOnline.value = online
    
    if (online) {
      // Network restored
      networkError.value = null
      retryCount.value = 0
      isRetrying.value = false
      
      console.log('Network connection restored')
    } else {
      // Network disconnected
      networkError.value = {
        type: 'NETWORK_ERROR',
        message: 'Network connection lost',
        timestamp: new Date().toISOString()
      }
      
      console.warn('Network connection lost')
    }
  }
  
  // Network error listener
  const handleNetworkError = (event) => {
    const { detail } = event
    networkError.value = {
      type: detail.type,
      message: detail.error?.message || 'Network request failed',
      originalError: detail.error,
      timestamp: new Date().toISOString()
    }
    
    console.error('Network error occurred:', detail.error)
  }
  
  // Execute network request with retry
  const executeWithRetry = async (requestFn, customOptions = {}) => {
    const {
      localAutoRetry = autoRetry,
      localMaxRetries = maxRetries,
      localRetryDelay = retryDelay
    } = customOptions
    
    if (!isOnline.value) {
      throw new Error('Network connection unavailable')
    }
    
    let currentRetry = 0
    
    const attemptRequest = async () => {
      try {
        isRetrying.value = false
        return await requestFn()
      } catch (error) {
        currentRetry++
        retryCount.value = currentRetry
        
        // Check if should retry
        if (localAutoRetry && currentRetry <= localMaxRetries && shouldRetry(error)) {
          console.log(`Retrying request (${currentRetry}/${localMaxRetries})...`)
          
          isRetrying.value = true
          
          // Exponential backoff delay
          const delay = localRetryDelay * Math.pow(2, currentRetry - 1)
          await delayExecution(delay)
          
          return attemptRequest()
        }
        
        isRetrying.value = false
        throw error
      }
    }
    
    return attemptRequest()
  }
  
  // Determine if should retry
  const shouldRetry = (error) => {
    const errorType = error?.type || ''
    const statusCode = error?.status || error?.originalError?.response?.status
    
    // Network errors, timeout errors, server errors should be retried
    return [
      'NETWORK_ERROR',
      'TIMEOUT_ERROR',
      'SERVER_ERROR'
    ].includes(errorType) || (statusCode && statusCode >= 500)
  }
  
  // Delay execution
  const delayExecution = (ms) => {
    return new Promise(resolve => setTimeout(resolve, ms))
  }
  
  // Manual retry
  const retry = async (requestFn) => {
    if (!requestFn) {
      throw new Error('Retry function cannot be empty')
    }
    
    return executeWithRetry(requestFn, { localAutoRetry: true })
  }
  
  // Check network connection
  const checkConnection = async () => {
    return await networkMonitor.testConnection()
  }
  
  // Get network status information
  const getNetworkStatus = () => {
    return {
      isOnline: isOnline.value,
      error: networkError.value,
      retryCount: retryCount.value,
      isRetrying: isRetrying.value
    }
  }
  
  // Reset network error status
  const reset = () => {
    networkError.value = null
    retryCount.value = 0
    isRetrying.value = false
  }
  
  onMounted(() => {
    // Add network status listener
    networkMonitor.addListener(handleNetworkChange)
    
    // Add network error event listener
    if (typeof window !== 'undefined') {
      window.addEventListener('network-error', handleNetworkError)
    }
  })
  
  onUnmounted(() => {
    // Remove listeners
    if (typeof window !== 'undefined') {
      window.removeEventListener('network-error', handleNetworkError)
    }
  })
  
  return {
    // 状态
    isOnline,
    networkError,
    retryCount,
    isRetrying,
    
    // 方法
    executeWithRetry,
    retry,
    checkConnection,
    getNetworkStatus,
    reset,
    shouldRetry
  }
}

/**
 * 网络状态监控组合式函数
 * 简化的网络状态监控，不包含错误处理逻辑
 */
export function useNetworkStatus() {
  const isOnline = ref(networkMonitor.checkConnection())
  
  const handleNetworkChange = (event, online) => {
    isOnline.value = online
  }
  
  onMounted(() => {
    networkMonitor.addListener(handleNetworkChange)
  })
  
  return {
    isOnline
  }
}