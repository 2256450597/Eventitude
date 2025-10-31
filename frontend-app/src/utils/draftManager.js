// Draft management tool class - used to handle event drafts in local storage

const DRAFTS_STORAGE_KEY = 'event_drafts';

class DraftManager {
  constructor() {
    this.drafts = this.loadDrafts();
  }

  // Load all drafts from local storage
  loadDrafts() {
    try {
      const stored = localStorage.getItem(DRAFTS_STORAGE_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.error('Error loading drafts from localStorage:', error);
      return [];
    }
  }

  // Save drafts to local storage
  saveDrafts() {
    try {
      localStorage.setItem(DRAFTS_STORAGE_KEY, JSON.stringify(this.drafts));
    } catch (error) {
      console.error('Error saving drafts to localStorage:', error);
      throw new Error('Failed to save draft');
    }
  }

  // Get current logged-in user ID
  getCurrentUserId() {
    try {
      const user = localStorage.getItem('user');
      if (user) {
        const userData = JSON.parse(user);
        return userData.user_id || userData.id || null;
      }
      return null;
    } catch (error) {
      console.error('Error getting current user ID:', error);
      return null;
    }
  }

  // Create new draft
  createDraft(draftData) {
    const userId = this.getCurrentUserId();
    if (!userId) {
      throw new Error('User not logged in. Please log in to save drafts.');
    }

    const draft = {
      id: Date.now().toString(),
      title: draftData.name || 'Untitled Event',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      user_id: userId, // Associate with current user ID
      data: { ...draftData }
    };

    this.drafts.unshift(draft); // Add to the beginning of the list
    this.saveDrafts();
    return draft;
  }

  // Update existing draft
  updateDraft(draftId, draftData) {
    const index = this.drafts.findIndex(d => d.id === draftId);
    if (index === -1) {
      throw new Error('Draft not found');
    }

    // Check if current user has permission to update this draft
    const userId = this.getCurrentUserId();
    if (this.drafts[index].user_id !== userId) {
      throw new Error('You do not have permission to update this draft');
    }

    this.drafts[index] = {
      ...this.drafts[index],
      title: draftData.name || this.drafts[index].title,
      updated_at: new Date().toISOString(),
      data: { ...draftData }
    };

    this.saveDrafts();
    return this.drafts[index];
  }

  // Get single draft
  getDraft(draftId) {
    const draft = this.drafts.find(d => d.id === draftId) || null;
    if (draft) {
      // Check if current user has permission to view this draft
      const userId = this.getCurrentUserId();
      if (draft.user_id !== userId) {
        return null; // No permission to view
      }
    }
    return draft;
  }

  // Get all drafts for current user
  getUserDrafts() {
    const userId = this.getCurrentUserId();
    if (!userId) {
      return []; // Return empty array for non-logged-in users
    }
    return this.drafts.filter(draft => draft.user_id === userId);
  }

  // Get all drafts (for management purposes only, should use getUserDrafts in practice)
  getAllDrafts() {
    return [...this.drafts]; // Return copy to avoid direct modification
  }

  // Delete draft
  deleteDraft(draftId) {
    const index = this.drafts.findIndex(d => d.id === draftId);
    if (index === -1) {
      throw new Error('Draft not found');
    }

    // Check if current user has permission to delete this draft
    const userId = this.getCurrentUserId();
    if (this.drafts[index].user_id !== userId) {
      throw new Error('You do not have permission to delete this draft');
    }

    this.drafts.splice(index, 1);
    this.saveDrafts();
    return true;
  }

  // Clear all drafts for current user
  clearUserDrafts() {
    const userId = this.getCurrentUserId();
    if (!userId) {
      return; // Do not execute operation for non-logged-in users
    }
    this.drafts = this.drafts.filter(draft => draft.user_id !== userId);
    this.saveDrafts();
  }

  // Clear all drafts (for management purposes only)
  clearAllDrafts() {
    this.drafts = [];
    this.saveDrafts();
  }

  // Check if current user has drafts
  hasUserDrafts() {
    const userId = this.getCurrentUserId();
    if (!userId) {
      return false; // Return false for non-logged-in users
    }
    return this.drafts.some(draft => draft.user_id === userId);
  }

  // Check if there are drafts (all users)
  hasDrafts() {
    return this.drafts.length > 0;
  }
}

// 导出单例
export default new DraftManager();