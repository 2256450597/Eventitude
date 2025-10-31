<template>
  <div class="drafts-view">
    <div class="drafts-container">
      <h1>Saved Drafts</h1>
      
      <div class="create-draft-container" v-if="!loading && drafts.length > 0">
        <button class="btn btn-primary" @click="router.push('/create-event')">
          Create Draft
        </button>
      </div>
      
      <div v-if="loading" class="loading">Loading drafts...</div>
      
      <div v-else-if="error.message" class="alert alert-danger">
        {{ error.message }}
      </div>
      
      <div v-else-if="drafts.length === 0" class="empty-state">
        <p>You don't have any saved drafts yet.</p>
        <button class="btn btn-primary" @click="router.push('/create-event')">
          Create New Draft
        </button>
      </div>
      
      <div v-else class="drafts-list">
        <div 
          v-for="draft in drafts" 
          :key="draft.id" 
          class="draft-card"
        >
          <div class="draft-header">
            <h3>{{ draft.title || 'Untitled Event' }}</h3>
            <div class="draft-meta">
              <span>Updated: {{ formatDate(draft.updated_at) }}</span>
            </div>
          </div>
          
          <div class="draft-content">
            <p v-if="draft.data.description" class="draft-description">
              {{ truncateText(draft.data.description, 100) }}
            </p>
            <div class="draft-info">
              <div v-if="draft.data.location" class="info-item">
                <strong>Location:</strong> {{ draft.data.location }}
              </div>
              <div v-if="draft.data.start_time" class="info-item">
                <strong>Start Time:</strong> {{ formatDateTime(draft.data.start_time) }}
              </div>
            </div>
          </div>
          
          <div class="draft-actions">
            <button 
              class="btn btn-outline-primary" 
              @click="continueEditing(draft.id)"
              :disabled="loadingActions"
            >
              Continue Editing
            </button>
            <button 
              class="btn btn-outline-danger" 
              @click="confirmDelete(draft.id)"
              :disabled="loadingActions"
            >
              Delete
            </button>
          </div>
        </div>
      </div>
      
      <!-- Delete Confirmation Modal -->
      <div v-if="showDeleteModal" class="modal-overlay" @click.self="cancelDelete">
        <div class="modal-content">
          <h3>Confirm Delete</h3>
          <p>Are you sure you want to delete this draft? This action cannot be undone.</p>
          <div class="modal-actions">
            <button class="btn btn-secondary" @click="cancelDelete">Cancel</button>
            <button class="btn btn-danger" @click="deleteDraft" :disabled="loadingActions">
              {{ loadingActions ? 'Deleting...' : 'Delete Draft' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import draftManager from '../utils/draftManager'
import useErrorHandler from '../composables/useErrorHandler'

export default {
  name: 'DraftsView',
  setup() {
    const router = useRouter()
    const drafts = ref([])
    const eventDrafts = ref([])
    const questionDrafts = ref([])
    const loading = ref(false)
    const loadingActions = ref(false)
    const showDeleteModal = ref(false)
    const draftToDelete = ref(null)
    
    // Use error handling composable
    const { error, showError } = useErrorHandler()
    
    // Load all drafts
    const loadDrafts = () => {
      loading.value = true
      error.value.message = ''
      try {
        drafts.value = draftManager.getUserDrafts()
      } catch (err) {
        console.error('Error loading drafts:', err)
        showError('Failed to load drafts. Please try again.')
      } finally {
        loading.value = false
      }
    }
    
    // Format date
    const formatDate = (dateString) => {
      const date = new Date(dateString)
      return new Intl.DateTimeFormat('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      }).format(date)
    }
    
    // Format date time
    const formatDateTime = (dateString) => {
      const date = new Date(dateString)
      return new Intl.DateTimeFormat('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      }).format(date)
    }
    
    // Truncate text
    const truncateText = (text, maxLength) => {
      if (!text || text.length <= maxLength) return text
      return text.substring(0, maxLength) + '...'
    }
    
    // Already defined above
    
    // Continue editing event draft
     const continueEditing = (draftId) => {
       router.push({ path: '/create-event', query: { draftId: draftId } })
    }
    
    // Continue editing question draft
    const continueQuestionDraft = (draft) => {
      // Navigate to corresponding event details page, passing question draft ID as query parameter
      router.push({ 
        path: `/event/${draft.data.event_id}`, 
        query: { questionDraftId: draft.id } 
      })
    }
    
    // Confirm deletion
     const confirmDelete = (draftId) => {
       draftToDelete.value = draftId
       showDeleteModal.value = true
    }
    
    // Cancel deletion
    const cancelDelete = () => {
      showDeleteModal.value = false
      draftToDelete.value = null
    }
    
    // Delete draft
    const deleteDraft = async () => {
      if (!draftToDelete.value) return
      
      loadingActions.value = true
      try {
        draftManager.deleteDraft(draftToDelete.value)
        loadDrafts() // Reload drafts list
        cancelDelete()
      } catch (err) {
        console.error('Error deleting draft:', err)
        showError('Failed to delete draft. Please try again.')
      } finally {
        loadingActions.value = false
      }
    }
    
    onMounted(() => {
      loadDrafts()
    })
    
    return {
      drafts,
      loading,
      loadingActions,
      error,
      showDeleteModal,
      router,
      formatDate,
      formatDateTime,
      truncateText,
      continueEditing,
      confirmDelete,
      cancelDelete,
      deleteDraft
    }
  }
}
</script>

<style scoped>
.drafts-view {
  padding: 20px;
  max-width: 1200px;
  margin: 0 auto;
}

.drafts-container {
  background-color: white;
  border-radius: 8px;
  padding: 30px;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
}

h1 {
  margin-bottom: 20px;
  color: #333;
  text-align: center;
}

.create-draft-container {
  text-align: center;
  margin-bottom: 30px;
}

.loading, .empty-state {
  text-align: center;
  padding: 40px 20px;
  color: #666;
}

.empty-state p {
  margin-bottom: 20px;
  font-size: 1.1rem;
}

.drafts-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
  gap: 20px;
}

.draft-card {
  background: white;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  padding: 20px;
  margin-bottom: 20px;
  transition: transform 0.2s, box-shadow 0.2s;
  position: relative;
}

/* Draft badges */
.draft-badge {
  position: absolute;
  top: 10px;
  right: 10px;
  padding: 4px 12px;
  border-radius: 16px;
  font-size: 12px;
  font-weight: 600;
  text-transform: uppercase;
}

.event-badge {
  background-color: #e3f2fd;
  color: #1565c0;
}

.question-badge {
  background-color: #f3e5f5;
  color: #7b1fa2;
}

/* Question draft specific styling */
.draft-question {
  background-color: #f8f9fa;
  padding: 12px;
  border-left: 4px solid #64748b;
  border-radius: 4px;
  font-style: italic;
  margin-bottom: 15px;
  white-space: pre-line;
}

.draft-card:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  transform: translateY(-2px);
}

.draft-header h3 {
  margin: 0 0 10px 0;
  color: #333;
}

.draft-meta {
  font-size: 0.9rem;
  color: #666;
  margin-bottom: 15px;
}

.draft-content {
  margin-bottom: 20px;
}

.draft-description {
  margin: 0 0 15px 0;
  color: #555;
  line-height: 1.5;
}

.draft-info {
  font-size: 0.9rem;
}

.info-item {
  margin-bottom: 8px;
  color: #666;
}

.draft-actions {
  display: flex;
  gap: 10px;
  justify-content: flex-end;
}

.btn {
  padding: 8px 16px;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 0.9rem;
  transition: background-color 0.2s;
}

.btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn-primary {
  background-color: #4a90e2;
  color: white;
}

.btn-primary:hover:not(:disabled) {
  background-color: #357abd;
}

.btn-secondary {
  background-color: #e0e0e0;
  color: #333;
}

.btn-secondary:hover:not(:disabled) {
  background-color: #d0d0d0;
}

.btn-outline-primary {
  background-color: transparent;
  border: 1px solid #4a90e2;
  color: #4a90e2;
}

.btn-outline-primary:hover:not(:disabled) {
  background-color: #4a90e2;
  color: white;
}

.btn-outline-danger {
  background-color: transparent;
  border: 1px solid #e74c3c;
  color: #e74c3c;
}

.btn-outline-danger:hover:not(:disabled) {
  background-color: #e74c3c;
  color: white;
}

.btn-danger {
  background-color: #e74c3c;
  color: white;
}

.btn-danger:hover:not(:disabled) {
  background-color: #c0392b;
}

/* Modal Styles */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
}

.modal-content {
  background-color: white;
  padding: 30px;
  border-radius: 8px;
  width: 90%;
  max-width: 500px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.2);
}

.modal-content h3 {
  margin: 0 0 15px 0;
  color: #333;
}

.modal-content p {
  margin: 0 0 25px 0;
  color: #555;
}

.modal-actions {
  display: flex;
  gap: 15px;
  justify-content: flex-end;
}

@media (max-width: 768px) {
  .drafts-view {
    padding: 10px;
  }
  
  .drafts-container {
    padding: 20px;
  }
  
  .drafts-list {
    grid-template-columns: 1fr;
  }
  
  .draft-actions {
    flex-direction: column;
  }
  
  .draft-actions .btn {
    width: 100%;
  }
}
</style>