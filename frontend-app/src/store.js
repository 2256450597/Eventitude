import { reactive } from 'vue'
import { clearUserQuestionDrafts } from './utils/clearQuestionDrafts.js'

class Store {
  constructor() {
    this.state = reactive({
      user: null,
      token: null,
      isInitialized: false
    })
  }

  // Initialize authentication state
  initAuth() {
    if (this.state.isInitialized) {
      return this.isAuthenticated()
    }
    
    try {
      const user = localStorage.getItem('user')
      const token = localStorage.getItem('token')
      
      if (user && token) {
        this.state.user = JSON.parse(user)
        this.state.token = token
      }
      
      this.state.isInitialized = true
      return this.isAuthenticated()
    } catch (error) {
      console.error('Error initializing auth:', error)
      this.clearAuth()
      return false
    }
  }

  setUser(user, token) {
    try {
      this.state.user = user
      this.state.token = token
      localStorage.setItem('user', JSON.stringify(user))
      localStorage.setItem('token', token)
    } catch (error) {
      console.error('Error saving auth data:', error)
      this.clearAuth()
    }
  }

  async logout() {
    try {
      // First clear user's question drafts
      if (this.state.user) {
        const userId = this.state.user.user_id || this.state.user.id;
        clearUserQuestionDrafts(userId);
      }
      
      // Then call backend logout API to clear session_token in database
      const api = (await import('./utils/api.js')).default
      const token = this.getToken()
      
      if (token) {
        await api.post('/logout', {}, {
          headers: {
            'X-Authorization': token
          }
        })
      }
    } catch (error) {
      console.error('Error calling logout API:', error)
      // Even if backend logout fails, clear frontend state
    } finally {
      // Finally clear frontend authentication state
      this.clearAuth()
    }
  }

  isAuthenticated() {
    return !!this.state.token
  }

  // Get user information
  getUser() {
    return this.state.user
  }

  // Get token
  getToken() {
    return this.state.token
  }

  // Clear authentication information
  clearAuth() {
    this.state.user = null
    this.state.token = null
    this.state.isInitialized = true
    
    try {
      localStorage.removeItem('user')
      localStorage.removeItem('token')
    } catch (error) {
      console.error('Error clearing auth data:', error)
    }
  }

  // Check if token is valid (basic check)
  isTokenValid() {
    if (!this.state.token) return false
    
    // Here you can add more complex token validation logic
    // For example, check token expiration time, etc.
    return true
  }

  // Refresh token (if needed)
  async refreshToken() {
    // Here you can implement token refresh logic
    // Currently returns the current token
    return this.state.token
  }

  // Check session status
  checkSession() {
    if (!this.isAuthenticated()) {
      return false
    }
    
    // Check if token is valid
    if (!this.isTokenValid()) {
      this.clearAuth()
      return false
    }
    
    return true
  }
}

// Create and export Store instance
const store = new Store()

// Export a function that returns the store instance
export function useStore() {
  return store
}

export default store