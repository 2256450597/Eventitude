<template>
  <div v-if="visible" class="alert" :class="`alert-${type}`">
    <span class="alert-message">{{ message }}</span>
    <button v-if="dismissible" class="alert-close" @click="closeAlert">&times;</button>
  </div>
</template>

<script>
import { ref, onMounted, onUnmounted } from 'vue'

export default {
  name: 'Alert',
  props: {
    message: {
      type: String,
      required: true
    },
    type: {
      type: String,
      default: 'info', // info, success, warning, danger
      validator: (value) => ['info', 'success', 'warning', 'danger'].includes(value)
    },
    dismissible: {
      type: Boolean,
      default: true
    },
    timeout: {
      type: Number,
      default: 0 // 0 means no auto-dismiss
    }
  },
  emits: ['close'],
  setup(props, { emit }) {
    const visible = ref(true)
    
    
    const closeAlert = () => {
      visible.value = false
      emit('close')
    }
    
    let timeoutId = null
    
    onMounted(() => {
      if (props.timeout > 0) {
        timeoutId = setTimeout(() => {
          closeAlert()
        }, props.timeout)
      }
    })
    
    onUnmounted(() => {
      if (timeoutId) {
        clearTimeout(timeoutId)
        timeoutId = null
      }
    })
    
    // Add a watcher to monitor visible changes
    // Here we don't use watch, but directly return visible
    
    return {
      visible,
      closeAlert
    }
  }
}
</script>

<style scoped>
.alert {
  padding: 15px;
  border-radius: 4px;
  margin-bottom: 20px;
  position: relative;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.alert-message {
  flex-grow: 1;
}

.alert-close {
  background: none;
  border: none;
  font-size: 1.5rem;
  cursor: pointer;
  color: rgba(0, 0, 0, 0.5);
  padding: 0;
  width: 20px;
  height: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.alert-close:hover {
  color: rgba(0, 0, 0, 0.7);
}

.alert-info {
  background-color: #d1ecf1;
  color: #0c5460;
  border: 1px solid #bee5eb;
}

.alert-success {
  background-color: #d4edda;
  color: #155724;
  border: 1px solid #c3e6cb;
}

.alert-warning {
  background-color: #fff3cd;
  color: #856404;
  border: 1px solid #ffeaa7;
}

.alert-danger {
  background-color: #f8d7da;
  color: #721c24;
  border: 1px solid #f5c6cb;
}
</style>