// Auto-save draft management tool

import draftManager from './draftManager'

class AutoSaveManager {
  constructor() {
    this.timer = null
    this.saveInterval = 30000 // Default 30 seconds auto-save interval
    this.lastSaveTime = 0
    this.currentDraftId = null
  }

  // Start auto-save
  start(formData, draftId, onSaveCallback = null) {
    // Clear existing timer
    this.stop()
    
    this.currentDraftId = draftId
    
    this.timer = setInterval(() => {
      // Check if there is content to save
      if (formData && (formData.name || formData.description || formData.location)) {
        const now = Date.now()
        // Ensure there is content change or time since last save exceeds interval
        if (now - this.lastSaveTime >= this.saveInterval) {
          this.saveDraft(formData, onSaveCallback)
        }
      }
    }, 5000) // Check every 5 seconds
  }

  // Stop auto-save
  stop() {
    if (this.timer) {
      clearInterval(this.timer)
      this.timer = null
    }
    this.currentDraftId = null
  }

  // Manually trigger save
  async saveDraft(formData, onSaveCallback = null) {
    try {
      let draftId = this.currentDraftId
      
      if (draftId) {
        // Update existing draft
        draftManager.updateDraft(draftId, formData)
      } else {
        // Create new draft
        const draft = draftManager.createDraft(formData)
        draftId = draft.id
        this.currentDraftId = draftId
      }
      
      this.lastSaveTime = Date.now()
      
      // If callback function provided, call it
      if (onSaveCallback) {
        onSaveCallback(draftId)
      }
      
      return draftId
    } catch (error) {
      console.error('Auto-save failed:', error)
      return null
    }
  }

  // Set save interval (milliseconds)
  setSaveInterval(interval) {
    if (interval > 0) {
      this.saveInterval = interval
    }
  }

  // Get last save time
  getLastSaveTime() {
    return this.lastSaveTime
  }

  // Get current draft ID
  getCurrentDraftId() {
    return this.currentDraftId
  }

  // Reset state
  reset() {
    this.stop()
    this.lastSaveTime = 0
    this.currentDraftId = null
  }
}

// Export singleton
export default new AutoSaveManager()