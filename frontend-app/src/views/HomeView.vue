<template>
  <div class="home">
    <div class="hero">
      <h1>Welcome to Eventitude</h1>
      <p>Discover, create, and manage amazing events</p>
      <div class="cta-buttons">
        <router-link to="/events" class="btn">Browse Events</router-link>
        <router-link to="/create-event" class="btn btn-secondary" v-if="isLoggedIn">Create Event</router-link>
      </div>
    </div>
    
    <div class="features">
      <div class="feature-card">
        <h3>Discover Events</h3>
        <p>Find events that match your interests and location</p>
      </div>
      <div class="feature-card">
        <h3>Create Events</h3>
        <p>Organize your own events and manage attendees</p>
      </div>
      <div class="feature-card">
        <h3>Engage</h3>
        <p>Ask questions and vote on topics during events</p>
      </div>
    </div>
  </div>
</template>

<script>
import { computed } from 'vue'
import { useStore } from '../store'

export default {
  name: 'HomeView',
  setup() {
    const store = useStore()
    const isLoggedIn = computed(() => store.state.user !== null)
    
    return {
      isLoggedIn
    }
  }
}
</script>

<style scoped>
.home {
  max-width: 1200px;
  margin: 0 auto;
  padding: 20px;
}

.hero {
  text-align: center;
  padding: 60px 20px;
  background-color: #fff;
  border-radius: 8px;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
  margin-bottom: 40px;
}

.hero h1 {
  font-size: 2.5rem;
  margin-bottom: 20px;
  color: #333;
}

.hero p {
  font-size: 1.2rem;
  margin-bottom: 30px;
  color: #666;
}

.cta-buttons {
  display: flex;
  justify-content: center;
  gap: 20px;
}

.features {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 30px;
  margin-top: 40px;
}

.feature-card {
  background-color: #fff;
  padding: 30px;
  border-radius: 8px;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
  text-align: center;
}

.feature-card h3 {
  font-size: 1.5rem;
  margin-bottom: 15px;
  color: #333;
}

.feature-card p {
  color: #666;
  font-size: 1rem;
}

@media (max-width: 768px) {
  .hero {
    padding: 40px 15px;
  }
  
  .hero h1 {
    font-size: 2rem;
  }
  
  .cta-buttons {
    flex-direction: column;
    align-items: center;
  }
  
  .features {
    grid-template-columns: 1fr;
  }
}
</style>