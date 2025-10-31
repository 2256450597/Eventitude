import store from '../store'

class SessionManager {
  constructor() {
    this.checkInterval = null
    this.checkIntervalMs = 5 * 60 * 1000 // Check every 5 minutes
  }

  // Start session monitoring
  start() {
    if (this.checkInterval) {
      this.stop()
    }

    this.checkInterval = setInterval(() => {
      this.checkSession()
    }, this.checkIntervalMs)

    // Check session when page visibility changes
    document.addEventListener('visibilitychange', this.handleVisibilityChange.bind(this))
  }

  // Stop session monitoring
  stop() {
    if (this.checkInterval) {
      clearInterval(this.checkInterval)
      this.checkInterval = null
    }

    document.removeEventListener('visibilitychange', this.handleVisibilityChange.bind(this))
  }

  // Check session status
  checkSession() {
    if (!store.state.isInitialized) {
      store.initAuth()
    }

    if (store.isAuthenticated()) {
      const isValid = store.checkSession()
      
      if (!isValid) {
        console.warn('Session expired, redirecting to login')
        this.handleSessionExpired()
      }
    }
  }

  // Handle page visibility change
  handleVisibilityChange() {
    if (!document.hidden) {
      // Check session when page becomes visible
      this.checkSession()
    }
  }

  // Handle session expiration
  handleSessionExpired() {
    // Clear authentication status
    store.clearAuth()
    
    // If not currently on login page, redirect to login page
    if (window.location.pathname !== '/login') {
      window.location.replace('/login?error=session_expired')
    }
  }

  // Manually refresh session
  async refreshSession() {
    try {
      const newToken = await store.refreshToken()
      if (newToken) {
        console.log('Session refreshed successfully')
        return true
      }
    } catch (error) {
      console.error('Failed to refresh session:', error)
      this.handleSessionExpired()
    }
    return false
  }
}

// Create singleton instance
const sessionManager = new SessionManager()

export default sessionManager