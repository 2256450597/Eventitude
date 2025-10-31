<template>
  <nav class="navbar">
    <div class="nav-container">
      <router-link to="/" class="nav-logo">
        Eventitude
      </router-link>
      
      <div class="nav-toggle" @click="toggleMenu">
        <span class="bar"></span>
        <span class="bar"></span>
        <span class="bar"></span>
      </div>
      
      <ul class="nav-menu" :class="{ active: isMenuActive }">
        <li class="nav-item">
          <router-link to="/" class="nav-link" active-class="active" @click="closeMenu">
            Home
          </router-link>
        </li>
        <li class="nav-item">
          <router-link to="/events" class="nav-link" active-class="active" @click="closeMenu">
            Events
          </router-link>
        </li>
        <li class="nav-item" v-if="!isLoggedIn">
          <router-link to="/login" class="nav-link" active-class="active" @click="closeMenu">
            Login
          </router-link>
        </li>
        <li class="nav-item" v-if="!isLoggedIn">
          <router-link to="/register" class="nav-link" active-class="active" @click="closeMenu">
            Register
          </router-link>
        </li>

        <li class="nav-item" v-if="isLoggedIn">
          <router-link to="/drafts" class="nav-link" active-class="active" @click="closeMenu">
            Drafts
          </router-link>
        </li>
        <li class="nav-item">
          <router-link to="/network-demo" class="nav-link" active-class="active" @click="closeMenu">
            Network Test
          </router-link>
        </li>
        <li class="nav-item" v-if="isLoggedIn">
          <div class="user-dropdown">
            <button @click="handleUserButtonClick" class="nav-link user-button">
              {{ getUsername }}
              <i class="fas fa-chevron-down" :class="{ 'rotate': isDropdownActive }"></i>
            </button>
            <div class="dropdown-menu" :class="{ 'active': isDropdownActive }">
              <button @click="handleLogout" class="dropdown-item">
                Logout
              </button>
            </div>
          </div>
        </li>
      </ul>
    </div>
  </nav>
</template>

