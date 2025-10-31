<template>
  <div class="login">
    <div class="login-card">
      <h2>Login to Your Account</h2>
      <form @submit.prevent="handleLogin">
        <div class="form-group">
          <label for="email" class="form-label">Email</label>
          <input 
            type="email" 
            id="email" 
            v-model="email" 
            class="form-input" 
            required
            :disabled="loading"
          />
        </div>
        
        <div class="form-group">
          <label for="password" class="form-label">Password</label>
          <input 
            type="password" 
            id="password" 
            v-model="password" 
            class="form-input" 
            required
            :disabled="loading"
            autocomplete="new-password"
          />
        </div>
        
        <!-- Error message displayed only after login attempt -->
        <div v-if="error && error.message" class="error-message">
          <i class="fas fa-exclamation-circle"></i>
          <span>{{ error.message }}</span>
        </div>
        
        <button type="submit" class="btn btn-primary" :disabled="loading">
          {{ loading ? 'Logging in...' : 'Login' }}
        </button>
      </form>
      
      <div class="register-link">
        <p>Don't have an account? <router-link to="/register">Register here</router-link></p>
      </div>
    </div>
  </div>
</template>

<script>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useStore } from '../store'
import api from '../utils/api'
import { useErrorHandler } from '../composables/useErrorHandler'

export default {
  name: 'LoginView',
  setup() {
    const router = useRouter()
    const store = useStore()
    
    const email = ref('')
    const password = ref('')
    const loading = ref(false)
    const { error, handleApiError } = useErrorHandler()
    
    const handleLogin = async () => {
      // Simple validation
      if (!email.value || !password.value) {
        handleApiError('Please fill in all required fields')
        return
      }
      
      loading.value = true
      // 正确处理error对象
      if (error.value) error.value.message = ''
      
      try {
        // Call login API
        const response = await api.post('/login', {
          email: email.value,
          password: password.value
        })
        
        console.log('Login response:', response.data)
        
        // Handle login response
        if (response.data && response.data.user_id && response.data.session_token) {
          // Set user state
          const displayName = response.data.name || response.data.username || email.value.split('@')[0]
          const user = {
            id: response.data.user_id,
            email: email.value,
            name: displayName,
            first_name: response.data.first_name || response.data.name || displayName
          }
          
          store.setUser(user, response.data.session_token)
          
          // Login successful, redirect to home page
          router.push('/')
        } else {
          // Login response format is incorrect
          handleApiError('Login failed: Invalid response format')
        }
      } catch (err) {
        console.error('Login error:', err)
        handleApiError(err)
      } finally {
        loading.value = false
      }
    }
      
    return {
      email,
      password,
      loading,
      error,
      handleLogin
    }
  }
}
</script>

<style scoped>
.login {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 70vh;
}

.login-card {
  background-color: white;
  padding: 40px;
  border-radius: 8px;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
  width: 100%;
  max-width: 400px;
}

.login-card h2 {
  text-align: center;
  margin-bottom: 30px;
  color: #333;
}

.form-group {
  margin-bottom: 20px;
}

.form-label {
  display: block;
  margin-bottom: 5px;
  font-weight: 500;
  color: #333;
}

.form-input {
  width: 100%;
  padding: 10px;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 14px;
}

.btn {
  width: 100%;
  padding: 12px;
  background-color: #007bff;
  color: white;
  border: none;
  border-radius: 4px;
  font-size: 16px;
  cursor: pointer;
}

.btn:hover:not(:disabled) {
  background-color: #0056b3;
}

.btn:disabled {
  background-color: #6c757d;
  cursor: not-allowed;
}

.register-link {
  text-align: center;
  margin-top: 20px;
}

/* Error message styles - ensure it's very visible */
.error-message {
  background-color: #f8d7da;
  border: 2px solid #dc3545;
  color: #721c24;
  padding: 15px;
  border-radius: 6px;
  margin: 15px 0;
  font-size: 16px;
  display: flex;
  align-items: center;
  font-weight: bold;
  /* 确保错误消息始终在顶层 */
  position: relative;
  z-index: 1000;
}

.error-message i {
  margin-right: 10px;
  font-size: 18px;
}
</style>