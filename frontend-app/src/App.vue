<template>
  <div id="app">
    <NetworkStatus />
    <Navigation />
    <main>
      <router-view />
    </main>
    <footer>
      <div class="footer-container">
        <p>&copy; 2023 Eventitude. All rights reserved.</p>
      </div>
    </footer>
  </div>
</template>

<script>
import Navigation from './components/Navigation.vue'
import NetworkStatus from './components/NetworkStatus.vue'

export default {
  name: 'App',
  components: {
    Navigation,
    NetworkStatus
  },
  setup() {
    return {}
  }
}
</script>

<style>
#app {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

main {
  flex: 1;
  padding: 20px;
}

.footer-container {
  background-color: #f8f9fa;
  padding: 20px;
  text-align: center;
  border-top: 1px solid #e9ecef;
}
</style>