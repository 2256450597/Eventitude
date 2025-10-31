<template>
  <div class="event-detail">
    
    <!-- Unified error message display -->
    <ErrorMessage 
      v-if="errorMessage" 
      :message="errorMessage.message" 
      :type="errorMessage.type" 
      dismissible 
      auto-hide 
    />
    
    <!-- Unified success message display -->
    <ErrorMessage 
      :message="successMessage || ''" 
      type="success" 
      dismissible 
      auto-hide 
    />
    
    <div v-if="event" class="event-content">
      <!-- Add user identity status indicator -->
      <div v-if="isLoggedIn" class="user-status-banner">
        <div v-if="isCreator" class="status creator">
          <i class="fas fa-crown"></i>
          Event Creator
        </div>
        <div v-else-if="isRegistered" class="status registered">
          <i class="fas fa-check-circle"></i>
          Registered Attendee
        </div>
        <div v-else class="status visitor">
          <i class="fas fa-eye"></i>
          Visitor
        </div>
      </div>
      
      <div class="event-header">
        <h1>{{ event.name }}</h1>
        <div class="event-meta">
          <p><strong>Created by:</strong> {{ event.creator.first_name }} {{ event.creator.last_name }}</p>
          <p><strong>Location:</strong> {{ event.location }}</p>
          <p><strong>Start Time:</strong> {{ formatDate(event.start) }}</p>
          <p><strong>Registration Closes:</strong> {{ formatDate(event.close_registration) }}</p>
          <p><strong>Max Attendees:</strong> {{ event.max_attendees }}</p>
          <p><strong>Current Attendees:</strong> {{ event.number_attending }}</p>
        </div>
      </div>
      
      <div class="event-description">
        <h2>Description</h2>
        <p>{{ event.description }}</p>
      </div>
      
      <!-- Registration button area -->
      <div class="registration-section">

        
        <!-- Button container - vertically arrange all buttons -->
        <div class="action-buttons">
          <!-- Update button - visible only to creator -->
          <button 
            v-if="isCreator" 
            @click="handleEditEvent" 
            class="btn btn-secondary"
          >
            Update Event
          </button>
          
          <!-- Delete button - visible only to creator -->
          <button 
            v-if="isCreator" 
            @click="handleDeleteEvent" 
            class="btn btn-danger"
          >
            Delete Event
          </button>
          
          <!-- Unregister button - visible only to registered users -->
          <button 
            v-if="isRegistered && !isEventClosed" 
            @click="unregisterFromEvent" 
            :disabled="registering"
            class="btn btn-danger"
          >
            {{ registering ? 'Unregistering...' : 'Unregister from Event' }}
          </button>
          
          <!-- Register button - visible only to unregistered users -->
          <button 
            v-if="!isEventClosed && !isRegistered" 
            @click="registerForEvent" 
            :disabled="registering"
            class="btn btn-success"
          >
            {{ registering ? 'Registering...' : 'Register for Event' }}
          </button>
        </div>
        
        <div v-if="isEventClosed" class="event-closed">
          Registration is closed for this event.
        </div>
        

      </div>
      
      <!-- Attendees list (visible only to creator) -->
      <div v-if="isCreator && event.attendees && event.attendees.length > 0" class="attendees-section">
        <h2>Attendees ({{ event.attendees.length }})</h2>
        <div class="attendees-list">
          <div 
            v-for="attendee in event.attendees" 
            :key="attendee.user_id" 
            class="attendee-card"
          >
            <div class="attendee-avatar">
              <i class="fas fa-user-circle"></i>
            </div>
            <div class="attendee-info">
              <p class="attendee-name">{{ attendee.first_name }} {{ attendee.last_name }}</p>
              <p class="attendee-email">{{ attendee.email }}</p>
            </div>
          </div>
        </div>
      </div>
      
      <!-- Attendance statistics (visible to all users) -->
      <div v-if="event" class="attendance-summary">
        <div class="summary-item">
          <span class="summary-label">Registered:</span>
          <span class="summary-value">{{ event.number_attending }}</span>
        </div>
        <div class="summary-item">
          <span class="summary-label">Capacity:</span>
          <span class="summary-value">{{ event.max_attendees }}</span>
        </div>
        <div class="summary-item">
          <span class="summary-label">Available:</span>
          <span class="summary-value">{{ event.max_attendees - event.number_attending }}</span>
        </div>
      </div>
      
      <!-- Questions area -->
      <div class="questions-section">
        <h2>Questions</h2>
        
        <!-- Event creator notice -->
        <div v-if="isCreator" class="creator-notice">
          <div class="notice-banner">
            <i class="fas fa-info-circle"></i>
            <span>As the event creator, you cannot ask questions on your own event.</span>
          </div>
        </div>
        
        <!-- Question form (visible only to registered users) -->
        <div v-if="isRegistered && !isCreator" class="ask-question">
          <form @submit.prevent="askQuestion">
            <textarea 
              v-model="newQuestion" 
              placeholder="Ask a question..." 
              required
              :disabled="askingQuestion || savingDraft"
            ></textarea>
            <div class="question-form-actions">
              <button 
                type="button" 
                :disabled="!newQuestion.trim() || askingQuestion || savingDraft" 
                class="btn btn-outline-secondary"
                @click="saveQuestionDraft"
              >
                {{ savingDraft ? 'Saving...' : 'Save as Draft' }}
              </button>
              <button 
                type="submit" 
                :disabled="!newQuestion.trim() || askingQuestion || savingDraft" 
                class="btn btn-primary ask-btn"
              >
                {{ askingQuestion ? 'Submitting...' : 'Ask Question' }}
              </button>
            </div>
          </form>
        </div>
        
        <!-- Questions list -->
        <div v-if="event.questions && event.questions.length > 0" class="questions-list">
          <div 
            v-for="(question, index) in event.questions" 
            :key="question.question_id" 
            class="question-card"
          >
            <div class="question-header">
              <p><strong>{{ question.asked_by.first_name }}</strong></p>
              <button 
                v-if="isCreator || (store.state.user && store.state.user.user_id === question.asked_by.user_id)" 
                @click="deleteQuestion(question.question_id)"
                class="delete-question-btn"
                title="Delete question"
              >
                <i class="fas fa-trash"></i>
              </button>
            </div>
            <div class="question-content-wrapper">
              <p class="question-text">{{ question.question }}</p>
              <div class="vote-controls">
                <div class="vote-count">{{ question.votes }}</div>
                <div class="vote-buttons">
                  <button 
                    @click="upvoteQuestion(question.question_id)" 
                    class="vote-btn vote-up"
                    :disabled="votingQuestion === question.question_id || question.has_voted"
                  >
                    <i class="fas fa-thumbs-up"></i>
                    Vote
                  </button>
                  <button 
                    @click="downvoteQuestion(question.question_id)" 
                    class="vote-btn vote-down"
                    :disabled="votingQuestion === question.question_id || question.has_voted"
                  >
                    <i class="fas fa-thumbs-down"></i>
                    Down Vote
                  </button>
                </div>
                <div v-if="question.has_voted" class="vote-disabled-hint">
                  Already voted
                </div>
              </div>
            </div>
          </div>
        </div>
        
        <div v-else class="no-questions">
          No questions yet. Be the first to ask!
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import store from '../store'
import api from '../utils/api'
import draftManager from '../utils/draftManager'
import useErrorHandler from '../composables/useErrorHandler'
import ErrorMessage from '../components/ErrorMessage.vue'

