import {
  CheckCircleFilled, CloseCircleFilled, ExclamationCircleFilled, InfoCircleFilled,
  CheckOutlined, CloseOutlined, ExclamationCircleOutlined, InfoCircleOutlined,
} from '@ant-design/icons';

// ══════════════════════════════════════════════════════════════
// KNOWN RULESETS
// ══════════════════════════════════════════════════════════════
export const KNOWN_RULESETS = [
  'UCP 600', 'URR 725', 'ISBP 821', 'ISP98', 'eUCP',
  'URDG 758', 'FE Manual Export', 'FE Manual Import', 'IPO 2022',
];

// ══════════════════════════════════════════════════════════════
// STATUS LABELS & CONFIG
// ══════════════════════════════════════════════════════════════
export const STATUS_LABELS = {
  compliant: 'Compliant',
  non_compliant: 'Non-Compliant',
  review_required: 'Review Required',
  not_verified: 'Not Verified',
  pending: 'Pending',
};

export const STATUS_CONFIG = {
  compliant: {
    dot: 'bg-green-500 shadow-[0_0_4px_rgba(22,163,74,0.4)]',
    banner: 'bg-green-50 border border-green-200 text-green-700',
    tag: 'text-green-600 bg-green-50 border border-green-200',
    icon: <CheckCircleFilled className="text-green-600" />,
    iconLg: <CheckCircleFilled className="text-green-600 text-2xl" />,
  },
  non_compliant: {
    dot: 'bg-red-500 shadow-[0_0_4px_rgba(220,38,38,0.4)]',
    banner: 'bg-red-50 border border-red-200 text-red-700',
    tag: 'text-red-600 bg-red-50 border border-red-200',
    icon: <CloseCircleFilled className="text-red-600" />,
    iconLg: <CloseCircleFilled className="text-red-600 text-2xl" />,
  },
  review_required: {
    dot: 'bg-amber-500 shadow-[0_0_4px_rgba(217,119,6,0.4)]',
    banner: 'bg-amber-50 border border-amber-200 text-amber-700',
    tag: 'text-amber-600 bg-amber-50 border border-amber-200',
    icon: <ExclamationCircleFilled className="text-amber-500" />,
    iconLg: <ExclamationCircleFilled className="text-amber-500 text-2xl" />,
  },
  not_verified: {
    dot: 'bg-gray-300',
    banner: 'bg-gray-50 border border-gray-200 text-gray-500',
    tag: 'text-gray-500 bg-gray-50 border border-gray-200',
    icon: <InfoCircleFilled className="text-gray-400" />,
    iconLg: <InfoCircleFilled className="text-gray-400 text-2xl" />,
  },
  pending: {
    dot: 'bg-gray-300',
    banner: 'bg-gray-50 border border-gray-200 text-gray-500',
    tag: 'text-gray-500 bg-gray-50 border border-gray-200',
    icon: <InfoCircleFilled className="text-gray-400" />,
    iconLg: <InfoCircleFilled className="text-gray-400 text-2xl" />,
  },
};

// ══════════════════════════════════════════════════════════════
// CHECK ICONS & COLORS
// ══════════════════════════════════════════════════════════════
export const CHECK_ICONS = {
  pass: <CheckOutlined />,
  fail: <CloseOutlined />,
  warning: <ExclamationCircleOutlined />,
  info: <InfoCircleOutlined />,
};

export const CHECK_COLORS = {
  pass: 'text-green-600',
  fail: 'text-red-600',
  warning: 'text-amber-500',
  info: 'text-blue-500',
};

// ══════════════════════════════════════════════════════════════
// KEY FIELDS
// ══════════════════════════════════════════════════════════════
export const KEY_FIELDS = [
  'Amount', 'Applicant', 'Beneficiary', 'Port_of_Loading', 'Port_of_Discharge',
  'Latest_Shipment_Date', 'Tolerance', 'Presentation_Period', 'Form_of_Credit',
];

