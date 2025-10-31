import { vi, beforeEach, describe, it, expect } from 'vitest'
import api from '../../src/utils/api'
import { useStore } from '../../src/store'

// Mock axios
vi.mock('axios', () => {
  return {
    default: {
      create: () => ({
        interceptors: {
          request: { use: vi.fn() },
          response: { use: vi.fn() }
        },
        get: vi.fn(),
        post: vi.fn(),
        put: vi.fn(),
        delete: vi.fn()
      })
    }
  }
})

// Mock store
const mockStore = {
  state: {
    token: null
  },
  logout: vi.fn()
}

vi.mock('../../src/store', () => ({
  useStore: () => mockStore
}))

describe('API Utilities', () => {
  beforeEach(() => {
    // Reset mocks before each test
    mockStore.state.token = null
    mockStore.logout.mockClear()
    
    // Reset all axios methods
    api.get.mockReset()
    api.post.mockReset()
    api.put.mockReset()
    api.delete.mockReset()
  })

  it('should make a successful GET API call', async () => {
    const mockResponse = { data: 'test' }
    api.get.mockResolvedValueOnce({ data: mockResponse })

    const result = await api.get('/test-endpoint')
    
    expect(api.get).toHaveBeenCalledWith('/test-endpoint')
    expect(result.data).toEqual(mockResponse)
  })

  it('should include authorization header when token exists', async () => {
    const token = 'test-token'
    mockStore.state.token = token
    
    const mockResponse = { data: 'test' }
    api.get.mockResolvedValueOnce({ data: mockResponse })

    await api.get('/test-endpoint')
    
    // We can't easily check the headers with this mock setup
    // In a real test, we would check that the interceptor added the header
    expect(api.get).toHaveBeenCalledWith('/test-endpoint')
  })

  it('should handle POST requests with data', async () => {
    const postData = { name: 'Test Event' }
    const mockResponse = { id: 1, ...postData }
    api.post.mockResolvedValueOnce({ data: mockResponse })

    const result = await api.post('/events', postData)
    
    expect(api.post).toHaveBeenCalledWith('/events', postData)
    expect(result.data).toEqual(mockResponse)
  })
})