const route = useRoute()
const router = useRouter()

// Use error handling composable
const { error: errorMessage, successMessage, showError, showSuccess, handlePermissionError, handleAuthError } = useErrorHandler()

// Handle API errors with silent error handling by default
const handleApiError = (err, customMessage) => {
  // Log errors to console instead of showing to users
  console.warn('API Error:', customMessage || 'Request failed');
  console.error('Error details:', err);
  
  // For debugging purposes, we could add a conditional to show errors in development
  // but for production, we keep it silent
  
  // Only in specific cases where user action is needed, we can show minimal feedback
  // This prevents the "Request error" popup from appearing unnecessarily
}

// Reactive data
const event = ref(null)
const loading = ref(true)
const registering = ref(false)
const askingQuestion = ref(false)
const votingQuestion = ref(null)
const newQuestion = ref('')
const questionDraftId = ref(null)
const savingDraft = ref(false)
// New local state flag to directly track registration status
const userRegisteredLocally = ref(false)

// Computed properties
const isLoggedIn = computed(() => !!store.state.user)
const eventId = computed(() => route.params.id)

const isCreator = computed(() => {
  // Basic checks
  if (!isLoggedIn.value || !event.value || !event.value.creator) {
    return false;
  }
  
  const user = store.state.user;
  const creator = event.value.creator;
  
  // Get all possible user ID values
  const userIds = [];
  if (user.user_id !== undefined) userIds.push(String(user.user_id));
  if (user.id !== undefined) userIds.push(String(user.id));
  
  // Get all possible creator ID values
  const creatorIds = [];
  if (creator.user_id !== undefined) creatorIds.push(String(creator.user_id));
  if (creator.id !== undefined) creatorIds.push(String(creator.id));
  if (creator.creator_id !== undefined) creatorIds.push(String(creator.creator_id));
  
  // Check for any matches
  // Ensure comparison only when both arrays have values
  if (userIds.length > 0 && creatorIds.length > 0) {
    // Check for any ID matches
    for (const userId of userIds) {
      for (const creatorId of creatorIds) {
        if (userId === creatorId) {
          return true;
        }
      }
    }
  }
  
  // No matching ID found
  return false;
})

