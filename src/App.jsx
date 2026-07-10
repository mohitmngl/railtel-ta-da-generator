import { useState, useEffect, use } from 'react'
import { AppSidebar } from '@/components/app-sidebar'
import { Toaster } from 'sonner'
import Dashboard from '@/screens/Dashboard'
import Employees from '@/screens/Employees'
import MovementEntry from '@/screens/MovementEntry'
import Reports from '@/screens/Reports'
import RateConfig from '@/screens/RateConfig'
import { initStorage, getPreference, savePreference } from './data/storage'

const storageReady = initStorage()

function App() {
  const [screen, setScreen] = useState('dashboard')
  const [ready, setReady] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => window.innerWidth < 768)
  const [selectedEmployeeId, setSelectedEmployeeId] = useState('')

  use(storageReady)

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 768 && !sidebarCollapsed) {
        setSidebarCollapsed(true)
      }
    }
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [sidebarCollapsed])

  useEffect(() => {
    storageReady.then(() => {
      setReady(true)
      getPreference('selectedEmployeeId').then(id => {
        if (id) setSelectedEmployeeId(id)
      })
    })
  }, [])

  if (!ready) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <div className="size-8 animate-spin rounded-full border-2 border-brand-600 border-t-transparent" />
          <p className="text-sm text-muted-foreground">Loading...</p>
        </div>
      </div>
    )
  }

  const navigate = (page) => setScreen(page)

  const selectEmployee = async (id) => {
    setSelectedEmployeeId(id)
    try { await savePreference('selectedEmployeeId', id) } catch {}
  }

  const renderScreen = () => {
    switch (screen) {
      case 'dashboard': return <Dashboard onNavigate={navigate} selectedEmployeeId={selectedEmployeeId} onSelectEmployee={selectEmployee} />
      case 'employees': return <Employees selectedEmployeeId={selectedEmployeeId} onSelectEmployee={selectEmployee} />
      case 'movements': return <MovementEntry onNavigate={navigate} selectedEmployeeId={selectedEmployeeId} onSelectEmployee={selectEmployee} />
      case 'rates': return <RateConfig />
      case 'reports': return <Reports onNavigate={navigate} selectedEmployeeId={selectedEmployeeId} onSelectEmployee={selectEmployee} />
      default: return <Dashboard onNavigate={navigate} selectedEmployeeId={selectedEmployeeId} onSelectEmployee={selectEmployee} />
    }
  }

  return (
    <div className="flex h-screen bg-background">
      <AppSidebar
        screen={screen}
        onNavigate={navigate}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
      />
      <div
        className="flex-1 flex flex-col min-w-0 transition-all duration-300"
        style={{ marginLeft: sidebarCollapsed ? 'var(--sidebar-collapsed-width)' : 'var(--sidebar-width)' }}
      >
        {/* Header */}
        <header className="sticky top-0 z-30 h-14 border-b border-border bg-background/80 backdrop-blur-sm flex items-center px-4 sm:px-6 gap-4">
          <div className="flex-1 min-w-0">
            <h2 className="text-sm font-semibold text-foreground truncate">
              {screen === 'dashboard' && 'Dashboard'}
              {screen === 'employees' && 'Employee Management'}
              {screen === 'movements' && 'Movement Entry'}
              {screen === 'reports' && 'Reports & Export'}
              {screen === 'rates' && 'Rate Configuration'}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            {selectedEmployeeId && (() => {
              // Get employee name from storage
              const emp = (() => {
                try {
                  const { getEmployees } = require('./data/storage')
                  return getEmployees().find(e => e.id === selectedEmployeeId)
                } catch { return null }
              })()
              return emp ? (
                <span className="hidden sm:inline-flex items-center gap-2 text-xs text-muted-foreground bg-elevated px-3 py-1.5 rounded-full border border-border">
                  <span className="font-medium text-foreground">{emp.fullName}</span>
                  <span className="text-border">|</span>
                  <span>{emp.empCode}</span>
                </span>
              ) : null
            })()}
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto">
          <div className="px-4 sm:px-6 lg:px-8 py-6 max-w-[1440px]">
            {renderScreen()}
          </div>
        </main>
      </div>
      <Toaster />
    </div>
  )
}

export default App
