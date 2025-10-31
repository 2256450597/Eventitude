<template>
  <div class="create-event">
    <div class="form-container">
      <h2 class="form-title">{{ isEditing ? 'Update Event' : 'Create New Event' }}</h2>
      <form @submit.prevent="handleSubmit">
        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="name">Event Name</label>
            <input 
              id="name" 
              v-model="form.name" 
              type="text" 
              class="form-input"
              required
              :disabled="loading"
            >
          </div>
        </div>
        
        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="description">Description</label>
            <textarea 
              id="description" 
              v-model="form.description" 
              class="form-textarea"
              rows="4"
              required
              :disabled="loading"
            ></textarea>
          </div>
        </div>
        
        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="location">Location</label>
            <input 
              id="location" 
              v-model="form.location" 
              type="text" 
              class="form-input"
              required
              :disabled="loading"
            >
          </div>
        </div>
        
        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="startTime">Start Time</label>
            <input 
              id="startTime" 
              v-model="form.start_time" 
              type="datetime-local" 
              class="form-input"
              required
              :disabled="loading"
            >
          </div>
          
          <div class="form-group">
            <label class="form-label" for="closeRegistrationTime">Registration Closes</label>
            <input 
              id="closeRegistrationTime" 
              v-model="form.close_registration_time" 
              type="datetime-local" 
              class="form-input"
              required
              :disabled="loading"
            >
          </div>
        </div>
        
        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="maxAttendees">Maximum Attendees</label>
            <input 
              id="maxAttendees" 
              v-model.number="form.max_attendees" 
              type="number" 
              class="form-input"
              min="1"
              required
              :disabled="loading"
            >
          </div>
        </div>
        
        <div v-if="error.message" class="alert alert-danger">
          {{ error.message }}
        </div>
        
        <!-- Draft related messages -->
        <div v-if="draftMessage && !isEditing" class="draft-message" style="margin: 16px 0; padding: 12px; background-color: #f0f8ff; border-left: 4px solid #4a90e2; border-radius: 4px; color: #333;">
          {{ draftMessage }}
        </div>
        
        <div class="form-actions">
          <div style="display: flex; gap: 12px; justify-content: space-between; width: 100%;">
            <button 
              type="button" 
              class="btn btn-secondary" 
              @click="saveDraft"
              :disabled="loading"
              style="flex: 1; max-width: 200px;"
              v-if="!isEditing"
            >
              Save as Draft
            </button>
            <div style="display: flex; gap: 12px; flex: 1; justify-content: flex-end;">
              <button type="button" @click="router.push('/events')" class="btn btn-danger" :disabled="loading" style="min-width: 100px;">
                Cancel
              </button>
              <button type="submit" class="btn btn-primary" :disabled="loading" style="min-width: 150px;">
                {{ loading ? (isEditing ? 'Updating...' : 'Creating...') : (isEditing ? 'Update Event' : 'Create Event') }}
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  </div>
</template>