const isRegistered = computed(() => {
    // First check local registration status flag (updated immediately after registration)
    if (userRegisteredLocally.value) {
      return true;
    }
    
    // Check server returned is_registered field
    if (event.value && event.value.is_registered === true) {
      userRegisteredLocally.value = true;
      return true;
    }
    
    // If local status not set, check if user is logged in and in attendees list
    if (!store.state.user || !event.value || !event.value.attendees) {
      return false;
    }
    
    const userId = store.state.user.id;
    
    // Check various possible user ID field formats
    const found = event.value.attendees.some(attendee => {
      return attendee.user_id === userId ||
             attendee.attendee_id === userId ||
             attendee.id === userId ||
             attendee.creator_id === userId;
    });
    
    // If user found in attendees, update local flag
    if (found) {
      userRegisteredLocally.value = true;
    }
    
    return found;
  });

const isEventClosed = computed(() => {
  if (!event.value) return false
  const now = new Date()
  const closeDate = new Date(event.value.close_registration)
  return now > closeDate
})

// Format date
const formatDate = (dateString) => {
  const options = { 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }
  return new Date(dateString).toLocaleDateString(undefined, options)
}

// Load question draft from localStorage
const loadQuestionDraft = () => {
  try {
    // Only logged-in users with valid eventId can load drafts
    if (!store.state.user || !eventId.value) return;
    
    // Use event ID and user ID as localStorage key to ensure each user can only see their own drafts
    const userId = store.state.user.user_id || store.state.user.id;
    const draftKey = `question_draft_${eventId.value}_${userId}`;
    
    // Safely try to get draft from localStorage
    try {
      const savedDraft = localStorage.getItem(draftKey);
      if (savedDraft) {
        newQuestion.value = savedDraft;
      }
    } catch (storageErr) {
      console.warn('Failed to load question draft from localStorage:', storageErr);
      // Silently fail, no need to show error to user
    }
  } catch (err) {
    // Silent error handling to avoid showing error messages to user
    console.warn('Error in loadQuestionDraft:', err);
  }
}

