import { createRouter, createWebHistory } from 'vue-router'
import HomeView from './views/HomeView.vue'
import LoginView from './views/LoginView.vue'
import RegisterView from './views/RegisterView.vue'
import EventsView from './views/EventsView.vue'
import EventDetailView from './views/EventDetailView.vue'
import CreateEventView from './views/CreateEventView.vue'
import NetworkDemoView from './views/NetworkDemoView.vue'
import DraftsView from './views/DraftsView.vue'
import { useStore } from './store'

const routes = [
  {
    path: '/',
    name: 'Home',
    component: HomeView
  },
  {
    path: '/login',
    name: 'Login',
    component: LoginView
  },
  {
    path: '/register',
    name: 'Register',
    component: RegisterView
  },
  {
    path: '/events',
    name: 'Events',
    component: EventsView
  },
  {
    path: '/event/:id',
    name: 'EventDetail',
    component: EventDetailView,
    props: true
  },
  {
    path: '/create-event',
    name: 'CreateEvent',
    component: CreateEventView,
    meta: { requiresAuth: true }
  },
  {    
    path: '/create-event/:id',
    name: 'EditEvent',
    component: CreateEventView,
    meta: { requiresAuth: true },
    props: true
  },
  {
    path: '/drafts',
    name: 'Drafts',
    component: DraftsView,
    meta: { requiresAuth: true }
  },
  {
    path: '/network-demo',
    name: 'NetworkDemo',
    component: NetworkDemoView
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

// Navigation guard for authentication
router.beforeEach((to, from, next) => {
  const store = useStore()
  
  // Ensure authentication state is initialized
  if (!store.state.isInitialized) {
    store.initAuth()
  }
  
  const requiresAuth = to.matched.some(record => record.meta.requiresAuth)
  
  if (requiresAuth) {
    if (!store.isAuthenticated()) {
      // Not authenticated, redirect to login page and save target route for post-login redirect
      next({
        path: '/login',
        query: { redirect: to.fullPath }
      })
    } else if (!store.checkSession()) {
      // Session invalid or expired, clear authentication state and redirect to login page
      store.clearAuth()
      next({
        path: '/login',
        query: { 
          redirect: to.fullPath,
          error: 'session_expired'
        }
      })
    } else {
      // Authenticated and session valid, allow access
      next()
    }
  } else if (to.path === '/login' && store.isAuthenticated()) {
    // If already logged in but accessing login page, redirect to home or previous target page
    const redirect = from.query.redirect || '/events'
    next(redirect)
  } else {
    // Pages that don't require authentication, allow direct access
    next()
  }
})

export default router