<script>
import { ref, onMounted, onUnmounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import api from '../utils/api'
import store from '../store'
import draftManager from '../utils/draftManager'
import autoSaveManager from '../utils/autoSaveManager'
import useErrorHandler from '../composables/useErrorHandler'

export default {
  name: 'CreateEventView',
  setup() {
    const route = useRoute()
    const router = useRouter()
    
    const isEditing = ref(false)
    const eventId = ref(null)
    
    const form = ref({
      name: '',
      description: '',
      location: '',
      start_time: '',
      close_registration_time: '',
      max_attendees: 10
    })
    
    const loading = ref(false)
    
    // Use error handling composable
    const { error, handleApiError, handlePermissionError, showError, showSuccess } = useErrorHandler()
    

    
    const fetchEvent = async () => {
      try {
        const response = await api.get(`/event/${eventId.value}`)
        const event = response.data
        
        // Check if current user is the event creator
        const currentUser = store.state.user
        if (currentUser && event.creator && currentUser.user_id !== event.creator.user_id) {
          // If not creator, show error and redirect
          handlePermissionError('You are not the creator of this event.')
          // Redirect to event details page after a delay
          setTimeout(() => {
            router.push(`/event/${eventId.value}`)
          }, 3000)
          return
        }
        
        // Format dates for datetime-local input with better error handling
        let startDateTime, closeRegDateTime
        
        // Handle timestamp or string date formats
        try {
          startDateTime = new Date(event.start_time || event.start)
          closeRegDateTime = new Date(event.close_registration_time || event.close_registration)
        } catch (dateError) {
          console.error('Date formatting error:', dateError)
          // Use current time as fallback
          startDateTime = new Date()
          closeRegDateTime = new Date()
        }
        
        form.value = {
          name: event.name,
          description: event.description,
          location: event.location,
          start_time: startDateTime.toISOString().slice(0, 16),
          close_registration_time: closeRegDateTime.toISOString().slice(0, 16),
          max_attendees: event.max_attendees || 10
        }
      } catch (err) {
        console.error('Error fetching event:', err)
        handleApiError(err, 'Failed to load event details.')
      }
    }
    
    // Draft related functionality
    const currentDraftId = ref(null)
    
    const saveDraft = async () => {
      try {
        if (!form.value.name && !form.value.description && !form.value.location) {
          showError('Please enter some information before saving as draft.')
          return
        }

        // If draft ID exists then update, otherwise create new draft
        if (currentDraftId.value) {
          draftManager.updateDraft(currentDraftId.value, form.value)
          showSuccess('Draft updated successfully!')
        } else {
          const draft = draftManager.createDraft(form.value)
          currentDraftId.value = draft.id
          showSuccess('Draft saved successfully!')
        }
        
        // After successful save, redirect to drafts page
        router.push('/drafts')
      } catch (err) {
        handleApiError(err, 'Failed to save draft. Please try again.')
        console.error('Error saving draft:', err)
      }
    }

    // Load from draft
    const loadDraft = (draftId) => {
      try {
        const draft = draftManager.getDraft(draftId)
        if (draft) {
          Object.assign(form.value, draft.data)
          currentDraftId.value = draft.id
          return true
        }
        return false
      } catch (err) {
        console.error('Error loading draft:', err)
        return false
      }
    }


    
    // Auto-save callback
    const handleAutoSave = (draftId) => {
      currentDraftId.value = draftId
      // Can add auto-save notifications here, but don't show error messages
      // Only show success messages when user manually saves
    }
    
    // Listen for form changes, start auto-save after component is mounted
    onMounted(() => {
      if (route.params.id) {
        isEditing.value = true
        eventId.value = route.params.id
        fetchEvent()
      } else if (route.query.draftId) {
        // If draftId parameter exists, try to load draft
        loadDraft(route.query.draftId)
      }
      
      // Start auto-save only in create new event mode
      if (!isEditing.value) {
        setTimeout(() => {
          autoSaveManager.start(form.value, currentDraftId.value, handleAutoSave)
        }, 5000) // Delay 5 seconds to start, avoid unnecessary saves during initial loading
      }
    })
    
    // Stop auto-save when component unmounts
    onUnmounted(() => {
      autoSaveManager.stop()
    })
    
    // Only add watch for form changes in create mode
    if (!isEditing.value) {
      watch(() => form.value, () => {
        // Can update auto-save status when form changes
      }, { deep: true })
    }
    
    const handleSubmit = async () => {
      console.log('handleSubmit called')
      loading.value = true
        error.value.message = ''
      
      try {
        // Convert datetime to millisecond timestamp
        const startTimeTimestamp = new Date(form.value.start_time).getTime();
        const closeRegistrationTimestamp = new Date(form.value.close_registration_time).getTime();
        
        // Convert field names to backend expected format
        const submitData = {
          name: form.value.name,
          description: form.value.description,
          location: form.value.location,
          start: startTimeTimestamp,
          close_registration: closeRegistrationTimestamp,
          max_attendees: form.value.max_attendees
        }
        
        console.log('Form data:', form.value)
        console.log('Submit data:', submitData)
        
        if (isEditing.value) {
          console.log('Updating event with data:', submitData)
          const response = await api.patch(`/event/${eventId.value}`, submitData)
          console.log('API response:', response)
          console.log('Event updated successfully')
          router.push('/events')
        } else {
          const response = await api.post('/events', submitData)
          
          // If corresponding draft ID exists, delete the draft after successfully creating event
          if (currentDraftId.value) {
            try {
              draftManager.deleteDraft(currentDraftId.value)
              console.log('Draft deleted successfully after event creation')
            } catch (deleteError) {
              console.error('Error deleting draft after event creation:', deleteError)
              // Draft deletion failure should not affect the success flow of event creation
            }
          }
          
          router.push('/events')
        }
      } catch (err) {
        handleApiError(err, `Failed to ${isEditing.value ? 'update' : 'create'} event. Please try again.`)
      } finally {
        loading.value = false
      }
    }
    
    return {
      form,
      loading,
      error,
      isEditing,
      router,
      handleSubmit,
      saveDraft,
      currentDraftId
    }
  }
}
</script>

<style scoped>
.create-event {
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 40px 20px;
  min-height: 100vh;
  background-color: #f5f7fa;
}

.form-container {
  max-width: 800px;
  width: 100%;
  padding: 32px;
  background: white;
  border-radius: 16px;
  box-shadow: 0 4px 20px rgba(0,0,0,0.08);
  margin: 0 auto;
}

.form-title {
  margin-bottom: 32px;
  color: #2c3e50;
  font-size: 28px;
  font-weight: 700;
  text-align: center;
}

.form-group {
  margin-bottom: 24px;
}

.form-label {
  display: block;
  margin-bottom: 8px;
  font-weight: 600;
  color: #555;
  font-size: 15px;
}

.form-input {
  width: 100%;
  padding: 12px 16px;
  border: 1px solid #ddd;
  border-radius: 8px;
  font-size: 16px;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}

.form-input:focus {
  outline: none;
  border-color: #4a90e2;
  box-shadow: 0 0 0 3px rgba(74, 144, 226, 0.1);
}

.form-textarea {
  width: 100%;
  height: 140px;
  padding: 12px 16px;
  border: 1px solid #ddd;
  border-radius: 8px;
  font-size: 16px;
  resize: vertical;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}

.form-textarea:focus {
  outline: none;
  border-color: #4a90e2;
  box-shadow: 0 0 0 3px rgba(74, 144, 226, 0.1);
}

.form-row {
  display: grid;
  grid-template-columns: 1fr;
  gap: 24px;
  margin-bottom: 24px;
}

.form-row .form-group {
  margin-bottom: 0;
}

.form-actions {
  display: flex;
  justify-content: center;
  margin-top: 32px;
  padding: 24px 0 0;
  border-top: 1px solid #eee;
}
  
  .btn {
    padding: 12px 24px;
    border-radius: 8px;
    font-weight: 600;
    font-size: 15px;
    transition: all 0.2s ease;
    border: none;
    cursor: pointer;
  }
  
  .btn:hover:not(:disabled) {
    transform: translateY(-1px);
    box-shadow: 0 4px 8px rgba(0,0,0,0.12);
  }
  
  .btn:active:not(:disabled) {
    transform: translateY(0);
  }
  
  .btn:disabled {
    opacity: 0.6;
    cursor: not-allowed;
    transform: none;
    box-shadow: none;
  }
  
  .btn-primary {
    background-color: #4a90e2;
    color: white;
  }
  
  .btn-primary:hover:not(:disabled) {
    background-color: #357abd;
  }
  
  .btn-secondary {
    background-color: #f0f0f0;
    color: #333;
  }
  
  .btn-secondary:hover:not(:disabled) {
    background-color: #e0e0e0;
  }
  
  .btn-outline-secondary {
    background-color: transparent;
    border: 1px solid #ddd;
    color: #666;
  }
  
  .btn-outline-secondary:hover:not(:disabled) {
    background-color: #f8f8f8;
    border-color: #ccc;
  }

  @media (max-width: 768px) {
    .form-container {
      padding: 24px;
      margin: 0 16px;
    }
    
    .form-actions > div {
      flex-direction: column;
      width: 100%;
    }
    
    .form-actions > div > div {
      flex-direction: column;
      width: 100%;
      gap: 12px;
    }
    
    .form-actions .btn {
      width: 100%;
      max-width: none;
      min-width: unset;
    }
  }
</style>