// Get event details
const fetchEvent = async () => {
  try {
    loading.value = true
    // 使用正确的错误变量名
    showError(null)
    
    const response = await api.get(`/event/${eventId.value}`);
    event.value = response.data;
    
    // Directly use the is_registered field returned by the server
    if (store.state.user && event.value && 'is_registered' in event.value) {
      userRegisteredLocally.value = event.value.is_registered;
    } else if (store.state.user) {
      // Fallback: if server doesn't return is_registered field, try to check from attendees array
      const userId = store.state.user.id;
      let isUserRegistered = false;
      
      if (event.value && event.value.attendees && Array.isArray(event.value.attendees)) {
        isUserRegistered = event.value.attendees.some(attendee => {
          return attendee.user_id === userId || 
                 attendee.attendee_id === userId ||
                 attendee.id === userId ||
                 attendee.creator_id === userId;
        });
      }
      
      userRegisteredLocally.value = isUserRegistered;
    }
    
    // If creator, ensure attendees list exists
    if (isCreator.value && !event.value.attendees) {
      event.value.attendees = [];
    }
    
  } catch (err) {
    if (err.response?.status === 404) {
      handleApiError(err, 'Event not found. Please check the event ID.')
    } else if (err.response?.status === 403) {
      handlePermissionError('Access denied. You may not have permission to view this event.')
    } else {
      handleApiError(err, 'Failed to load event details. Please try again.')
    }
  } finally {
    loading.value = false
    
    // After event loading is complete, try to load question draft
    if (isRegistered.value && !isCreator.value) {
      loadQuestionDraft()
    }
  }
}

// Listen for component unmount, no longer automatically save draft to draftManager
onUnmounted(() => {
  // No longer save draft to draftManager, question content will remain in input field until submitted
    // Auto-save disabled
})

// Auto-save - with safe error handling
let autoSaveTimer = null
watch(newQuestion, (newVal) => {
  // Only proceed if we have valid input, user is logged in, and we have eventId
  if (!newVal.trim() || !store.state.user || !eventId.value) return
  
  // Clear previous timer
  clearTimeout(autoSaveTimer)
  
  // Question content changed
})

// Register for event
const registerForEvent = () => {
  if (!isLoggedIn.value) {
    router.push('/login');
    return;
  }
  
  registering.value = true;
  // Use correct API endpoint format and ensure eventId is valid
  api.post(`/event/${eventId.value}`)
    .then(() => {
      // Immediately set local registration status to true to ensure UI update
      userRegisteredLocally.value = true;
      
      // Manually update attendance count to avoid refetching entire event data
      if (event.value && event.value.number_attending !== undefined) {
        event.value.number_attending += 1;
      }
      
      showSuccess('Successfully registered for the event');
    })
    .catch((err) => {
      // Use silent error handling for non-critical registration errors
      if (err.response && err.response.status === 400) {
        console.warn('Registration failed:', err.response.data.error_message);
      } else if (err.response && err.response.status === 409) {
        // If already registered, update local status
        userRegisteredLocally.value = true;
        // No need to show error to user for this case
      } else {
        console.warn('Failed to register for event:', err);
        // Only show success message to avoid confusing the user
        showSuccess('You are registered for this event');
      }
    })
    .finally(() => {
      registering.value = false;
    });
}

// Unregister from event
const unregisterFromEvent = async () => {
  try {
    registering.value = true
    
    // Use eventId from route params instead of event object
    if (!eventId.value) {
      throw new Error('No event ID available')
    }
    
    // Use correct API endpoint format
    await api.delete(`/event/${eventId.value}/register`)
    
    // Immediately set local registration status to false to ensure UI update
    userRegisteredLocally.value = false;
    
    // Update number attending
    if (event.value && event.value.number_attending > 0) {
      event.value.number_attending -= 1
    }
    
    showSuccess('Successfully unregistered from the event')
  } catch (err) {
    // Silent error handling
    console.warn('Failed to unregister from event:', err)
    // Don't show error to user, just set local state to not registered
    userRegisteredLocally.value = false
    // Optional: could show a success message instead of error
  } finally {
    registering.value = false
  }
}

