import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { ErrorBoundary } from './components/error-boundary.jsx'
import { reportError, reportUnhandledRejection } from './utils/crash-reporter.js'

// Global error handlers - detailed logging for crash diagnostics
window.addEventListener('error', (event) => {
  const error = event.error || new Error(event.message);
  reportError(error, {
    tag: 'GLOBAL_ERROR',
    action: `Script error at ${event.filename}:${event.lineno}:${event.colno}`,
  });
})
window.addEventListener('unhandledrejection', (event) => {
  reportUnhandledRejection(event.reason, {
    tag: 'UNHANDLED_REJECTION',
    action: 'Promise rejection not caught by any handler',
  });
})

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
)
