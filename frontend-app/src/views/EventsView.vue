<template>
  <div class="events">
    <div class="events-header">
      <!-- Title and button row -->
      <div class="header-top">
        <h1>Events</h1>
        <router-link to="/create-event" class="btn btn-primary" v-if="isLoggedIn">+ Create New Event</router-link>
      </div>
      
      <!-- Subtitle -->
      <p class="subtitle">Browse and view all events</p>
      
      <!-- Floating search and category area - unified sticker floating effect -->
      <div class="floating-search-filter-container">
        <!-- Large size search bar -->
        <div class="search-section">
          <input 
            type="text" 
            v-model="searchQuery" 
            placeholder="Search event title or description" 
            class="search-input-large"
            @input="handleSearch"
          />
        </div>
        
        <!-- Category section - retained in sticker effect -->
        <div class="category-section">
          <!-- Event type classification based on keywords -->
          <div class="category-buttons">
            <span class="category-label">Event Types:</span>
            <button 
              class="category-btn"
              :class="{ active: keywordCategory === '' }"
              @click="setKeywordCategory(''); setCategoryFilter('')"
            >
              ALL
            </button>
            <button 
              class="category-btn"
              :class="{ active: keywordCategory === 'medical' }"
              @click="setKeywordCategory('medical'); setCategoryFilter('')"
            >
              Medical
            </button>
            <button 
              class="category-btn"
              :class="{ active: keywordCategory === 'tech' }"
              @click="setKeywordCategory('tech'); setCategoryFilter('')"
            >
              Tech
            </button>
            <button 
              class="category-btn"
              :class="{ active: keywordCategory === 'finance' }"
              @click="setKeywordCategory('finance'); setCategoryFilter('')"
            >
              Finance
            </button>
            <button 
              class="category-btn"
              :class="{ active: keywordCategory === 'management' }"
              @click="setKeywordCategory('management'); setCategoryFilter('')"
            >
              Management
            </button>
            <button 
              class="category-btn"
              :class="{ active: keywordCategory === 'education' }"
              @click="setKeywordCategory('education'); setCategoryFilter('')"
            >
              Education
            </button>
            <button 
              class="category-btn"
              :class="{ active: keywordCategory === 'other' }"
              @click="setKeywordCategory('other'); setCategoryFilter('')"
            >
              Other
            </button>
          </div>
        </div>
      </div>
      
      <!-- Filter and sort dropdown menus - moved to the left below the sticker effect -->
      <div class="select-controls">
        <select v-model="filterStatus" @change="handleFilter" class="filter-select">
          <option value="">All Events</option>
          <option value="OPEN">Open for Registration</option>
          <option value="MY_EVENTS">My Events</option>
          <option value="ATTENDING">Attending</option>
          <option value="ARCHIVE">Archive</option>
        </select>
        
        <select v-model="sortBy" @change="handleSort" class="sort-select">
          <option value="name">Name</option>
          <option value="start_time">Date</option>
        </select>
      </div>
    </div>
    
    <div v-if="loading" class="loading">
      Loading events...
    </div>
    
    <div v-else-if="error.message" class="alert alert-danger">
      {{ error.message }}
    </div>
    
    <div v-else>
      <div v-if="filteredEvents.length === 0" class="no-events">
        <p>No events found. {{ searchQuery ? 'Try a different search.' : 'Be the first to create one!' }}</p>
        <router-link to="/create-event" class="btn" v-if="isLoggedIn">Create Event</router-link>
      </div>
      
      <div v-else class="events-grid">
        <EventCard 
          v-for="event in filteredEvents" 
          :key="event.id" 
          :event="event"
          :show-status="true"
          @click="event.close_registration !== -1 && goToEvent(event.id)"
        />
      </div>
    </div>
  </div>
</template>

<script>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useStore } from '../store'
import api from '../utils/api'
import EventCard from '../components/EventCard.vue'
import useErrorHandler from '../composables/useErrorHandler'

