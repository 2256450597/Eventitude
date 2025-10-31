import { vi, describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import EventCard from '../../src/components/EventCard.vue'
import { useRouter } from 'vue-router'

// Mock vue-router
vi.mock('vue-router', () => ({
  useRouter: vi.fn()
}))

describe('EventCard', () => {
  const mockEvent = {
    id: 1,
    name: 'Test Event',
    description: 'This is a test event description',
    location: 'Test Location',
    start_time: '2023-12-01T10:00:00Z',
    attendee_count: 25,
    max_attendees: 50
  }

  it('should render event information correctly', () => {
    // Mock router
    useRouter.mockReturnValue({
      push: vi.fn()
    })

    const wrapper = mount(EventCard, {
      props: {
        event: mockEvent
      }
    })

    // Check that event name is rendered
    expect(wrapper.text()).toContain(mockEvent.name)
    
    // Check that location is rendered
    expect(wrapper.text()).toContain(mockEvent.location)
    
    // Check that attendee count is rendered
    expect(wrapper.text()).toContain('25/50')
  })

  it('should truncate long descriptions', () => {
    const longDescriptionEvent = {
      ...mockEvent,
      description: 'This is a very long description that should be truncated to 100 characters or less when displayed in the event card component.'
    }

    // Mock router
    useRouter.mockReturnValue({
      push: vi.fn()
    })

    const wrapper = mount(EventCard, {
      props: {
        event: longDescriptionEvent
      }
    })

    // Find the description element and check its text content
    const descriptionElement = wrapper.find('.event-description')
    expect(descriptionElement.text().length).toBeLessThanOrEqual(103) // 100 chars + "..."
  })

  it('should display registration status correctly', () => {
    // Test registered status
    const registeredEvent = {
      ...mockEvent,
      is_registered: true
    }

    // Mock router
    useRouter.mockReturnValue({
      push: vi.fn()
    })

    const wrapper1 = mount(EventCard, {
      props: {
        event: registeredEvent,
        showStatus: true
      }
    })

    expect(wrapper1.text()).toContain('Registered')

    // Test creator status
    const creatorEvent = {
      ...mockEvent,
      is_creator: true
    }

    const wrapper2 = mount(EventCard, {
      props: {
        event: creatorEvent,
        showStatus: true
      }
    })

    expect(wrapper2.text()).toContain('Creator')
  })

  it('should navigate to event detail when card is clicked', async () => {
    const mockPush = vi.fn()
    useRouter.mockReturnValue({
      push: mockPush
    })

    const wrapper = mount(EventCard, {
      props: {
        event: mockEvent
      }
    })

    await wrapper.find('.event-card').trigger('click')
    
    expect(mockPush).toHaveBeenCalledWith(`/events/${mockEvent.id}`)
  })
})