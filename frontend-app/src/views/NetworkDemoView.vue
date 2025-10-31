<template>
  <div class="network-demo">
    <div class="demo-header">
      <h1>Network Error Handling Demo</h1>
      <p>Test network connection status, error handling, and retry functionality</p>
    </div>
    
    <div class="demo-content">
      <!-- Network Status Information -->
      <div class="status-section">
        <h2>Network Status</h2>
        <div class="status-cards">
          <div class="status-card" :class="{ online: isOnline }">
            <div class="status-icon">{{ isOnline ? '✓' : '⚠' }}</div>
            <div class="status-info">
              <h3>{{ isOnline ? 'Online' : 'Offline' }}</h3>
              <p>{{ isOnline ? 'Network connection is normal' : 'Network connection is disconnected' }}</p>
            </div>
          </div>
          
          <div class="status-card">
            <div class="status-icon">⟳</div>
            <div class="status-info">
              <h3>Retry Count</h3>
              <p>{{ retryCount }} times</p>
            </div>
          </div>
        </div>
      </div>
      
      <!-- Network Error Information -->
      <div v-if="networkError" class="error-section">
        <h2>Network Error</h2>
        <div class="error-card">
          <div class="error-header">
            <span class="error-type">{{ networkError.type }}</span>
            <span class="error-time">{{ formatTime(networkError.timestamp) }}</span>
          </div>
          <p class="error-message">{{ networkError.message }}</p>
          <button 
            v-if="!isOnline" 
            class="retry-btn"
            @click="testConnection"
            :disabled="isRetrying"
          >
            {{ isRetrying ? 'Testing...' : 'Test Connection' }}
          </button>
        </div>
      </div>
      
      <!-- Function Testing Area -->
      <div class="test-section">
        <h2>Function Testing</h2>
        
        <div class="test-cards">
          <!-- Test Network Connection -->
          <div class="test-card">
            <h3>Test Network Connection</h3>
            <p>Check current network connection status</p>
            <button 
              class="test-btn"
              @click="testConnection"
              :disabled="isRetrying"
            >
              {{ isRetrying ? 'Testing...' : 'Test Connection' }}
            </button>
          </div>
          
          <!-- Simulate Network Request -->
          <div class="test-card">
            <h3>Simulate Network Request</h3>
            <p>Test network requests with retry mechanism</p>
            <button 
              class="test-btn"
              @click="simulateRequest"
              :disabled="isRequesting"
            >
              {{ isRequesting ? 'Requesting...' : 'Simulate Request' }}
            </button>
            <div v-if="requestResult" class="result">
              <p :class="{ success: requestResult.success, error: !requestResult.success }">
                {{ requestResult.message }}
              </p>
            </div>
          </div>
          
          <!-- Simulate Network Error -->
          <div class="test-card">
            <h3>Simulate Network Error</h3>
            <p>Test network error handling mechanism</p>
            <button 
              class="test-btn error"
              @click="simulateError"
            >
              Simulate Error
            </button>
          </div>
        </div>
      </div>
      
      <!-- Network Monitoring Information -->
      <div class="monitor-section">
        <h2>Network Monitoring Information</h2>
        <div class="monitor-info">
          <div class="info-item">
            <label>Listeners Count:</label>
            <span>{{ monitorInfo.listenersCount }}</span>
          </div>
          <div class="info-item">
            <label>Retry Queue Length:</label>
            <span>{{ monitorInfo.retryQueueLength }}</span>
          </div>
          <div class="info-item">
            <label>Current Status:</label>
            <span>{{ monitorInfo.isOnline ? 'Online' : 'Offline' }}</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, onMounted, onUnmounted } from 'vue'
import { useNetworkError } from '../composables/useNetworkError'
import networkMonitor from '../utils/networkMonitor'