export default {
  name: 'EventsView',
  components: {
    EventCard
  },
  setup() {
    const router = useRouter()
    const store = useStore()
    
    const events = ref([])
    const categories = ref([])
    const loading = ref(true)
    const loadingCategories = ref(true)
    const searchQuery = ref('')
    const filterStatus = ref('')
    const filterCategory = ref('')
    const keywordCategory = ref('')
    const sortBy = ref('name')
    let searchTimeout = null
    
    // Use error handling composable
    const { error, handleApiError } = useErrorHandler()
    
    // Define keyword lists for each category
    const categoryKeywords = {
      tech: ['Engineer', 'Developer', 'Programmer', 'Software', 'Technical', 'IT', 'Database', 'Network', 'AI', 'Machine Learning', 'Coding', 'Web', 'Frontend', 'Backend', 'Fullstack', 'DevOps', 'System', 'Analysis'],
      medical: ['Nurse', 'Health', 'Clinical', 'Doctor', 'Medical', 'Hospital', 'Patient', 'Pharmacy', 'Pharmaceutical', 'Medicine', 'Healthcare', 'Physician', 'Surgeon', 'Therapist', 'Dental', 'Veterinary'],
      finance: ['Accountant', 'Financial', 'Account', 'Finance', 'Banking', 'Investment', 'Investor', 'Economics', 'Economist', 'Trading', 'Stock', 'Market', 'Wealth', 'Tax', 'Audit', 'Budget', 'Sales', '顾问', '财务顾问', '付款', '协调员', '销售代表', '销售总监', 'payment', 'adjustment', 'payment adjustment coordinator'],
      management: ['Manager', 'Director', 'Coordinator', 'Executive', 'Lead', 'Chief', 'Officer', 'Supervisor', 'Team Lead', 'Head', 'Administration', 'Admin', 'Operations', 'HR', 'Human Resources', '助力经理', '人力资源助理', '招聘经理', '招聘人员', 'Recruiter'],
      education: ['Teacher', 'Professor', 'Librarian', 'Lecture', 'Education', 'Academic', 'School', 'University', 'College', 'Student', 'Classroom', 'Curriculum', 'Learning', 'Tutor', 'Training']
    }
    
    // Determine event type based on event name and description
    const categorizeEvent = (event) => {
      const name = event.name || ''
      const description = event.description || ''
      const nameLower = name.toLowerCase()
      const textLower = (name + ' ' + description).toLowerCase()
      
      console.log('Categorizing event:', name, 'text:', textLower)
      
      // First check management keywords to ensure job titles are prioritized
      if (categoryKeywords.management) {
        for (const keyword of categoryKeywords.management) {
          const keywordLower = keyword.toLowerCase()
          // Use simple and direct matching logic, supporting Chinese and English keywords
          if (nameLower.includes(keywordLower) || 
              textLower.includes(keywordLower)) {
            console.log('Management match found:', keyword)
            return 'management'
          }
        }
      }
      
      // Then check education keywords
      if (categoryKeywords.education) {
        for (const keyword of categoryKeywords.education) {
          const keywordLower = keyword.toLowerCase()
          // Check if name exactly matches or contains keyword
          if (nameLower === keywordLower || nameLower.includes(' ' + keywordLower) || nameLower.startsWith(keywordLower + ' ') || nameLower.includes(keywordLower + ' ')) {
            console.log('Education match found in name:', keyword)
            return 'education'
          }
          // Check if entire text contains keyword
          if (textLower.includes(keywordLower)) {
            console.log('Education match found in text:', keyword)
            return 'education'
          }
        }
      }
      
      // Next prioritize checking medical keywords to ensure clinical experts and research nurses are classified as medical
      if (categoryKeywords.medical) {
        for (const keyword of categoryKeywords.medical) {
          const keywordLower = keyword.toLowerCase()
          // Enhanced keyword matching logic, supporting more flexible matching methods
          if (nameLower === keywordLower || 
              nameLower.includes(' ' + keywordLower) || 
              nameLower.startsWith(keywordLower + ' ') || 
              nameLower.includes(keywordLower + ' ') ||
              textLower.includes(keywordLower)) {
            console.log('Medical match found:', keyword)
            return 'medical'
          }
        }
      }
      
      // Then prioritize checking finance keywords to ensure sales directors, financial advisors, etc. are classified as finance
      if (categoryKeywords.finance) {
        for (const keyword of categoryKeywords.finance) {
          const keywordLower = keyword.toLowerCase()
          // Enhanced keyword matching logic, supporting both Chinese and English keywords
          if (nameLower.includes(keywordLower) || 
              textLower.includes(keywordLower)) {
            console.log('Finance match found:', keyword)
            return 'finance'
          }
        }
      }
      
      // Management keywords have already been checked at the beginning, no need to repeat here
      // Then check other categories in order
      for (const [category, keywords] of Object.entries(categoryKeywords)) {
        // Skip categories that have already been checked
          if (category === 'education' || category === 'medical' || category === 'finance' || category === 'management') continue;
        
        for (const keyword of keywords) {
          const keywordLower = keyword.toLowerCase()
          // Check if name exactly matches or contains keyword
          if (nameLower === keywordLower || nameLower.includes(' ' + keywordLower) || nameLower.startsWith(keywordLower + ' ') || nameLower.includes(keywordLower + ' ')) {
            console.log('Match found in name:', keyword, 'for category:', category)
            return category
          }
          // Check if entire text contains keyword
          if (textLower.includes(keywordLower)) {
            console.log('Match found in text:', keyword, 'for category:', category)
            return category
          }
        }
      }
      
      console.log('No match found, returning other')
      return 'other'
    }
    
    const setKeywordCategory = (category) => {
      keywordCategory.value = category
    }
    
    const isLoggedIn = computed(() => store.state.user !== null)
    
    const fetchCategories = async () => {
      loadingCategories.value = true
      try {
        const response = await api.get('/categories')
        console.log('Categories API response:', response.data)
        if (response.data && response.data.data) {
          categories.value = response.data.data
          console.log('Loaded categories:', categories.value)
        } else {
          console.log('No categories data found')
        }
      } catch (err) {
        console.error('Error fetching categories:', err)
        // Categories are not critical, so we don't show an error message to user
      } finally {
        loadingCategories.value = false
      }
    }
    
    const fetchEvents = async (searchParams = {}) => {
      loading.value = true
      error.value.message = ''
      
      try {
        // Build search parameters
        const params = new URLSearchParams()
        
        console.log('fetchEvents searchParams:', searchParams)
        
        if (searchParams.q) {
          params.append('q', searchParams.q)
        }
        
        if (searchParams.status) {
          params.append('status', searchParams.status)
        }
        
        if (searchParams.category) {
          params.append('category', searchParams.category)
          console.log('Added category parameter:', searchParams.category)
        } else {
          console.log('No category parameter added')
        }
        
        // 设置较大的limit以获取所有事件
        params.append('limit', searchParams.limit || 100)
        
        if (searchParams.offset) {
          params.append('offset', searchParams.offset)
        }
        
        console.log('Final URL params:', params.toString())
        
        // Call search API, add timestamp to avoid caching
        const timestamp = Date.now();
        const cacheBusterParams = params.toString() + `&_t=${timestamp}`;
        const response = await api.get(`/search?${cacheBusterParams}`)
        
        // Ensure event objects have correct id field, handle backend returned event_id
        events.value = (response.data || []).map(event => ({
          ...event,
          id: event.event_id, // 使用event_id作为id
          // Check if current user is the creator of the event
          is_creator: store.state.user && event.creator && 
                      store.state.user.id === event.creator.creator_id
        }))
        
        // Debug log: display number of events retrieved and archived event information
        console.log('📋 获取到的事件总数:', events.value.length)
        const archivedEvents = events.value.filter(event => event.close_registration === -1)
        console.log('📋 归档事件数量:', archivedEvents.length)
        if (archivedEvents.length > 0) {
          console.log('📋 归档事件详情:', archivedEvents.map(e => ({
            id: e.id,
            name: e.name,
            close_registration: e.close_registration
          })))
        }
      } catch (err) {
        handleApiError(err, 'Failed to load events. Please try again later.')
        console.error('Error fetching events:', err)
      } finally {
        loading.value = false
      }
    }
    
    const filteredEvents = computed(() => {
      let result = [...events.value]
      
      // Filter events based on status
      if (filterStatus.value) {
        switch (filterStatus.value) {
          case 'OPEN':
            // Events open for registration (close_registration is not -1)
            result = result.filter(event => event.close_registration !== -1)
            break
          case 'MY_EVENTS':
            // Events created by current user
            result = result.filter(event => event.is_creator)
            break
          case 'ATTENDING':
            // Events the current user is attending
            result = result.filter(event => event.is_registered)
            break
          case 'ARCHIVE':
            // Archived events (close_registration is -1)
            result = result.filter(event => event.close_registration === -1)
            console.log('📋 归档事件过滤结果:', result.length, '个事件')
            if (result.length > 0) {
              console.log('📋 归档事件详情:', result.map(e => ({
                id: e.id,
                name: e.name,
                close_registration: e.close_registration
              })))
            }
            break
          default:
            // Default: show all events
            break
        }
      }
      
      // 基于关键词的事件类型过滤
      if (keywordCategory.value) {
        result = result.filter(event => {
          const eventCategory = categorizeEvent(event)
          return eventCategory === keywordCategory.value
        })
      }
      
      // Apply sorting
      result.sort((a, b) => {
        if (sortBy.value === 'name') {
          return a.name.localeCompare(b.name)
        } else if (sortBy.value === 'start_time') {
          return a.start - b.start
        }
        return 0
      })
      
      return result
    })
    
    const handleSearch = () => {
      // Use debounce to optimize search performance
      clearTimeout(searchTimeout)
      searchTimeout = setTimeout(() => {
        fetchEvents({ 
          q: searchQuery.value,
          status: filterStatus.value,
          category: filterCategory.value ? parseInt(filterCategory.value) : ''
        })
      }, 300)
    }
    
    const setCategoryFilter = (categoryId) => {
      // Ensure the value type matches the type compared in the template
      filterCategory.value = categoryId === 'uncategorized' ? 'uncategorized' : (categoryId ? categoryId.toString() : '')
      handleFilter()
    }
    
    const handleFilter = () => {
      console.log('filterCategory.value:', filterCategory.value, 'type:', typeof filterCategory.value)
      // When preparing parameters for API call, convert category to appropriate type
      let categoryParam = ''
      if (filterCategory.value === 'uncategorized') {
        categoryParam = 'uncategorized'
      } else if (filterCategory.value) {
        categoryParam = parseInt(filterCategory.value)
      }
      
      fetchEvents({ 
        q: searchQuery.value,
        status: filterStatus.value,
        category: categoryParam
      })
    }
    
    const handleSort = () => {
      // Sort is handled by the computed property
    }
    
    const truncateDescription = (description) => {
      if (!description) return ''
      return description.length > 100 ? description.substring(0, 100) + '...' : description
    }
    
    const formatDate = (dateString) => {
      const options = { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }
      return new Date(dateString).toLocaleDateString(undefined, options)
    }
    
    const goToEvent = (eventId) => {
      router.push(`/event/${eventId}`)
    }
    
    onMounted(async () => {
      await fetchCategories()
      fetchEvents()
    })
    
    return {
      events,
      categories,
      loading,
      loadingCategories,
      error,
      searchQuery,
      filterStatus,
      filterCategory,
      keywordCategory,
      sortBy,
      isLoggedIn,
      filteredEvents,
      handleSearch,
      handleFilter,
      handleSort,
      truncateDescription,
      formatDate,
      goToEvent,
      setCategoryFilter,
      setKeywordCategory
    }
  }
}
</script>