// ══════════════════════════════════════════════════════════════
// VERDICT STYLES
// ══════════════════════════════════════════════════════════════
export const VERDICT_STYLES = {
  COMPLIANT: 'bg-green-50 text-green-700 border border-green-200',
  NON_COMPLIANT: 'bg-red-50 text-red-700 border border-red-200',
  REVIEW_REQUIRED: 'bg-amber-50 text-amber-700 border border-amber-200',
  PENDING: 'bg-gray-100 text-gray-500 border border-gray-300',
};

// ══════════════════════════════════════════════════════════════
// SUB-CATEGORY STYLES
// ══════════════════════════════════════════════════════════════
export const SUB_CAT_STYLES = {
  format: 'bg-indigo-50 text-indigo-700',
  copies: 'bg-pink-50 text-red-700',
  content: 'bg-teal-50 text-teal-700',
  issuer: 'bg-orange-50 text-orange-700',
  party: 'bg-purple-50 text-purple-700',
  port: 'bg-sky-50 text-sky-700',
  reference: 'bg-gray-50 text-gray-600',
  certification: 'bg-violet-50 text-violet-700',
  compliance: 'bg-red-50 text-red-700',
};

// ══════════════════════════════════════════════════════════════
// ANT DESIGN THEME CONFIG
// ══════════════════════════════════════════════════════════════
export const selectTheme = {
  components: {
    Select: {
      activeBorderColor: 'rgb(var(--primary-color))',
      hoverBorderColor: 'rgb(var(--tertiary-color))',
      colorPrimary: 'rgb(var(--primary-color))',
    },
  },
};

// ══════════════════════════════════════════════════════════════
// UTILITY FUNCTIONS
// ══════════════════════════════════════════════════════════════

/** Parse SWIFT field 40E (Applicable Rules) to detect rulesets */
export const parse40E = (val) => {
  if (!val) return [];
  const up = val.toUpperCase();
  const found = [];
  if (up.includes('UCP') || up.includes('600')) found.push('UCP 600');
  if (up.includes('URR') || (up.includes('725') && !up.includes('ISBP'))) found.push('URR 725');
  if (up.includes('ISBP') || up.includes('821') || up.includes('745')) found.push('ISBP 821');
  if (up.includes('ISP') && !up.includes('ISBP')) found.push('ISP98');
  else if (up.includes('ISP98')) found.push('ISP98');
  if (up.includes('EUCP')) found.push('eUCP');
  if (up.includes('URDG') || (up.includes('758') && !up.includes('ISBP'))) found.push('URDG 758');
  if (up.includes('FE MANUAL') || up.includes('FE MAN') || up.includes('FOREIGN EXCHANGE')) {
    found.push('FE Manual Export');
    found.push('FE Manual Import');
  }
  return found;
};

/** Format a date string nicely */
export const fmtDate = (s) => {
  if (!s) return '\u2014';
  try {
    const d = new Date(s);
    if (isNaN(d.getTime())) return s;
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
      + ' ' + d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  } catch { return s; }
};

/** Sleep utility */
export const slp = (ms) => new Promise((r) => setTimeout(r, ms));

/** Find vessel name from consolidated fields or documents */
export const findVesselName = (cf, docs) => {
  for (const k of ['Vessel_Name', 'vessel_name', 'Carrying_Vessel']) {
    const v = cf?.[k];
    if (v) return typeof v === 'object' ? v.value : v;
  }
  for (const doc of (docs || [])) {
    const df = doc.fields || doc.extracted_fields || {};
    for (const k of ['vessel_name', 'Vessel_Name', 'vessel', 'Carrying_Vessel']) {
      if (df[k]) return typeof df[k] === 'object' ? df[k].value || df[k] : df[k];
    }
  }
  return '';
};

/** Get a single LC field value from consolidated fields */
export const getLCField = (cf, name) => {
  const v = cf?.[name];
  if (!v) return '';
  return typeof v === 'object' ? (v.value || '') : v;
};
