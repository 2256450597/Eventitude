# Eventitude Frontend

This is the frontend application for Eventitude, built with Vue.js 3.

## Features

- User authentication (login/register)
- Event browsing with search and filtering
- Event creation, editing, and deletion
- Event registration system
- Question and voting system for events
- Responsive design with modern UI

## Project Setup

### Prerequisites

- Node.js (version 14 or higher)
- npm (comes with Node.js)

### Installation

1. Clone the repository
2. Navigate to the frontend directory:
   ```bash
   cd frontend/eventitude-frontend
   ```
3. Install dependencies:
   ```bash
   npm install
   ```

### Development Server

To start the development server:

```bash
npm run dev
```

The application will be available at http://localhost:3000

### Building for Production

To build the application for production:

```bash
npm run build
```

### Previewing Production Build

To preview the production build locally:

```bash
npm run preview
```

## Project Structure

```
src/
├── assets/          # Static assets
├── components/      # Reusable Vue components
├── views/           # Page components
├── router/          # Vue Router configuration
├── store/           # Global state management
├── utils/           # Utility functions
├── styles/          # Global stylesheets
├── App.vue          # Root component
└── main.js          # Entry point
```

## Technologies Used

- Vue.js 3 (Composition API)
- Vue Router
- Axios for HTTP requests
- Vite as build tool
- CSS3 with modern layout techniques

## API Integration

The frontend communicates with the backend API running on `http://localhost:3333`. The Vite configuration includes a proxy to forward API requests to the backend server.

## Accessibility Features

- Semantic HTML structure
- Proper contrast ratios for text
- Keyboard navigation support
- Screen reader-friendly labels
- Responsive design for all device sizes

## Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Open a pull request