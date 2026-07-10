import { useState, useEffect, useMemo, useRef } from 'react';
import { getEmployees, getMovements, saveMovement, deleteMovement, getMonthlyClaims, saveMonthlyClaim, migrateMovements, getRateConfig } from '../data/storage';
import { calcHoursOutside, getDABracket, calculateMonthTotals, calculateTravelAmount } from '../data/rateEngine';
import { toast } from 'sonner';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import {
  CalendarIcon, ChevronLeft, ChevronRight, Pencil, Trash2, UserCheck, IndianRupee,
  TrainFront, Save, Plus, RefreshCw,
} from 'lucide-react';

const TODAY = new Date().toISOString().slice(0, 10);

const TRAVEL_MODES = [
  { value: 'bus', label: 'Bus' },
  { value: 'bike', label: 'Bike' },
  { value: 'local_conveyance', label: 'Local Conveyance' },
  { value: 'train', label: 'Train' },
  { value: 'other', label: 'Other' },
];

const MOVEMENT_TYPES = [
  { value: 'travel', label: 'Travel (On Duty)' },
  { value: 'local travel', label: 'Local Travel' },
  { value: 'hq', label: 'HQ (Stationary)' },
  { value: 'nh', label: 'National Holiday' },
  { value: 'leave', label: 'Leave' },
  { value: 'complementary rest', label: 'Complementary Rest' },
];

