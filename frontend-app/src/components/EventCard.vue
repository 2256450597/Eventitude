<template>
  <div class="event-card" :class="{ 'canceled': isCanceled }" @click="!isCanceled && goToEvent">
    <div class="event-header">
      <h3 class="event-title">{{ event.name }}</h3>
      <div v-if="showStatus || isCanceled" class="event-status" :class="statusClass">
        {{ statusText }}
      </div>
    </div>
    
    <p class="event-description">{{ truncateDescription(event.description) }}</p>
    
    <div class="event-categories" v-if="event.categories && event.categories.length > 0">
      <span 
        v-for="category in event.categories" 
        :key="category.id" 
        class="category-tag"
      >
        {{ category.name }}
      </span>
    </div>
    
    <div class="event-details">
      <div class="detail-item">
        <span class="detail-label">Date:</span>
        <span class="detail-value">{{ formatDate(event.start_time) }}</span>
      </div>
      
      <div class="detail-item">
        <span class="detail-label">Location:</span>
        <span class="detail-value">{{ event.location }}</span>
      </div>
      
      <div class="detail-item">
        <span class="detail-label">Attendees:</span>
        <span class="detail-value">{{ event.attendee_count }}/{{ event.max_attendees }}</span>
      </div>
    </div>
    
    <div v-if="showActions" class="event-actions">
      <slot name="actions"></slot>
    </div>
  </div>
</template>

<script>
import { computed } from 'vue'
import { useRouter } from 'vue-router'

export default {
  name: 'EventCard',
  props: {
    event: {
      type: Object,
      required: true
    },
    showStatus: {
      type: Boolean,
      default: false
    },
    showActions: {
      type: Boolean,
      default: false
    }
  },
  setup(props) {
    const router = useRouter()
    
    const isCanceled = computed(() => {
      const isArchived = props.event.close_registration === -1;
      // Check archive status
      return isArchived;
    })
    
    const statusText = computed(() => {
      if (isCanceled.value) return 'Canceled'
      if (props.event.is_registered) return 'Registered'
      if (props.event.is_creator) return 'Creator'
      return ''
    })
    
    const statusClass = computed(() => {
      if (isCanceled.value) return 'canceled'
      if (props.event.is_registered) return 'registered'
      if (props.event.is_creator) return 'creator'
      return ''
    })
    
    const truncateDescription = (description) => {
      if (!description) return ''
      return description.length > 100 ? description.substring(0, 100) + '...' : description
    }
    
    const formatDate = (dateString) => {
      const options = { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }
      return new Date(dateString).toLocaleDateString(undefined, options)
    }
    
    const goToEvent = () => {
      router.push(`/event/${props.event.id || props.event.event_id}`)
    }
    
    return {
      isCanceled,
      statusText,
      statusClass,
      truncateDescription,
      formatDate,
      goToEvent
    }
  }
}
</script>

<style scoped>
.event-card {
  background-color: white;
  border-radius: 8px;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
  padding: 20px;
  cursor: pointer;
  transition: transform 0.2s, box-shadow 0.2s;
  position: relative;
}

.event-categories {
  margin-bottom: 15px;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.category-tag {
  background-color: #e9ecef;
  color: #495057;
  padding: 4px 10px;
  border-radius: 16px;
  font-size: 0.8rem;
  font-weight: 500;
  display: inline-block;
}

.event-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 6px 12px rgba(0, 0, 0, 0.15);
}

.event-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 15px;
}

.event-title {
  margin: 0;
  color: #333;
  font-size: 1.2rem;
}

.event-status {
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 0.7rem;
  font-weight: bold;
  white-space: nowrap;
}

.event-status.registered {
  background-color: #d4edda;
  color: #155724;
}

.event-status.creator {
  background-color: #cce5ff;
  color: #004085;
}

.event-status.canceled {
  background-color: #f8d7da;
  color: #721c24;
}

.event-card.canceled {
  background-color: #f8f9fa;
  color: #6c757d;
  cursor: not-allowed;
  transform: translateY(4px);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
  border-top: 1px solid #e9ecef;
}

.event-card.canceled:hover {
  transform: translateY(4px);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.event-card.canceled .event-title,
.event-card.canceled .event-description,
.event-card.canceled .detail-value {
  opacity: 0.6;
  color: #6c757d;
}

.event-card.canceled .category-tag {
  background-color: #e9ecef;
  color: #adb5bd;
}

.event-description {
  color: #666;
  margin-bottom: 20px;
  line-height: 1.5;
}

.event-details {
  margin-bottom: 20px;
}

.detail-item {
  display: flex;
  margin-bottom: 8px;
}

.detail-label {
  font-weight: bold;
  margin-right: 5px;
  color: #333;
  font-size: 0.9rem;
}

.detail-value {
  color: #666;
  font-size: 0.9rem;
}

.event-actions {
  border-top: 1px solid #eee;
  padding-top: 15px;
}

.event-actions ::v-deep(.btn) {
  margin-right: 10px;
  padding: 8px 16px;
  font-size: 0.9rem;
}

.event-actions ::v-deep(.btn:last-child) {
  margin-right: 0;
}

@media (max-width: 768px) {
  .event-card {
    padding: 15px;
  }
  
  .event-header {
    flex-direction: column;
    align-items: flex-start;
  }
  
  .event-status {
    margin-top: 10px;
  }
  
  .event-title {
    font-size: 1.1rem;
  }
  
  .detail-item {
    flex-direction: column;
  }
  
  .detail-label {
    margin-right: 0;
    margin-bottom: 2px;
  }
  
  .event-actions ::v-deep(.btn) {
    width: 100%;
    margin-right: 0;
    margin-bottom: 10px;
  }
  
  .event-actions ::v-deep(.btn:last-child) {
    margin-bottom: 0;
  }
}

@media (max-width: 480px) {
  .event-card {
    padding: 12px;
  }
  
  .event-title {
    font-size: 1rem;
  }
  
  .event-status {
    font-size: 0.6rem;
  }
}
</style>