<style scoped>
.events {
  max-width: 1200px;
  margin: 0 auto;
  padding: 20px;
}

.events-header {
  margin-bottom: 30px;
}

.events-header h1 {
  margin: 0;
}

.header-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 5px;
  width: 100%;
}

.subtitle {
  color: #666;
  margin-bottom: 15px;
  font-size: 1rem;
  margin-top: 0;
}

/* Unified floating search and category area - sticker effect */
.floating-search-filter-container {
  background-color: white;
  border-radius: 12px;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.1);
  padding: 20px;
  margin-bottom: 20px;
  margin-left: auto;
  margin-right: auto;
  max-width: 1200px;
  width: 100%;
}

/* Search area */
.search-section {
  width: 100%;
  margin-bottom: 15px;
}

.search-input-large {
  width: 100%;
  padding: 12px 20px;
  padding-left: 45px;
  border: 1px solid #ddd;
  border-radius: 25px;
  font-size: 1rem;
  background-image: url('data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="%23999" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>');
  background-repeat: no-repeat;
  background-position: 15px center;
  transition: all 0.3s ease;
  box-sizing: border-box;
}

.search-input-large:focus {
  outline: none;
  border-color: #007bff;
  box-shadow: 0 0 0 3px rgba(0, 123, 255, 0.1);
}

