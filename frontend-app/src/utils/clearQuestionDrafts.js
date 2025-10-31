// Utility function for clearing question drafts

/**
 * Clear all question drafts for a specific user
 * @param {string} userId - User ID
 */
export function clearUserQuestionDrafts(userId) {
  try {
    // Get all localStorage keys
    const keys = Object.keys(localStorage);
    
    // Filter out question draft related keys
    const questionDraftKeys = keys.filter(key => 
      key.startsWith('question_draft_') && key.includes(`_${userId}`)
    );
    
    // Remove all matching keys
    questionDraftKeys.forEach(key => {
      localStorage.removeItem(key);
      console.log(`Removed question draft: ${key}`);
    });
    
    console.log(`Cleared ${questionDraftKeys.length} question drafts for user ${userId}`);
    return questionDraftKeys.length;
  } catch (error) {
    console.error('Error clearing question drafts:', error);
    return 0;
  }
}

/**
 * Clear all question drafts (for development and debugging)
 */
export function clearAllQuestionDrafts() {
  try {
    const keys = Object.keys(localStorage);
    const questionDraftKeys = keys.filter(key => key.startsWith('question_draft_'));
    
    questionDraftKeys.forEach(key => {
      localStorage.removeItem(key);
      console.log(`Removed question draft: ${key}`);
    });
    
    console.log(`Cleared all ${questionDraftKeys.length} question drafts`);
    return questionDraftKeys.length;
  } catch (error) {
    console.error('Error clearing all question drafts:', error);
    return 0;
  }
}

/**
 * Automatically clear question drafts when user logs out
 */
export function setupQuestionDraftCleanupOnLogout(store) {
  // Listen to store's logout operation
  const originalLogout = store.logout;
  
  store.logout = function() {
    // Clear question drafts before logout
    if (store.state.user) {
      const userId = store.state.user.user_id || store.state.user.id;
      clearUserQuestionDrafts(userId);
    }
    
    // Call the original logout method
    return originalLogout.call(this);
  };
}