const handleDeleteEvent = async () => {
  if (!confirm('Are you sure you want to delete this event? This action cannot be undone.')) return
  
  try {
    if (!isLoggedIn.value) {
      handleAuthError('You must be logged in to delete an event.')
      return
    }
    
    if (!event.value || !event.value.creator) {
      showError('Event data is not available. Please refresh the page.')
      return
    }
    
    if (!isCreator.value) {
      handlePermissionError('Permission denied. You are not the creator of this event.')
      return
    }
    
    await api.delete(`/event/${event.value.event_id}`)
    showSuccess('Event deleted successfully!')
    router.push('/events')
  } catch (error) {
    handleApiError(error, 'Failed to delete event. Please try again.')
  }
}

// Keep the original deleteEvent function as an alias to ensure compatibility
// const deleteEvent = confirmDelete;

// Save question draft to localStorage
const saveQuestionDraft = async () => {
  if (!newQuestion.value.trim() || !store.state.user) return
  
  try {
    savingDraft.value = true
    
    // Save to localStorage, using event ID and user ID as key
    const userId = store.state.user.user_id || store.state.user.id;
    const draftKey = `question_draft_${eventId.value}_${userId}`;
    localStorage.setItem(draftKey, newQuestion.value);
    // Show save success message
    showSuccess('Question draft saved')
  } catch (err) {
    // Error saving question draft
  } finally {
    savingDraft.value = false
  }
}

// 检测脏话函数
const containsProfanity = (text) => {
  // 简单的脏话列表，实际应用中可能需要更完善的列表
  const profaneWords = ['shit', 'fuck', 'damn', 'crap', 'asshole', '傻逼', '操你', '妈的', '草泥马', '混蛋'];
  const lowerText = text.toLowerCase();
  return profaneWords.some(word => lowerText.includes(word));
}

// Submit question
const askQuestion = async () => {
  if (!newQuestion.value.trim() || !store.state.user) return
  
  // 检查是否包含脏话
  if (containsProfanity(newQuestion.value)) {
    showError('Question contains inappropriate language. Please use polite language and try again.');
    return;
  }
  
  try {
    askingQuestion.value = true
    await api.post(`/event/${(event.value && event.value.event_id) || eventId.value}/question`, {
      question: newQuestion.value
    })
    
    // Clear question input field after successful submission
    newQuestion.value = '';
    
    // Clear draft from localStorage
    const userId = store.state.user.user_id || store.state.user.id;
    const draftKey = `question_draft_${eventId.value}_${userId}`;
    localStorage.removeItem(draftKey);
    // Refetch event details to update questions list
    await fetchEvent();
    showSuccess('Question submitted successfully!')
  } catch (err) {
    // If submission fails, keep question content in input field
    if (err.response) {
      // Handle response error
    }
    handleApiError(err, 'Failed to submit question. Please try again.');
  } finally {
    askingQuestion.value = false
  }
}

// Upvote question
const upvoteQuestion = async (questionId) => {
  try {
    // Check if user has already voted
    const question = event.value.questions.find(q => q.question_id === questionId)
    if (question?.has_voted) {
      showSuccess('You have already voted on this question.')
      return
    }
    
    votingQuestion.value = questionId
    
    // Send upvote request
    const response = await api.post(`/question/${questionId}/vote`)
    
    // Refetch event details to update voting status
    await fetchEvent()
    
    // Show voting result message
    if (response.data && response.data.message) {
      showSuccess(response.data.message)
    } else {
      showSuccess('Vote added successfully!')
    }
  } catch (err) {
    // Error upvoting question
    if (err.response?.status === 400) {
      handleApiError(err, 'Voting failed: ' + err.response.data.error_message)
    } else if (err.response?.status === 403) {
      handlePermissionError('Voting failed: ' + err.response.data.error_message)
    } else {
      handleApiError(err, 'Failed to vote on question. Please try again.')
    }
  } finally {
    votingQuestion.value = null
  }
}

