<template>
  <div class="network-status" :class="statusClass">
    <div class="network-status-content">
      <span class="network-status-icon">
        {{ statusIcon }}
      </span>
      <span class="network-status-message">
        {{ statusMessage }}
      </span>
      <button 
        v-if="showRetry" 
        class="network-status-retry"
        @click="handleRetry"
        :disabled="retrying"
      >
        {{ retrying ? 'Retrying...' : 'Retry' }}
      </button>
    </div>
  </div>
</template>

<script>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import networkMonitor from '../utils/networkMonitor'

export default {
  name: 'NetworkStatus',
  props: {
    // Whether to automatically hide online status
    autoHideOnline: {
      type: Boolean,
      default: true
    },
    // Online status display time (milliseconds)
    onlineDisplayTime: {
      type: Number,
      default: 3000
    },
    // Whether to show retry button
    showRetryButton: {
      type: Boolean,
      default: true
    }
  },
  setup(props) {
    const isOnline = ref(networkMonitor.checkConnection())
    const showStatus = ref(false)
    const retrying = ref(false)
    const lastError = ref(null)
    
    let onlineTimeout = null
    
    // Network status listener
    const networkListener = (event, online) => {
      isOnline.value = online
      showStatus.value = true
      
      if (online) {
        // Online status: automatically hide according to configuration
        if (props.autoHideOnline) {
          clearTimeout(onlineTimeout)
          onlineTimeout = setTimeout(() => {
            showStatus.value = false
          }, props.onlineDisplayTime)
        }
      } else {
        // Offline status: always display
        clearTimeout(onlineTimeout)
      }
    }
    
    // Calculate status class
    const statusClass = computed(() => ({
      'online': isOnline.value,
      'offline': !isOnline.value,
      'visible': showStatus.value,
      'retrying': retrying.value
    }))
    
    // Calculate status icon
    const statusIcon = computed(() => {
      if (retrying.value) return '⟳'
      return isOnline.value ? '✓' : '⚠'
    })
    
    // Calculate status message
    const statusMessage = computed(() => {
      if (retrying.value) return 'Attempting to reconnect...'
      return isOnline.value ? 'Back online' : 'No internet connection'
    })
    
    // Whether to show retry button
    const showRetry = computed(() => {
      return props.showRetryButton && !isOnline.value && !retrying.value
    })
    
    // Handle retry
    const handleRetry = async () => {
      if (retrying.value) return
      
      retrying.value = true
      
      try {
        // Test connection
        const connected = await networkMonitor.testConnection()
        
        if (connected) {
          console.log('Reconnection successful')
          // Trigger network recovery event
          window.dispatchEvent(new Event('online'))
        } else {
          console.warn('Reconnection failed')
        }
      } catch (error) {
        console.error('Reconnection error:', error)
        lastError.value = error
      } finally {
        retrying.value = false
      }
    }
    
    // Manually show status
    const show = (duration = 5000) => {
      showStatus.value = true
      
      if (duration > 0) {
        setTimeout(() => {
          showStatus.value = false
        }, duration)
      }
    }
    
    // Manually hide status
    const hide = () => {
      showStatus.value = false
    }
    
    onMounted(() => {
      // Add network status listener
      networkMonitor.addListener(networkListener)
      
      // Initial display status (if offline)
      if (!isOnline.value) {
        showStatus.value = true
      }
    })
    
    onUnmounted(() => {
      clearTimeout(onlineTimeout)
    })
    
    return {
      isOnline,
      showStatus,
      retrying,
      statusClass,
      statusIcon,
      statusMessage,
      showRetry,
      handleRetry,
      show,
      hide
    }
  }
}
</script>

<style scoped>
.network-status {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 1000;
  padding: 12px 20px;
  font-size: 14px;
  font-weight: 500;
  text-align: center;
  transition: all 0.3s ease;
  transform: translateY(-100%);
  opacity: 0;
}

.network-status.visible {
  transform: translateY(0);
  opacity: 1;
}

.network-status.online {
  background-color: #d4edda;
  color: #155724;
  border-bottom: 1px solid #c3e6cb;
}

.network-status.offline {
  background-color: #f8d7da;
  color: #721c24;
  border-bottom: 1px solid #f1b0b7;
}

.network-status.retrying {
  background-color: #fff3cd;
  color: #856404;
  border-bottom: 1px solid #ffeaa7;
}

.network-status-content {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
}

.network-status-icon {
  font-size: 16px;
  font-weight: bold;
}

.network-status-message {
  flex: 1;
}

.network-status-retry {
  background: rgba(255, 255, 255, 0.3);
  border: 1px solid currentColor;
  border-radius: 4px;
  padding: 4px 12px;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.network-status-retry:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.5);
}

.network-status-retry:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .network-status {
    padding: 10px 15px;
    font-size: 13px;
  }
  
  .network-status-content {
    flex-direction: column;
    gap: 8px;
  }
  
  .network-status-retry {
    align-self: center;
  }
}
</style>