/* Old search box styles retained but hidden */
.search-input {
  display: none;
  padding: 8px 12px;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 1rem;
}

/* Category area */
.category-section {
  width: 100%;
}

/* Adjust category button layout */
.category-buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 10px 0;
  width: 100%;
}

/* Category button group styles */
.category-buttons {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  margin-top: 15px;
  width: 100%;
  padding-top: 15px;
  border-top: 1px solid #eee;
}

.category-label {
  font-weight: 500;
  color: #333;
  margin-right: 5px;
}

/* Category button styles */
.category-btn {
  padding: 6px 12px;
  border: 1px solid #ddd;
  border-radius: 20px;
  background-color: white;
  color: #333;
  cursor: pointer;
  font-size: 14px;
  transition: all 0.2s ease;
}

.category-btn:hover {
  background-color: #f8f9fa;
  border-color: #bbb;
}

.category-btn.active {
  background-color: #17a2b8;
  color: white;
  border-color: #17a2b8;
}

/* Filter and sort dropdown container - located below sticker on the left */
.select-controls {
  display: flex;
  gap: 15px;
  align-items: center;
  margin-bottom: 20px;
  margin-left: auto;
  margin-right: auto;
  max-width: 1200px;
}

.filter-select,
.sort-select {
  padding: 8px 12px;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 1rem;
  background-color: white;
  min-width: 150px;
}

