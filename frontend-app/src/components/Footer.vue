<template>
  <footer class="footer">
    <div class="footer-container">
      <div class="footer-content">
        <div class="footer-section">
          <h3>Eventitude</h3>
          <p>Manage your events with ease</p>
        </div>
        
        <div class="footer-section">
          <h4>Quick Links</h4>
          <ul>
            <li><router-link to="/">Home</router-link></li>
            <li><router-link to="/events">Events</router-link></li>
            <li v-if="isLoggedIn"><router-link to="/create-event">Create Event</router-link></li>
            <li v-if="!isLoggedIn"><router-link to="/login">Login</router-link></li>
            <li v-if="!isLoggedIn"><router-link to="/register">Register</router-link></li>
          </ul>
        </div>
        
        <div class="footer-section">
          <h4>Contact Us</h4>
          <p>Email: info@eventitude.com</p>
        </div>
      </div>
      
      <div class="footer-bottom">
        <p>&copy; {{ currentYear }} Eventitude. All rights reserved.</p>
      </div>
    </div>
  </footer>
</template>

<script>
import { computed } from 'vue'
import { useStore } from '../store'

export default {
  name: 'Footer',
  setup() {
    const store = useStore()
    const currentYear = new Date().getFullYear()
    
    const isLoggedIn = computed(() => store.state.user !== null)
    
    return {
      currentYear,
      isLoggedIn
    }
  }
}
</script>

<style scoped>
.footer {
  background-color: #333;
  color: #fff;
  padding: 40px 0 0;
  margin-top: auto;
}

.footer-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 20px;
}

.footer-content {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 30px;
  margin-bottom: 30px;
}

.footer-section h3 {
  font-size: 1.5rem;
  margin-bottom: 15px;
}

.footer-section h4 {
  font-size: 1.2rem;
  margin-bottom: 15px;
}

.footer-section ul {
  list-style: none;
  padding: 0;
}

.footer-section ul li {
  margin-bottom: 10px;
}

.footer-section a {
  color: #ccc;
  text-decoration: none;
  transition: color 0.3s;
}

.footer-section a:hover {
  color: #01bf71;
}

.footer-bottom {
  border-top: 1px solid #555;
  padding: 20px 0;
  text-align: center;
}

@media (max-width: 768px) {
  .footer-content {
    grid-template-columns: 1fr;
    gap: 20px;
  }
  
  .footer-section h3 {
    font-size: 1.3rem;
  }
  
  .footer-section h4 {
    font-size: 1.1rem;
  }
}

@media (max-width: 480px) {
  .footer {
    padding: 30px 0 0;
  }
  
  .footer-container {
    padding: 0 15px;
  }
  
  .footer-content {
    gap: 15px;
  }
  
  .footer-section h3 {
    font-size: 1.2rem;
    margin-bottom: 10px;
  }
  
  .footer-section h4 {
    font-size: 1rem;
    margin-bottom: 10px;
  }
  
  .footer-section p {
    font-size: 0.9rem;
  }
  
  .footer-bottom {
    padding: 15px 0;
  }
  
  .footer-bottom p {
    font-size: 0.8rem;
  }
}
</style>