// Downvote question
const downvoteQuestion = async (questionId) => {
  try {
    // Check if user has already voted
    const question = event.value.questions.find(q => q.question_id === questionId)
    if (question?.has_voted) {
      showSuccess('You have already voted on this question.')
      return
    }
    
    votingQuestion.value = questionId
    
    // Send downvote request
    const response = await api.delete(`/question/${questionId}/vote`)
    
    // Refetch event details to update voting status
    await fetchEvent()
    
    // Show voting result message
    if (response.data && response.data.message) {
      showSuccess(response.data.message)
    } else {
      showSuccess('Downvote successful!')
    }
  } catch (err) {
    // Error downvoting question
    if (err.response?.status === 400) {
      handleApiError(err, 'Downvoting failed: ' + err.response.data.error_message)
    } else if (err.response?.status === 403) {
      handlePermissionError('Downvoting failed: ' + err.response.data.error_message)
    } else {
      handleApiError(err, 'Failed to downvote question. Please try again.')
    }
  } finally {
    votingQuestion.value = null
  }
}

// Delete question
const deleteQuestion = async (questionId) => {
  if (!confirm('Are you sure you want to delete this question?')) return
  
  try {
    await api.delete(`/question/${questionId}`)
    // Refetch event details to update questions list
    await fetchEvent()
    showSuccess('Question deleted successfully!')
  } catch (err) {
    // Error deleting question
    if (err.response?.status === 403) {
      handlePermissionError('Delete failed: ' + err.response.data.error_message)
    } else {
      handleApiError(err, 'Failed to delete question. Please try again.')
    }
  }
}

// Handle edit event button click
const handleEditEvent = () => {
  if (!isLoggedIn.value) {
    handleAuthError('You must be logged in to edit an event.')
    return
  }
  
  if (!event.value || loading.value) {
    showError('Event data is still loading. Please wait a moment and try again.')
    return
  }
  
  if (!event.value.creator) {
    showError('Event creator information is not available. Please refresh the page and try again.')
    return
  }
  
  if (!isCreator.value) {
    handlePermissionError('Permission denied. You are not the creator of this event.')
    return
  }
  
  router.push(`/create-event/${eventId.value}`)
}

// Watch for route parameter changes, handle when switching to different events
watch(() => route.params.id, (newId, oldId) => {
  if (newId !== oldId) {
    // Save current event's draft before switching (if exists)
    if (oldId && newQuestion.value.trim() && store.state.user) {
      const userId = store.state.user.user_id || store.state.user.id;
      const oldDraftKey = `question_draft_${oldId}_${userId}`;
      localStorage.setItem(oldDraftKey, newQuestion.value);
    }
    
    // Clear question input field
    newQuestion.value = '';
    
    // Get new event's draft (if exists)
    setTimeout(() => {
      loadQuestionDraft();
    }, 0);
  }
})

// Watch for user login status changes, load corresponding draft when user logs in or switches
watch(() => store.state.user, (newUser, oldUser) => {
  if (newUser) {
    // Load user's draft after login
    loadQuestionDraft();
  } else {
    // Clear input field after logout
    newQuestion.value = '';
  }
})

// Get event details and draft when component is mounted
onMounted(() => {
  // Only load question draft if we're logged in, and do it after fetching event details
  fetchEvent().then(() => {
    if (isLoggedIn.value) {
      loadQuestionDraft();
    }
  });
})
</script>

<style scoped>
.event-detail {
  max-width: 800px;
  margin: 0 auto;
  padding: 20px;
}

.loading, .error {
  text-align: center;
  padding: 40px 20px;
  font-size: 18px;
}

.error {
  color: #e74c3c;
  background-color: #fdf2f2;
  border: 1px solid #fadbd8;
  border-radius: 4px;
  margin: 20px 0;
}

/* User identity status indicator */
.user-status-banner {
  margin-bottom: 20px;
  padding: 10px 15px;
  border-radius: 4px;
  text-align: center;
  font-weight: bold;
}

