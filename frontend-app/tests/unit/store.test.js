import { vi, beforeEach, describe, it, expect } from 'vitest'

// Mock localStorage
const mockLocalStorage = (() => {
  let store = {}
  return {
    getItem: (key) => store[key] || null,
    setItem: (key, value) => {
      store[key] = value.toString()
    },
    removeItem: (key) => {
      delete store[key]
    },
    clear: () => {
      store = {}
    }
  }
})()

describe('Store', () => {
  beforeEach(() => {
    // Reset localStorage before each test
    Object.defineProperty(window, 'localStorage', {
      value: mockLocalStorage
    })
    mockLocalStorage.clear()
    
    // Clear module cache to get fresh store instance
    vi.resetModules()
  })

  it('should initialize with no user when localStorage is empty', async () => {
    const { useStore } = await import('../../src/store')
    const store = useStore()
    
    expect(store.state.user).toBeNull()
    expect(store.state.token).toBeNull()
  })

  it('should initialize with user data from localStorage', async () => {
    const userData = { id: 1, name: 'Test User', email: 'test@example.com' }
    const token = 'test-token'
    
    mockLocalStorage.setItem('user', JSON.stringify(userData))
    mockLocalStorage.setItem('token', token)
    
    // Clear module cache and re-import to simulate fresh initialization
    vi.resetModules()
    const { useStore } = await import('../../src/store')
    const store = useStore()
    
    expect(store.state.user).toEqual(userData)
    expect(store.state.token).toBe(token)
  })

  it('should set user and token correctly', async () => {
    const { useStore } = await import('../../src/store')
    const store = useStore()
    
    const userData = { id: 1, name: 'Test User', email: 'test@example.com' }
    const token = 'test-token'
    
    store.setUser(userData, token)
    
    expect(store.state.user).toEqual(userData)
    expect(store.state.token).toBe(token)
    expect(mockLocalStorage.getItem('user')).toBe(JSON.stringify(userData))
    expect(mockLocalStorage.getItem('token')).toBe(token)
  })

  it('should logout correctly', async () => {
    const { useStore } = await import('../../src/store')
    const store = useStore()
    
    const userData = { id: 1, name: 'Test User', email: 'test@example.com' }
    const token = 'test-token'
    
    // Set initial state
    store.setUser(userData, token)
    expect(store.state.user).toEqual(userData)
    expect(store.state.token).toBe(token)
    
    // Perform logout
    store.logout()
    
    expect(store.state.user).toBeNull()
    expect(store.state.token).toBeNull()
    expect(mockLocalStorage.getItem('user')).toBeNull()
    expect(mockLocalStorage.getItem('token')).toBeNull()
  })

  it('should correctly identify authenticated state', async () => {
    const { useStore } = await import('../../src/store')
    const store = useStore()
    
    // Initially not authenticated
    expect(store.isAuthenticated()).toBe(false)
    
    // After setting user, should be authenticated
    const userData = { id: 1, name: 'Test User', email: 'test@example.com' }
    const token = 'test-token'
    store.setUser(userData, token)
    expect(store.isAuthenticated()).toBe(true)
    
    // After logout, should not be authenticated
    store.logout()
    expect(store.isAuthenticated()).toBe(false)
  })
})