import { useState, useEffect } from 'react';
import { apiClient } from '../utils/api';
import { toast } from 'sonner';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { Save, RotateCcw, IndianRupee, Clock, Car, Smartphone, Cake, CalendarDays, Hotel, Percent } from 'lucide-react';

const DEFAULTS = {
  fullDailyDARate: 265,
  perKmBikeRate: 5,
  conveyancePerTrip: 50,
  mobileMonthly: 349,
  birthdayAnnual: 0,
  nhphPerDay: 265,
  hotelCeiling: 2000,
  effectiveFrom: '2026-04-01',
  daPercentages: {
    travel: 100,
    local_travel: 100,
    hq: 0,
    nh: 70,
    leave: 0,
    complementary_rest: 0,
  },
  hourThresholdLow: 3,
  hourThresholdHigh: 12,
};

const MOVEMENT_TYPE_LABELS = {
  travel: 'Travel (On Duty)',
  local_travel: 'Local Travel',
  hq: 'HQ (Stationary)',
  nh: 'National Holiday',
  leave: 'Leave',
  complementary_rest: 'Complementary Rest',
};

const RATE_FIELDS = [
  { key: 'fullDailyDARate', label: 'Full Daily DA Rate', icon: IndianRupee, unit: '\u20B9', min: 0, max: 10000, hint: `Full DA for >${DEFAULTS.hourThresholdHigh} hours outside HQ` },
  { key: 'perKmBikeRate', label: 'Per-Km Bike Rate', icon: Car, unit: '\u20B9/km', min: 0, max: 100, hint: 'Reserved for future bike TA calculation' },
  { key: 'conveyancePerTrip', label: 'Conveyance Per Trip', icon: Car, unit: '\u20B9', min: 0, max: 5000, hint: 'Fixed amount per trip for local conveyance' },
  { key: 'mobileMonthly', label: 'Mobile Monthly', icon: Smartphone, unit: '\u20B9', min: 0, max: 10000, hint: 'Monthly mobile reimbursement' },
  { key: 'birthdayAnnual', label: 'Birthday Annual', icon: Cake, unit: '\u20B9', min: 0, max: 50000, hint: 'One-time birthday allowance per year' },
  { key: 'nhphPerDay', label: 'NH/PH Per Day', icon: CalendarDays, unit: '\u20B9', min: 0, max: 10000, hint: 'Rate for duty on National/Public Holiday' },
  { key: 'hotelCeiling', label: 'Hotel Ceiling', icon: Hotel, unit: '\u20B9', min: 0, max: 50000, hint: 'Maximum allowable hotel claim per night' },
  { key: 'hourThresholdLow', label: 'Hour Threshold (Low)', icon: Clock, unit: 'hrs', min: 0, max: 24, hint: 'Hours below this bracket get reduced DA' },
  { key: 'hourThresholdHigh', label: 'Hour Threshold (High)', icon: Clock, unit: 'hrs', min: 0, max: 24, hint: 'Hours above this bracket get full DA' },
];

function RateField({ fieldKey, label, icon: Icon, unit, value, onChange, error, hint, min, max }) {
  return (
    <div className={cn('space-y-2', error && 'text-destructive')}>
      <Label htmlFor={`rc-${fieldKey}`} className="flex items-center gap-1.5">
        <Icon className="size-3.5 text-muted-foreground" />
        {label}
        <span className="text-xs font-normal text-muted-foreground">({unit})</span>
      </Label>
      <Input
        id={`rc-${fieldKey}`}
        type="number"
        min={min}
        max={max}
        step="1"
        value={value}
        onChange={(e) => onChange(fieldKey, parseFloat(e.target.value) || 0)}
        className={cn(error && 'border-destructive focus-visible:ring-destructive')}
      />
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      {error && <p className="text-xs text-destructive" role="alert">{error}</p>}
    </div>
  );
}