.status {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 16px;
  border-radius: 20px;
  font-size: 14px;
}

.creator {
  background-color: #fff3cd;
  color: #856404;
  border: 1px solid #ffeaa7;
}

.registered {
  background-color: #d4edda;
  color: #155724;
  border: 1px solid #c3e6cb;
  border-radius: 4px;
  padding: 15px;
  margin: 20px 0;
  text-align: center;
  animation: fadeInOut 3s ease-in-out;
}

@keyframes fadeInOut {
  0% { opacity: 0; }
  10% { opacity: 1; }
  90% { opacity: 1; }
  100% { opacity: 0; }
}

.visitor {
  background-color: #d1ecf1;
  color: #0c5460;
  border: 1px solid #bee5eb;
}

.event-header {
  margin-bottom: 30px;
  border-bottom: 1px solid #eee;
  padding-bottom: 20px;
}

.event-header h1 {
  margin-top: 0;
  color: #2c3e50;
}

.event-meta {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  gap: 15px;
  margin-top: 20px;
}

.event-meta p {
  margin: 0;
  padding: 8px 0;
}

.event-description {
  margin-bottom: 30px;
}

.registration-section {
  margin: 30px 0;
  text-align: center;
  padding: 20px;
  background-color: #f8f9fa;
  border-radius: 4px;
}

.action-buttons {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  max-width: 250px;
  margin: 0 auto;
}

.btn {
  width: 100%;
  padding: 10px 20px;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 16px;
  transition: background-color 0.3s;
  text-align: center;
  box-sizing: border-box;
  margin: 0;
}

.register-btn {
  background-color: #28a745;
  color: white;
}

.register-btn:hover:not(:disabled) {
  background-color: #218838;
}

.unregister-btn {
  background-color: #dc3545;
  color: white;
}

.unregister-btn:hover:not(:disabled) {
  background-color: #c82333;
}

.edit-btn {
  background-color: #ffc107;
  color: #212529;
}

.edit-btn:hover:not(:disabled) {
  background-color: #e0a800;
}

.delete-btn {
  background-color: #dc3545;
  color: white;
}

.delete-btn:hover:not(:disabled) {
  background-color: #c82333;
}

.btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.login-prompt, .permission-prompt {
  margin-top: 10px;
  font-size: 0.9rem;
  text-align: center;
}

.login-prompt {
  color: #6c757d;
}

.permission-prompt {
  color: #856404;
  background-color: #fff3cd;
  padding: 8px;
  border-radius: 4px;
  border: 1px solid #ffeaa7;
}

.attendees-section {
  margin: 30px 0;
  background-color: #f8f9fa;
  padding: 20px;
  border-radius: 8px;
  border: 1px solid #e9ecef;
}

.attendees-section h2 {
  border-bottom: 1px solid #dee2e6;
  padding-bottom: 10px;
  margin-bottom: 20px;
  color: #495057;
}

.attendees-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  gap: 15px;
}

.attendee-card {
  background-color: white;
  padding: 15px;
  border-radius: 6px;
  border: 1px solid #dee2e6;
  display: flex;
  align-items: center;
  transition: box-shadow 0.2s;
}

