import { useState, useMemo, useEffect, useCallback } from 'react';
import { getEmployees, getMonthlyClaims, getMovements, getRateConfig } from '../data/storage';
import { calculateMonthTotals } from '../data/rateEngine';
import { exportExcel } from '../utils/exportExcel';
import { exportWord } from '../utils/exportWord';
import { apiClient, downloadBlob } from '../utils/api';
import * as XLSX from 'xlsx';
import mammoth from 'mammoth';
import { toast } from 'sonner';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import {
  Download, Eye, FileSpreadsheet, FileText, CalendarIcon, ChevronLeft, ChevronRight,
  Users, IndianRupee, Loader2, RefreshCw, FileType2,
} from 'lucide-react';

const SEED_EMPLOYEES = [
  { id: 'emp-001', fullName: 'Vijay Dangi', empCode: 'VD-101', designation: 'Field Engineer', placeOfPosting: 'KOTA', dateOfJoining: '2018-04-01', dateOfBirth: '1985-06-15', mobile: '349' },
  { id: 'emp-002', fullName: 'Aman Singh', empCode: 'AS-102', designation: 'Junior Engineer', placeOfPosting: 'KOTA', dateOfJoining: '2020-07-15', dateOfBirth: '1992-03-20', mobile: '349' },
  { id: 'emp-003', fullName: 'Rohit Meena', empCode: 'RM-103', designation: 'Field Engineer', placeOfPosting: 'JODHPUR', dateOfJoining: '2019-01-10', dateOfBirth: '1988-11-05', mobile: '' },
  { id: 'emp-004', fullName: 'Sunil Kumawat', empCode: 'SK-104', designation: 'Assistant Manager', placeOfPosting: 'JAIPUR', dateOfJoining: '2016-09-01', dateOfBirth: '1983-12-10', mobile: '349' },
  { id: 'emp-005', fullName: 'Deepak Sharma', empCode: 'DS-105', designation: 'Field Engineer', placeOfPosting: 'UDAIPUR', dateOfJoining: '2021-03-20', dateOfBirth: '1994-07-25', mobile: '' },
  { id: 'emp-006', fullName: 'Nitesh Saini', empCode: 'NS-106', designation: 'Junior Engineer', placeOfPosting: 'KOTA', dateOfJoining: '2022-01-05', dateOfBirth: '1996-09-12', mobile: '349' },
  { id: 'emp-007', fullName: 'Mukesh Kumar', empCode: 'MK-107', designation: 'Field Engineer', placeOfPosting: 'JAIPUR', dateOfJoining: '2017-11-15', dateOfBirth: '1986-04-30', mobile: '' },
  { id: 'emp-008', fullName: 'Rahul Verma', empCode: 'RV-108', designation: 'Assistant Engineer', placeOfPosting: 'AJMER', dateOfJoining: '2020-05-10', dateOfBirth: '1991-08-18', mobile: '349' },
  { id: 'emp-009', fullName: 'Ankit Yadav', empCode: 'AY-109', designation: 'Field Engineer', placeOfPosting: 'KOTA', dateOfJoining: '2023-06-01', dateOfBirth: '1997-01-22', mobile: '' },
  { id: 'emp-010', fullName: 'Priyanshu Sharma', empCode: 'PS-110', designation: 'Junior Engineer', placeOfPosting: 'JODHPUR', dateOfJoining: '2023-09-15', dateOfBirth: '1998-05-14', mobile: '349' },
];

const REPORT_CARDS = [
  { id: 'ta', label: 'TA / Contingent Bill', icon: FileSpreadsheet, color: '#1a73e8', fileType: '.xlsx', description: 'Travel allowance and contingent bill with journey details, distances, and payments.' },
  { id: 'da', label: 'DA Journal', icon: FileSpreadsheet, color: '#0d904f', fileType: '.xlsx', description: 'Daily allowance journal with outbound and return journey sheets.' },
  { id: 'attendance', label: 'Attendance Report', icon: CalendarIcon, color: '#e8890c', fileType: '.xlsx', description: 'Employee-wise attendance summary with days present, leave, and attendance percentage.' },
  { id: 'covering', label: 'Covering Letter', icon: FileText, color: '#7B1FA2', fileType: '.docx', description: 'Formal covering letter for TA/DA bill submission with totals and certification.' },
];

