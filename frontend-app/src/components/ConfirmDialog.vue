<template>
  <Modal :visible="visible" title="Confirm" @close="cancel">
    <p>{{ message }}</p>
    <template #footer>
      <button class="btn btn-secondary" @click="cancel">{{ cancelText }}</button>
      <button class="btn btn-primary" @click="confirm">{{ confirmText }}</button>
    </template>
  </Modal>
</template>

<script>
import { ref } from 'vue'
import Modal from './Modal.vue'

export default {
  name: 'ConfirmDialog',
  components: {
    Modal
  },
  props: {
    message: {
      type: String,
      default: 'Are you sure?'
    },
    confirmText: {
      type: String,
      default: 'Confirm'
    },
    cancelText: {
      type: String,
      default: 'Cancel'
    }
  },
  setup(props, { emit }) {
    const visible = ref(false)
    
    const show = () => {
      visible.value = true
    }
    
    const hide = () => {
      visible.value = false
    }
    
    const confirm = () => {
      hide()
      emit('confirm')
    }
    
    const cancel = () => {
      hide()
      emit('cancel')
    }
    
    return {
      visible,
      show,
      hide,
      confirm,
      cancel
    }
  }
}
</script>