export default function RateConfig() {
  const [config, setConfig] = useState(DEFAULTS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState({ type: '', message: '' });

  useEffect(() => {
    apiClient.getRateConfig()
      .then(data => {
        setConfig({
          ...DEFAULTS,
          ...data,
          daPercentages: { ...DEFAULTS.daPercentages, ...(data.daPercentages || {}) },
          hourThresholdLow: data.hourThresholdLow ?? DEFAULTS.hourThresholdLow,
          hourThresholdHigh: data.hourThresholdHigh ?? DEFAULTS.hourThresholdHigh,
        });
        setLoading(false);
      })
      .catch(err => {
        setStatus({ type: 'error', message: 'Failed to load: ' + err.message });
        setLoading(false);
      });
  }, []);

  const handleChange = (field, value) => {
    setConfig(c => ({ ...c, [field]: value }));
    setErrors(prev => ({ ...prev, [field]: '' }));
    setStatus({ type: '', message: '' });
  };

  const handleDAPctChange = (key, value) => {
    const num = Math.max(0, Math.min(100, parseInt(value) || 0));
    setConfig(c => ({ ...c, daPercentages: { ...c.daPercentages, [key]: num } }));
    setErrors(prev => ({ ...prev, [`da_${key}`]: '' }));
    setStatus({ type: '', message: '' });
  };

  const validate = () => {
    const errs = {};
    const numFields = [
      ['fullDailyDARate', 'Full Daily DA Rate', 0, 10000],
      ['perKmBikeRate', 'Per-Km Bike Rate', 0, 100],
      ['conveyancePerTrip', 'Conveyance Per Trip', 0, 5000],
      ['mobileMonthly', 'Mobile Monthly', 0, 10000],
      ['birthdayAnnual', 'Birthday Annual', 0, 50000],
      ['nhphPerDay', 'NH/PH Per Day', 0, 10000],
      ['hotelCeiling', 'Hotel Ceiling', 0, 50000],
      ['hourThresholdLow', 'Hour Threshold (Low)', 0, 24],
      ['hourThresholdHigh', 'Hour Threshold (High)', 0, 24],
    ];
    for (const [key, label, min, max] of numFields) {
      const val = Number(config[key]);
      if (isNaN(val) || val < min) errs[key] = `${label} must be >= ${min}`;
      else if (val > max) errs[key] = `${label} must be <= ${max}`;
    }
    if (config.hourThresholdLow >= config.hourThresholdHigh) {
      errs.hourThresholdLow = 'Low threshold must be less than high threshold';
      errs.hourThresholdHigh = 'High threshold must be greater than low threshold';
    }
    return errs;
  };

  const handleSave = async () => {
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    setErrors({});
    setSaving(true);
    setStatus({ type: '', message: '' });
    try {
      await apiClient.saveRateConfig({
        fullDailyDARate: Number(config.fullDailyDARate),
        perKmBikeRate: Number(config.perKmBikeRate),
        conveyancePerTrip: Number(config.conveyancePerTrip),
        mobileMonthly: Number(config.mobileMonthly),
        birthdayAnnual: Number(config.birthdayAnnual),
        nhphPerDay: Number(config.nhphPerDay),
        hotelCeiling: Number(config.hotelCeiling),
        effectiveFrom: config.effectiveFrom,
        daPercentages: config.daPercentages,
      });
      setStatus({ type: 'success', message: 'Configuration saved successfully! Changes take effect immediately.' });
      toast.success('Rate configuration saved');
    } catch (err) {
      setStatus({ type: 'error', message: 'Save failed: ' + err.message });
      toast.error('Save failed: ' + err.message);
    }
    setSaving(false);
  };

  const handleReset = () => {
    setConfig(DEFAULTS);
    setErrors({});
    setStatus({ type: '', message: '' });
    toast.success('Reset to defaults');
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Rate Configuration</h1>
          <p className="text-muted-foreground mt-1">Loading configuration...</p>
        </div>
        <Card>
          <CardContent className="pt-6 space-y-4">
            <Skeleton className="h-8 w-48" />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-24" />
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const da30 = Math.round(config.fullDailyDARate * ((config.daPercentages?.travel || 100) * 0.30 / 100));
  const da70 = Math.round(config.fullDailyDARate * ((config.daPercentages?.travel || 100) * 0.70 / 100));
  const da100 = Math.round(config.fullDailyDARate * ((config.daPercentages?.travel || 100) / 100));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Rate Configuration</h1>
          <p className="text-muted-foreground mt-1">
            Configure DA rates, TA rates, hour thresholds, and DA percentages by movement type. All changes are saved to the database and apply immediately.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={handleReset} disabled={saving} className="gap-2">
            <RotateCcw className="size-4" />
            Reset Defaults
          </Button>
          <Button onClick={handleSave} disabled={saving} className="gap-2">
            {saving ? <><div className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" /> Saving...</> : <><Save className="size-4" /> Save Configuration</>}
          </Button>
        </div>
      </div>

      {/* Status */}
      {status.message && (
        <Alert className={cn(
          status.type === 'success'
            ? 'border-emerald-200 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/30'
            : 'border-destructive bg-destructive/5'
        )}>
          <AlertDescription className={cn(status.type === 'success' ? 'text-emerald-800 dark:text-emerald-200' : 'text-destructive')}>
            {status.type === 'success' ? '\u2713 ' : '\u2717 '}{status.message}
          </AlertDescription>
        </Alert>
      )}

      {/* Rate Config Tabs */}
      <Tabs defaultValue="da" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4 max-w-2xl">
          <TabsTrigger value="da" className="gap-1.5"><Clock className="size-3.5" />DA Rates</TabsTrigger>
          <TabsTrigger value="eligibility" className="gap-1.5"><Percent className="size-3.5" />Eligibility</TabsTrigger>
          <TabsTrigger value="ta" className="gap-1.5"><Car className="size-3.5" />TA Rates</TabsTrigger>
          <TabsTrigger value="other" className="gap-1.5"><IndianRupee className="size-3.5" />Other</TabsTrigger>
        </TabsList>

        {/* DA Rates */}
        <TabsContent value="da" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Clock className="size-4 text-brand-600" />
                DA Rates
              </CardTitle>
              <CardDescription>Dearness Allowance rates — the core daily allowance paid to field engineers based on hours outside HQ.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {RATE_FIELDS.filter(f => ['fullDailyDARate', 'hourThresholdLow', 'hourThresholdHigh'].includes(f.key)).map(field => {
                  const { key, ...rest } = field
                  return (
                    <RateField
                      key={key}
                      {...rest}
                      fieldKey={key}
                      value={config[key]}
                      onChange={handleChange}
                      error={errors[key]}
                    />
                  )
                })}
              </div>

              {/* Bracket Table */}
              <div className="rounded-lg border border-border bg-elevated p-4">
                <h4 className="text-sm font-semibold mb-3">DA Brackets (Auto-Derived)</h4>
                <div className="space-y-2">
                  <div className="flex items-center justify-between py-2 border-b border-border last:border-0">
                    <span className="text-sm text-muted-foreground">&lt; {config.hourThresholdLow} hours</span>
                    <span className="text-sm font-medium">{Math.round((config.daPercentages?.travel || 100) * 0.30)}%</span>
                    <span className="text-sm font-mono font-semibold">{'\u20B9'}{da30}</span>
                  </div>
                  <div className="flex items-center justify-between py-2 border-b border-border last:border-0">
                    <span className="text-sm text-muted-foreground">{config.hourThresholdLow} – {config.hourThresholdHigh} hours</span>
                    <span className="text-sm font-medium">{Math.round((config.daPercentages?.travel || 100) * 0.70)}%</span>
                    <span className="text-sm font-mono font-semibold">{'\u20B9'}{da70}</span>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <span className="text-sm text-muted-foreground">&gt; {config.hourThresholdHigh} hours</span>
                    <span className="text-sm font-medium">{config.daPercentages?.travel || 100}%</span>
                    <span className="text-sm font-mono font-semibold">{'\u20B9'}{da100}</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* DA Eligibility by Movement Type */}
        <TabsContent value="eligibility">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Percent className="size-4 text-brand-600" />
                DA Eligibility by Movement Type
              </CardTitle>
              <CardDescription>Set the DA percentage for each movement type. Leave, HQ, and Complementary Rest default to 0% (no DA).</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {Object.entries(MOVEMENT_TYPE_LABELS).map(([key, label]) => (
                  <div key={key} className={cn(errors[`da_${key}`] && 'text-destructive')}>
                    <Label htmlFor={`rc-da-${key}`}>{label}</Label>
                    <div className="flex items-center gap-2 mt-2">
                      <Input
                        id={`rc-da-${key}`}
                        type="number"
                        min="0"
                        max="100"
                        step="5"
                        value={config.daPercentages?.[key] ?? 0}
                        onChange={(e) => handleDAPctChange(key, e.target.value)}
                        className={cn(errors[`da_${key}`] && 'border-destructive focus-visible:ring-destructive')}
                      />
                      <span className="text-sm font-medium text-muted-foreground">%</span>
                    </div>
                    {errors[`da_${key}`] && <p className="text-xs text-destructive mt-1" role="alert">{errors[`da_${key}`]}</p>}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TA Rates */}
        <TabsContent value="ta">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Car className="size-4 text-brand-600" />
                TA Rates
              </CardTitle>
              <CardDescription>Travel Allowance rates for conveyance and transport.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {RATE_FIELDS.filter(f => ['perKmBikeRate', 'conveyancePerTrip'].includes(f.key)).map(field => {
                  const { key, ...rest } = field
                  return (
                    <RateField
                      key={key}
                      {...rest}
                      fieldKey={key}
                      value={config[key]}
                      onChange={handleChange}
                      error={errors[key]}
                    />
                  )
                })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Other Allowances */}
        <TabsContent value="other">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <IndianRupee className="size-4 text-brand-600" />
                Other Allowances
              </CardTitle>
              <CardDescription>Mobile reimbursement, birthday allowance, NH/PH duty rate, and hotel ceiling.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {RATE_FIELDS.filter(f => ['mobileMonthly', 'birthdayAnnual', 'nhphPerDay', 'hotelCeiling', 'effectiveFrom'].includes(f.key)).map(field => {
                  const { key, ...rest } = field
                  return (
                    <RateField
                      key={key}
                      {...rest}
                      fieldKey={key}
                      value={config[key]}
                      onChange={handleChange}
                      error={errors[key]}
                    />
                  )
                })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Employee Categories Info */}
      <Card className="border-dashed">
        <CardHeader>
          <CardTitle className="text-base">Employee Categories</CardTitle>
          <CardDescription>All categories follow the same rate rules configured above. Categories are for informational/reporting purposes only.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { name: 'Field Engineer', desc: 'Primary field role' },
              { name: 'Splicer', desc: 'Fiber splicing' },
              { name: 'Helper', desc: 'Field assistant' },
              { name: 'Patroller', desc: 'Network patrolling' },
            ].map(cat => (
              <div key={cat.name} className="rounded-lg border border-border bg-elevated p-3">
                <p className="text-sm font-semibold text-foreground">{cat.name}</p>
                <p className="text-xs text-muted-foreground">{cat.desc}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