/* 分类按钮组样式 */
.category-buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 10px 0;
}

.category-btn {
  padding: 6px 12px;
  border: 1px solid #ddd;
  border-radius: 20px;
  background-color: white;
  color: #333;
  cursor: pointer;
  font-size: 14px;
  transition: all 0.2s ease;
}

.category-btn:hover {
  background-color: #f5f5f5;
  border-color: #bbb;
}

.category-btn.active {
  background-color: #007bff;
  color: white;
  border-color: #007bff;
}

.loading, .no-events {
  text-align: center;
  padding: 40px;
  color: #666;
}

.events-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 25px;
}

.event-card {
  background-color: white;
  border-radius: 8px;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
  padding: 25px;
  cursor: pointer;
  transition: transform 0.2s, box-shadow 0.2s;
}

.event-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 6px 12px rgba(0, 0, 0, 0.15);
}

.event-card h3 {
  margin-top: 0;
  margin-bottom: 15px;
  color: #333;
}

.event-description {
  color: #666;
  margin-bottom: 20px;
}

.event-details p {
  margin: 8px 0;
  font-size: 0.9rem;
}

.create-event-btn {
  padding: 12px 24px;
  background-color: #007bff;
  color: white;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  text-decoration: none;
  font-size: 16px;
  font-weight: 500;
  transition: all 0.3s ease;
  margin-left: auto;
  display: block;
}

.create-event-btn:hover {
  background-color: #0056b3;
  transform: translateY(-2px);
  box-shadow: 0 4px 8px rgba(0, 123, 255, 0.3);
}

.btn {
  padding: 8px 16px;
  background-color: #007bff;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  text-decoration: none;
  font-size: 14px;
}

.btn:hover {
  background-color: #0056b3;
}

@media (max-width: 768px) {
  .header-top {
    flex-direction: column;
    align-items: stretch;
    gap: 15px;
  }
  
  .create-event-btn {
    align-self: center;
  }
  
  .floating-search-filter-container {
    padding: 15px;
    margin-bottom: 20px;
  }
  
  .search-input-large {
    width: 100%;
    padding: 10px 15px;
    padding-left: 40px;
    font-size: 1rem;
  }
  
  .filter-section {
    flex-direction: column;
    align-items: stretch;
    gap: 10px;
  }
  
  .filter-select,
  .sort-select {
    width: 100%;
  }
  
  .category-buttons {
    margin: 10px 0;
  }
  
  .keyword-category-buttons {
    flex-direction: column;
    align-items: flex-start;
  }
  
  .keyword-category-buttons .category-label {
    margin-bottom: 10px;
  }
  
  .events-grid {
    grid-template-columns: 1fr;
  }
}


</style>