import { useState, useMemo } from 'react'
import { getEmployees, getMonthlyClaims, getRateConfig, deleteEmployee, exportAllData, importAllData, getMovements } from '../data/storage'
import { Users, FileSpreadsheet, BarChart3, Settings, Download, Upload, ChevronLeft, ChevronRight } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { toast } from 'sonner'

const MONTH_NAMES = ['January','February','March','April','May','June','July','August','September','October','November','December']

const NAV_CARDS = [
  { id: 'employees', label: 'Employees', icon: Users, color: 'bg-brand-600', route: 'employees' },
  { id: 'movements', label: 'Movement Entry', icon: FileSpreadsheet, color: 'bg-emerald-600', route: 'movements' },
  { id: 'reports', label: 'Reports', icon: BarChart3, color: 'bg-amber-600', route: 'reports' },
  { id: 'rates', label: 'Rate Config', icon: Settings, color: 'bg-purple-600', route: 'rates' },
]

export default function Dashboard({ onNavigate, selectedEmployeeId, onSelectEmployee }) {
  const [refreshKey, setRefreshKey] = useState(0)
  const [importError, setImportError] = useState('')
  const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0, 7))
  const [year, setYear] = useState(parseInt(new Date().toISOString().slice(0, 4)))

  const employees = getEmployees()
  const claims = getMonthlyClaims()
  const rateConfig = getRateConfig()

  const currentMonth = new Date().toISOString().slice(0, 7)
  const monthClaims = claims.filter(c => c.month === currentMonth)
  const approvedThisMonth = monthClaims.filter(c => c.status === 'approved').length
  const totalProcessed = monthClaims.reduce((s, c) => s + (c.totals?.grandTotal || 0), 0)

  const calendarDays = useMemo(() => {
    const firstDay = new Date(year, parseInt(selectedMonth.split('-')[1]) - 1, 1).getDay()
    const daysInMonth = new Date(year, parseInt(selectedMonth.split('-')[1]), 0).getDate()
    const days = []
    for (let i = 0; i < firstDay; i++) days.push(null)
    for (let i = 1; i <= daysInMonth; i++) days.push(i)
    return days
  }, [selectedMonth, year])

  const movementsByDate = useMemo(() => {
    const allMov = getMovements()
    const lookup = {}
    allMov.forEach(m => {
      if (m.month === selectedMonth && m.date) {
        if (!lookup[m.date]) lookup[m.date] = new Set()
        lookup[m.date].add(m.employeeId)
      }
    })
    return lookup
  }, [selectedMonth, refreshKey])

  const handleExport = () => {
    const data = exportAllData()
    const blob = new Blob([data], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `tada_backup_${new Date().toISOString().slice(0,10)}.json`
    a.click()
    URL.revokeObjectURL(url)
    toast.success('Backup exported', { description: 'Data exported successfully' })
  }

  const handleImport = (e) => {
    const file = e.target.files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      const ok = importAllData(ev.target.result)
      if (ok) {
        setImportError('')
        setRefreshKey(k => k + 1)
        toast.success('Backup imported', { description: 'Data restored successfully' })
      } else {
        setImportError('Invalid backup file')
        toast.error('Import failed', { description: 'Invalid backup file format' })
      }
    }
    reader.readAsText(file)
  }

  const changeMonth = (delta) => {
    const [y, m] = selectedMonth.split('-').map(Number)
    let newM = m + delta
    let newY = y
    if (newM > 12) { newM = 1; newY++ }
    if (newM < 1) { newM = 12; newY-- }
    const mStr = String(newM).padStart(2, '0')
    setSelectedMonth(`${newY}-${mStr}`)
    setYear(newY)
  }

  return (
    <div className="space-y-6 animate-in">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-1">RailTel TA/DA Report Generator overview</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleExport}>
            <Download className="size-4" /> Export
          </Button>
          <Label className="cursor-pointer">
            <Input type="file" accept=".json" hidden onChange={handleImport} />
            <Button variant="outline" size="sm" asChild>
              <span><Upload className="size-4" /> Import</span>
            </Button>
          </Label>
        </div>
      </div>

      {importError && (
        <Alert variant="destructive">
          <AlertDescription>{importError}</AlertDescription>
        </Alert>
      )}

      {/* Selected Employee */}
      {employees.length > 0 && (
        <Card className="animate-slide-in-bottom">
          <CardContent className="pt-4">
            <div className="flex flex-wrap items-center gap-4">
              <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Selected Employee</Label>
              <Select value={selectedEmployeeId} onValueChange={(val) => { onSelectEmployee(val) }}>
                <SelectTrigger className="w-full sm:w-[400px]">
                  <SelectValue placeholder="Select an employee" />
                </SelectTrigger>
                <SelectContent>
                  {employees.map(e => (
                    <SelectItem key={e.id} value={e.id}>{e.fullName} ({e.empCode}) — {e.designation}, {e.placeOfPosting}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {selectedEmployeeId && (() => {
                const sel = employees.find(em => em.id === selectedEmployeeId)
                return sel ? (
                  <span className="text-xs text-muted-foreground">
                    DOJ: {sel.dateOfJoining} | DOB: {sel.dateOfBirth}
                  </span>
                ) : null
              })()}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Navigation Cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 stagger-children">
        {NAV_CARDS.map((card) => {
          const Icon = card.icon
          const count = card.id === 'employees' ? employees.length : card.id === 'reports' ? approvedThisMonth : '—'
          const sub = card.id === 'employees' ? 'active' : card.id === 'reports' ? 'approved' : ''
          return (
            <Card
              key={card.id}
              className="cursor-pointer transition-all hover:shadow-md hover:border-brand-200 hover:-translate-y-0.5 group border border-border bg-surface"
              onClick={() => onNavigate(card.route)}
            >
              <CardContent className="flex flex-col items-center gap-3 pt-6 pb-4">
                <div className={`flex size-12 items-center justify-center rounded-xl ${card.color} text-white transition-transform group-hover:scale-105`}>
                  <Icon className="size-6" />
                </div>
                <div className="text-center">
                  <div className="font-semibold text-sm text-foreground">{card.label}</div>
                  <div className="text-xs text-muted-foreground mt-0.5">
                    {card.id === 'employees' ? `${count} ${sub}` : card.id === 'reports' ? `${count} ${sub}` : 'Click to navigate'}
                  </div>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 stagger-children">
        <Card className="border border-border bg-surface hover:shadow-md transition-shadow">
          <CardContent className="flex items-center gap-4 pt-6">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand-100 text-brand-700">
              <Users className="size-5" />
            </div>
            <div>
              <div className="text-3xl font-bold tracking-tight text-foreground">{employees.length}</div>
              <div className="text-xs text-muted-foreground uppercase tracking-wide mt-0.5">Active Employees</div>
            </div>
          </CardContent>
        </Card>
        <Card className="border border-border bg-surface hover:shadow-md transition-shadow">
          <CardContent className="flex items-center gap-4 pt-6">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
              <BarChart3 className="size-5" />
            </div>
            <div>
              <div className="text-3xl font-bold tracking-tight text-foreground">{approvedThisMonth}</div>
              <div className="text-xs text-muted-foreground uppercase tracking-wide mt-0.5">Approved This Month</div>
            </div>
          </CardContent>
        </Card>
        <Card className="border border-border bg-surface hover:shadow-md transition-shadow">
          <CardContent className="flex items-center gap-4 pt-6">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
              <FileSpreadsheet className="size-5" />
            </div>
            <div>
              <div className="text-3xl font-bold tracking-tight text-foreground">{totalProcessed > 0 ? `₹${totalProcessed.toLocaleString('en-IN')}` : '₹0'}</div>
              <div className="text-xs text-muted-foreground uppercase tracking-wide mt-0.5">Processed This Month</div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Monthly Calendar */}
      <Card className="border border-border bg-surface animate-slide-in-bottom">
        <CardHeader>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle className="text-base font-semibold">
              Monthly Overview
            </CardTitle>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="icon" className="size-8" onClick={() => changeMonth(-1)}>
                <ChevronLeft className="size-4" />
              </Button>
              <span className="text-sm font-medium min-w-[140px] text-center">
                {MONTH_NAMES[parseInt(selectedMonth.split('-')[1]) - 1]} {year}
              </span>
              <Button variant="outline" size="icon" className="size-8" onClick={() => changeMonth(1)}>
                <ChevronRight className="size-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {/* Legend */}
          <div className="flex flex-wrap items-center gap-4 mb-4">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <span className="size-3 rounded-sm bg-muted" /> Draft
            </div>
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <span className="size-3 rounded-sm bg-blue-200" /> Submitted
            </div>
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <span className="size-3 rounded-sm bg-yellow-200" /> Reviewed
            </div>
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <span className="size-3 rounded-sm bg-emerald-200" /> Approved
            </div>
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <span className="size-3 rounded-sm bg-red-200" /> Rejected
            </div>
          </div>

          {/* Calendar Grid */}
          <div className="grid grid-cols-7 gap-1">
            {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d => (
              <div key={d} className="py-2 text-center text-xs font-medium text-muted-foreground">{d}</div>
            ))}
            {calendarDays.map((day, i) => {
              if (!day) return <div key={`e${i}`} className="min-h-[40px] rounded-md" />
              const dateStr = `${year}-${String(parseInt(selectedMonth.split('-')[1])).padStart(2, '0')}-${String(day).padStart(2, '0')}`
              const empIds = movementsByDate[dateStr]
              const dayClaims = empIds ? monthClaims.filter(c => empIds.has(c.employeeId)) : []
              const status = dayClaims.length > 0 ? dayClaims[0].status : 'draft'

              const statusStyles = {
                draft: 'bg-muted text-muted-foreground hover:bg-muted/80',
                submitted: 'bg-blue-100 text-blue-700 hover:bg-blue-200',
                reviewed: 'bg-yellow-100 text-yellow-700 hover:bg-yellow-200',
                approved: 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200',
                rejected: 'bg-red-100 text-red-700 hover:bg-red-200',
              }

              return (
                <div
                  key={`d${i}`}
                  className={`flex min-h-[40px] items-center justify-center rounded-md text-sm font-medium transition-colors cursor-default ${statusStyles[status] || statusStyles.draft}`}
                  title={dayClaims.length > 0 ? `${dayClaims.length} claim(s)` : 'No entries'}
                >
                  {day}
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
