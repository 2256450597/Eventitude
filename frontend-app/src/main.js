import { createApp } from 'vue'
import App from './App.vue'
import router from './router.js'
import store from './store.js'
import sessionManager from './utils/sessionManager'

// Import global styles
import './styles/main.css'

// Initialize authentication state
store.initAuth()

// Start session manager
sessionManager.start()

const app = createApp(App)

app.use(router)

app.mount('#app')