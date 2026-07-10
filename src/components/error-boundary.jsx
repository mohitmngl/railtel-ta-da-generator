import { Component } from 'react'
import { reportError } from '../utils/crash-reporter.js'

export class ErrorBoundary extends Component {
  state = { hasError: false, error: null }

  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }

  componentDidCatch(error, info) {
    console.error('App crashed:', error, info)
    reportError(error, {
      tag: 'REACT_ERROR_BOUNDARY',
      componentStack: info.componentStack,
      action: 'React component render threw an exception',
    })
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-screen items-center justify-center bg-slate-50 p-4">
          <div className="max-w-md rounded-lg border border-red-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-red-700">Something went wrong</h2>
            <p className="mt-2 text-sm text-slate-600">
              The application encountered an unexpected error. Please refresh the page to try again.
            </p>
            {this.state.error && (
              <pre className="mt-3 rounded-md bg-slate-100 p-3 text-xs text-red-600 overflow-auto max-h-40">
                {this.state.error.message}
              </pre>
            )}
            <button
              onClick={() => window.location.reload()}
              className="mt-4 rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
            >
              Refresh Page
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}
