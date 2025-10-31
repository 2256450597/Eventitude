<template>
  <div class="register">
    <div class="register-card">
      <h2>Create an Account</h2>
      <form @submit.prevent="handleRegister">
        <div class="form-group">
          <label for="firstName" class="form-label">First Name</label>
          <input 
            type="text" 
            id="firstName" 
            v-model="form.first_name" 
            class="form-input" 
            :class="{ 'error': firstNameError.showError }"
            required
            :disabled="loading"
            @blur="markFieldAsTouched('first_name')"
            @input="validateField('first_name', form.first_name)"
          />
          <ErrorMessage 
            v-if="firstNameError.showError" 
            :message="firstNameError.message" 
            type="error"
            dismissible
          />
        </div>
        
        <div class="form-group">
          <label for="lastName" class="form-label">Last Name</label>
          <input 
            type="text" 
            id="lastName" 
            v-model="form.last_name" 
            class="form-input" 
            :class="{ 'error': lastNameError.showError }"
            required
            :disabled="loading"
            @blur="markFieldAsTouched('last_name')"
            @input="validateField('last_name', form.last_name)"
          />
          <ErrorMessage 
            v-if="lastNameError.showError" 
            :message="lastNameError.message" 
            type="error"
            dismissible
          />
        </div>
        
        <div class="form-group">
          <label for="email" class="form-label">Email</label>
          <input 
            type="email" 
            id="email" 
            v-model="form.email" 
            class="form-input" 
            :class="{ 'error': emailError.showError }"
            required
            :disabled="loading"
            @blur="markFieldAsTouched('email')"
            @input="validateField('email', form.email)"
          />
          <ErrorMessage 
            v-if="emailError.showError" 
            :message="emailError.message" 
            type="error"
            dismissible
          />
        </div>
        
        <div class="form-group">
          <label for="password" class="form-label">Password</label>
          <input 
            type="password" 
            id="password" 
            v-model="form.password" 
            class="form-input" 
            :class="{ 'error': passwordError.showError }"
            required
            :disabled="loading"
            @blur="markFieldAsTouched('password')"
            @input="handlePasswordChange($event.target.value)"
          />
          <ErrorMessage 
            v-if="passwordError.showError" 
            :message="passwordError.message" 
            type="error"
            dismissible
          />
          <small class="password-hint">
            Password must be 8-30 characters with at least one number, one uppercase letter, one lowercase letter, and one special character (@$!%*?&)
          </small>
        </div>
        
        <div class="form-group">
          <label for="confirm_password" class="form-label">Confirm Password</label>
          <input 
            type="password" 
            id="confirm_password" 
            v-model="form.confirm_password" 
            class="form-input" 
            :class="{ 'error': confirmPasswordError.showError }"
            required
            :disabled="loading"
            @blur="markFieldAsTouched('confirm_password')"
            @input="handleConfirmPasswordChange($event.target.value)"
          />
          <ErrorMessage 
            v-if="confirmPasswordError.showError" 
            :message="confirmPasswordError.message" 
            type="error"
            dismissible
          />
        </div>
        
        <ErrorMessage 
          v-if="error && error.message" 
          :message="error.message" 
          type="error"
          dismissible
          autoHide
          :duration="5000"
        />
        
        <button type="submit" class="btn btn-primary" :disabled="loading || !isValid">
          {{ loading ? 'Creating Account...' : 'Create Account' }}
        </button>
      </form>
      
      <div class="login-link">
        <p>Already have an account? <router-link to="/login">Login here</router-link></p>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useStore } from '../store'
import api from '../utils/api'
import ErrorMessage from '../components/ErrorMessage.vue'
import { useFormValidation } from '../composables/useFormValidation'
import Validators, { validationRules } from '../utils/validators'
import useErrorHandler from '../composables/useErrorHandler'