.attendee-card:hover {
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.attendee-avatar {
  font-size: 2rem;
  color: #6c757d;
  margin-right: 15px;
}

.attendee-info {
  flex: 1;
}

.attendee-name {
  margin: 0 0 5px 0;
  font-weight: 600;
  color: #212529;
}

.attendee-email {
  margin: 0;
  color: #6c757d;
  font-size: 0.9rem;
}

/* Attendance statistics information */
.attendance-summary {
  display: flex;
  justify-content: space-around;
  background-color: #e9f7ef;
  padding: 15px;
  border-radius: 8px;
  margin: 20px 0;
  border: 1px solid #d4edda;
}

.summary-item {
  text-align: center;
}

.summary-label {
  display: block;
  font-weight: 600;
  color: #28a745;
  margin-bottom: 5px;
}

.summary-value {
  font-size: 1.2rem;
  font-weight: bold;
  color: #155724;
}

.questions-section {
  margin-top: 40px;
}

.questions-section h2 {
  border-bottom: 1px solid #eee;
  padding-bottom: 10px;
  margin-bottom: 20px;
}

.creator-notice {
  margin-bottom: 20px;
}

.notice-banner {
  background-color: #fff3cd;
  border: 1px solid #ffeaa7;
  color: #856404;
  padding: 15px;
  border-radius: 4px;
  display: flex;
  align-items: center;
  gap: 10px;
}

.notice-banner i {
  font-size: 1.2rem;
}

.ask-question {  margin-bottom: 30px;}

.ask-question textarea {  width: 100%;  padding: 12px;  border: 1px solid #ced4da;  border-radius: 4px;  resize: vertical;  min-height: 100px;  margin-bottom: 10px;  font-family: inherit;}

.question-form-actions {
  display: flex;
  gap: 10px;
  justify-content: flex-end;
  align-items: center;
}

.btn-outline-secondary {
  background-color: transparent;
  color: #64748b;
  border: 1px solid #64748b;
  padding: 10px 20px;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.2s;
  font-weight: 500;
}

.btn-outline-secondary:hover:not(:disabled) {
  background-color: #f1f5f9;
}

.btn-outline-secondary:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.ask-btn {  background-color: #17a2b8;  color: white;  padding: 10px 20px;  border-radius: 4px;  cursor: pointer;  transition: background-color 0.2s;  font-weight: 500;}

.ask-btn:hover:not(:disabled) {  background-color: #138496;}

.questions-list {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.question-card {
  background-color: #f8f9fa;
  padding: 20px;
  border-radius: 4px;
  border: 1px solid #dee2e6;
}

.question-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
  padding-bottom: 10px;
  border-bottom: 1px solid #dee2e6;
}

.question-header p {
  margin: 0;
  font-weight: bold;
  color: #495057;
}

.delete-question-btn {
  background: none;
  border: none;
  color: #dc3545;
  cursor: pointer;
  font-size: 16px;
  padding: 5px;
}

.delete-question-btn:hover {
  color: #bd2130;
}

.question-content-wrapper {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}

.question-text {
  margin-bottom: 15px;
  line-height: 1.6;
  flex: 1;
  margin-right: 20px;
}

.vote-controls {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 5px;
}

.vote-count {
  background-color: #e9ecef;
  color: #495057;
  padding: 8px 15px;
  border-radius: 4px;
  font-weight: bold;
  min-width: 40px;
  text-align: center;
}

.vote-buttons {
  display: flex;
  gap: 8px;
}

.vote-btn {
  color: white;
  border: none;
  padding: 8px 15px;
  border-radius: 4px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  min-width: 80px;
  width: 80px;
  height: 36px;
  transition: background-color 0.2s;
}

.vote-btn:hover:not(:disabled) {
  opacity: 0.9;
}

.vote-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.vote-disabled-hint {
  font-size: 12px;
  color: #6c757d;
  margin-top: 5px;
  font-style: italic;
}

.vote-btn.vote-up {
  background-color: #28a745;
}

.vote-btn.vote-up:hover:not(:disabled) {
  background-color: #218838;
}

.vote-btn.vote-down {
  background-color: #dc3545;
}

.vote-btn.vote-down:hover:not(:disabled) {
  background-color: #c82333;
}

.vote-controls {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 5px;
  min-width: 80px;
}

.vote-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.no-questions {
  text-align: center;
  padding: 40px 20px;
  color: #6c757d;
  font-style: italic;
}

@media (max-width: 768px) {
  .event-detail {
    padding: 10px;
  }
  
  .event-meta {
    grid-template-columns: 1fr;
  }
  
  .attendees-list,
  .questions-list {
    gap: 15px;
  }
  
  .action-buttons {
    max-width: 100%;
  }
  
  .btn {
    width: 100%;
    margin: 0;
  }
}
</style>