export default {
  name: 'NetworkDemoView',
  setup() {
    const {
      isOnline,
      networkError,
      retryCount,
      isRetrying,
      executeWithRetry,
      checkConnection,
      getNetworkStatus,
      reset
    } = useNetworkError({
      autoRetry: true,
      maxRetries: 3,
      showNetworkStatus: true
    })
    
    const isRequesting = ref(false)
    const requestResult = ref(null)
    const monitorInfo = ref({
      listenersCount: 0,
      retryQueueLength: 0,
      isOnline: false
    })
    
    // Update monitoring information
    const updateMonitorInfo = () => {
      const status = networkMonitor.getStatus()
      monitorInfo.value = {
        listenersCount: status.listenersCount,
        retryQueueLength: status.retryQueueLength,
        isOnline: status.isOnline
      }
    }
    
    // Test network connection
    const testConnection = async () => {
      try {
        const connected = await checkConnection()
        if (connected) {
          console.log('Network connection test successful')
        } else {
          console.warn('Network connection test failed')
        }
      } catch (error) {
        console.error('Network connection test error:', error)
      }
    }
    
    // Simulate network request
    const simulateRequest = async () => {
      isRequesting.value = true
      requestResult.value = null
      
      try {
        const result = await executeWithRetry(async () => {
          // Simulate network request delay
          await new Promise(resolve => setTimeout(resolve, 1000))
          
          // Simulate random success/failure
          if (Math.random() > 0.3) {
            return { success: true, data: 'Request successful' }
          } else {
            throw new Error('Simulated request failed')
          }
        })
        
        requestResult.value = {
          success: true,
          message: 'Request successful: ' + result.data
        }
      } catch (error) {
        requestResult.value = {
          success: false,
          message: 'Request failed: ' + error.message
        }
      } finally {
        isRequesting.value = false
      }
    }
    
    // Simulate network error
    const simulateError = () => {
      // Trigger network error event
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('network-error', {
          detail: {
            error: new Error('Simulated network error'),
            type: 'NETWORK_ERROR'
          }
        }))
      }
    }
    
    // Format time
    const formatTime = (timestamp) => {
      return new Date(timestamp).toLocaleTimeString()
    }
    
    // Update monitoring information periodically
    let monitorInterval
    
    onMounted(() => {
      updateMonitorInfo()
      monitorInterval = setInterval(updateMonitorInfo, 2000)
    })
    
    onUnmounted(() => {
      if (monitorInterval) {
        clearInterval(monitorInterval)
      }
    })
    
    return {
      isOnline,
      networkError,
      retryCount,
      isRetrying,
      isRequesting,
      requestResult,
      monitorInfo,
      testConnection,
      simulateRequest,
      simulateError,
      formatTime
    }
  }
}
</script>

<style scoped>
.network-demo {
  max-width: 800px;
  margin: 0 auto;
  padding: 20px;
}

.demo-header {
  text-align: center;
  margin-bottom: 40px;
}

.demo-header h1 {
  color: #333;
  margin-bottom: 10px;
}

.demo-header p {
  color: #666;
  font-size: 16px;
}

.status-section,
.error-section,
.test-section,
.monitor-section {
  margin-bottom: 30px;
}

.status-section h2,
.error-section h2,
.test-section h2,
.monitor-section h2 {
  color: #333;
  margin-bottom: 15px;
  border-bottom: 2px solid #e9ecef;
  padding-bottom: 5px;
}

.status-cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 20px;
}

.status-card {
  background: #f8f9fa;
  border: 1px solid #e9ecef;
  border-radius: 8px;
  padding: 20px;
  display: flex;
  align-items: center;
  gap: 15px;
}

.status-card.online {
  border-color: #28a745;
  background: #d4edda;
}

.status-icon {
  font-size: 24px;
  font-weight: bold;
}

.status-card.online .status-icon {
  color: #28a745;
}

.status-info h3 {
  margin: 0 0 5px 0;
  font-size: 18px;
}

.status-info p {
  margin: 0;
  color: #666;
}

.error-card {
  background: #f8d7da;
  border: 1px solid #f5c6cb;
  border-radius: 8px;
  padding: 15px;
}

.error-header {
  display: flex;
  justify-content: between;
  align-items: center;
  margin-bottom: 10px;
}

.error-type {
  background: #dc3545;
  color: white;
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 12px;
  font-weight: bold;
}

.error-time {
  color: #666;
  font-size: 12px;
}

.error-message {
  margin: 0 0 10px 0;
  color: #721c24;
}

.retry-btn {
  background: #dc3545;
  color: white;
  border: none;
  padding: 8px 16px;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
}

.retry-btn:hover:not(:disabled) {
  background: #c82333;
}

.retry-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.test-cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 20px;
}

.test-card {
  background: white;
  border: 1px solid #e9ecef;
  border-radius: 8px;
  padding: 20px;
  text-align: center;
}

.test-card h3 {
  margin: 0 0 10px 0;
  color: #333;
}

.test-card p {
  margin: 0 0 15px 0;
  color: #666;
  font-size: 14px;
}

.test-btn {
  background: #007bff;
  color: white;
  border: none;
  padding: 10px 20px;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  width: 100%;
}

.test-btn:hover:not(:disabled) {
  background: #0056b3;
}

.test-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.test-btn.error {
  background: #dc3545;
}

.test-btn.error:hover {
  background: #c82333;
}

.result {
  margin-top: 10px;
  padding: 10px;
  border-radius: 4px;
  font-size: 14px;
}

.result .success {
  background: #d4edda;
  color: #155724;
}

.result .error {
  background: #f8d7da;
  color: #721c24;
}

.monitor-info {
  background: #f8f9fa;
  border: 1px solid #e9ecef;
  border-radius: 8px;
  padding: 15px;
}

.info-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 0;
  border-bottom: 1px solid #e9ecef;
}

.info-item:last-child {
  border-bottom: none;
}

.info-item label {
  font-weight: bold;
  color: #333;
}

.info-item span {
  color: #666;
}

@media (max-width: 768px) {
  .network-demo {
    padding: 10px;
  }
  
  .status-cards,
  .test-cards {
    grid-template-columns: 1fr;
  }
}
</style>