export default {
  name: 'RegisterView',
  components: {
    ErrorMessage
  },
  setup() {
    const router = useRouter()
    const store = useStore()
    
    const form = ref({
      first_name: '',
      last_name: '',
      email: '',
      password: '',
      confirm_password: ''
    })
    
    const loading = ref(false)
    
    // Use error handling composable
    const { error, handleApiError } = useErrorHandler()
    
    // Dynamically create form validation schema including password confirmation
    const createRegisterSchema = () => ({
      first_name: validationRules.firstName,
      last_name: validationRules.lastName,
      email: validationRules.email,
      password: validationRules.password,
      // Use closure to get current password value
      confirm_password: (value) => Validators.confirmPassword(value, form.value.password)
    })
    
    // Use form validation hook, passing in dynamically created validation schema
    const {
      errors,
      touched,
      isValid,
      validateField,
      validateForm,
      markFieldAsTouched,
      resetValidation,
      getFieldError
    } = useFormValidation(createRegisterSchema())
    
    // When password field changes, re-validate confirm password field
    const handlePasswordChange = (value) => {
      form.value.password = value
      validateField('password', value)
      // Also validate confirm password field when password changes
      validateField('confirm_password', form.value.confirm_password)
    }
    
    // When confirm password field changes, validate the field
    const handleConfirmPasswordChange = (value) => {
      form.value.confirm_password = value
      validateField('confirm_password', value)
    }
    
    // Computed properties to get field error status
    const firstNameError = computed(() => getFieldError('first_name'))
    const lastNameError = computed(() => getFieldError('last_name'))
    const emailError = computed(() => getFieldError('email'))
    const passwordError = computed(() => getFieldError('password'))
    const confirmPasswordError = computed(() => getFieldError('confirm_password'))
    
    const handleRegister = async () => {
      // Validate form
      if (!validateForm(form.value)) {
        // Mark all fields as touched to show errors
        markFieldAsTouched('first_name')
        markFieldAsTouched('last_name')
        markFieldAsTouched('email')
        markFieldAsTouched('password')
        markFieldAsTouched('confirm_password')
        return
      }
      
      loading.value = true
      // Clear error without accessing message directly
      if (error.value) error.value.message = ''
      
      try {
        const response = await api.post('/users', {
          first_name: form.value.first_name,
          last_name: form.value.last_name,
          email: form.value.email,
          password: form.value.password
        })
        
        // After registration, automatically log the user in
        const loginResponse = await api.post('/login', {
          email: form.value.email,
          password: form.value.password
        })
        
        // Get all possible user information fields from login response
        const { user_id, session_token, user_name, first_name, name, username } = loginResponse.data
        
        // Create user object, prioritize using server-returned information, then use form information
        let user = {
          id: user_id,
          email: form.value.email,
          first_name: first_name || form.value.first_name || 'User',
          name: name || user_name || username || form.value.first_name || 'User'
        }
        
        store.setUser(user, session_token);
        router.push('/events')
      } catch (err) {
        handleApiError(err, 'An error occurred during registration. Please try again.')
      } finally {
        loading.value = false
      }
    }
    
    return {
      form,
      loading,
      error,
      firstNameError,
      lastNameError,
      emailError,
      passwordError,
      confirmPasswordError,
      isValid,
      handleRegister,
      validateField,
      markFieldAsTouched,
      handlePasswordChange,
      handleConfirmPasswordChange
    }
  }
}
</script>

<style scoped>
.register {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 70vh;
}

.register-card {
  background-color: white;
  padding: 40px;
  border-radius: 8px;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
  width: 100%;
  max-width: 400px;
}

.register-card h2 {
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
  transition: border-color 0.3s ease;
}

.form-input:focus {
  outline: none;
  border-color: #007bff;
}

.form-input.error {
  border-color: #dc3545;
  box-shadow: 0 0 0 0.2rem rgba(220, 53, 69, 0.25);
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
  transition: background-color 0.3s ease;
}

.btn:hover:not(:disabled) {
  background-color: #0056b3;
}

.btn:disabled {
  background-color: #6c757d;
  cursor: not-allowed;
}

.password-hint {
  display: block;
  margin-top: 5px;
  color: #6c757d;
  font-size: 0.875rem;
}

.login-link {
  text-align: center;
  margin-top: 20px;
}

.login-link p {
  margin: 0;
}
</style>