const API_BASE = '/api';

async function reportCrash(report) {
  const payload = {
    ...report,
    timestamp: new Date().toISOString(),
    url: window.location.href,
    userAgent: navigator.userAgent,
  };

  // Log to console for dev terminal capture
  console.error('[Frontend Crash Report]', payload);

  // Persist to backend crash log via keepalive fetch (survives page unload)
  try {
    await fetch(`${API_BASE}/frontend-crash-report`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      keepalive: true,
    });
  } catch (e) {
    // If backend is down, log is still in console; don't throw
  }
}

export function reportError(error, context = {}) {
  reportCrash({
    tag: context.tag || 'ERROR',
    message: error.message || String(error),
    stack: error.stack || null,
    componentStack: context.componentStack || null,
    action: context.action || null,
  });
}

export function reportUnhandledRejection(reason, context = {}) {
  const error = reason instanceof Error ? reason : new Error(String(reason));
  reportCrash({
    tag: context.tag || 'UNHANDLED_REJECTION',
    message: error.message,
    stack: error.stack,
    componentStack: context.componentStack || null,
    action: context.action || null,
  });
}
