<template>
  <div v-if="visible" :class="['error-message', type, { 'show': visible }]">
    <div class="error-content">
      <span class="error-icon">
        <i v-if="type === 'error'" class="fas fa-exclamation-circle"></i>
        <i v-if="type === 'warning'" class="fas fa-exclamation-triangle"></i>
        <i v-if="type === 'info'" class="fas fa-info-circle"></i>
        <i v-if="type === 'success'" class="fas fa-check-circle"></i>
      </span>
      <span class="error-text">{{ message }}</span>
      <button v-if="dismissible" @click="dismiss" class="error-dismiss" aria-label="Dismiss">
        <i class="fas fa-times"></i>
      </button>
    </div>
  </div>
</template>

<script>
import { ref, watch } from 'vue'

export default {
  name: 'ErrorMessage',
  props: {
    message: {
      type: String,
      default: ''
    },
    type: {
      type: String,
      default: 'error',
      validator: (value) => ['error', 'warning', 'info', 'success'].includes(value)
    },
    dismissible: {
      type: Boolean,
      default: false
    },
    autoHide: {
      type: Boolean,
      default: false
    },
    duration: {
      type: Number,
      default: 5000
    }
  },
  setup(props) {
    const visible = ref(false)
    let hideTimeout = null

    const show = () => {
      visible.value = true
      
      if (props.autoHide) {
        if (hideTimeout) {
          clearTimeout(hideTimeout)
        }
        hideTimeout = setTimeout(() => {
          visible.value = false
        }, props.duration)
      }
    }

    const dismiss = () => {
      visible.value = false
      if (hideTimeout) {
        clearTimeout(hideTimeout)
      }
    }

    watch(() => props.message, (newMessage) => {
      if (newMessage && newMessage.trim() !== '') {
        show()
      } else {
        dismiss()
      }
    })

    return {
      visible,
      dismiss
    }
  }
}
</script>

<style scoped>
/* 弹窗样式 - 固定定位在页面右上角 */
.error-message {
  position: fixed;
  top: 80px; /* 移到更靠下的位置，避免挡住页面内容 */
  right: 20px;
  padding: 16px 20px;
  border-radius: 8px;
  font-size: 18px;
  line-height: 1.4;
  z-index: 9999; /* 确保在最上层 */
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  transform: translateX(100%);
  opacity: 0;
  transition: transform 0.3s ease-out, opacity 0.3s ease-out;
  max-width: 400px;
  min-width: 300px;
}

/* 显示动画 */
.error-message.show {
  transform: translateX(0);
  opacity: 1;
}

.error-message.error {
  background-color: #fee;
  border: 1px solid #fcc;
  color: #c33;
}

.error-message.warning {
  background-color: #ffd;
  border: 1px solid #ffc;
  color: #663;
}

.error-message.info {
  background-color: #eef;
  border: 1px solid #ccf;
  color: #336;
}

.error-message.success {
  background-color: #efe;
  border: 1px solid #cfc;
  color: #363;
}

.error-content {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.error-icon {
  margin-right: 12px;
  font-size: 24px;
}

.error-text {
  flex: 1;
  font-weight: bold;
  font-size: 18px;
}

.error-dismiss {
  background: none;
  border: none;
  color: inherit;
  cursor: pointer;
  padding: 4px;
  margin-left: 12px;
  border-radius: 3px;
  transition: background-color 0.2s;
  font-size: 24px;
}

.error-dismiss:hover {
  background-color: rgba(0, 0, 0, 0.1);
}

/* 响应式调整 */
@media (max-width: 768px) {
  .error-message {
    right: 10px;
    left: 10px;
    max-width: none;
    min-width: auto;
    font-size: 16px;
  }
  
  .error-text {
    font-size: 16px;
  }
}
</style>