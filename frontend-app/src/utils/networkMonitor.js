/**
 * Network status monitoring tool
 * Used to detect network connection status, handle network errors and reconnection logic
 */

class NetworkMonitor {
  constructor() {
    this.isOnline = navigator.onLine
    this.listeners = new Set()
    this.retryQueue = []
    this.maxRetries = 3
    this.retryDelay = 2000 // 2秒
    
    this.init()
  }
  
  init() {
    // Listen for network status changes
    window.addEventListener('online', this.handleOnline.bind(this))
    window.addEventListener('offline', this.handleOffline.bind(this))
    
    console.log('NetworkMonitor initialized. Online:', this.isOnline)
  }
  
  handleOnline() {
    this.isOnline = true
    console.log('Network connection restored')
    
    // Notify all listeners
    this.notifyListeners('online')
    
    // Process retry queue
    this.processRetryQueue()
  }
  
  handleOffline() {
    this.isOnline = false
    console.warn('Network connection lost')
    
    // Notify all listeners
    this.notifyListeners('offline')
  }
  
  addListener(callback) {
    this.listeners.add(callback)
    return () => this.listeners.delete(callback)
  }
  
  notifyListeners(event) {
    this.listeners.forEach(callback => {
      try {
        callback(event, this.isOnline)
      } catch (error) {
        console.error('NetworkMonitor listener error:', error)
      }
    })
  }
  
  // Check network connection status
  checkConnection() {
    return this.isOnline
  }
  
  // Simulate network request to test connection
  async testConnection(url = '/api/health') {
    if (!this.isOnline) {
      return false
    }
    
    try {
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 5000)
      
      const response = await fetch(url, {
        method: 'HEAD',
        signal: controller.signal
      })
      
      clearTimeout(timeoutId)
      return response.ok
    } catch (error) {
      console.warn('Connection test failed:', error)
      return false
    }
  }
  
  // Add retry task
  addRetryTask(task, maxRetries = this.maxRetries) {
    if (this.isOnline) {
      // If online, execute immediately
      return task()
    }
    
    return new Promise((resolve, reject) => {
      this.retryQueue.push({
        task,
        maxRetries,
        retryCount: 0,
        resolve,
        reject
      })
    })
  }
  
  // Process retry queue
  async processRetryQueue() {
    if (!this.isOnline || this.retryQueue.length === 0) {
      return
    }
    
    const queue = [...this.retryQueue]
    this.retryQueue = []
    
    for (const item of queue) {
      try {
        const result = await this.executeWithRetry(item.task, item.maxRetries, item.retryCount)
        item.resolve(result)
      } catch (error) {
        item.reject(error)
      }
    }
  }
  
  // Execute with retry
  async executeWithRetry(task, maxRetries, currentRetry = 0) {
    try {
      return await task()
    } catch (error) {
      if (currentRetry < maxRetries && this.shouldRetry(error)) {
        console.log(`Retrying task (${currentRetry + 1}/${maxRetries})...`)
        
        // Exponential backoff delay
        const delay = this.retryDelay * Math.pow(2, currentRetry)
        await this.delay(delay)
        
        return this.executeWithRetry(task, maxRetries, currentRetry + 1)
      }
      
      throw error
    }
  }
  
  // Determine if should retry
  shouldRetry(error) {
    // Network errors, timeout errors, server errors should be retried
    const errorType = error?.type || ''
    return [
      'NETWORK_ERROR',
      'TIMEOUT_ERROR',
      'SERVER_ERROR'
    ].includes(errorType)
  }
  
  // Delay function
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms))
  }
  
  // Get network status information
  getStatus() {
    return {
      isOnline: this.isOnline,
      retryQueueLength: this.retryQueue.length,
      listenersCount: this.listeners.size
    }
  }
  
  // Clean up resources
  destroy() {
    window.removeEventListener('online', this.handleOnline)
    window.removeEventListener('offline', this.handleOffline)
    this.listeners.clear()
    this.retryQueue = []
  }
}

// Create singleton instance
const networkMonitor = new NetworkMonitor()

export default networkMonitor