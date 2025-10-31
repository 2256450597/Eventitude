import { vi, describe, it, expect, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import Navigation from '../../src/components/Navigation.vue'
import { useStore } from '../../src/store'

// Mock the store
vi.mock('../../src/store', () => ({
  useStore: vi.fn()
}))

describe('Navigation', () => {
  it('should render navigation links for unauthenticated users', () => {
    // Mock store for unauthenticated user
    useStore.mockReturnValue({
      state: { user: null, token: null }
    })

    const wrapper = mount(Navigation)
    
    // Check that some text content exists
    expect(wrapper.text()).toContain('Home')
    expect(wrapper.text()).toContain('Events')
    expect(wrapper.text()).toContain('Login')
    expect(wrapper.text()).toContain('Register')
    
    // Check that protected links are not rendered
    expect(wrapper.text()).not.toContain('Create Event')
    expect(wrapper.text()).not.toContain('Logout')
  })

  it('should render navigation links for authenticated users', () => {
    // Mock store for authenticated user
    useStore.mockReturnValue({
      state: { 
        user: { id: 1, name: 'Test User' }, 
        token: 'test-token' 
      },
      logout: vi.fn()
    })

    const wrapper = mount(Navigation)
    
    // Check that some text content exists
    expect(wrapper.text()).toContain('Home')
    expect(wrapper.text()).toContain('Events')
    expect(wrapper.text()).toContain('Create Event')
    expect(wrapper.text()).toContain('Logout')
    
    // Check that auth links are not rendered
    expect(wrapper.text()).not.toContain('Login')
    expect(wrapper.text()).not.toContain('Register')
  })
})