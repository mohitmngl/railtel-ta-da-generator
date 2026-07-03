import { useState, useEffect } from 'react';
import { apiClient } from '../utils/api';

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

export default function RateConfig() {
  const [config, setConfig] = useState(DEFAULTS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState({ type: '', message: '' });
  const [errors, setErrors] = useState({});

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
    } catch (err) {
      setStatus({ type: 'error', message: 'Save failed: ' + err.message });
    }
    setSaving(false);
  };

  const handleReset = () => {
    setConfig(DEFAULTS);
    setErrors({});
    setStatus({ type: '', message: '' });
  };

  if (loading) {
    return <div className="screen"><h2>Rate Configuration</h2><p>Loading configuration...</p></div>;
  }

  const da30 = Math.round(config.fullDailyDARate * ((config.daPercentages?.travel || 100) * 0.30 / 100));
  const da70 = Math.round(config.fullDailyDARate * ((config.daPercentages?.travel || 100) * 0.70 / 100));
  const da100 = Math.round(config.fullDailyDARate * ((config.daPercentages?.travel || 100) / 100));

  return (
    <div className="screen">
      <h2>Rate Configuration</h2>
      <p className="subtitle">Configure DA rates, TA rates, hour thresholds, and DA percentages by movement type. All changes are saved to the database and apply immediately.</p>

      {status.message && (
        <div className={`alert ${status.type === 'success' ? 'alert-success' : 'alert-error'}`} role="status" aria-live="polite">
          {status.type === 'success' ? '\u2713 ' : '\u2717 '}{status.message}
        </div>
      )}

      <div className="form-card">
        <h3>DA Rates</h3>
        <p className="subtitle">Dearness Allowance rates — the core daily allowance paid to field engineers.</p>
        <div className="form-grid">
          <div className={errors.fullDailyDARate ? 'has-error' : ''}>
            <label htmlFor="rc-da-full">Full Daily DA Rate (&#x20B9;)</label>
            <input id="rc-da-full" type="number" min="0" max="10000" step="1"
              value={config.fullDailyDARate} onChange={e => handleChange('fullDailyDARate', parseFloat(e.target.value) || 0)} />
            <span className="field-hint">Full DA for &gt;{config.hourThresholdHigh} hours outside HQ</span>
            {errors.fullDailyDARate && <span className="field-error" role="alert">{errors.fullDailyDARate}</span>}
          </div>
          <div>
            <label htmlFor="rc-da-low">Hour Threshold — Low Bracket (hours)</label>
            <input id="rc-da-low" type="number" min="0" max="24" step="1"
              value={config.hourThresholdLow} onChange={e => handleChange('hourThresholdLow', parseInt(e.target.value) || 0)} />
            <span className="field-hint">Hours below this bracket get reduced DA</span>
            {errors.hourThresholdLow && <span className="field-error" role="alert">{errors.hourThresholdLow}</span>}
          </div>
          <div>
            <label htmlFor="rc-da-high">Hour Threshold — High Bracket (hours)</label>
            <input id="rc-da-high" type="number" min="0" max="24" step="1"
              value={config.hourThresholdHigh} onChange={e => handleChange('hourThresholdHigh', parseInt(e.target.value) || 0)} />
            <span className="field-hint">Hours between low and high get partial DA</span>
            {errors.hourThresholdHigh && <span className="field-error" role="alert">{errors.hourThresholdHigh}</span>}
          </div>
        </div>

        <div className="bracket-table" style={{ marginTop: 16 }}>
          <h4 style={{ marginBottom: 8 }}>DA Brackets (Auto-Derived)</h4>
          <div className="bracket-row">
            <span className="bracket-hours">&lt; {config.hourThresholdLow} hours</span>
            <span className="bracket-percent">{Math.round((config.daPercentages?.travel || 100) * 0.30)}%</span>
            <span className="bracket-amount">&#x20B9;{da30}</span>
          </div>
          <div className="bracket-row">
            <span className="bracket-hours">{config.hourThresholdLow} – {config.hourThresholdHigh} hours</span>
            <span className="bracket-percent">{Math.round((config.daPercentages?.travel || 100) * 0.70)}%</span>
            <span className="bracket-amount">&#x20B9;{da70}</span>
          </div>
          <div className="bracket-row">
            <span className="bracket-hours">&gt; {config.hourThresholdHigh} hours</span>
            <span className="bracket-percent">{config.daPercentages?.travel || 100}%</span>
            <span className="bracket-amount">&#x20B9;{da100}</span>
          </div>
        </div>
      </div>

      <div className="form-card">
        <h3>DA Eligibility by Movement Type (%)</h3>
        <p className="subtitle">Set the DA percentage for each movement type. Leave, HQ, and Complementary Rest default to 0% (no DA). Travel and Local Travel default to 100%.</p>
        <div className="da-pct-grid">
          {Object.entries(MOVEMENT_TYPE_LABELS).map(([key, label]) => (
            <div key={key} className={errors[`da_${key}`] ? 'has-error' : ''}>
              <label htmlFor={`rc-da-${key}`}>{label}</label>
              <div className="da-pct-input">
                <input id={`rc-da-${key}`} type="number" min="0" max="100" step="5"
                  value={config.daPercentages?.[key] ?? 0}
                  onChange={e => handleDAPctChange(key, e.target.value)} />
                <span className="da-pct-symbol">%</span>
              </div>
              {errors[`da_${key}`] && <span className="field-error" role="alert">{errors[`da_${key}`]}</span>}
            </div>
          ))}
        </div>
      </div>

      <div className="form-card">
        <h3>TA Rates</h3>
        <p className="subtitle">Travel Allowance rates for conveyance and transport.</p>
        <div className="form-grid">
          <div className={errors.perKmBikeRate ? 'has-error' : ''}>
            <label htmlFor="rc-bike">Per-Km Bike Rate (&#x20B9;)</label>
            <input id="rc-bike" type="number" min="0" max="100" step="0.5"
              value={config.perKmBikeRate} onChange={e => handleChange('perKmBikeRate', parseFloat(e.target.value) || 0)} />
            <span className="field-hint">Reserved for future bike TA calculation. Currently not used in TA.</span>
            {errors.perKmBikeRate && <span className="field-error" role="alert">{errors.perKmBikeRate}</span>}
          </div>
          <div className={errors.conveyancePerTrip ? 'has-error' : ''}>
            <label htmlFor="rc-conv">Conveyance Per Trip (&#x20B9;)</label>
            <input id="rc-conv" type="number" min="0" max="5000" step="1"
              value={config.conveyancePerTrip} onChange={e => handleChange('conveyancePerTrip', parseFloat(e.target.value) || 0)} />
            <span className="field-hint">Fixed amount per trip for local conveyance (bus, auto, taxi)</span>
            {errors.conveyancePerTrip && <span className="field-error" role="alert">{errors.conveyancePerTrip}</span>}
          </div>
        </div>
      </div>

      <div className="form-card">
        <h3>Other Allowances</h3>
        <p className="subtitle">Mobile reimbursement, birthday allowance, NH/PH duty rate, and hotel ceiling.</p>
        <div className="form-grid">
          <div className={errors.mobileMonthly ? 'has-error' : ''}>
            <label htmlFor="rc-mobile">Mobile Monthly (&#x20B9;)</label>
            <input id="rc-mobile" type="number" min="0" max="10000" step="1"
              value={config.mobileMonthly} onChange={e => handleChange('mobileMonthly', parseFloat(e.target.value) || 0)} />
            <span className="field-hint">Monthly mobile reimbursement (only if opted in by employee)</span>
            {errors.mobileMonthly && <span className="field-error" role="alert">{errors.mobileMonthly}</span>}
          </div>
          <div className={errors.birthdayAnnual ? 'has-error' : ''}>
            <label htmlFor="rc-bday">Birthday Annual (&#x20B9;)</label>
            <input id="rc-bday" type="number" min="0" max="50000" step="1"
              value={config.birthdayAnnual} onChange={e => handleChange('birthdayAnnual', parseFloat(e.target.value) || 0)} />
            <span className="field-hint">One-time birthday allowance per year</span>
            {errors.birthdayAnnual && <span className="field-error" role="alert">{errors.birthdayAnnual}</span>}
          </div>
          <div className={errors.nhphPerDay ? 'has-error' : ''}>
            <label htmlFor="rc-nhph">NH/PH Per Day (&#x20B9;)</label>
            <input id="rc-nhph" type="number" min="0" max="10000" step="1"
              value={config.nhphPerDay} onChange={e => handleChange('nhphPerDay', parseFloat(e.target.value) || 0)} />
            <span className="field-hint">Rate for duty on National Holiday / Public Holiday</span>
            {errors.nhphPerDay && <span className="field-error" role="alert">{errors.nhphPerDay}</span>}
          </div>
          <div className={errors.hotelCeiling ? 'has-error' : ''}>
            <label htmlFor="rc-hotel">Hotel Ceiling (&#x20B9;)</label>
            <input id="rc-hotel" type="number" min="0" max="50000" step="1"
              value={config.hotelCeiling} onChange={e => handleChange('hotelCeiling', parseFloat(e.target.value) || 0)} />
            <span className="field-hint">Maximum allowable hotel claim per night</span>
            {errors.hotelCeiling && <span className="field-error" role="alert">{errors.hotelCeiling}</span>}
          </div>
          <div>
            <label htmlFor="rc-eff">Effective From</label>
            <input id="rc-eff" type="date"
              value={config.effectiveFrom} onChange={e => handleChange('effectiveFrom', e.target.value)} />
            <span className="field-hint">Date from which these rates are applicable</span>
          </div>
        </div>
      </div>

      <div className="form-actions">
        <button className="btn btn-primary btn-lg" onClick={handleSave} disabled={saving}>
          {saving ? 'Saving...' : 'Save Configuration'}
        </button>
        <button className="btn btn-outline btn-lg" onClick={handleReset} disabled={saving}>
          Reset to Defaults
        </button>
      </div>

      <div className="form-card" style={{ marginTop: 24 }}>
        <h3>Employee Categories</h3>
        <p className="subtitle">All categories follow the same rate rules configured above. Categories are for informational/reporting purposes only.</p>
        <ul className="category-list">
          <li><strong>Field Engineer</strong> — Primary field role</li>
          <li><strong>Splicer</strong> — Fiber splicing</li>
          <li><strong>Helper</strong> — Field assistant</li>
          <li><strong>Patroller</strong> — Network patrolling</li>
        </ul>
      </div>
    </div>
  );
}