<script>
import { computed, ref, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { useStore } from '../store'

export default {
  name: 'Navigation',
  setup() {
    const router = useRouter()
    const store = useStore()
    const isMenuActive = ref(false)
    const isDropdownActive = ref(false)
    
    const isLoggedIn = computed(() => store.state.user !== null)
    
    // Initialize authentication status when component is mounted
    onMounted(() => {
      if (!store.state.isInitialized) {
        store.initAuth()
      }
    })
    
    // Get username
    const getUsername = computed(() => {
      if (store.state.user) {
        return store.state.user.first_name || store.state.user.name || 'User'
      }
      return 'Guest'
    })
      
    const toggleMenu = () => {
      isMenuActive.value = !isMenuActive.value
    }
    
    const closeMenu = () => {
      isMenuActive.value = false
    }
    
    const toggleDropdown = () => {
      isDropdownActive.value = !isDropdownActive.value
    }
    
    const closeDropdown = () => {
      isDropdownActive.value = false
    }
    
    const handleUserButtonClick = () => {
      toggleDropdown()
      closeMenu()
    }
    
    const handleLogout = () => {
      store.logout()
      router.push('/')
      closeMenu()
      closeDropdown()
    }
    
    // Close dropdown menu when clicking outside
    const handleClickOutside = (event) => {
      const dropdown = document.querySelector('.user-dropdown')
      if (dropdown && !dropdown.contains(event.target)) {
        closeDropdown()
      }
    }
    
    onMounted(() => {
      document.addEventListener('click', handleClickOutside)
    })
    
    onUnmounted(() => {
      document.removeEventListener('click', handleClickOutside)
    })
    
    return {
      isLoggedIn,
      isMenuActive,
      isDropdownActive,
      getUsername,
      toggleMenu,
      closeMenu,
      toggleDropdown,
      closeDropdown,
      handleUserButtonClick,
      handleLogout
    }
  }
}
</script>

<style scoped>
.navbar {
  background-color: #333;
  height: 60px;
  display: flex;
  justify-content: center;
  align-items: center;
  font-size: 1.2rem;
  position: sticky;
  top: 0;
  z-index: 999;
}

.nav-container {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
  height: 60px;
  max-width: 1300px;
  margin: 0 auto;
  padding: 0 20px;
}

.nav-logo {
  color: #fff;
  justify-self: start;
  margin-left: 0;
  cursor: pointer;
  text-decoration: none;
  font-size: 1.8rem;
  display: flex;
  align-items: center;
}

.nav-toggle {
  display: none;
  flex-direction: column;
  cursor: pointer;
}

.bar {
  width: 25px;
  height: 3px;
  background-color: #fff;
  margin: 3px 0;
  transition: 0.3s;
}

.nav-menu {
  display: flex;
  list-style: none;
  text-align: center;
  margin-right: 0;
}

.nav-item {
  line-height: 40px;
  margin-left: 1.5rem;
}

.nav-link {
  color: #fff;
  text-decoration: none;
  padding: 0.5rem 1rem;
  border-radius: 4px;
  transition: all 0.2s ease-out;
  background: none;
  border: none;
  cursor: pointer;
  font-size: 1rem;
}

.nav-link:hover {
  background-color: #01bf71;
  color: #fff;
  transition: all 0.2s ease-out;
}

.nav-link.active {
  border-bottom: 3px solid #01bf71;
}

.logout-button {
  color: #fff;
  font-size: 1rem;
}

/* User dropdown menu styles */
.user-dropdown {
  position: relative;
  display: inline-block;
}

.user-button {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #fff;
  background: none;
  border: none;
  cursor: pointer;
  font-size: 1rem;
  padding: 0.5rem 1rem;
  border-radius: 4px;
  transition: all 0.2s ease-out;
}

.user-button:hover {
  background-color: #01bf71;
  color: #fff;
}

.user-button i {
  transition: transform 0.3s ease;
  font-size: 0.8rem;
}

.user-button i.rotate {
  transform: rotate(180deg);
}

.dropdown-menu {
  position: absolute;
  top: 100%;
  right: 0;
  background-color: #333;
  min-width: 120px;
  box-shadow: 0 8px 16px rgba(0, 0, 0, 0.2);
  z-index: 1000;
  border-radius: 4px;
  overflow: hidden;
  opacity: 0;
  visibility: hidden;
  transform: translateY(-10px);
  transition: all 0.3s ease;
}

.dropdown-menu.active {
  opacity: 1;
  visibility: visible;
  transform: translateY(0);
}

.dropdown-item {
  color: #fff;
  padding: 12px 16px;
  text-decoration: none;
  display: block;
  width: 100%;
  text-align: left;
  background: none;
  border: none;
  cursor: pointer;
  transition: background-color 0.2s ease;
}

.dropdown-item:hover {
  background-color: #01bf71;
}

/* 响应式设计 */
@media screen and (max-width: 768px) {
  .nav-toggle {
    display: flex;
  }

  .nav-menu {
    position: fixed;
    left: -100%;
    top: 60px;
    flex-direction: column;
    background-color: #333;
    width: 100%;
    text-align: center;
    transition: 0.3s;
    box-shadow: 0 10px 27px rgba(0, 0, 0, 0.05);
    margin: 0;
    padding: 20px 0;
  }

  .nav-menu.active {
    left: 0;
  }

  .nav-item {
    margin: 0;
    line-height: 60px;
    width: 100%;
    border-bottom: 1px solid #fff;
  }

  .nav-link {
    padding: 2rem;
    width: 100%;
    display: table;
  }
  
  .nav-logo {
    padding-left: 0;
  }
  
  .user-dropdown {
    width: 100%;
  }
  
  .user-button {
    width: 100%;
    justify-content: center;
    padding: 2rem;
  }
  
  .dropdown-menu {
    position: static;
    min-width: 100%;
    box-shadow: none;
    border-top: 1px solid #fff;
  }
  
  .dropdown-item {
    text-align: center;
    padding: 1rem;
  }
}
</style>