export default function MovementEntry({ selectedEmployeeId, onSelectEmployee }) {
  const [employees] = useState(getEmployees());
  const [selectedEmpId, setSelectedEmpId] = useState('');
  const [currentMonth, setCurrentMonth] = useState(new Date().toISOString().slice(0, 7));
  const [movements, setMovements] = useState([]);
  const [form, setForm] = useState({
    id: '', date: TODAY, departureTime: '08:00', returnTime: '17:00',
    hoursOutsideHQ: 0, useCalculatedHours: true, distanceKm: 0,
    travelMode: 'bus', movementType: 'travel', amountSpent: 0,
    conveyanceClaimed: false, hotelAmount: 0, holiday: false, remarks: '',
  });
  const [errors, setErrors] = useState({});
  const [submitMsg, setSubmitMsg] = useState('');
  const formRef = useRef(null);

  const rateConfig = useMemo(() => getRateConfig(), [currentMonth, movements]);

  useEffect(() => { migrateMovements(); }, []);

  useEffect(() => {
    if (selectedEmployeeId && selectedEmployeeId !== selectedEmpId) {
      setSelectedEmpId(selectedEmployeeId);
    }
  }, [selectedEmployeeId]);

  useEffect(() => {
    if (selectedEmpId) {
      setMovements(getMovements(currentMonth).filter(m => m.employeeId === selectedEmpId));
    }
  }, [selectedEmpId, currentMonth]);

  useEffect(() => {
    if (form.departureTime && form.returnTime && form.useCalculatedHours) {
      const hours = calcHoursOutside(form.departureTime, form.returnTime);
      setForm(f => ({ ...f, hoursOutsideHQ: hours }));
    }
  }, [form.departureTime, form.returnTime, form.useCalculatedHours]);

  const validate = () => {
    const errs = {};
    if (!form.date) errs.date = 'Date is required';
    if (!form.departureTime) errs.departureTime = 'Departure time is required';
    if (!form.returnTime) errs.returnTime = 'Return time is required';
    if (form.amountSpent < 0) errs.amountSpent = 'Amount cannot be negative';
    if (form.hotelAmount < 0) errs.hotelAmount = 'Amount cannot be negative';
    if (form.useCalculatedHours && form.hoursOutsideHQ > 24) errs.hoursOutsideHQ = 'Hours cannot exceed 24';
    return errs;
  };

  const handleSubmitDay = (e) => {
    e.preventDefault();
    setSubmitMsg('');
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    setErrors({});
    saveMovement({
      ...form,
      employeeId: selectedEmpId,
      month: currentMonth,
      hoursOutsideHQ: form.useCalculatedHours ? calcHoursOutside(form.departureTime, form.returnTime) : form.hoursOutsideHQ,
      id: form.id || undefined,
    });
    resetForm();
    setMovements(getMovements(currentMonth).filter(m => m.employeeId === selectedEmpId));
    toast.success('Day added successfully');
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const resetForm = () => {
    setForm({
      id: '', date: TODAY, departureTime: '08:00', returnTime: '17:00',
      hoursOutsideHQ: 0, useCalculatedHours: true, distanceKm: 0,
      travelMode: 'bus', movementType: 'travel', amountSpent: 0,
      conveyanceClaimed: false, hotelAmount: 0, holiday: false, remarks: '',
    });
    setErrors({});
  };

  const handleEdit = (m) => {
    setForm({
      ...m,
      hoursOutsideHQ: m.hoursOutsideHQ ?? calcHoursOutside(m.departureTime, m.returnTime),
      movementType: m.movementType || 'travel',
    });
    setSubmitMsg('');
    setErrors({});
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleDelete = (id) => {
    if (window.confirm('Delete this movement entry?')) {
      deleteMovement(id);
      setMovements(getMovements(currentMonth).filter(m => m.employeeId === selectedEmpId));
      toast.success('Entry deleted');
    }
  };

  const handleSubmitMonth = () => {
    if (!selectedEmpId) return;
    const emp = getEmployees().find(e => e.id === selectedEmpId);
    if (!emp) return;
    const totals = calculateMonthTotals(selectedEmpId, currentMonth, rateConfig);
    const existing = getMonthlyClaims(currentMonth).find(c => c.employeeId === selectedEmpId);
    const claim = {
      id: existing?.id,
      employeeId: selectedEmpId,
      month: currentMonth,
      status: 'submitted',
      submittedAt: new Date().toISOString(),
      finalizedMovements: movements.map(m => m.id),
      totals,
    };
    saveMonthlyClaim(claim);
    toast.success('Month saved successfully');
  };

  const totals = useMemo(() => {
    if (!selectedEmpId) return null;
    return calculateMonthTotals(selectedEmpId, currentMonth, rateConfig);
  }, [selectedEmpId, currentMonth, movements, rateConfig]);

  const emp = employees.find(e => e.id === selectedEmpId);

  const prevMonth = () => {
    const [y, m] = currentMonth.split('-').map(Number);
    const d = new Date(y, m - 2, 1);
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    setCurrentMonth(`${d.getFullYear()}-${mm}`);
  };

  const nextMonth = () => {
    const [y, m] = currentMonth.split('-').map(Number);
    const d = new Date(y, m, 1);
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    setCurrentMonth(`${d.getFullYear()}-${mm}`);
  };

  const [year, month] = currentMonth.split('-');
  const monthLabel = new Date(Number(year), Number(month) - 1).toLocaleString('default', { month: 'long', year: 'numeric' });

  const inputWrap = (field) => cn('space-y-2', errors[field] && 'text-destructive');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Movement Entry</h1>
        <p className="text-muted-foreground mt-1">
          Record your daily travel details. Fill in the form below and click <strong className="text-foreground">Add Day</strong> after each movement.
        </p>
      </div>

      {/* Employee & Month Selection */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Select Employee &amp; Month</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Employee <span className="text-destructive">*</span></Label>
              <Select value={selectedEmpId} onValueChange={(val) => { setSelectedEmpId(val); if (onSelectEmployee) onSelectEmployee(val); resetForm(); setSubmitMsg(''); }}>
                <SelectTrigger>
                  <SelectValue placeholder="-- Select Employee --" />
                </SelectTrigger>
                <SelectContent>
                  {employees.map(e => (
                    <SelectItem key={e.id} value={e.id}>{e.fullName} ({e.empCode})</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Month <span className="text-destructive">*</span></Label>
              <div className="flex items-center gap-1">
                <Button type="button" variant="outline" size="icon-sm" onClick={prevMonth} aria-label="Previous month">
                  <ChevronLeft className="size-4" />
                </Button>
                <Input
                  type="month"
                  value={currentMonth}
                  onChange={(e) => { setCurrentMonth(e.target.value); setSubmitMsg(''); }}
                  className="text-center font-medium"
                />
                <Button type="button" variant="outline" size="icon-sm" onClick={nextMonth} aria-label="Next month">
                  <ChevronRight className="size-4" />
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Employee Info Bar */}
      {emp && (
        <Card className="bg-elevated animate-slide-in-bottom">
          <CardContent className="py-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
            <span className="font-semibold text-foreground">{emp.fullName}</span>
            <span className="text-border">|</span>
            <span className="text-muted-foreground">{emp.designation}</span>
            <span className="text-border">|</span>
            <span className="text-muted-foreground">Posting: {emp.placeOfPosting}</span>
            <span className="text-border hidden sm:inline">|</span>
            <span className="text-muted-foreground">DOJ: {emp.dateOfJoining}</span>
            <span className="text-border hidden sm:inline">|</span>
            <span className="text-muted-foreground">DOB: {emp.dateOfBirth}</span>
          </CardContent>
        </Card>
      )}

      {/* Toast Message Area */}
      {submitMsg && (
        <Alert className="border-emerald-200 bg-emerald-50">
          <AlertDescription className="text-emerald-800">
            {submitMsg}
          </AlertDescription>
        </Alert>
      )}

      {/* Movement Form */}
      {selectedEmpId && (
        <Card ref={formRef}>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              {form.id ? (
                <><Pencil className="size-4 text-brand-600" /> Edit Movement Day</>
              ) : (
                <><Plus className="size-4 text-brand-600" /> Add Movement Day</>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmitDay} noValidate className="space-y-6">
              {/* Travel Details Section */}
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <div className="h-px flex-1 bg-border" />
                  <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Travel Details</span>
                  <div className="h-px flex-1 bg-border" />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div className={inputWrap('date')}>
                    <Label htmlFor="mov-date">Date <span className="text-destructive">*</span></Label>
                    <Input id="mov-date" type="date" required value={form.date} onChange={(e) => { setForm({ ...form, date: e.target.value }); setErrors(prev => ({ ...prev, date: '' })); }} />
                    {errors.date && <p className="text-xs text-destructive" role="alert">{errors.date}</p>}
                  </div>
                  <div className={inputWrap('departureTime')}>
                    <Label htmlFor="mov-dep">Departure from HQ <span className="text-destructive">*</span></Label>
                    <Input id="mov-dep" type="time" required value={form.departureTime} onChange={(e) => { setForm({ ...form, departureTime: e.target.value }); setErrors(prev => ({ ...prev, departureTime: '' })); }} />
                    {errors.departureTime && <p className="text-xs text-destructive" role="alert">{errors.departureTime}</p>}
                  </div>
                  <div className={inputWrap('returnTime')}>
                    <Label htmlFor="mov-ret">Return to HQ <span className="text-destructive">*</span></Label>
                    <Input id="mov-ret" type="time" required value={form.returnTime} onChange={(e) => { setForm({ ...form, returnTime: e.target.value }); setErrors(prev => ({ ...prev, returnTime: '' })); }} />
                    {errors.returnTime && <p className="text-xs text-destructive" role="alert">{errors.returnTime}</p>}
                  </div>
                  <div className={inputWrap('hoursOutsideHQ')}>
                    <Label htmlFor="mov-hours">Hours Outside HQ</Label>
                    <Input id="mov-hours" type="number" step="0.25" min="0" max="24" value={form.hoursOutsideHQ} disabled={form.useCalculatedHours} onChange={(e) => setForm({ ...form, hoursOutsideHQ: parseFloat(e.target.value) || 0 })} className={form.useCalculatedHours ? 'opacity-60' : ''} />
                    {errors.hoursOutsideHQ && <p className="text-xs text-destructive" role="alert">{errors.hoursOutsideHQ}</p>}
                    <div className="flex items-center gap-2 pt-1">
                      <Checkbox id="mov-auto" checked={form.useCalculatedHours} onCheckedChange={(checked) => setForm({ ...form, useCalculatedHours: checked })} />
                      <Label htmlFor="mov-auto" className="text-sm font-normal cursor-pointer">Auto-calculate from timestamps</Label>
                    </div>
                  </div>
                  <div className={inputWrap('travelMode')}>
                    <Label htmlFor="mov-mode">Travel Mode <span className="text-destructive">*</span></Label>
                    <Select value={form.travelMode} onValueChange={(val) => setForm({ ...form, travelMode: val })}>
                      <SelectTrigger id="mov-mode">
                        <SelectValue placeholder="Select mode" />
                      </SelectTrigger>
                      <SelectContent>
                        {TRAVEL_MODES.map(m => (
                          <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className={inputWrap('movementType')}>
                    <Label htmlFor="mov-type">Movement Type</Label>
                    <Select value={form.movementType} onValueChange={(val) => setForm({ ...form, movementType: val })}>
                      <SelectTrigger id="mov-type">
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                      <SelectContent>
                        {MOVEMENT_TYPES.map(t => (
                          <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground mt-1">Type of duty for this movement entry</p>
                  </div>
                  <div className={inputWrap('amountSpent')}>
                    <Label htmlFor="mov-amount">Amount Spent (&#x20B9;) <span className="text-destructive">*</span></Label>
                    <Input id="mov-amount" type="number" step="0.5" min="0" required value={form.amountSpent} onChange={(e) => { setForm({ ...form, amountSpent: parseFloat(e.target.value) || 0 }); setErrors(prev => ({ ...prev, amountSpent: '' })); }} />
                    {errors.amountSpent && <p className="text-xs text-destructive" role="alert">{errors.amountSpent}</p>}
                    <p className="text-xs text-muted-foreground mt-1">Total fare / travel expense for this trip</p>
                  </div>
                </div>
              </div>

              <Separator />

              {/* Accommodation & Other Section */}
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <div className="h-px flex-1 bg-border" />
                  <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Accommodation &amp; Other</span>
                  <div className="h-px flex-1 bg-border" />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div className={inputWrap('hotelAmount')}>
                    <Label htmlFor="mov-hotel">Hotel Amount (&#x20B9;) <span className="text-xs font-normal text-muted-foreground">(Optional)</span></Label>
                    <Input id="mov-hotel" type="number" step="0.5" min="0" value={form.hotelAmount} onChange={(e) => { setForm({ ...form, hotelAmount: parseFloat(e.target.value) || 0 }); setErrors(prev => ({ ...prev, hotelAmount: '' })); }} placeholder="0" />
                    {errors.hotelAmount && <p className="text-xs text-destructive" role="alert">{errors.hotelAmount}</p>}
                    <p className="text-xs text-muted-foreground mt-1">Enter actual hotel bill amount. Leave as 0 if not claimed.</p>
                  </div>
                  <div className="flex items-end">
                    <div className="flex items-center gap-2">
                      <Checkbox id="mov-conv" checked={form.conveyanceClaimed} onCheckedChange={(checked) => setForm({ ...form, conveyanceClaimed: checked })} />
                      <Label htmlFor="mov-conv" className="text-sm font-normal cursor-pointer">
                        Conveyance claimed (&#x20B9;{rateConfig.conveyancePerTrip || 50}/trip)
                      </Label>
                    </div>
                  </div>
                  <div className="flex items-end">
                    <div className="flex items-center gap-2">
                      <Checkbox id="mov-holiday" checked={form.holiday} onCheckedChange={(checked) => setForm({ ...form, holiday: checked })} />
                      <Label htmlFor="mov-holiday" className="text-sm font-normal cursor-pointer">National / Public Holiday</Label>
                    </div>
                  </div>
                  <div className="sm:col-span-2 lg:col-span-3">
                    <Label htmlFor="mov-remarks">Remarks</Label>
                    <Input id="mov-remarks" value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} placeholder="Optional notes" className="mt-2" />
                  </div>
                </div>
              </div>

              {/* Form Actions */}
              <div className="flex items-center gap-3 pt-2">
                <Button type="submit" className="gap-2">
                  {form.id ? <RefreshCw className="size-4" /> : <Plus className="size-4" />}
                  {form.id ? 'Update Day' : 'Add Day'}
                </Button>
                {form.id && (
                  <Button type="button" variant="outline" onClick={resetForm}>Cancel Edit</Button>
                )}
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Movement Entries Table */}
      {selectedEmpId && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Movement Entries — {monthLabel} ({movements.length} {movements.length === 1 ? 'day' : 'days'})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {movements.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <div className="size-12 rounded-full bg-elevated flex items-center justify-center mb-3">
                  <TrainFront className="size-6 text-muted-foreground" />
                </div>
                <p className="text-sm text-muted-foreground">No entries yet. Add your first movement day above.</p>
              </div>
            ) : (
              <div className="rounded-md border overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-elevated">
                      <th className="px-3 py-2.5 text-left font-medium text-muted-foreground">Date</th>
                      <th className="px-3 py-2.5 text-left font-medium text-muted-foreground">Departure</th>
                      <th className="px-3 py-2.5 text-left font-medium text-muted-foreground">Return</th>
                      <th className="px-3 py-2.5 text-left font-medium text-muted-foreground">Hours Out</th>
                      <th className="px-3 py-2.5 text-left font-medium text-muted-foreground">Mode</th>
                      <th className="px-3 py-2.5 text-right font-medium text-muted-foreground">Spent</th>
                      <th className="px-3 py-2.5 text-right font-medium text-muted-foreground">DA</th>
                      <th className="px-3 py-2.5 text-right font-medium text-muted-foreground">TA</th>
                      <th className="px-3 py-2.5 text-right font-medium text-muted-foreground">Conv</th>
                      <th className="px-3 py-2.5 text-right font-medium text-muted-foreground">Hotel</th>
                      <th className="px-3 py-2.5 text-center font-medium text-muted-foreground">Holiday</th>
                      <th className="px-3 py-2.5 text-center font-medium text-muted-foreground">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {movements.map(m => {
                      const hours = m.useCalculatedHours ? calcHoursOutside(m.departureTime, m.returnTime) : m.hoursOutsideHQ;
                      const da = getDABracket(hours, rateConfig.fullDailyDARate || 265).amount;
                      const ta = calculateTravelAmount(m.travelMode, m.distanceKm, m.amountSpent, rateConfig);
                      return (
                        <tr key={m.id} className="hover:bg-elevated transition-colors">
                          <td className="px-3 py-2.5">{m.date}</td>
                          <td className="px-3 py-2.5">{m.departureTime}</td>
                          <td className="px-3 py-2.5">{m.returnTime}</td>
                          <td className="px-3 py-2.5">
                            {hours.toFixed(2)}
                            {!m.useCalculatedHours && (
                              <Badge variant="secondary" className="ml-1.5 text-[10px] px-1.5 py-0">override</Badge>
                            )}
                          </td>
                          <td className="px-3 py-2.5">
                            <Badge variant="outline" className="capitalize text-xs">{m.travelMode || 'bus'}</Badge>
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono">{'\u20B9'}{m.amountSpent || 0}</td>
                          <td className="px-3 py-2.5 text-right font-mono">{'\u20B9'}{da}</td>
                          <td className="px-3 py-2.5 text-right font-mono">{'\u20B9'}{ta}</td>
                          <td className="px-3 py-2.5 text-right">
                            {m.conveyanceClaimed ? <span className="font-mono">{'\u20B9'}{(rateConfig.conveyancePerTrip || 50)}</span> : <span className="text-muted-foreground">--</span>}
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono">{'\u20B9'}{m.hotelAmount || 0}</td>
                          <td className="px-3 py-2.5 text-center">
                            {m.holiday ? (
                              <Badge className="bg-amber-100 text-amber-700 text-xs">Yes</Badge>
                            ) : (
                              <span className="text-muted-foreground">--</span>
                            )}
                          </td>
                          <td className="px-3 py-2.5 text-center">
                            <div className="flex items-center justify-center gap-1">
                              <Button variant="ghost" size="icon-sm" onClick={() => handleEdit(m)} aria-label={`Edit entry on ${m.date}`}>
                                <Pencil className="size-3.5" />
                              </Button>
                              <Button variant="ghost" size="icon-sm" className="text-destructive hover:text-destructive hover:bg-destructive/10" onClick={() => handleDelete(m.id)} aria-label={`Delete entry on ${m.date}`}>
                                <Trash2 className="size-3.5" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Month Summary */}
      {totals && selectedEmpId && (
        <Card className="border-brand-200 bg-brand-50">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <IndianRupee className="size-4 text-brand-600" />
              Month Summary — {monthLabel}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {[
                { label: 'TA + DA', value: totals.taTotal + totals.daTotal },
                { label: 'Conveyance', value: totals.conveyanceTotal },
                { label: 'Mobile', value: totals.mobileTotal },
                { label: 'Hotel', value: totals.hotelTotal },
                { label: 'Birthday', value: totals.birthdayTotal },
                { label: 'NH / PH', value: totals.nhphTotal },
              ].map((item, index) => (
                <div key={item.label} className="rounded-lg border border-border bg-elevated p-3 animate-slide-in-bottom" style={{ animationDelay: `${index * 50}ms` }}>
                  <p className="text-xs text-muted-foreground mb-1">{item.label}</p>
                  <p className="text-lg font-semibold font-mono">{'\u20B9'}{item.value.toLocaleString('en-IN')}</p>
                </div>
              ))}
              <div className="rounded-lg border-2 border-brand-300 bg-brand-100 p-3">
                <p className="text-xs font-semibold text-brand-700 mb-1">TOTAL</p>
                <p className="text-xl font-bold font-mono text-brand-900">{'\u20B9'}{totals.grandTotal.toLocaleString('en-IN')}</p>
              </div>
            </div>

            <div className="rounded-lg border border-border bg-elevated p-3">
              <p className="text-xs text-muted-foreground mb-1">In Words</p>
              <p className="text-sm font-medium uppercase tracking-wide">{totals.amountInWords.toUpperCase()}</p>
            </div>

            <div className="flex justify-end">
              <Button onClick={handleSubmitMonth} className="gap-2">
                <Save className="size-4" />
                Save Month
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