function ReportCard({ card, onPreview, onDownload, loading, index }) {
  const IconComp = card.icon;
  return (
    <Card className="overflow-hidden hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 border border-border bg-surface animate-slide-in-bottom" style={{ animationDelay: `${index * 50}ms` }}>
      <div className="h-1.5" style={{ background: card.color }} />
      <CardContent className="p-4 space-y-3">
        <div className="flex items-center gap-3">
          <div className="size-10 rounded-lg flex items-center justify-center" style={{ background: `${card.color}15` }}>
            <IconComp className="size-5" style={{ color: card.color }} />
          </div>
          <div>
            <h4 className="font-semibold text-sm text-foreground">{card.label}</h4>
            <p className="text-xs text-muted-foreground">{card.fileType}</p>
          </div>
        </div>
        <p className="text-xs text-muted-foreground leading-relaxed">{card.description}</p>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="flex-1 gap-1.5" onClick={() => onPreview(card.id)} disabled={loading}>
            <Eye className="size-3.5" />
            Preview
          </Button>
          <Button size="sm" className="flex-1 gap-1.5" onClick={() => onDownload(card.id)} disabled={loading} style={{ background: card.color }}>
            <Download className="size-3.5" />
            Download
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export default function Reports({ onNavigate, selectedEmployeeId, onSelectEmployee }) {
  const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0, 7));
  const [selectedEmpId, setSelectedEmpId] = useState('');
  const [batchMode, setBatchMode] = useState('approved');
  const [seedStatus, setSeedStatus] = useState('');
  const [reportStatus, setReportStatus] = useState('');
  const [reportLoading, setReportLoading] = useState(false);
  const [seedLoading, setSeedLoading] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewTitle, setPreviewTitle] = useState('');
  const [previewContent, setPreviewContent] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState('');
  const [previewTabs, setPreviewTabs] = useState([]);
  const [activePreviewTab, setActivePreviewTab] = useState(0);

  const claims = useMemo(() => getMonthlyClaims(selectedMonth), [selectedMonth]);
  const approvedClaims = useMemo(() => claims.filter(c => c.status === 'approved'), [claims]);
  const allClaims = useMemo(() => claims, [claims]);
  const displayClaims = batchMode === 'approved' ? approvedClaims : allClaims;

  const movementEmployees = useMemo(() => {
    const movs = getMovements(selectedMonth);
    const empIds = new Set(movs.map(m => m.employeeId));
    const result = [];
    empIds.forEach(eid => {
      const existing = displayClaims.find(c => c.employeeId === eid);
      if (!existing) {
        const emp = getEmployees().find(e => e.id === eid);
        if (emp) {
          result.push({
            id: 'mov-' + eid,
            employeeId: eid,
            status: 'draft',
            totals: null,
            emp,
          });
        }
      }
    });
    return result;
  }, [selectedMonth, displayClaims]);

  const allEntries = useMemo(() => {
    const map = new Map();
    displayClaims.forEach(c => {
      const emp = getEmployees().find(e => e.id === c.employeeId);
      map.set(c.employeeId, { id: c.id, employeeId: c.employeeId, status: c.status, totals: c.totals, emp });
    });
    movementEmployees.forEach(e => { if (!map.has(e.employeeId)) map.set(e.employeeId, e); });
    return Array.from(map.values());
  }, [displayClaims, movementEmployees]);

  const selectedEntry = allEntries.find(e => e.employeeId === selectedEmpId) || allEntries[0] || null;
  const employee = selectedEntry ? selectedEntry.emp : null;
  const selectedClaimForTotals = selectedEntry ? (displayClaims.find(c => c.employeeId === selectedEntry.employeeId) || null) : null;
  const rateConfig = useMemo(() => getRateConfig(), [selectedEntry]);

  const totals = useMemo(() => {
    if (!selectedEntry) return null;
    if (selectedClaimForTotals?.totals) return selectedClaimForTotals.totals;
    const t = calculateMonthTotals(selectedEntry.employeeId, selectedMonth, rateConfig);
    return t;
  }, [selectedEntry, selectedMonth, rateConfig, selectedClaimForTotals]);

  useEffect(() => {
    if (displayClaims.length > 0 && !selectedEmpId) {
      setSelectedEmpId(displayClaims[0].employeeId);
    }
  }, [displayClaims.length]);

  useEffect(() => {
    if (selectedEmployeeId && selectedEmployeeId !== selectedEmpId) {
      setSelectedEmpId(selectedEmployeeId);
    }
  }, [selectedEmployeeId]);

  const handleSeedData = useCallback(async () => {
    setSeedLoading(true);
    setSeedStatus('Seeding data...');
    try {
      const existingEmps = getEmployees();
      if (existingEmps.length >= 5) {
        setSeedStatus(`Already has ${existingEmps.length} employees. Skipping seed.`);
        setSeedLoading(false);
        return;
      }
      await apiClient.seedData(SEED_EMPLOYEES, []);
      setSeedStatus(`Seeded ${SEED_EMPLOYEES.length} employees! Refresh to see them.`);
    } catch (err) {
      setSeedStatus('Error seeding: ' + err.message);
    }
    setSeedLoading(false);
  }, []);

  const downloadReport = useCallback(async (reportId) => {
    if (!selectedEmpId) { toast.error('Select an employee first'); return; }
    setReportLoading(true);
    setReportStatus('');
    try {
      const emp = getEmployees().find(e => e.id === selectedEmpId);
      const empCode = emp?.empCode || selectedEmpId;
      let blob, filename;
      switch (reportId) {
        case 'ta':
          blob = await apiClient.downloadTAContingent(selectedEmpId, selectedMonth);
          filename = `TA_Contingent_${empCode}_${selectedMonth}.xlsx`;
          break;
        case 'da':
          blob = await apiClient.downloadDAJournal(selectedEmpId, selectedMonth);
          filename = `DA_Journal_${empCode}_${selectedMonth}.xlsx`;
          break;
        case 'attendance':
          blob = await apiClient.downloadAttendance(selectedEmpId, selectedMonth);
          filename = `Attendance_${empCode}_${selectedMonth}.xlsx`;
          break;
        case 'covering':
          blob = await apiClient.downloadCoveringLetter(selectedEmpId, selectedMonth);
          filename = `Covering_Letter_${empCode}_${selectedMonth}.docx`;
          break;
        default:
          throw new Error('Unknown report type');
      }
      downloadBlob(blob, filename);
      toast.success(`${REPORT_CARDS.find(c => c.id === reportId)?.label || 'Report'} downloaded`);
    } catch (err) {
      toast.error('Download failed: ' + err.message);
    }
    setReportLoading(false);
  }, [selectedEmpId, selectedMonth]);

  const previewReport = useCallback(async (reportId) => {
    if (!selectedEmpId) { toast.error('Select an employee first'); return; }
    setPreviewOpen(true);
    setPreviewLoading(true);
    setPreviewError('');
    setPreviewContent(null);
    setPreviewTabs([]);
    setActivePreviewTab(0);

    const card = REPORT_CARDS.find(c => c.id === reportId);
    const emp = getEmployees().find(e => e.id === selectedEmpId);
    setPreviewTitle(`${card?.label || 'Report'} - ${emp?.fullName || ''} - ${selectedMonth}`);

    try {
      if (reportId === 'covering') {
        const blob = await apiClient.previewCoveringLetter(selectedEmpId, selectedMonth);
        const arrayBuffer = await blob.arrayBuffer();
        const result = await mammoth.convertToHtml({ arrayBuffer });
        setPreviewContent({ type: 'html', html: result.value });
      } else if (reportId === 'da') {
        const blob = await apiClient.previewDAJournal(selectedEmpId, selectedMonth);
        const arrayBuffer = await blob.arrayBuffer();
        const wb = XLSX.read(arrayBuffer, { type: 'array' });
        const sheets = wb.SheetNames.map(name => ({
          name,
          html: XLSX.utils.sheet_to_html(wb.Sheets[name], { id: `preview-sheet-${name.replace(/\s+/g, '-')}` }),
        }));
        setPreviewTabs(sheets);
        setActivePreviewTab(0);
        setPreviewContent({ type: 'tabs', sheets });
      } else {
        const blob = reportId === 'ta'
          ? await apiClient.previewTAContingent(selectedEmpId, selectedMonth)
          : await apiClient.previewAttendance(selectedEmpId, selectedMonth);
        const arrayBuffer = await blob.arrayBuffer();
        const wb = XLSX.read(arrayBuffer, { type: 'array' });
        const sheetName = wb.SheetNames[0];
        const html = XLSX.utils.sheet_to_html(wb.Sheets[sheetName], { id: 'preview-sheet' });
        setPreviewContent({ type: 'html', html });
      }
    } catch (err) {
      setPreviewError('Failed to load preview: ' + err.message);
      setPreviewContent(null);
    }
    setPreviewLoading(false);
  }, [selectedEmpId, selectedMonth]);

  const closePreview = useCallback(() => {
    setPreviewOpen(false);
    setPreviewContent(null);
    setPreviewError('');
    setPreviewTabs([]);
  }, []);

  const prevMonth = () => {
    const [y, m] = selectedMonth.split('-').map(Number);
    const d = new Date(y, m - 2, 1);
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    setSelectedMonth(`${d.getFullYear()}-${mm}`);
    setSelectedEmpId('');
  };

  const nextMonth = () => {
    const [y, m] = selectedMonth.split('-').map(Number);
    const d = new Date(y, m, 1);
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    setSelectedMonth(`${d.getFullYear()}-${mm}`);
    setSelectedEmpId('');
  };

  const [year, month] = selectedMonth.split('-');
  const monthLabel = new Date(Number(year), Number(month) - 1).toLocaleString('default', { month: 'long', year: 'numeric' });

  return (
    <div className="space-y-6 animate-in">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Reports &amp; Export</h1>
        <p className="text-muted-foreground mt-1">
          Generate TA/DA bills, attendance reports, and covering letters for selected employees.
        </p>
      </div>

      {/* Filters */}
      <Card className="border border-border bg-surface">
        <CardContent className="pt-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Month</Label>
              <div className="flex items-center gap-1">
                <Button type="button" variant="outline" size="icon-sm" onClick={prevMonth} aria-label="Previous month">
                  <ChevronLeft className="size-4" />
                </Button>
                <Input
                  type="month"
                  value={selectedMonth}
                  onChange={(e) => { setSelectedMonth(e.target.value); setSelectedEmpId(''); }}
                  className="text-center font-medium"
                />
                <Button type="button" variant="outline" size="icon-sm" onClick={nextMonth} aria-label="Next month">
                  <ChevronRight className="size-4" />
                </Button>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Batch Filter</Label>
              <Select value={batchMode} onValueChange={setBatchMode}>
                <SelectTrigger>
                  <SelectValue placeholder="Select filter" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="approved">Approved only</SelectItem>
                  <SelectItem value="all">All submissions</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Seed Section */}
      {getEmployees().length < 5 && (
        <Card className="border-dashed border-border bg-elevated">
          <CardContent className="pt-6 flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <div className="flex-1">
              <p className="text-sm text-muted-foreground">No employee data found. Click below to load mock employees for testing.</p>
              {seedStatus && (
                <p className={cn('text-xs mt-1', seedStatus.includes('Error') ? 'text-destructive' : 'text-success')}>
                  {seedStatus}
                </p>
              )}
            </div>
            <Button variant="outline" onClick={handleSeedData} disabled={seedLoading} className="shrink-0 gap-2">
              {seedLoading ? <Loader2 className="size-4 animate-spin" /> : <Users className="size-4" />}
              {seedLoading ? 'Seeding...' : 'Load Mock Employees'}
            </Button>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Employee Selector */}
        <Card className="lg:col-span-1 border border-border bg-surface">
          <CardHeader>
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <Users className="size-4 text-brand-600" />
              Employees ({allEntries.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[calc(100vh-320px)] min-h-[200px]">
              <div className="space-y-1">
                {allEntries.map(entry => (
                  <button
                    key={entry.id}
                    onClick={() => { setSelectedEmpId(entry.employeeId); if (onSelectEmployee) onSelectEmployee(entry.employeeId); }}
                    className={cn(
                      'w-full text-left rounded-lg p-3 transition-colors hover:bg-elevated',
                      selectedEntry?.id === entry.id && 'bg-brand-50 border border-brand-200'
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-sm text-foreground">{entry.emp.fullName}</span>
                      <Badge variant={entry.status === 'approved' ? 'success' : 'outline'} className="text-[10px]">
                        {entry.status}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between mt-1">
                      <span className="text-xs text-muted-foreground">{entry.emp.empCode} &middot; {entry.emp.placeOfPosting}</span>
                      <span className="text-xs font-mono font-medium">{'\u20B9'}{(entry.totals?.grandTotal || 0).toLocaleString('en-IN')}</span>
                    </div>
                  </button>
                ))}
                {allEntries.length === 0 && (
                  <p className="text-sm text-muted-foreground text-center py-8">No claims found for this month.</p>
                )}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>

        {/* Report Preview & Download */}
        {employee && totals && (
          <div className="lg:col-span-2 space-y-6">
            {/* Employee Info */}
            <Card className="bg-elevated border border-border">
              <CardContent className="py-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                <span className="font-semibold text-foreground">{employee.fullName}</span>
                <span className="text-border">|</span>
                <span className="text-muted-foreground">{employee.designation}</span>
                <span className="text-border">|</span>
                <span className="text-muted-foreground">Posting: {employee.placeOfPosting}</span>
                <span className="text-border hidden sm:inline">|</span>
                <span className="text-muted-foreground">DOJ: {employee.dateOfJoining}</span>
                <span className="text-border hidden sm:inline">|</span>
                <span className="text-muted-foreground">DOB: {employee.dateOfBirth}</span>
              </CardContent>
            </Card>

            {/* Claim Summary */}
            <Card className="border border-border bg-surface">
              <CardHeader>
                <CardTitle className="text-base font-semibold flex items-center gap-2">
                  <IndianRupee className="size-4 text-brand-600" />
                  Claim Summary — {monthLabel}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {[
                    { label: 'TA + DA', value: totals.taTotal + totals.daTotal },
                    { label: 'Conveyance', value: totals.conveyanceTotal },
                    { label: 'Mobile', value: totals.mobileTotal },
                    { label: 'Hotel', value: totals.hotelTotal },
                    { label: 'Birthday', value: totals.birthdayTotal },
                    { label: 'NH / PH', value: totals.nhphTotal },
                  ].map(item => (
                    <div key={item.label} className="rounded-lg border border-border bg-elevated p-3">
                      <p className="text-xs text-muted-foreground mb-1">{item.label}</p>
                      <p className="text-lg font-semibold font-mono text-foreground">{'\u20B9'}{item.value.toLocaleString('en-IN')}</p>
                    </div>
                  ))}
                  <div className="rounded-lg border-2 border-brand-300 bg-brand-100 p-3">
                    <p className="text-xs font-semibold text-brand-700 mb-1">TOTAL</p>
                    <p className="text-xl font-bold font-mono text-brand-900">{'\u20B9'}{totals.grandTotal.toLocaleString('en-IN')}</p>
                  </div>
                </div>
                <div className="mt-4 rounded-lg border border-border bg-elevated p-3">
                  <p className="text-xs text-muted-foreground mb-1">In Words</p>
                  <p className="text-sm font-medium uppercase tracking-wide text-foreground">{totals.amountInWords.toUpperCase()}</p>
                </div>
              </CardContent>
            </Card>

            {/* Report Cards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {REPORT_CARDS.map((card, i) => (
                <ReportCard
                  key={card.id}
                  card={card}
                  onPreview={previewReport}
                  onDownload={downloadReport}
                  loading={reportLoading}
                  index={i}
                />
              ))}
            </div>

            {/* Status */}
            {reportStatus && (
              <Alert className="border-emerald-200 bg-emerald-50">
                <AlertDescription className="text-emerald-800">
                  {reportStatus}
                </AlertDescription>
              </Alert>
            )}

            {/* Legacy Exports */}
            <Card className="border-dashed border-border bg-elevated">
              <CardHeader>
                <CardTitle className="text-base font-semibold text-foreground">Legacy Exports</CardTitle>
                <CardDescription>Direct Excel and Word export (original format)</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-3">
                  <Button variant="outline" className="gap-2" onClick={() => exportExcel(employee, selectedMonth, totals, rateConfig)}>
                    <FileSpreadsheet className="size-4" />
                    Download Excel (.xlsx)
                  </Button>
                  <Button variant="outline" className="gap-2" onClick={() => exportWord(employee, selectedMonth, totals, rateConfig)}>
                    <FileText className="size-4" />
                    Download Word (.docx)
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Batch Export */}
            {batchMode === 'approved' && allEntries.filter(e => e.status === 'approved').length > 1 && (
              <Card className="border border-border bg-surface">
                <CardHeader>
                  <CardTitle className="text-base font-semibold text-foreground">Batch Export</CardTitle>
                  <CardDescription>
                    Generate reports for all {allEntries.filter(e => e.status === 'approved').length} approved employees.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Button variant="outline" onClick={() => {
                    allEntries.forEach(entry => {
                      const emp = entry.emp;
                      if (!emp) return;
                      const claim = displayClaims.find(c => c.employeeId === entry.employeeId);
                      const t = claim?.totals || calculateMonthTotals(entry.employeeId, selectedMonth, rateConfig);
                      exportExcel(emp, selectedMonth, t, rateConfig);
                      setTimeout(() => exportWord(emp, selectedMonth, t, rateConfig), 500);
                    });
                  }} className="gap-2">
                    <Download className="size-4" />
                    Export All as Excel + Word
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>
        )}
      </div>

      {/* Preview Modal */}
      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-w-5xl w-[95vw] h-[85vh] flex flex-col p-0 gap-0">
          <DialogHeader className="px-6 py-4 border-b shrink-0">
            <DialogTitle className="flex items-center gap-2">
              <Eye className="size-4 text-brand-600" />
              {previewTitle}
            </DialogTitle>
            <DialogDescription>Report preview</DialogDescription>
          </DialogHeader>
          <div className="flex-1 overflow-hidden">
            {previewLoading && (
              <div className="flex flex-col items-center justify-center h-full gap-3">
                <Loader2 className="size-8 animate-spin text-brand-600" />
                <p className="text-sm text-muted-foreground">Loading preview...</p>
              </div>
            )}
            {previewError && !previewLoading && (
              <div className="flex flex-col items-center justify-center h-full gap-3 p-6">
                <p className="text-sm text-destructive">{previewError}</p>
                <Button variant="outline" size="sm" onClick={() => previewReport(previewTabs.length > 0 ? 'da' : 'ta')} className="gap-2">
                  <RefreshCw className="size-4" />
                  Retry
                </Button>
              </div>
            )}
            {!previewLoading && !previewError && previewContent && (
              <div className="h-full overflow-auto p-6">
                {previewContent.type === 'tabs' && previewTabs.length > 0 && (
                  <Tabs value={String(activePreviewTab)} onValueChange={(v) => setActivePreviewTab(Number(v))} className="h-full flex flex-col">
                    <TabsList className="shrink-0">
                      {previewTabs.map((sheet, idx) => (
                        <TabsTrigger key={sheet.name} value={String(idx)} className="gap-1.5">
                          <FileType2 className="size-3.5" />
                          {sheet.name}
                        </TabsTrigger>
                      ))}
                    </TabsList>
                    {previewTabs.map((sheet, idx) => (
                      <TabsContent key={sheet.name} value={String(idx)} className="flex-1 overflow-auto mt-4 data-[state=active]:flex data-[state=active]:flex-col">
                        <div
                          className="preview-table-wrap overflow-auto rounded-md border border-border bg-elevated"
                          dangerouslySetInnerHTML={{ __html: previewTabs[idx]?.html || '' }}
                        />
                      </TabsContent>
                    ))}
                  </Tabs>
                )}
                {previewContent.type === 'html' && (
                  <div
                    className="preview-table-wrap overflow-auto rounded-md border border-border bg-elevated h-full"
                    dangerouslySetInnerHTML={{ __html: previewContent.html }}
                  />
                )}
              </div>
            )}
            {!previewLoading && !previewError && !previewContent && (
              <div className="flex items-center justify-center h-full">
                <p className="text-sm text-muted-foreground">No preview available.</p>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
