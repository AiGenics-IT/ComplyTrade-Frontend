import { useState, useEffect, useRef } from 'react';
import {
  Button,
  message,
  Empty,
  Modal,
  Input,
  Spin,
  Alert,
  Tag,
  Tooltip,
  Select,
} from 'antd';
import {
  ArrowLeftOutlined,
  EditOutlined,
  PlusOutlined,
  SaveOutlined,
  DeleteOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  ExclamationCircleOutlined,
  FileTextOutlined,
  InfoCircleOutlined,
  HistoryOutlined,
  PlayCircleOutlined,
  ReloadOutlined,
  LoadingOutlined,
  DownloadOutlined,
  ClockCircleOutlined,
} from '@ant-design/icons';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import MyButton from '../Components/Button/MyButton';
import { RULESET_OPTIONS } from '../utils';
import MyCheckbox from '../Components/Checkbox/MyCheckbox';
import PDFViewerModal from '../Components/pdf/PDFViewerModal';
import VesselTracking from '../Components/Checklist/VesselTracking';

const { TextArea } = Input;

const STATUS_LABELS = {
  compliant: 'Compliant',
  non_compliant: 'Non-Compliant',
  review_required: 'Review Required',
  not_verified: 'Not Verified',
  pending: 'Pending',
};

const STATUS_CONFIG = {
  compliant: { color: 'green', icon: <CheckCircleOutlined />, dotClass: 'bg-green-500', bannerClass: 'bg-green-50 border-green-200 text-green-700' },
  non_compliant: { color: 'red', icon: <CloseCircleOutlined />, dotClass: 'bg-red-500', bannerClass: 'bg-red-50 border-red-200 text-red-700' },
  review_required: { color: 'orange', icon: <ExclamationCircleOutlined />, dotClass: 'bg-orange-400', bannerClass: 'bg-orange-50 border-orange-200 text-orange-700' },
  not_verified: { color: 'default', icon: <InfoCircleOutlined />, dotClass: 'bg-gray-300', bannerClass: 'bg-gray-50 border-gray-200 text-gray-500' },
  pending: { color: 'default', icon: <InfoCircleOutlined />, dotClass: 'bg-gray-300', bannerClass: 'bg-gray-50 border-gray-200 text-gray-500' },
};

const KEY_FIELDS = [
  'Amount', 'Applicant', 'Beneficiary', 'Port_of_Loading', 'Port_of_Discharge',
  'Latest_Shipment_Date', 'Tolerance', 'Presentation_Period', 'Form_of_Credit',
];

// ─── 40E Parser (mirrors backend _parse_applicable_rulesets) ───
const parse40E = (val) => {
  if (!val) return [];
  const up = val.toUpperCase();
  const found = [];
  if (up.includes('UCP') || up.includes('600')) found.push('UCP 600');
  if (up.includes('URR') || (up.includes('725') && !up.includes('ISBP'))) found.push('URR 725');
  if (up.includes('ISBP') || up.includes('821')) found.push('ISBP 821');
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

const ChecklistPage = () => {
  const navigate = useNavigate();
  const API_BASE = import.meta.env.VITE_APP_API_BASE;
  const [searchParams] = useSearchParams();
  const lcNumber = searchParams.get('lc');
  const { jobId } = useParams();

  // Core state
  const [loading, setLoading] = useState(true);
  const [lcData, setLcData] = useState(null);
  const [points, setPoints] = useState([]);
  const [simpleFields, setSimpleFields] = useState({});
  const [selectedIndex, setSelectedIndex] = useState(null);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState('all');
  const [mt700Expanded, setMt700Expanded] = useState(false);

  // Verification state
  const [verificationId, setVerificationId] = useState(null);
  const [verificationSummary, setVerificationSummary] = useState(null);
  const [mt700Compliance, setMt700Compliance] = useState(null);
  const [amendmentCompliance, setAmendmentCompliance] = useState(null);
  const [urr725Compliance, setUrr725Compliance] = useState(null);
  const [isbp821Compliance, setIsbp821Compliance] = useState(null);
  const [isp98Compliance, setIsp98Compliance] = useState(null);
  const [feManualCompliance, setFeManualCompliance] = useState(null);
  const [vesselCompliance, setVesselCompliance] = useState(null);
  const [amountDateCompliance, setAmountDateCompliance] = useState(null);
  const [verifying, setVerifying] = useState(false);
  const [progressLogs, setProgressLogs] = useState([]);
  const [showProgress, setShowProgress] = useState(false);

  // Ruleset state
  const [availableRulesets, setAvailableRulesets] = useState([]);
  const [detectedRulesets, setDetectedRulesets] = useState([]);
  const [selectedRulesets, setSelectedRulesets] = useState([]);
  const [rspVisible, setRspVisible] = useState(true);

  // Right pane tab state
  const [rightPaneTab, setRightPaneTab] = useState('detail');

  // Auditor notes (keyed by point index)
  const [notes, setNotes] = useState({});

  // Edit Modal
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editingIndex, setEditingIndex] = useState(null);
  const [editForm, setEditForm] = useState({ type: '47A', clauseNumber: '', text: '' });

  // Report PDF modal
  const [reportModalVisible, setReportModalVisible] = useState(false);
  const [reportDoc, setReportDoc] = useState(null);

  // Warnings & documents from API (for LC mismatch etc.)
  const [warnings, setWarnings] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [amendmentsSummary, setAmendmentsSummary] = useState([]);
  const [amendmentsRejected, setAmendmentsRejected] = useState(0);

  // Inline edit tracking
  const [hasEdits, setHasEdits] = useState(false);
  const [editCount, setEditCount] = useState(0);

  // Ruleset check inline edit: { key: 'urr725'|'isbp821'|..., idx: number }
  const [editingRsChk, setEditingRsChk] = useState(null);
  const [rsChkEditForm, setRsChkEditForm] = useState({ status: '', detail: '' });

  const progressEndRef = useRef(null);

  // Verification timer
  const verifyElapsedRef = useRef(0);
  const [verifyElapsedSeconds, setVerifyElapsedSeconds] = useState(0);
  const [verifyFinalElapsed, setVerifyFinalElapsed] = useState(null);

  // Scroll progress log to bottom
  useEffect(() => {
    progressEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [progressLogs]);

  // Verification timer — ticks while verifying
  useEffect(() => {
    if (!verifying) return;
    const interval = setInterval(() => {
      setVerifyElapsedSeconds((p) => {
        verifyElapsedRef.current = p + 1;
        return p + 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [verifying]);

  useEffect(() => {
    if (jobId) loadLCData();
  }, [jobId]);

  // ════════════════════════════════════════════
  // DATA LOADING
  // ════════════════════════════════════════════

  const loadLCData = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch(`${API_BASE}/api/result/${jobId}`);
      if (!response.ok) throw new Error('Failed to fetch results');
      const data = await response.json();

      let lc = null;
      if (lcNumber) {
        lc = data.consolidated_lcs?.find((item) => item.lc_number === lcNumber);
        if (!lc) {
          const finalDoc = (data.documents || []).find(
            (d) => d.category === 'final_lc' && d.data?.DC_Number === lcNumber
          );
          if (finalDoc) lc = buildLcFromFinalDoc(finalDoc);
        }
      } else if (data.consolidated_lcs?.length > 0) {
        lc = data.consolidated_lcs[0];
      } else {
        const finalDoc = (data.documents || []).find((d) => d.category === 'final_lc');
        if (finalDoc) lc = buildLcFromFinalDoc(finalDoc);
        else {
          const lcDoc = (data.documents || []).find((d) => d.category === 'lc');
          if (lcDoc) lc = buildLcFromLcDoc(lcDoc);
        }
      }

      // Store warnings & documents from response
      setWarnings(data.warnings || []);
      setDocuments(data.documents || []);

      if (lc) {
        setLcData(lc);

        // Store amendment info
        setAmendmentsSummary(lc.amendments_summary || []);
        setAmendmentsRejected(lc.amendments_rejected || 0);

        // Build simple fields map
        const cf = lc.consolidated_fields || {};
        const sf = {};
        for (const [k, v] of Object.entries(cf)) {
          if (!Array.isArray(v) && typeof v === 'object' && v?.value !== undefined) sf[k] = v;
        }
        setSimpleFields(sf);

        const checklist = buildChecklistPoints(lc);
        setPoints(checklist);

        // Load rulesets (uses simpleFields, so pass sf directly)
        await loadRulesets(sf, cf);

        // Load existing verification
        await loadVerification(lc.lc_number, checklist);
      } else {
        setError('No LC data found for this job');
      }
    } catch (err) {
      setError(err.message || 'Failed to load LC data');
    } finally {
      setLoading(false);
    }
  };

  const buildLcFromFinalDoc = (finalDoc) => {
    const d = finalDoc.data || {};
    return {
      lc_number: d.DC_Number || 'Unknown',
      original_issue_date: d.Date_of_Issue || '',
      amendments_applied: d.total_amendments_applied || 0,
      amendments_summary: d.amendments_summary || [],
      consolidated_fields: d.consolidated_fields || {},
      documents_required: d.consolidated_fields?.Documents_Required || [],
      additional_conditions: d.consolidated_fields?.Additional_Conditions || [],
    };
  };

  const buildLcFromLcDoc = (lcDoc) => {
    const d = lcDoc.data || {};
    return {
      lc_number: d.DC_Number || 'Unknown',
      original_issue_date: d.Date_of_Issue || '',
      amendments_applied: 0,
      amendments_summary: [],
      consolidated_fields: {},
      documents_required: d.Documents_Required
        ? d.Documents_Required.split(/\d+\./).filter(Boolean).map((text, idx) => ({
            swift_field: '46A', text: text.trim(), clause_number: String(idx + 1),
            swift_field_ref: `46A-${idx + 1}`, amended: false,
          }))
        : [],
      additional_conditions: d.Additional_Conditions
        ? d.Additional_Conditions.split(/\(\d+\)/).filter(Boolean).map((text, idx) => ({
            swift_field: '47A', text: text.trim(), clause_number: String(idx + 1),
            swift_field_ref: `47A-${idx + 1}`, amended: false,
          }))
        : [],
    };
  };

  // ─── Build checklist points (46A + 47A + 45A) ───
  const buildChecklistPoints = (lc) => {
    const cf = lc.consolidated_fields || {};
    const allPoints = [];

    const addSection = (arr, defaultField) => {
      if (!Array.isArray(arr)) return;
      arr.forEach((item) => {
        const isObj = typeof item === 'object';
        allPoints.push({
          id: allPoints.length + 1,
          type: isObj ? (item.swift_field || defaultField) : defaultField,
          text: isObj ? (item.text || '') : String(item),
          clauseNumber: isObj ? item.clause_number : null,
          swiftFieldRef: isObj ? (item.swift_field_ref || item.swift_field) : null,
          checked: false,
          amended: isObj ? !!item.amended : false,
          amendedBy: isObj ? (item.amended_by || []) : [],
          source: defaultField === '46A' ? 'Documents_Required' : defaultField === '47A' ? 'Additional_Conditions' : 'Description_of_Goods',
          verification: null,
        });
      });
    };

    addSection(cf.Documents_Required || lc.documents_required || [], '46A');
    addSection(cf.Additional_Conditions || lc.additional_conditions || [], '47A');
    addSection(cf.Description_of_Goods || [], '45A');

    return allPoints;
  };

  // ════════════════════════════════════════════
  // RULESETS
  // ════════════════════════════════════════════

  const loadRulesets = async (sf, cf) => {
    // Fetch available rulesets from API
    let uploaded = [];
    try {
      const r = await fetch(`${API_BASE}/api/compliance/rulesets`);
      if (r.ok) {
        const d = await r.json();
        uploaded = (d.rulesets || []).map((rs) => rs.title);
      }
    } catch (_) {
      // silently fail
    }
    setAvailableRulesets(uploaded);

    // Parse 40E from LC fields
    const ar = sf?.Applicable_Rules || cf?.Applicable_Rules;
    const val40e = ar ? (typeof ar === 'object' ? ar.value : ar) : '';
    const detected = parse40E(val40e);
    setDetectedRulesets(detected);

    // Auto-select ALL uploaded rulesets (matches HTML behaviour — checkbox checked = isUploaded)
    setSelectedRulesets(uploaded);
  };

  const toggleRuleset = (rs) => {
    setSelectedRulesets((prev) =>
      prev.includes(rs) ? prev.filter((r) => r !== rs) : [...prev, rs]
    );
  };

  const displayFieldValue = (value) => {
    if (value === null || value === undefined) return '';
    if (typeof value === 'string') return value;
    if (typeof value === 'number' || typeof value === 'boolean') return String(value);
    if (Array.isArray(value)) {
      if (value.length === 0) return '';
      if (value.every((v) => typeof v === 'string' || typeof v === 'number')) return value.join(', ');
      return `${value.length} item(s)`;
    }
    if (typeof value === 'object') {
      if (value.text) return String(value.text);
      if (value.label) return String(value.label);
      if (value.name) return String(value.name);
      if (value.required !== undefined) return value.required ? 'Required' : 'Not required';
      const entries = Object.entries(value);
      if (entries.length === 0) return '';
      return entries.map(([k, v]) => `${k}: ${v}`).join(', ');
    }
    return String(value);
  };

  const get40EValue = () => {
    const ar = simpleFields?.Applicable_Rules || lcData?.consolidated_fields?.Applicable_Rules;
    return ar ? (typeof ar === 'object' ? ar.value : ar) : '';
  };

  // ════════════════════════════════════════════
  // VERIFICATION
  // ════════════════════════════════════════════

  const loadVerification = async (lcNum, checklistPoints) => {
    try {
      const res = await fetch(`${API_BASE}/api/verify/history/${jobId}`);
      if (!res.ok) return;
      const data = await res.json();
      const latest = (data.verifications || []).find(
        (v) => v.lc_number === lcNum && v.status === 'completed'
      );
      if (!latest) return;

      setVerificationId(latest.verification_id);
      const rr = await fetch(`${API_BASE}/api/verify/result/${latest.verification_id}`);
      if (!rr.ok) return;
      const vd = await rr.json();
      const results = vd.results || [];
      const summary = vd.summary || null;

      setVerificationSummary(summary);
      setMt700Compliance(vd.mt700_compliance || null);
      setAmendmentCompliance(vd.amendment_compliance || null);
      setUrr725Compliance(vd.urr725_compliance || null);
      setIsbp821Compliance(vd.isbp821_compliance || null);
      setIsp98Compliance(vd.isp98_compliance || null);
      setFeManualCompliance(vd.fe_manual_compliance || null);
      setVesselCompliance(vd.vessel_compliance || null);
      setAmountDateCompliance(vd.amount_date_compliance || null);

      // Map results to points
      const updated = checklistPoints.map((p) => ({ ...p }));
      results.forEach((vr) => {
        const pt = updated.find(
          (p) =>
            (p.clauseNumber && p.clauseNumber === vr.clauseNumber) ||
            (p.text && p.text.substring(0, 80) === (vr.requirement || '').substring(0, 80))
        );
        if (pt) {
          pt.verification = vr;
          if (vr.status === 'compliant') pt.checked = true;
        }
      });
      setPoints(updated);
    } catch (_) {
      // silently fail
    }
  };

  const isTimeoutError = (err, res) => {
    if (res && (res.status === 408 || res.status === 504 || res.status === 502 || res.status === 503)) return true;
    const msg = (err?.message || '').toLowerCase();
    return msg.includes('timeout') || msg.includes('timed out') || msg.includes('network') || msg.includes('failed to fetch') || msg.includes('aborted');
  };

  const runVerification = async () => {
    const lcNum = lcData?.lc_number;
    if (!lcNum) return;

    setVerifying(true);
    setProgressLogs(['Starting verification...']);
    setShowProgress(true);
    setVerifyElapsedSeconds(0);
    verifyElapsedRef.current = 0;
    setVerifyFinalElapsed(null);

    const MAX_RETRIES = 3;
    let attempt = 0;
    let lastError = null;

    const body = selectedRulesets.length > 0
      ? JSON.stringify({ rulesets: selectedRulesets })
      : JSON.stringify({});

    setProgressLogs((prev) => [
      ...prev,
      `Rulesets: ${selectedRulesets.length > 0 ? selectedRulesets.join(', ') : 'auto-detect from 40E'}`,
    ]);

    while (attempt < MAX_RETRIES) {
      attempt++;
      try {
        if (attempt > 1) {
          setProgressLogs((prev) => [...prev, `Retry attempt ${attempt}/${MAX_RETRIES}...`]);
        }

        const res = await fetch(`${API_BASE}/api/verify/${jobId}/${lcNum}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body,
        });
        if (!res.ok) {
          const e = await res.json().catch(() => ({}));
          const err = new Error(e.error || `Server ${res.status}`);
          if (isTimeoutError(err, res) && attempt < MAX_RETRIES) {
            lastError = err;
            setProgressLogs((prev) => [...prev, `Timeout error (attempt ${attempt}/${MAX_RETRIES}): ${err.message}`]);
            await new Promise((r) => setTimeout(r, 2000 * attempt));
            continue;
          }
          throw err;
        }
        const data = await res.json();
        const vId = data.verification_id;
        setVerificationId(vId);
        setProgressLogs((prev) => [...prev, `ID: ${vId.substring(0, 8)}...`]);

        await pollVerification(vId);
        return;
      } catch (err) {
        lastError = err;
        if (isTimeoutError(err, null) && attempt < MAX_RETRIES) {
          setProgressLogs((prev) => [...prev, `Timeout error (attempt ${attempt}/${MAX_RETRIES}): ${err.message}`]);
          await new Promise((r) => setTimeout(r, 2000 * attempt));
          continue;
        }
        setProgressLogs((prev) => [...prev, `Error: ${err.message}`]);
        setVerifying(false);
        return;
      }
    }

    // All retries exhausted
    setProgressLogs((prev) => [...prev, `Error: All ${MAX_RETRIES} attempts failed. ${lastError?.message || 'Timeout'}`]);
    setVerifying(false);
  };

  const pollVerification = async (id) => {
    let attempts = 0;
    while (attempts < 120) {
      await new Promise((r) => setTimeout(r, 1000));
      attempts++;
      try {
        const res = await fetch(`${API_BASE}/api/verify/status/${id}`);
        if (!res.ok) continue;
        const data = await res.json();

        const logs = data.progress_log || [];
        if (logs.length) {
          setProgressLogs(logs.map((l) => l.message));
        }

        if (data.status === 'completed') {
          setProgressLogs((prev) => [...prev, 'Verification complete!']);
          setVerifyFinalElapsed(verifyElapsedRef.current);
          const rr = await fetch(`${API_BASE}/api/verify/result/${id}`);
          if (rr.ok) {
            const vd = await rr.json();
            const results = vd.results || [];
            const summary = vd.summary || null;
            setVerificationSummary(summary);
            setMt700Compliance(vd.mt700_compliance || null);
            setAmendmentCompliance(vd.amendment_compliance || null);
            setUrr725Compliance(vd.urr725_compliance || null);
            setIsbp821Compliance(vd.isbp821_compliance || null);
            setIsp98Compliance(vd.isp98_compliance || null);
            setFeManualCompliance(vd.fe_manual_compliance || null);
            setVesselCompliance(vd.vessel_compliance || null);
            setAmountDateCompliance(vd.amount_date_compliance || null);
            // Map results to points via functional update
            setPoints((prev) => {
              const updated = prev.map((p) => ({ ...p }));
              results.forEach((vr) => {
                const pt = updated.find(
                  (p) =>
                    (p.clauseNumber && p.clauseNumber === vr.clauseNumber) ||
                    (p.text && p.text.substring(0, 80) === (vr.requirement || '').substring(0, 80))
                );
                if (pt) {
                  pt.verification = vr;
                  if (vr.status === 'compliant') pt.checked = true;
                }
              });
              return updated;
            });
          }
          setVerifying(false);
          setTimeout(() => setShowProgress(false), 3000);
          return;
        }

        if (data.status === 'failed') {
          setProgressLogs((prev) => [...prev, `Failed: ${data.message || 'Unknown error'}`]);
          setVerifying(false);
          return;
        }
      } catch (_) {
        // continue polling
      }
    }
    setVerifying(false);
  };

  // ════════════════════════════════════════════
  // DOWNLOAD REPORT
  // ════════════════════════════════════════════

  const viewReport = () => {
    const lcNum = lcData?.lc_number;
    if (!lcNum) return;
    setReportDoc({
      download_url: `/api/report/${jobId}/${lcNum}`,
      object_type: 'Compliance Report',
    });
    setReportModalVisible(true);
  };

  // ════════════════════════════════════════════
  // ACTIONS
  // ════════════════════════════════════════════

  const toggleCheck = (index) => {
    setPoints((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], checked: !updated[index].checked };
      return updated;
    });
  };

  const selectPoint = (index) => setSelectedIndex(index);

  // Find sibling points in the same clause (same clause number + same swift field)
  const getClauseSiblings = (index) => {
    const p = points[index];
    if (!p.clauseNumber) return [index];
    const siblings = [];
    points.forEach((pt, j) => {
      if (pt.clauseNumber === p.clauseNumber && pt.type === p.type) siblings.push(j);
    });
    return siblings.length > 1 ? siblings : [index];
  };

  // Recalculate verification summary immediately from the updated points array
  // (mirrors HTML's recalcSummary — keeps header stats in sync with mark/flag actions)
  const recalcSummaryFromPoints = (newPoints) => {
    const verified = newPoints.filter((p) => p.verification);
    if (!verified.length) return;
    const comp  = verified.filter((p) => p.verification.status === 'compliant').length;
    const nc    = verified.filter((p) => p.verification.status === 'non_compliant').length;
    const rr    = verified.filter((p) => p.verification.status === 'review_required').length;
    const nv    = verified.filter((p) => !['compliant', 'non_compliant', 'review_required'].includes(p.verification.status)).length;
    const tot   = verified.length;
    const rate  = tot > 0 ? `${((comp / tot) * 100).toFixed(1)}%` : '0%';
    const verdict = nc > 0 ? 'NON_COMPLIANT' : rr > 0 ? 'REVIEW_REQUIRED' : 'COMPLIANT';
    setVerificationSummary((prev) =>
      prev
        ? { ...prev, compliant: comp, non_compliant: nc, review_required: rr, not_verified: nv, total_clauses: tot, compliance_rate: rate, overall_verdict: verdict }
        : null
    );
  };

  const markVerified = (index) => {
    const note = notes[index] || '';
    const targets = getClauseSiblings(index);
    let updatedPoints;
    setPoints((prev) => {
      const updated = [...prev];
      targets.forEach((idx) => {
        updated[idx] = { ...updated[idx], checked: true };
        if (updated[idx].verification) {
          updated[idx] = {
            ...updated[idx],
            verification: {
              ...updated[idx].verification,
              status: 'compliant',
              summary: note.trim() ? `Auditor: ${note.trim()}` : 'Manually marked compliant by auditor',
              checks: (updated[idx].verification.checks || []).map((c) => ({
                ...c,
                status: c.status === 'fail' || c.status === 'warning' ? 'pass' : c.status,
                detail: c.detail.includes('[Auditor override]') ? c.detail : `${c.detail} [Auditor override]`,
              })),
              rule_checks: (updated[idx].verification.rule_checks || []).map((c) => ({
                ...c,
                status: c.status === 'fail' || c.status === 'warning' ? 'pass' : c.status,
                detail: c.detail.includes('[Auditor override]') ? c.detail : `${c.detail} [Auditor override]`,
              })),
            },
          };
        }
      });
      updatedPoints = updated;
      return updated;
    });
    // Immediately update header stats + show Apply Changes bar
    if (updatedPoints) recalcSummaryFromPoints(updatedPoints);
    setHasEdits(true);
    setEditCount((c) => c + 1);
    const cnt = targets.length > 1 ? ` (${targets.length} points in clause)` : '';
    message.success(`Marked as COMPLIANT by auditor${cnt}`);
  };

  const flagDiscrepancy = (index) => {
    const note = notes[index] || '';
    if (!note.trim()) {
      message.warning('Please add a note describing the discrepancy before flagging.');
      return;
    }
    const targets = getClauseSiblings(index);
    let updatedPoints;
    setPoints((prev) => {
      const updated = [...prev];
      targets.forEach((idx) => {
        updated[idx] = { ...updated[idx], checked: false };
        if (updated[idx].verification) {
          updated[idx] = {
            ...updated[idx],
            verification: {
              ...updated[idx].verification,
              status: 'non_compliant',
              summary: `Auditor flagged: ${note.trim()}`,
            },
          };
        }
      });
      updatedPoints = updated;
      return updated;
    });
    // Immediately update header stats + show Apply Changes bar
    if (updatedPoints) recalcSummaryFromPoints(updatedPoints);
    setHasEdits(true);
    setEditCount((c) => c + 1);
    // Copy note to all sibling points
    const newNotes = { ...notes };
    targets.forEach((idx) => { newNotes[idx] = note; });
    setNotes(newNotes);
    const cnt = targets.length > 1 ? ` (${targets.length} points in clause)` : '';
    message.error(`Flagged as NON-COMPLIANT by auditor${cnt}`);
  };

  // Called from VerificationDetail when a check is edited inline
  const updateVerification = (pointIndex, updatedV) => {
    setPoints((prev) => {
      const updated = [...prev];
      updated[pointIndex] = { ...updated[pointIndex], verification: updatedV };
      return updated;
    });
    setHasEdits(true);
    setEditCount((c) => c + 1);
  };

  const applyEdits = async () => {
    if (!verificationId) { message.error('No verification to update'); return; }
    const results = points.filter((p) => p.verification).map((p) => p.verification);
    const manualClauses = points
      .filter((p) => p.source === 'Manual')
      .map((p) => ({ clause_text: p.text, swift_field: p.type, clause_number: p.clauseNumber, status: p.verification?.status || 'not_verified', is_manual: true }));
    const comp = results.filter((r) => r.status === 'compliant').length;
    const nc = results.filter((r) => r.status === 'non_compliant').length;
    const rr = results.filter((r) => r.status === 'review_required').length;
    const nv = results.filter((r) => !['compliant', 'non_compliant', 'review_required'].includes(r.status)).length;
    const total = results.length;
    const rate = total > 0 ? `${((comp / total) * 100).toFixed(1)}%` : '0%';
    const verdict = nc > 0 ? 'NON_COMPLIANT' : rr > 0 ? 'REVIEW_REQUIRED' : 'COMPLIANT';
    const summary = {
      total_clauses: total, compliant: comp, non_compliant: nc,
      review_required: rr, not_verified: nv,
      compliance_rate: rate, overall_verdict: verdict,
      overall_message: `${comp}/${total} clauses compliant (edited)`,
    };
    const body = {
      results, summary,
      ...(manualClauses.length > 0 ? { manual_clauses: manualClauses } : {}),
      ...(mt700Compliance ? { mt700_compliance: mt700Compliance } : {}),
      ...(urr725Compliance ? { urr725_compliance: urr725Compliance } : {}),
      ...(isbp821Compliance ? { isbp821_compliance: isbp821Compliance } : {}),
      ...(isp98Compliance ? { isp98_compliance: isp98Compliance } : {}),
      ...(feManualCompliance ? { fe_manual_compliance: feManualCompliance } : {}),
      ...(vesselCompliance ? { vessel_compliance: vesselCompliance } : {}),
      ...(amountDateCompliance ? { amount_date_compliance: amountDateCompliance } : {}),
    };
    try {
      const r = await fetch(`${API_BASE}/api/verify/update/${verificationId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (!r.ok) throw new Error('Save failed');
      setHasEdits(false);
      setEditCount(0);
      setVerificationSummary(summary);
      message.success('Changes saved — report will reflect edits');
    } catch (e) {
      message.error('Failed to save: ' + e.message);
    }
  };

  const discardEdits = async () => {
    if (!verificationId) return;
    try {
      const rr = await fetch(`${API_BASE}/api/verify/result/${verificationId}`);
      if (rr.ok) {
        const vd = await rr.json();
        const results = vd.results || [];
        setVerificationSummary(vd.summary || null);
        setMt700Compliance(vd.mt700_compliance || null);
        setAmendmentCompliance(vd.amendment_compliance || null);
        setUrr725Compliance(vd.urr725_compliance || null);
        setIsbp821Compliance(vd.isbp821_compliance || null);
        setIsp98Compliance(vd.isp98_compliance || null);
        setFeManualCompliance(vd.fe_manual_compliance || null);
        setVesselCompliance(vd.vessel_compliance || null);
        setAmountDateCompliance(vd.amount_date_compliance || null);
        setPoints((prev) => {
          const updated = prev.map((p) => ({ ...p, verification: null, checked: false }));
          results.forEach((vr) => {
            const pt = updated.find(
              (p) =>
                (p.clauseNumber && p.clauseNumber === vr.clauseNumber) ||
                (p.text && p.text.substring(0, 80) === (vr.requirement || '').substring(0, 80))
            );
            if (pt) { pt.verification = vr; if (vr.status === 'compliant') pt.checked = true; }
          });
          return updated;
        });
      }
    } catch (_) {}
    setHasEdits(false);
    setEditCount(0);
    message.info('Edits discarded');
  };

  // Edit an individual ruleset check (urr725, isbp821, isp98, fe_manual, vessel, amount_date)
  const saveRsCheck = (compKey, idx) => {
    const map = {
      urr725:      [urr725Compliance,      setUrr725Compliance],
      isbp821:     [isbp821Compliance,     setIsbp821Compliance],
      isp98:       [isp98Compliance,       setIsp98Compliance],
      fe_manual:   [feManualCompliance,    setFeManualCompliance],
      vessel:      [vesselCompliance,      setVesselCompliance],
      amount_date: [amountDateCompliance,  setAmountDateCompliance],
    };
    const [data, setter] = map[compKey] || [];
    if (!data || !setter) return;
    const ck = data.checks ? 'checks' : 'results';
    setter({ ...data, [ck]: data[ck].map((c, i) => i === idx ? { ...c, ...rsChkEditForm } : c) });
    setHasEdits(true);
    setEditCount((c) => c + 1);
    setEditingRsChk(null);
  };

  // ════════════════════════════════════════════
  // FILTERS & STATS
  // ════════════════════════════════════════════

  const getFilteredPoints = () => {
    return points.filter((p) => {
      if (filter === 'all') return true;
      if (filter === 'amended') return p.amended;
      if (filter === 'compliant') return p.verification?.status === 'compliant';
      if (filter === 'fail') return p.verification?.status === 'non_compliant';
      if (filter === 'review') return p.verification?.status === 'review_required';
      return p.type === filter;
    });
  };

  const getFilterCounts = () => {
    const c = { all: points.length, '46A': 0, '47A': 0, '45A': 0, amended: 0, compliant: 0, fail: 0, review: 0 };
    points.forEach((p) => {
      if (p.type === '46A') c['46A']++;
      if (p.type === '47A') c['47A']++;
      if (p.type === '45A') c['45A']++;
      if (p.amended) c.amended++;
      if (p.verification?.status === 'compliant') c.compliant++;
      if (p.verification?.status === 'non_compliant') c.fail++;
      if (p.verification?.status === 'review_required') c.review++;
    });
    return c;
  };

  const getStats = () => {
    const total = points.length;
    const checked = points.filter((p) => p.checked).length;
    return { total, checked };
  };

  // ════════════════════════════════════════════
  // EDIT MODAL
  // ════════════════════════════════════════════

  const openEditModal = (index = null) => {
    if (index !== null) {
      const p = points[index];
      setEditForm({ type: p.type, clauseNumber: p.clauseNumber || '', text: p.text });
      setEditingIndex(index);
    } else {
      setEditForm({ type: '47A', clauseNumber: '', text: '' });
      setEditingIndex(null);
    }
    setEditModalVisible(true);
  };

  const saveEdit = () => {
    const sf = editForm.type || 'MANUAL';
    const cn = editForm.clauseNumber || null;
    const ref = cn ? `${sf}-${cn}` : sf;

    if (editingIndex !== null) {
      setPoints((prev) => {
        const updated = [...prev];
        updated[editingIndex] = {
          ...updated[editingIndex],
          type: sf, text: editForm.text || 'No content',
          clauseNumber: cn, swiftFieldRef: ref,
        };
        return updated;
      });
    } else {
      setPoints((prev) => [
        ...prev,
        {
          id: prev.length + 1, type: sf, text: editForm.text || 'No content',
          clauseNumber: cn, swiftFieldRef: ref,
          checked: false, amended: false, amendedBy: [],
          source: 'Manual', verification: null,
        },
      ]);
    }
    setHasEdits(true);
    setEditCount((c) => c + 1);
    setEditModalVisible(false);
    message.success('Clause saved');
  };

  const deleteClause = () => {
    if (editingIndex !== null) {
      Modal.confirm({
        title: 'Delete this clause?',
        content: 'This action cannot be undone.',
        okText: 'Delete',
        okType: 'danger',
        onOk: () => {
          setPoints((prev) => {
            const updated = prev.filter((_, idx) => idx !== editingIndex);
            updated.forEach((p, i) => (p.id = i + 1));
            return updated;
          });
          setEditModalVisible(false);
          if (selectedIndex === editingIndex) setSelectedIndex(null);
          message.success('Clause deleted');
        },
      });
    }
  };

  // ════════════════════════════════════════════
  // RENDER
  // ════════════════════════════════════════════

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <Spin size="large" tip="Loading checklist..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8 min-h-screen">
        <Alert
          message="Error Loading Checklist"
          description={error}
          type="error"
          showIcon
          action={<Button onClick={() => navigate('/projects')}>Back to Projects</Button>}
        />
      </div>
    );
  }

  if (!lcData) {
    return (
      <div className="p-8 min-h-screen">
        <Empty description="LC data not found" image={Empty.PRESENTED_IMAGE_SIMPLE} />
        <div className="text-center mt-4">
          <Button type="primary" className="bg-primary border-primary" onClick={() => navigate('/projects')}>
            Back to Projects
          </Button>
        </div>
      </div>
    );
  }

  const stats = getStats();
  const selectedPoint = selectedIndex !== null ? points[selectedIndex] : null;
  const filteredPoints = getFilteredPoints();
  const filterCounts = getFilterCounts();
  const vs = verificationSummary;
  const val40e = get40EValue();
  const uploadedUpper = availableRulesets.map((t) => t.toUpperCase());

  const filterOptions = [
    ['all', `All (${filterCounts.all})`],
    ['46A', `46A Docs (${filterCounts['46A']})`],
    ['47A', `47A Conditions (${filterCounts['47A']})`],
    ...(filterCounts['45A'] > 0 ? [['45A', `45A Goods (${filterCounts['45A']})`]] : []),
    ...(filterCounts.amended > 0 ? [['amended', `Amended (${filterCounts.amended})`]] : []),
    ['compliant', `Compliant (${filterCounts.compliant})`],
    ['fail', `Non-Compliant (${filterCounts.fail})`],
    ['review', `Need Review (${filterCounts.review})`],
  ];

  return (
    <div className="max-w-[1500px] mx-auto flex flex-col" style={{ height: 'calc(130vh - 32px)' }}>

        {/* ─── Header ─── */}
        <div className="bg-white rounded-t-2xl border border-b-0 border-gray-200">
          <div className="px-6 py-4 flex justify-between items-center">
            <div className="flex items-center gap-4">
              <button
                onClick={() => navigate(-1)}
                className="w-9 h-9 flex items-center justify-center rounded-lg bg-gray-100 hover:bg-primary/10 text-gray-500 hover:text-primary transition-all cursor-pointer border-0"
              >
                <ArrowLeftOutlined />
              </button>
              <div>
                <h2 className="m-0 text-xl font-bold text-gray-800 flex items-center gap-2">
                  LC Verification
                  <span className="text-sm font-semibold text-primary bg-primary/10 px-2.5 py-0.5 rounded-md">
                    {lcData.lc_number}
                  </span>
                </h2>
                <div className="text-xs text-gray-400 mt-1">
                  Issued {lcData.original_issue_date || '—'} · {lcData.amendments_applied || 0} amendments · {points.length} clauses
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {vs && (
                <button
                  onClick={viewReport}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium border border-gray-200 text-gray-600 bg-white hover:border-primary hover:text-primary cursor-pointer transition-all"
                >
                  <DownloadOutlined /> Report
                </button>
              )}
              <MyButton onClick={runVerification} disabled={verifying} className="!py-2">
                {verifying
                  ? <><LoadingOutlined className="mr-1.5" /> Running...</>
                  : vs
                    ? <><ReloadOutlined className="mr-1.5" /> Re-run</>
                    : <><PlayCircleOutlined className="mr-1.5" /> Run Verification</>}
              </MyButton>
            </div>
          </div>

          {/* ─── Stats Row ─── */}
          {vs ? (
            <div className="px-6 pb-4 flex gap-3">
              {[
                { label: 'Compliant', value: vs.compliant, color: 'text-green-600', bg: 'bg-green-50', border: 'border-green-100' },
                { label: 'Non-Compliant', value: vs.non_compliant, color: 'text-red-500', bg: 'bg-red-50', border: 'border-red-100' },
                { label: 'Review', value: vs.review_required || 0, color: 'text-orange-500', bg: 'bg-orange-50', border: 'border-orange-100' },
                { label: 'Unverified', value: vs.not_verified || 0, color: 'text-gray-400', bg: 'bg-gray-50', border: 'border-gray-200' },
                { label: 'Rate', value: vs.compliance_rate || '—', color: 'text-primary', bg: 'bg-primary/5', border: 'border-primary/10' },
              ].map((s) => (
                <div key={s.label} className={`flex-1 px-4 py-2.5 rounded-xl ${s.bg} border ${s.border}`}>
                  <div className={`text-xl font-bold ${s.color}`}>{s.value}</div>
                  <div className="text-[11px] text-gray-500 font-medium">{s.label}</div>
                </div>
              ))}
              <div className={`flex-1 px-4 py-2.5 rounded-xl border ${
                vs.overall_verdict === 'COMPLIANT' ? 'bg-green-50 border-green-200'
                  : vs.overall_verdict === 'NON_COMPLIANT' ? 'bg-red-50 border-red-200'
                    : 'bg-orange-50 border-orange-200'
              }`}>
                <div className={`text-sm font-extrabold ${
                  vs.overall_verdict === 'COMPLIANT' ? 'text-green-600'
                    : vs.overall_verdict === 'NON_COMPLIANT' ? 'text-red-500'
                      : 'text-orange-500'
                }`}>
                  {(vs.overall_verdict || 'PENDING').replace(/_/g, ' ')}
                </div>
                <div className="text-[11px] text-gray-500 font-medium">Verdict</div>
              </div>
            </div>
          ) : (
            <div className="px-6 pb-4 flex gap-3">
              <div className="flex-1 px-4 py-2.5 rounded-xl bg-gray-50 border border-gray-200">
                <div className="text-xl font-bold text-gray-600">{points.length}</div>
                <div className="text-[11px] text-gray-500 font-medium">Total Clauses</div>
              </div>
              <div className="flex-1 px-4 py-2.5 rounded-xl bg-gray-50 border border-gray-200">
                <div className="text-sm font-extrabold text-gray-400">NOT VERIFIED</div>
                <div className="text-[11px] text-gray-500 font-medium">Status</div>
              </div>
            </div>
          )}
        </div>

        {/* ─── Ruleset Selection Panel ─── */}
        <div className="px-5 py-2.5 bg-white border-x border-b border-gray-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Applicable Rules</span>
              <span className="text-xs text-gray-400 bg-gray-50 px-2.5 py-1 rounded-md border border-gray-100">
                40E: <strong className="text-gray-600">{val40e ? val40e.substring(0, 60) : 'Not specified'}</strong>
              </span>
            </div>
            <button
              onClick={() => setRspVisible(!rspVisible)}
              className="text-xs text-primary font-medium cursor-pointer bg-transparent border-0 hover:underline"
            >
              {rspVisible ? 'Hide' : 'Show'}
            </button>
          </div>
          {rspVisible && (
            <div className="flex flex-wrap gap-1.5 mt-2 pb-0.5">
              {RULESET_OPTIONS.map((ruleObj) => {
                const rs = ruleObj.value;
                const isUploaded = uploadedUpper.includes(rs.toUpperCase());
                const isDetected = detectedRulesets.includes(rs);
                const isChecked = selectedRulesets.includes(rs);

                return (
                  <label
                    key={rs}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-all cursor-pointer select-none ${
                      isChecked
                        ? 'border-primary bg-primary/10 text-primary font-bold'
                        : isUploaded
                          ? 'border-gray-200 bg-white text-gray-600 hover:border-primary hover:bg-primary/5'
                          : 'border-gray-200 bg-gray-100 text-gray-400 opacity-50 cursor-not-allowed'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      disabled={!isUploaded}
                      onChange={() => isUploaded && toggleRuleset(rs)}
                      className="accent-[rgb(var(--primary-color))]"
                      style={{ margin: 0 }}
                    />
                    <span>{rs}</span>
                    {isDetected && (
                      <span className="text-[10px] bg-green-100 text-green-600 px-1.5 py-0.5 rounded font-bold">
                        40E
                      </span>
                    )}
                    {!isUploaded && (
                      <span className="text-[10px] bg-gray-100 text-gray-400 px-1.5 py-0.5 rounded">
                        not uploaded
                      </span>
                    )}
                  </label>
                );
              })}
            </div>
          )}
        </div>

        {/* ─── Main Two-Pane Layout ─── */}
        <div className="flex flex-1 overflow-hidden border-x border-b border-gray-200 rounded-b-2xl bg-white">

          {/* ── Left Pane ── */}
          <div className="w-[36%] flex flex-col border-r border-gray-200 min-h-0">

            {/* Left header */}
            <div className="px-4 pt-3 pb-2.5 border-b border-gray-100">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-bold text-gray-700 flex items-center gap-1.5">
                  <FileTextOutlined className="text-primary" />
                  Clauses
                  <span className="ml-1 px-1.5 py-0.5 rounded bg-gray-100 text-gray-500 text-[10px] font-bold">
                    {filteredPoints.length}
                  </span>
                </span>
                <span className="text-[10px] text-gray-400 font-medium">
                  {stats.checked}/{stats.total} checked
                </span>
              </div>
              {/* Verification progress bar */}
              {vs ? (() => {
                const tot = (vs.compliant + vs.non_compliant + (vs.review_required || 0) + (vs.not_verified || 0)) || 1;
                const segs = [
                  { val: vs.compliant, cls: 'bg-green-500' },
                  { val: vs.non_compliant, cls: 'bg-red-500' },
                  { val: vs.review_required || 0, cls: 'bg-orange-400' },
                  { val: vs.not_verified || 0, cls: 'bg-gray-200' },
                ].filter((s) => s.val > 0);
                return (
                  <div>
                    <div className="flex h-1.5 rounded-full overflow-hidden gap-px mb-1.5">
                      {segs.map((s, i) => (
                        <div key={i} className={`${s.cls} transition-all`} style={{ width: `${(s.val / tot) * 100}%` }} />
                      ))}
                    </div>
                    <div className="flex items-center gap-3">
                      {vs.compliant > 0 && <span className="flex items-center gap-1 text-[10px] text-green-600 font-medium"><span className="w-1.5 h-1.5 rounded-full bg-green-500 inline-block" />{vs.compliant} OK</span>}
                      {vs.non_compliant > 0 && <span className="flex items-center gap-1 text-[10px] text-red-500 font-medium"><span className="w-1.5 h-1.5 rounded-full bg-red-500 inline-block" />{vs.non_compliant} Fail</span>}
                      {(vs.review_required || 0) > 0 && <span className="flex items-center gap-1 text-[10px] text-orange-500 font-medium"><span className="w-1.5 h-1.5 rounded-full bg-orange-400 inline-block" />{vs.review_required} Review</span>}
                      {(vs.not_verified || 0) > 0 && <span className="flex items-center gap-1 text-[10px] text-gray-400 font-medium"><span className="w-1.5 h-1.5 rounded-full bg-gray-300 inline-block" />{vs.not_verified} Pending</span>}
                    </div>
                  </div>
                );
              })() : (
                <div>
                  <div className="flex h-1.5 rounded-full bg-gray-100 overflow-hidden mb-1.5">
                    <div
                      className="bg-primary/40 transition-all"
                      style={{ width: `${stats.total > 0 ? (stats.checked / stats.total) * 100 : 0}%` }}
                    />
                  </div>
                  <div className="text-[10px] text-gray-400">Run verification to see results</div>
                </div>
              )}
            </div>

            {/* Filter pills */}
            <div className="px-3 py-2 border-b border-gray-100 flex flex-wrap gap-1.5">
              {filterOptions.map(([key, label]) => {
                const countMatch = label.match(/\((\d+)\)/);
                const count = countMatch ? countMatch[1] : '';
                const shortLabel = { all: 'All', '46A': '46A', '47A': '47A', '45A': '45A', amended: 'Amended', compliant: 'Compliant', fail: 'Non-Compliant', review: 'Review' }[key] || key;
                const dotCls = { compliant: 'bg-green-500', fail: 'bg-red-500', review: 'bg-orange-400', amended: 'bg-orange-300' };
                const activeCls = { compliant: 'bg-green-500 border-green-500 text-white', fail: 'bg-red-500 border-red-500 text-white', review: 'bg-orange-400 border-orange-400 text-white' };
                const isActive = filter === key;
                return (
                  <button
                    key={key}
                    onClick={() => setFilter(key)}
                    className={`flex items-center gap-1 px-2 py-0.5 rounded-full border text-[11px] font-medium transition-all cursor-pointer ${
                      isActive
                        ? (activeCls[key] || 'bg-primary border-primary text-white')
                        : 'bg-white border-gray-200 text-gray-600 hover:border-primary/50 hover:text-primary'
                    }`}
                  >
                    {dotCls[key] && !isActive && <span className={`w-1.5 h-1.5 rounded-full ${dotCls[key]}`} />}
                    {shortLabel}
                    {count && (
                      <span className={`px-1 rounded text-[10px] font-bold ${isActive ? 'bg-white/25 text-inherit' : 'bg-gray-100 text-gray-500'}`}>
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Clause list */}
            <div className="flex-1 overflow-y-auto p-3 space-y-1.5">

              {/* LC Mismatch Banner */}
              {(() => {
                const mmWarnings = warnings.filter((w) => w.code === 'lc_number_mismatch');
                if (!mmWarnings.length) return null;
                return (
                  <div className="mb-2 p-3 bg-gradient-to-r from-red-50 to-red-100 border-2 border-red-300 rounded-lg text-sm">
                    <div className="font-bold text-red-600 text-xs mb-2 flex items-center gap-1.5">
                      <ExclamationCircleOutlined /> LC NUMBER MISMATCH DETECTED
                    </div>
                    {mmWarnings.map((w, wi) => (
                      <div key={wi}>
                        <div className="text-xs text-red-700 mb-1.5">
                          {(w.mismatched_documents || []).length} document(s) reference a different LC:
                        </div>
                        {(w.mismatched_documents || []).map((d, di) => (
                          <div
                            key={di}
                            className="flex items-center gap-1.5 px-2 py-1 bg-white border border-red-200 rounded mb-1 text-xs"
                          >
                            <span className="font-bold text-red-800 min-w-[100px]">{d.document_type}</span>
                            <span className="text-gray-500">pg {d.page_reference}</span>
                            <span className="text-gray-400">&rarr;</span>
                            <span className="font-bold text-red-600 font-mono">{d.referenced_lc}</span>
                            <span className="text-gray-500 text-[11px]">(expected: {d.expected_lc})</span>
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                );
              })()}

              {/* Amendment Status Bar */}
              {(() => {
                const hasRejected = amendmentsSummary.some((a) => a.status === 'REJECTED');
                if (!hasRejected) return null;
                return (
                  <div className="mb-2 p-2.5 bg-white border border-gray-200 rounded-lg">
                    <div className="text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1.5">
                      Amendment Status
                    </div>
                    {amendmentsSummary.map((a, ai) => {
                      const isRejected = a.status === 'REJECTED';
                      return (
                        <div
                          key={ai}
                          className={`flex items-center gap-1.5 px-2 py-1 rounded text-xs mb-1 ${
                            isRejected ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-600'
                          }`}
                        >
                          <span className="font-bold text-sm">{isRejected ? '✗' : '✓'}</span>
                          <span className="font-bold">#{a.amendment_number}</span>
                          <span>{isRejected ? 'REJECTED' : 'Applied'}</span>
                          {isRejected && a.rejection_reason && (
                            <Tooltip title={a.rejection_reason}>
                              <span className="text-gray-400 italic truncate max-w-[200px]">
                                {a.rejection_reason}
                              </span>
                            </Tooltip>
                          )}
                        </div>
                      );
                    })}
                  </div>
                );
              })()}
              {filteredPoints.length === 0 ? (
                <div className="text-center text-gray-400 py-8">No clauses match this filter</div>
              ) : (
                filteredPoints.map((point) => {
                  const realIndex = points.indexOf(point);
                  const vStatus = point.verification?.status || 'pending';
                  const statusCfg = STATUS_CONFIG[vStatus] || STATUS_CONFIG.pending;

                  const stripeColor =
                    vStatus === 'compliant' ? 'bg-green-500' :
                    vStatus === 'non_compliant' ? 'bg-red-500' :
                    vStatus === 'review_required' ? 'bg-orange-400' :
                    'bg-gray-200';

                  return (
                    <div
                      key={point.id}
                      onClick={() => { selectPoint(realIndex); setRightPaneTab('detail'); }}
                      className={`relative flex items-stretch cursor-pointer transition-all rounded-lg overflow-hidden border ${
                        selectedIndex === realIndex
                          ? 'border-primary/40 shadow-md ring-1 ring-primary/10'
                          : 'border-gray-100 hover:border-gray-300 hover:shadow-sm bg-white'
                      }`}
                    >
                      {/* Status stripe */}
                      <div className={`w-[3px] flex-shrink-0 ${stripeColor}`} />

                      <div className={`flex-1 flex items-start gap-2 px-2.5 py-2.5 min-w-0 ${selectedIndex === realIndex ? 'bg-primary/[0.03]' : ''}`}>
                        <div className="flex-1 min-w-0">
                          {/* Top row */}
                          <div className="flex items-center gap-1.5 mb-1 flex-wrap">
                            <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold font-mono ${
                              selectedIndex === realIndex ? 'bg-primary text-white' : 'bg-gray-100 text-gray-600'
                            }`}>
                              {point.swiftFieldRef || point.type}
                            </span>
                            {point.clauseNumber && (
                              <span className="text-[10px] text-gray-400 font-mono">#{point.clauseNumber}</span>
                            )}
                            {point.amended && (
                              <span className="text-[9px] bg-orange-100 text-orange-600 px-1.5 py-0.5 rounded font-bold uppercase tracking-wide">
                                Amended
                              </span>
                            )}
                            {point.verification && vStatus !== 'pending' && vStatus !== 'not_verified' && (
                              <Tag
                                color={statusCfg.color}
                                style={{ margin: 0, padding: '1px 6px', lineHeight: '16px', fontSize: '10px' }}
                              >
                                {STATUS_LABELS[vStatus]}
                              </Tag>
                            )}
                            {point.verification && vStatus !== 'pending' && vStatus !== 'not_verified' && (
                              <span className={`text-[9px] px-1.5 py-0.5 rounded border font-bold ${
                                vStatus === 'compliant'
                                  ? 'bg-green-50 text-green-600 border-green-200'
                                  : 'bg-red-50 text-red-500 border-red-200'
                              }`}>
                                {vStatus === 'compliant' ? 'TRUE' : 'FALSE'}
                              </span>
                            )}
                          </div>
                          {/* Clause text */}
                          <div className="text-xs text-gray-500 line-clamp-2 leading-relaxed">
                            {point.text}
                          </div>
                        </div>

                        <MyCheckbox
                          checked={point.checked}
                          onChange={(e) => {
                            e.stopPropagation();
                            toggleCheck(realIndex);
                          }}
                          className="mt-0.5 flex-shrink-0"
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* ── Add Manual Clause button ── */}
            <div className="px-3 py-2 border-t border-gray-100 flex-shrink-0 bg-white">
              <button
                onClick={() => openEditModal(null)}
                className="w-full flex items-center justify-center gap-1.5 py-1.5 text-xs font-semibold text-primary border border-dashed border-primary/40 rounded-lg hover:bg-primary/5 hover:border-primary transition-all cursor-pointer bg-transparent"
              >
                <PlusOutlined />
                Add Manual Clause
              </button>
            </div>

            {/* ── MT700 Fields Collapsible ── */}
            {Object.keys(simpleFields).length > 0 && (
              <div className="border-t border-gray-200 flex-shrink-0">
                <button
                  onClick={() => setMt700Expanded(!mt700Expanded)}
                  className="w-full px-4 py-2.5 flex items-center justify-between bg-gray-50 hover:bg-gray-100 transition-colors cursor-pointer border-0 text-left"
                >
                  <span className="text-xs font-bold text-gray-500 uppercase tracking-wider flex items-center gap-2">
                    <FileTextOutlined className="text-primary" />
                    MT700 Fields
                    <span className="text-[10px] font-normal text-gray-400 bg-gray-200 px-1.5 py-0.5 rounded-full">
                      {Object.keys(simpleFields).length}
                    </span>
                  </span>
                  <span className={`text-gray-400 text-xs transition-transform ${mt700Expanded ? 'rotate-180' : ''}`}>
                    ▼
                  </span>
                </button>
                {mt700Expanded && (
                  <div className="max-h-[300px] overflow-y-auto" style={{ scrollbarWidth: 'thin' }}>
                    <div className="p-2 space-y-0.5">
                      {Object.entries(simpleFields).map(([key, field]) => (
                        <div
                          key={key}
                          className={`flex justify-between items-start py-1.5 px-2.5 rounded-lg text-xs ${
                            field.amended ? 'bg-orange-50 border border-orange-100' : 'hover:bg-gray-50'
                          }`}
                        >
                          <span className="text-gray-400 font-medium min-w-[110px] flex-shrink-0 flex items-center gap-1">
                            {field.swift_field && (
                              <code className="text-[10px] text-gray-400 font-mono">{field.swift_field}</code>
                            )}
                            <span>{key.replace(/_/g, ' ')}</span>
                          </span>
                          <span className="text-gray-700 text-right flex-1 break-all ml-2 max-w-[55%]">
                            {(() => { const v = displayFieldValue(field.value); return v.length > 60 ? v.substring(0, 60) + '…' : v; })()}
                            {field.amended && <span className="ml-1 text-orange-500 text-[10px]">⚡</span>}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* ── Right Pane ── */}
          <div className="w-[64%] flex flex-col overflow-hidden">

            {/* Tab bar */}
            <div className="flex border-b border-gray-200 bg-white px-2">
              <button
                onClick={() => setRightPaneTab('detail')}
                className={`px-4 py-3 text-xs font-semibold border-b-2 transition-all cursor-pointer bg-transparent uppercase tracking-wider ${
                  rightPaneTab === 'detail'
                    ? 'border-primary text-primary'
                    : 'border-transparent text-gray-400 hover:text-gray-600'
                }`}
              >
                Clause Detail
              </button>
              {(mt700Compliance || amendmentCompliance) && (
                <button
                  onClick={() => setRightPaneTab('compliance')}
                  className={`px-4 py-3 text-xs font-semibold border-b-2 transition-all cursor-pointer bg-transparent uppercase tracking-wider flex items-center gap-2 ${
                    rightPaneTab === 'compliance'
                      ? 'border-primary text-primary'
                      : 'border-transparent text-gray-400 hover:text-gray-600'
                  }`}
                >
                  Field Compliance
                  {mt700Compliance?.summary?.non_compliant > 0 && (
                    <span className="w-5 h-5 inline-flex items-center justify-center rounded-full bg-red-100 text-red-500 text-[10px] font-bold">
                      {mt700Compliance.summary.non_compliant}
                    </span>
                  )}
                </button>
              )}
            </div>

            {/* Tab content */}
            <div className="flex-1 overflow-y-auto">

              {rightPaneTab === 'detail' ? (
                /* ── Clause Detail Tab ── */
                selectedPoint ? (
                  <div>
                    {/* Detail Header */}
                    <div className="px-6 py-4 border-b border-gray-100 bg-gray-50/30">
                      <div className="flex justify-between items-center mb-3">
                        <div className="flex items-center gap-2">
                          <code className="text-sm bg-primary/10 text-primary px-2 py-1 rounded-lg font-bold font-mono">
                            {selectedPoint.swiftFieldRef || selectedPoint.type}
                          </code>
                          {selectedPoint.clauseNumber && (
                            <span className="text-gray-500 text-sm">Clause {selectedPoint.clauseNumber}</span>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-gray-400">{(selectedPoint.source || '').replace(/_/g, ' ')}</span>
                          <Button size="small" onClick={() => openEditModal(selectedIndex)} className="text-xs rounded-lg">
                            <EditOutlined /> Edit
                          </Button>
                        </div>
                      </div>
                      <div className="bg-white border border-gray-200 p-4 rounded-xl whitespace-pre-wrap text-sm leading-relaxed text-gray-700">
                        {selectedPoint.text}
                      </div>
                    </div>

                    <div className="px-6 py-5 space-y-5">

                      {/* Amendment info */}
                      {selectedPoint.amended && selectedPoint.amendedBy?.length > 0 && (
                        <div className="p-4 bg-orange-50 border border-orange-200 rounded-xl">
                          <h4 className="text-orange-700 font-bold mb-2 flex items-center gap-2 text-sm">
                            <HistoryOutlined /> This clause was amended
                          </h4>
                          {selectedPoint.amendedBy.map((a, idx) => (
                            <div key={idx} className="text-sm text-orange-700 mb-1">
                              <strong>Amendment #{a.amendment_number}</strong> ({a.amendment_date || ''}) — Page {a.amendment_page || '?'}
                              <br />
                              <em>{a.change_description || a.change || ''}</em>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Verification Result */}
                      {selectedPoint.verification ? (
                        <VerificationDetail
                          v={selectedPoint.verification}
                          documents={documents}
                          onUpdateVerification={(updatedV) => updateVerification(selectedIndex, updatedV)}
                        />
                      ) : (
                        <div className="flex items-center gap-3 p-4 rounded-xl border bg-gray-50 border-gray-200 text-gray-500">
                          <InfoCircleOutlined className="text-2xl" />
                          <div>
                            <div className="font-semibold">Not Yet Verified</div>
                            <div className="text-sm">Click &quot;Run Verification&quot; to check all clauses against shipping documents.</div>
                          </div>
                        </div>
                      )}

                      {/* LC Key Fields */}
                      {Object.keys(simpleFields).length > 0 && (
                        <div>
                          <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 border-b border-gray-100 pb-1">
                            LC Key Fields
                          </h4>
                          <div className="space-y-1">
                            {KEY_FIELDS.map((k) => {
                              const f = simpleFields[k];
                              if (!f) return null;
                              return (
                                <div key={k} className={`flex justify-between py-2 px-3 rounded-lg text-sm ${f.amended ? 'bg-orange-50' : 'bg-gray-50'}`}>
                                  <span className="text-gray-500 font-medium min-w-[150px]">
                                    {k.replace(/_/g, ' ')} [{f.swift_field || ''}]
                                  </span>
                                  <span className="text-right flex-1 break-all max-w-[65%] text-gray-800">
                                    {String(f.value).substring(0, 80)}{String(f.value).length > 80 ? '...' : ''}
                                    {f.amended && <span className="ml-1 text-orange-500">⚡</span>}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Auditor Notes */}
                      <div className="border-t-2 border-gray-100 pt-4">
                        <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
                          Auditor Notes
                        </h4>
                        <TextArea
                          value={notes[selectedIndex] || ''}
                          onChange={(e) => setNotes({ ...notes, [selectedIndex]: e.target.value })}
                          rows={3}
                          placeholder="Note any discrepancies or observations..."
                          className="rounded-lg"
                        />
                        <div className="mt-3 gap-2 flex justify-end">
                          <Button
                            danger
                            icon={<CloseCircleOutlined />}
                            onClick={() => flagDiscrepancy(selectedIndex)}
                          >
                            Flag Discrepancy
                          </Button>
                          <MyButton
                            onClick={() => markVerified(selectedIndex)}
                            className="py-[6px]"
                            icon={<CheckCircleOutlined />}
                          >
                            Mark Verified
                          </MyButton>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center h-full text-center py-20">
                    <div className="w-20 h-20 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                      <FileTextOutlined className="text-4xl text-gray-300" />
                    </div>
                    <div className="text-lg font-semibold text-gray-400 mb-1">
                      Select a clause
                    </div>
                    <div className="text-sm text-gray-400 max-w-xs">
                      Choose a clause from the list to view details and verification results.
                    </div>
                  </div>
                )
              ) : (
                /* ── Field Compliance Tab ── */
                <div className="p-6 space-y-6">

                  {/* MT700 Compliance Section */}
                  {mt700Compliance && (
                    <div>
                      {/* MT700 Summary Cards */}
                      <div className="flex gap-3 mb-5">
                        <div className="flex-1 px-4 py-3 rounded-xl bg-gray-50 border border-gray-200">
                          <div className="text-2xl font-bold text-gray-700">{mt700Compliance.summary?.total || 0}</div>
                          <div className="text-xs text-gray-500">Total Fields</div>
                        </div>
                        <div className="flex-1 px-4 py-3 rounded-xl bg-green-50 border border-green-100">
                          <div className="text-2xl font-bold text-green-600">{mt700Compliance.summary?.compliant || 0}</div>
                          <div className="text-xs text-gray-500">Compliant</div>
                        </div>
                        <div className="flex-1 px-4 py-3 rounded-xl bg-red-50 border border-red-100">
                          <div className="text-2xl font-bold text-red-500">{mt700Compliance.summary?.non_compliant || 0}</div>
                          <div className="text-xs text-gray-500">Issues</div>
                        </div>
                      </div>

                      {/* Mandatory Fields */}
                      {mt700Compliance.mandatory_fields?.length > 0 && (
                        <div className="mb-5">
                          <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3 flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-primary" />
                            Mandatory Fields
                          </h4>
                          <div className="border border-gray-200 rounded-xl overflow-hidden">
                            <table className="w-full text-sm">
                              <thead>
                                <tr className="bg-gray-50 border-b border-gray-200">
                                  <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider w-16">Tag</th>
                                  <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Field</th>
                                  <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Value</th>
                                  <th className="px-4 py-2.5 text-center text-xs font-semibold text-gray-500 uppercase tracking-wider w-20">Status</th>
                                </tr>
                              </thead>
                              <tbody>
                                {mt700Compliance.mandatory_fields.map((f, fi) => (
                                  <tr key={fi} className={`border-b border-gray-100 last:border-0 ${!f.compliant ? 'bg-red-50/50' : fi % 2 === 0 ? 'bg-white' : 'bg-gray-50/30'}`}>
                                    <td className="px-4 py-2.5 font-mono text-xs font-semibold text-gray-500">{f.tag}</td>
                                    <td className="px-4 py-2.5 text-gray-700 font-medium text-xs">{f.name}</td>
                                    <td className="px-4 py-2.5 text-gray-500 text-xs">
                                      <Tooltip title={f.value}>
                                        <span className="truncate block max-w-[250px]">{(f.value || '').substring(0, 50)}</span>
                                      </Tooltip>
                                    </td>
                                    <td className="px-4 py-2.5 text-center">
                                      <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                        f.compliant
                                          ? 'bg-green-100 text-green-700'
                                          : 'bg-red-100 text-red-600'
                                      }`}>
                                        {f.compliant ? 'PASS' : 'FAIL'}
                                      </span>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}

                      {/* Optional Fields */}
                      {mt700Compliance.optional_fields?.length > 0 && (
                        <div className="mb-5">
                          <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3 flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-gray-400" />
                            Optional Fields
                          </h4>
                          <div className="border border-gray-200 rounded-xl overflow-hidden">
                            <table className="w-full text-sm">
                              <thead>
                                <tr className="bg-gray-50 border-b border-gray-200">
                                  <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider w-16">Tag</th>
                                  <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Field</th>
                                  <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Value</th>
                                  <th className="px-4 py-2.5 text-center text-xs font-semibold text-gray-500 uppercase tracking-wider w-20">Status</th>
                                </tr>
                              </thead>
                              <tbody>
                                {mt700Compliance.optional_fields.map((f, fi) => (
                                  <tr key={fi} className={`border-b border-gray-100 last:border-0 ${fi % 2 === 0 ? 'bg-white' : 'bg-gray-50/30'}`}>
                                    <td className="px-4 py-2.5 font-mono text-xs font-semibold text-gray-500">{f.tag}</td>
                                    <td className="px-4 py-2.5 text-gray-700 font-medium text-xs">{f.name}</td>
                                    <td className="px-4 py-2.5 text-gray-500 text-xs">
                                      <Tooltip title={f.value || f.status}>
                                        <span className="truncate block max-w-[250px]">{(f.value || f.status || '').substring(0, 50)}</span>
                                      </Tooltip>
                                    </td>
                                    <td className="px-4 py-2.5 text-center">
                                      <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                        f.compliant
                                          ? 'bg-green-100 text-green-700'
                                          : 'bg-red-100 text-red-600'
                                      }`}>
                                        {f.compliant ? 'PASS' : 'FAIL'}
                                      </span>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}

                      {/* MT701 Checks */}
                      {mt700Compliance.mt701_checks?.length > 0 && (
                        <div className="mb-5">
                          <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3 flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-blue-500" />
                            MT701 Checks
                          </h4>
                          <div className="space-y-2">
                            {mt700Compliance.mt701_checks.map((c, ci) => (
                              <div
                                key={ci}
                                className={`flex items-center justify-between p-3 rounded-xl border ${
                                  !c.compliant ? 'bg-red-50 border-red-200' : 'bg-white border-gray-200'
                                }`}
                              >
                                <div className="flex-1">
                                  <div className="text-sm font-medium text-gray-700">{c.name || c.check || ''}</div>
                                  {c.detail && (
                                    <div className="text-xs text-gray-400 mt-0.5">{(c.detail || '').substring(0, 100)}</div>
                                  )}
                                </div>
                                <span className={`ml-3 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                                  c.compliant
                                    ? 'bg-green-100 text-green-700'
                                    : 'bg-red-100 text-red-600'
                                }`}>
                                  {c.compliant ? 'PASS' : 'FAIL'}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Amendment Compliance */}
                  {amendmentCompliance?.length > 0 && (() => {
                    const realAmds = amendmentCompliance.filter((a) => a.amendment_number !== '-' && a.amendment_number !== 'ALL');
                    if (realAmds.length === 0) return null;
                    return (
                      <div>
                        <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3 flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-orange-500" />
                          Amendment Compliance
                        </h4>
                        <div className="space-y-3">
                          {realAmds.map((amd, ai) => (
                            <div
                              key={ai}
                              className={`p-4 rounded-xl border-l-4 border ${
                                amd.compliant
                                  ? 'bg-green-50/50 border-green-200 border-l-green-500'
                                  : 'bg-red-50/50 border-red-200 border-l-red-500'
                              }`}
                            >
                              <div className="flex items-center justify-between mb-3">
                                <div className="font-semibold text-sm text-gray-700">
                                  Amendment {amd.amendment_number}
                                  {amd.amendment_date && <span className="text-gray-400 font-normal ml-2">({amd.amendment_date})</span>}
                                  {amd.page_reference && amd.page_reference !== '?' && <span className="text-gray-400 font-normal ml-2">Pages {amd.page_reference}</span>}
                                </div>
                                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                                  amd.compliant
                                    ? 'bg-green-100 text-green-700'
                                    : 'bg-red-100 text-red-600'
                                }`}>
                                  {amd.compliant ? 'COMPLIANT' : 'NON-COMPLIANT'}
                                </span>
                              </div>

                              {/* Amendment checks */}
                              {amd.checks?.length > 0 && (
                                <div className="border border-gray-200 rounded-lg overflow-hidden mb-3">
                                  <table className="w-full text-xs">
                                    <thead>
                                      <tr className="bg-gray-100 border-b border-gray-200">
                                        <th className="px-3 py-2 text-left font-semibold text-gray-500">Check</th>
                                        <th className="px-3 py-2 text-left font-semibold text-gray-500">Status</th>
                                        <th className="px-3 py-2 text-left font-semibold text-gray-500">Detail</th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {amd.checks.map((c, ci) => (
                                        <tr key={ci} className={`border-b border-gray-100 last:border-0 ${c.compliant === false ? 'bg-red-50/50' : ''}`}>
                                          <td className="px-3 py-2 text-gray-700">{c.check || ''}</td>
                                          <td className="px-3 py-2 text-gray-500">{c.status || ''}</td>
                                          <td className="px-3 py-2 text-gray-500">{(c.detail || '').substring(0, 120)}</td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              )}

                              {/* Fields changed */}
                              {amd.fields_changed?.length > 0 && (
                                <div>
                                  <div className="text-xs font-semibold text-gray-500 mb-1.5">Fields Changed</div>
                                  <div className="border border-gray-200 rounded-lg overflow-hidden">
                                    <table className="w-full text-xs">
                                      <thead>
                                        <tr className="bg-gray-100 border-b border-gray-200">
                                          <th className="px-3 py-2 text-left font-semibold text-gray-500">Field</th>
                                          <th className="px-3 py-2 text-left font-semibold text-gray-500">Instruction</th>
                                          <th className="px-3 py-2 text-center font-semibold text-gray-500">Applied</th>
                                        </tr>
                                      </thead>
                                      <tbody>
                                        {amd.fields_changed.map((f, fi) => (
                                          <tr key={fi} className="border-b border-gray-100 last:border-0">
                                            <td className="px-3 py-2 text-gray-700 font-medium">{f.field || ''}</td>
                                            <td className="px-3 py-2 text-gray-500">{f.instruction || ''}</td>
                                            <td className="px-3 py-2 text-center">
                                              <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                                f.applied
                                                  ? 'bg-green-100 text-green-700'
                                                  : 'bg-red-100 text-red-600'
                                              }`}>
                                                {f.applied ? 'YES' : 'NO'}
                                              </span>
                                            </td>
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  </div>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })()}

                  {/* ── Generic Ruleset Compliance Sections ── */}
                  {[
                    { data: urr725Compliance,      title: 'URR 725 Compliance',        color: 'bg-indigo-500', key: 'urr725' },
                    { data: isbp821Compliance,     title: 'ISBP 821 Compliance',       color: 'bg-purple-500', key: 'isbp821' },
                    { data: isp98Compliance,       title: 'ISP98 Compliance',          color: 'bg-teal-500',   key: 'isp98' },
                    { data: feManualCompliance,    title: 'FE Manual Compliance',      color: 'bg-cyan-500',   key: 'fe_manual' },
                    { data: vesselCompliance,      title: 'Vessel Compliance',         color: 'bg-sky-500',    key: 'vessel' },
                    { data: amountDateCompliance,  title: 'Amount & Date Compliance',  color: 'bg-amber-500',  key: 'amount_date' },
                  ].map(({ data: compData, title: compTitle, color: dotColor, key: compKey }) => {
                    if (!compData) return null;
                    const checks = compData.checks || compData.results || [];
                    const summary = compData.summary || {};
                    const overallCompliant = compData.overall_compliant ?? compData.compliant;
                    return (
                      <div key={compTitle}>
                        <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3 flex items-center gap-2">
                          <span className={`w-2 h-2 rounded-full ${dotColor}`} />
                          {compTitle}
                        </h4>

                        {/* Summary cards */}
                        {(summary.total != null || overallCompliant != null) && (
                          <div className="flex gap-3 mb-4">
                            {summary.total != null && (
                              <div className="flex-1 px-4 py-3 rounded-xl bg-gray-50 border border-gray-200">
                                <div className="text-2xl font-bold text-gray-700">{summary.total}</div>
                                <div className="text-xs text-gray-500">Total Checks</div>
                              </div>
                            )}
                            {summary.compliant != null && (
                              <div className="flex-1 px-4 py-3 rounded-xl bg-green-50 border border-green-100">
                                <div className="text-2xl font-bold text-green-600">{summary.compliant}</div>
                                <div className="text-xs text-gray-500">Passed</div>
                              </div>
                            )}
                            {summary.non_compliant != null && (
                              <div className="flex-1 px-4 py-3 rounded-xl bg-red-50 border border-red-100">
                                <div className="text-2xl font-bold text-red-500">{summary.non_compliant}</div>
                                <div className="text-xs text-gray-500">Failed</div>
                              </div>
                            )}
                            {overallCompliant != null && !summary.total && (
                              <div className={`flex-1 px-4 py-3 rounded-xl border ${overallCompliant ? 'bg-green-50 border-green-100' : 'bg-red-50 border-red-100'}`}>
                                <div className={`text-sm font-bold ${overallCompliant ? 'text-green-600' : 'text-red-500'}`}>
                                  {overallCompliant ? 'COMPLIANT' : 'NON-COMPLIANT'}
                                </div>
                                <div className="text-xs text-gray-500">Overall Status</div>
                              </div>
                            )}
                          </div>
                        )}

                        {/* Checks list */}
                        {checks.length > 0 && (
                          <div className="space-y-2 mb-5">
                            {checks.map((c, ci) => {
                              const st = c.status || (c.compliant === true ? 'pass' : c.compliant === false ? 'fail' : 'info');
                              const ref = c.rule_reference || {};
                              const refTxt = ref.article ? `Art ${ref.article}${ref.sub_article ? ' §' + ref.sub_article : ''}` : '';
                              const isEditingThis = editingRsChk?.key === compKey && editingRsChk?.idx === ci;
                              return (
                                <div key={ci}>
                                  <div
                                    className={`flex items-start gap-3 p-3 rounded-xl border ${
                                      st === 'fail' ? 'bg-red-50/50 border-red-200 border-l-4 border-l-red-500'
                                      : st === 'warning' ? 'bg-orange-50/50 border-orange-200 border-l-4 border-l-orange-400'
                                      : 'bg-white border-gray-200'
                                    }`}
                                  >
                                    <span className={`text-base mt-0.5 flex-shrink-0 ${
                                      st === 'pass' ? 'text-green-500' : st === 'fail' ? 'text-red-500' : st === 'warning' ? 'text-orange-400' : 'text-blue-500'
                                    }`}>
                                      {st === 'pass' ? <CheckCircleOutlined /> : st === 'fail' ? <CloseCircleOutlined /> : st === 'warning' ? <ExclamationCircleOutlined /> : <InfoCircleOutlined />}
                                    </span>
                                    <div className="flex-1 min-w-0">
                                      <div className="flex items-center gap-2 flex-wrap">
                                        <span className="text-xs font-bold text-gray-500 uppercase">{(c.check || c.name || '').replace(/_/g, ' ')}</span>
                                        {refTxt && <span className="text-[10px] font-bold text-primary bg-primary/10 px-1.5 py-0.5 rounded">[{refTxt}]</span>}
                                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                          st === 'pass' ? 'bg-green-100 text-green-700' : st === 'fail' ? 'bg-red-100 text-red-600' : st === 'warning' ? 'bg-orange-100 text-orange-600' : 'bg-blue-100 text-blue-600'
                                        }`}>
                                          {st === 'pass' ? 'TRUE' : st === 'fail' ? 'FALSE' : st.toUpperCase()}
                                        </span>
                                      </div>
                                      <div className="text-xs text-gray-500 mt-1 leading-relaxed">{c.detail || ''}</div>
                                      {c.severity && <span className="text-[10px] text-gray-400 mt-0.5 inline-block">Severity: {c.severity}</span>}
                                    </div>
                                    {!isEditingThis && (
                                      <button
                                        onClick={() => { setEditingRsChk({ key: compKey, idx: ci }); setRsChkEditForm({ status: st, detail: c.detail || '' }); }}
                                        title="Edit check"
                                        className="text-gray-300 hover:text-primary text-base cursor-pointer border-0 bg-transparent flex-shrink-0 leading-none"
                                      >
                                        ✎
                                      </button>
                                    )}
                                  </div>
                                  {isEditingThis && (
                                    <div className="p-3 bg-blue-50/60 border border-primary/30 rounded-lg mt-1 space-y-2">
                                      <div className="flex items-center gap-2">
                                        <label className="text-xs font-bold text-gray-500 w-14">Status:</label>
                                        <div style={{ width: 120, flexShrink: 0 }}>
                                          <Select
                                            size="small"
                                            value={rsChkEditForm.status}
                                            onChange={(val) => setRsChkEditForm((f) => ({ ...f, status: val }))}
                                            style={{ width: '100%' }}
                                            options={[
                                              { value: 'pass',    label: <span className="flex items-center gap-1.5"><span className="inline-block w-2 h-2 rounded-full bg-green-500" />Pass</span> },
                                              { value: 'fail',    label: <span className="flex items-center gap-1.5"><span className="inline-block w-2 h-2 rounded-full bg-red-500" />Fail</span> },
                                              { value: 'warning', label: <span className="flex items-center gap-1.5"><span className="inline-block w-2 h-2 rounded-full bg-amber-400" />Warning</span> },
                                              { value: 'info',    label: <span className="flex items-center gap-1.5"><span className="inline-block w-2 h-2 rounded-full bg-blue-400" />Info</span> },
                                            ]}
                                          />
                                        </div>
                                      </div>
                                      <div>
                                        <label className="text-xs font-bold text-gray-500 block mb-1">Detail:</label>
                                        <Input.TextArea
                                          value={rsChkEditForm.detail}
                                          onChange={(e) => setRsChkEditForm((f) => ({ ...f, detail: e.target.value }))}
                                          rows={3}
                                          className="text-xs"
                                        />
                                      </div>
                                      <div className="flex gap-2 justify-end">
                                        <Button size="small" onClick={() => setEditingRsChk(null)}>Cancel</Button>
                                        <MyButton
                                          onClick={() => saveRsCheck(compKey, ci)}
                                          icon={<SaveOutlined style={{ fontSize: 11 }} />}
                                          className="!py-1 !px-3 !rounded-lg !text-[11px] !w-auto"
                                        >
                                          Save
                                        </MyButton>
                                      </div>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {checks.length === 0 && (
                          <div className="text-xs text-gray-400 mb-5 italic">No checks available for this ruleset.</div>
                        )}
                      </div>
                    );
                  })}

                  {/* Empty state when no compliance data */}
                  {!mt700Compliance && !amendmentCompliance && !urr725Compliance && !isbp821Compliance && !isp98Compliance && !feManualCompliance && !vesselCompliance && !amountDateCompliance && (
                    <div className="flex flex-col items-center justify-center text-center py-16">
                      <div className="w-16 h-16 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-3">
                        <InfoCircleOutlined className="text-3xl text-gray-300" />
                      </div>
                      <div className="text-sm text-gray-400">No field compliance data available yet.</div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

      {/* ─── Unsaved Changes Notification ─── */}
      {hasEdits && (
        <div className="fixed bottom-5 left-5 z-40 w-[288px] rounded-2xl bg-white overflow-hidden"
          style={{ boxShadow: '0 8px 32px rgba(0,0,0,0.18), 0 2px 8px rgba(0,0,0,0.10)', border: '1px solid #e5e7eb' }}
        >
          {/* Amber top accent */}
          <div className="h-[3px]" style={{ background: 'linear-gradient(90deg, #f59e0b, #f97316, #f59e0b)' }} />

          <div className="p-4">
            {/* Header row */}
            <div className="flex items-start gap-3 mb-3.5">
              {/* Icon */}
              <div className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center flex-shrink-0">
                <EditOutlined className="text-amber-500" style={{ fontSize: 15 }} />
              </div>
              {/* Text */}
              <div className="flex-1 min-w-0 pt-0.5">
                <div className="flex items-center gap-2 mb-0.5">
                  <span className="text-[13px] font-bold text-gray-800 leading-tight">Unsaved Changes</span>
                  <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 text-[10px] font-extrabold rounded-full bg-amber-100 text-amber-700 tabular-nums">
                    {editCount}
                  </span>
                </div>
                <p className="text-[11px] text-gray-400 leading-snug m-0">
                  Edits are local only. Apply to save and update the report.
                </p>
              </div>
            </div>

            {/* Divider */}
            <div className="border-t border-gray-100 mb-3" />

            {/* Action buttons */}
            <div className="flex gap-2">
              <button
                onClick={discardEdits}
                className="flex-1 py-2 text-[12px] font-semibold text-gray-500 bg-gray-100 hover:bg-gray-200 rounded-xl cursor-pointer border-0 transition-colors"
              >
                Discard
              </button>
              <MyButton
                onClick={applyEdits}
                icon={<SaveOutlined style={{ fontSize: 12 }} />}
                className="flex-[1.6] !py-2 !px-3 !rounded-xl !text-[12px] !font-bold !w-auto"
              >
                Apply Changes
              </MyButton>
            </div>
          </div>
        </div>
      )}

      {/* ─── Progress Toast ─── */}
      {showProgress && (() => {
        const elapsed = verifyFinalElapsed ?? verifyElapsedSeconds;
        const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
        return (
        <div className="fixed bottom-5 right-5 w-96 max-h-72 bg-white border border-gray-200 rounded-2xl shadow-2xl z-50 overflow-hidden">
          <div className="h-0.5 bg-gradient-to-r from-primary to-tertiary" />
          <div className="px-3.5 py-2.5 bg-gray-50 border-b border-gray-200 flex justify-between items-center">
            <span className="text-sm font-bold text-primary flex items-center gap-1.5">
              {verifying ? <LoadingOutlined spin /> : <CheckCircleOutlined />} Verification Progress
            </span>
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1 px-2 py-0.5 rounded-lg bg-primary/10">
                <ClockCircleOutlined className="text-primary text-[10px]" />
                <span className="font-mono text-xs font-bold text-primary">{fmt(elapsed)}</span>
              </div>
              <button
                onClick={() => setShowProgress(false)}
                className="text-gray-400 hover:text-gray-600 cursor-pointer bg-transparent border-0 text-sm"
              >
                ✕
              </button>
            </div>
          </div>
          <div className="p-2.5 max-h-52 overflow-y-auto font-mono text-xs text-gray-500 space-y-1">
            {progressLogs.map((log, i) => (
              <div
                key={i}
                className={`px-2 py-1 rounded ${
                  i === progressLogs.length - 1 ? 'text-primary bg-primary/5 font-semibold' : ''
                } ${log.startsWith('Error') || log.startsWith('Failed') ? '!text-red-500 font-bold' : ''}
                ${log.includes('complete') ? '!text-green-600 font-bold' : ''}`}
              >
                {log}
              </div>
            ))}
            <div ref={progressEndRef} />
          </div>
        </div>
        );
      })()}

      {/* ─── Edit Modal ─── */}
      <Modal
        title={
          <div className="flex items-center gap-2">
            <EditOutlined className="text-primary" />
            <span>{editingIndex !== null ? 'Edit Clause' : 'Add Manual Clause'}</span>
          </div>
        }
        open={editModalVisible}
        onCancel={() => setEditModalVisible(false)}
        footer={[
          editingIndex !== null && (
            <Button key="delete" danger icon={<DeleteOutlined />} onClick={deleteClause}>
              Delete
            </Button>
          ),
          <Button key="cancel" onClick={() => setEditModalVisible(false)}>
            Cancel
          </Button>,
          <Button key="save" type="primary" icon={<SaveOutlined />} onClick={saveEdit} className="bg-primary border-primary">
            Save
          </Button>,
        ]}
        width={500}
      >
        <div className="py-4 space-y-4">
          <div>
            <label className="block font-semibold mb-2 text-gray-700 text-sm">
              SWIFT Field (46A, 47A, etc.)
            </label>
            <Input
              value={editForm.type}
              onChange={(e) => setEditForm({ ...editForm, type: e.target.value })}
              placeholder="47A"
            />
          </div>
          <div>
            <label className="block font-semibold mb-2 text-gray-700 text-sm">
              Clause Number
            </label>
            <Input
              value={editForm.clauseNumber}
              onChange={(e) => setEditForm({ ...editForm, clauseNumber: e.target.value })}
              placeholder="5"
            />
          </div>
          <div>
            <label className="block font-semibold mb-2 text-gray-700 text-sm">
              Clause Text
            </label>
            <TextArea
              value={editForm.text}
              onChange={(e) => setEditForm({ ...editForm, text: e.target.value })}
              rows={5}
              placeholder="Enter clause text..."
            />
          </div>
        </div>
      </Modal>

      {/* Report PDF Modal */}
      <PDFViewerModal
        visible={reportModalVisible}
        onClose={() => setReportModalVisible(false)}
        document={reportDoc}
        jobId={jobId}
      />

      {/* Vessel Tracking */}
      <VesselTracking
        autoVesselName={
          simpleFields?.Vessel_Name?.value ||
          simpleFields?.vessel_name?.value ||
          lcData?.consolidated_fields?.Vessel_Name?.value ||
          ''
        }
      />
    </div>
  );
};

// ════════════════════════════════════════════
// Verification Detail Sub-component
// ════════════════════════════════════════════

const VerificationDetail = ({ v, documents = [], onUpdateVerification }) => {
  const cfg = STATUS_CONFIG[v.status] || STATUS_CONFIG.pending;

  // Edit status inline
  const [editingStatus, setEditingStatus] = useState(false);
  const [editStatusValue, setEditStatusValue] = useState(v.status);

  // Edit individual checks inline: { arr: 'checks'|'rule_checks', idx: number }
  const [editingCheck, setEditingCheck] = useState(null);
  const [checkEditForm, setCheckEditForm] = useState({ status: '', detail: '' });

  // Sub-conditions collapse
  const [subConditionsOpen, setSubConditionsOpen] = useState(true);

  const saveStatus = () => {
    if (!onUpdateVerification) return;
    const statusSummary = {
      compliant: 'Manually marked compliant by auditor',
      non_compliant: 'Manually marked non-compliant by auditor',
      review_required: 'Marked for review by auditor',
    }[editStatusValue] || 'Status set by auditor';
    onUpdateVerification({ ...v, status: editStatusValue, summary: statusSummary });
    setEditingStatus(false);
  };

  const saveCheck = (arr, idx) => {
    if (!onUpdateVerification) return;
    const updated = { ...v, [arr]: v[arr].map((c, i) => i === idx ? { ...c, ...checkEditForm } : c) };
    onUpdateVerification(updated);
    setEditingCheck(null);
  };

  const getMarkingBadge = (doc) => {
    const ms = doc.marking_status;
    if (ms === 'stamped_and_signed') return { label: 'S&S', title: 'Stamped & Signed', cls: 'bg-red-50 text-red-600 border-red-200' };
    if (ms === 'stamped_only') return { label: 'S', title: 'Stamped', cls: 'bg-red-50 text-red-600 border-red-200' };
    if (ms === 'signed_only') return { label: 'Sig', title: 'Signed', cls: 'bg-blue-50 text-blue-600 border-blue-200' };
    return null;
  };

  return (
    <div>
      {/* Status Banner */}
      <div className={`flex items-start gap-3 p-4 rounded-lg border font-semibold ${cfg.bannerClass}`}>
        <span className="text-2xl flex-shrink-0 mt-0.5">{cfg.icon}</span>
        <div className="flex-1 min-w-0">
          {editingStatus ? (
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={editStatusValue}
                onChange={(e) => setEditStatusValue(e.target.value)}
                className="text-sm border border-current rounded px-2 py-1 bg-transparent font-semibold"
              >
                {['compliant', 'non_compliant', 'review_required', 'not_verified'].map((o) => (
                  <option key={o} value={o}>{STATUS_LABELS[o]}</option>
                ))}
              </select>
              <button
                onClick={saveStatus}
                className="text-xs px-3 py-1 rounded bg-current/20 hover:bg-current/30 font-bold cursor-pointer border-0"
              >
                Save
              </button>
              <button
                onClick={() => setEditingStatus(false)}
                className="text-xs px-3 py-1 rounded hover:bg-current/10 font-medium cursor-pointer border-0 bg-transparent"
              >
                Cancel
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2 flex-wrap">
              <div className="text-base">{STATUS_LABELS[v.status]}</div>
              {onUpdateVerification && (
                <button
                  onClick={() => { setEditStatusValue(v.status); setEditingStatus(true); }}
                  className="text-[11px] px-2 py-0.5 rounded border border-current/30 bg-current/10 hover:bg-current/20 font-semibold cursor-pointer"
                >
                  Edit Status
                </button>
              )}
            </div>
          )}
          <div className="text-sm font-normal opacity-80 mt-0.5">{v.summary}</div>
        </div>
      </div>

      {/* ── Sub-Conditions Breakdown ── */}
      {v.sub_conditions?.length > 0 && (() => {
        const scPass = v.sub_conditions.filter((s) => s.status === 'pass').length;
        const scFail = v.sub_conditions.filter((s) => s.status === 'fail').length;
        const scWarn = v.sub_conditions.filter((s) => s.status === 'warning').length;
        const total = v.sub_conditions.length;
        const pct = Math.round((scPass / total) * 100);
        const icons = { pass: '✓', fail: '✗', warning: '⚠', info: 'ℹ' };
        const iconCls = { pass: 'text-green-500', fail: 'text-red-500', warning: 'text-orange-500', info: 'text-blue-500' };
        const stags = { pass: 'PASS', fail: 'FAIL', warning: 'REVIEW', info: 'INFO' };
        const stagCls = {
          pass: 'bg-green-100 text-green-700',
          fail: 'bg-red-100 text-red-600',
          warning: 'bg-orange-100 text-orange-600',
          info: 'bg-blue-100 text-blue-600',
        };
        return (
          <div className="mt-4 border border-gray-200 rounded-xl overflow-hidden">
            <button
              onClick={() => setSubConditionsOpen((o) => !o)}
              className="w-full flex items-center justify-between px-4 py-2.5 bg-gray-50 border-b border-gray-200 cursor-pointer text-left hover:bg-gray-100 transition-colors border-0"
            >
              <span className="text-xs font-bold text-gray-600">
                Sub-Conditions: {scPass}/{total} verified ({pct}%)
              </span>
              <div className="flex items-center gap-2">
                {scFail > 0 && (
                  <span className="text-[10px] bg-red-100 text-red-600 px-2 py-0.5 rounded-full font-bold">✗ {scFail}</span>
                )}
                {scWarn > 0 && (
                  <span className="text-[10px] bg-orange-100 text-orange-600 px-2 py-0.5 rounded-full font-bold">⚠ {scWarn}</span>
                )}
                <span className="text-gray-400 text-xs">{subConditionsOpen ? '▾' : '▸'}</span>
              </div>
            </button>
            {subConditionsOpen && (
              <div className="p-3">
                <div className="flex gap-2 mb-3">
                  <span className="text-[10px] bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-bold">✓ {scPass} Pass</span>
                  <span className="text-[10px] bg-red-100 text-red-700 px-2 py-0.5 rounded-full font-bold">✗ {scFail} Fail</span>
                  <span className="text-[10px] bg-orange-100 text-orange-700 px-2 py-0.5 rounded-full font-bold">⚠ {scWarn} Review</span>
                </div>
                <div className="space-y-2">
                  {v.sub_conditions.map((sc, sci) => (
                    <div key={sci} className="flex items-start gap-2.5 p-2.5 bg-gray-50 rounded-lg">
                      <span className={`text-sm font-bold flex-shrink-0 mt-0.5 ${iconCls[sc.status] || 'text-gray-400'}`}>
                        {icons[sc.status] || '?'}
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-xs font-semibold text-gray-700">{sc.label}</span>
                          {sc.category && (
                            <span className="text-[10px] text-primary bg-primary/10 px-1.5 py-0.5 rounded font-medium">
                              {sc.category}
                            </span>
                          )}
                        </div>
                        {sc.detail && <div className="text-xs text-gray-500 mt-0.5">{sc.detail}</div>}
                      </div>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold flex-shrink-0 ${stagCls[sc.status] || 'bg-gray-100 text-gray-600'}`}>
                        {stags[sc.status] || sc.status?.toUpperCase()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {/* Matched Documents */}
      {v.matched_documents?.length > 0 && (
        <div className="mt-4">
          <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 border-b border-gray-100 pb-1">
            Matched Documents
          </h4>
          <div className="flex flex-wrap gap-1.5">
            {v.matched_documents.map((d, di) => {
              const cpColor =
                d.copy_status === 'original' ? 'green'
                  : d.copy_status === 'copy' || d.copy_status === 'non_negotiable_copy' ? 'blue'
                    : 'default';
              const marking = getMarkingBadge(d);
              return (
                <span
                  key={di}
                  className="inline-flex items-center gap-1.5 bg-blue-50 border border-blue-100 rounded px-2 py-1 text-xs"
                >
                  <span className="text-primary font-semibold">{d.type}</span>
                  <span className="text-gray-500 font-mono text-[11px]">pg {d.page}</span>
                  {d.title && (
                    <span className="text-gray-400">— {d.title.substring(0, 35)}</span>
                  )}
                  {(d.copy_label || d.copy_status) && (
                    <Tag
                      color={cpColor}
                      className="text-[10px] leading-none m-0"
                      style={{ padding: '0 4px', lineHeight: '16px' }}
                    >
                      {d.copy_label || d.copy_status}
                    </Tag>
                  )}
                  {marking && (
                    <Tooltip title={marking.title}>
                      <span className={`text-[10px] px-1 py-0.5 rounded border font-bold ${marking.cls}`}>
                        {marking.label}
                      </span>
                    </Tooltip>
                  )}
                  {(() => {
                    const mmDoc = documents.find(
                      (md) => md.page_reference === d.page && md.lc_mismatch
                    );
                    if (!mmDoc) return null;
                    return (
                      <Tooltip title={`References ${mmDoc.referenced_lc || '?'} instead of ${mmDoc.expected_lc || '?'}`}>
                        <span className="text-[10px] px-1.5 py-0.5 rounded font-extrabold bg-red-50 text-red-600 border border-red-200 tracking-wide">
                          WRONG LC
                        </span>
                      </Tooltip>
                    );
                  })()}
                </span>
              );
            })}
          </div>
        </div>
      )}

      {/* Extracted Document Fields */}
      {(() => {
        const docsWithFields = (v.matched_documents || []).filter(
          (d) => d.extracted_fields && Object.keys(d.extracted_fields).length > 0
        );
        if (!docsWithFields.length) return null;
        return (
          <div className="mt-4">
            <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 border-b border-gray-100 pb-1">
              Extracted Document Fields
            </h4>
            {docsWithFields.map((d, di) => (
              <div key={di} className="mb-2.5 bg-blue-50/30 border border-gray-200 rounded-lg p-3">
                <div className="font-bold text-xs text-primary mb-2">
                  {d.type} (pg {d.page})
                </div>
                {Object.entries(d.extracted_fields).map(([k, val]) => {
                  const label = k.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase());
                  const sv = typeof val === 'number' ? val.toLocaleString() : String(val).substring(0, 120);
                  return (
                    <div key={k} className="flex justify-between py-1.5 px-3 rounded-md text-xs bg-white mb-0.5">
                      <span className="text-gray-500 font-medium min-w-[140px]">{label}</span>
                      <span className="text-gray-800 text-right flex-1 break-all max-w-[65%]">{sv}</span>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        );
      })()}

      {/* Compliance Checks */}
      {v.checks?.length > 0 && (
        <div className="mt-4">
          <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 border-b border-gray-100 pb-1">
            Compliance Checks
          </h4>
          <div className="space-y-2">
            {v.checks.map((c, ci) => {
              const checkIcons = {
                pass: <CheckCircleOutlined className="text-green-500" />,
                fail: <CloseCircleOutlined className="text-red-500" />,
                warning: <ExclamationCircleOutlined className="text-orange-500" />,
                info: <InfoCircleOutlined className="text-blue-500" />,
              };
              const trueFalse = c.status === 'pass' ? 'TRUE' : c.status === 'fail' ? 'FALSE' : null;
              const isEditingThis = editingCheck?.arr === 'checks' && editingCheck?.idx === ci;
              return (
                <div key={ci} data-edit-id={`checks-${ci}`}>
                  <div className="flex gap-2.5 items-start p-3 bg-gray-50 border border-gray-200 rounded-lg">
                    <span className="text-lg mt-0.5 flex-shrink-0">
                      {checkIcons[c.status] || checkIcons.info}
                    </span>
                    <div className="flex-1">
                      <div className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-0.5">
                        {(c.check || '').replace(/_/g, ' ')}
                        {trueFalse && (
                          <Tag
                            className={`ml-1.5 text-[10px] font-bold border ${
                              trueFalse === 'TRUE'
                                ? 'bg-green-50 text-green-600 border-green-200'
                                : 'bg-red-50 text-red-500 border-red-200'
                            }`}
                            style={{ margin: 0, padding: '0 4px', lineHeight: '16px' }}
                          >
                            {trueFalse}
                          </Tag>
                        )}
                      </div>
                      <div className="text-sm text-gray-700 leading-snug">{c.detail}</div>
                      {c.documents_found?.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1">
                          {c.documents_found.map((df, dfi) => (
                            <span
                              key={dfi}
                              className="inline-flex items-center gap-1 bg-blue-50 border border-blue-100 rounded px-1.5 py-0.5 text-[11px]"
                            >
                              <span className="text-primary font-semibold">{df.type}</span>
                              <span className="text-gray-500 font-mono">pg {df.page}</span>
                              {df.title && (
                                <span className="text-gray-400">{df.title.substring(0, 28)}</span>
                              )}
                              <span className="text-gray-400 font-mono">
                                {(df.confidence * 100).toFixed(0)}%
                              </span>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    {onUpdateVerification && !isEditingThis && (
                      <button
                        onClick={() => { setEditingCheck({ arr: 'checks', idx: ci }); setCheckEditForm({ status: c.status, detail: c.detail || '' }); }}
                        title="Edit check"
                        className="text-gray-300 hover:text-primary text-base cursor-pointer border-0 bg-transparent flex-shrink-0"
                      >
                        ✎
                      </button>
                    )}
                  </div>
                  {isEditingThis && (
                    <div className="p-3 bg-blue-50/60 border border-primary/30 rounded-lg mt-1 space-y-2">
                      <div className="flex items-center gap-2">
                        <label className="text-xs font-bold text-gray-500 w-14">Status:</label>
                        <select
                          value={checkEditForm.status}
                          onChange={(e) => setCheckEditForm((f) => ({ ...f, status: e.target.value }))}
                          className="text-xs border border-gray-300 rounded px-2 py-1"
                        >
                          {['pass', 'fail', 'warning', 'info'].map((o) => (
                            <option key={o} value={o}>{o.toUpperCase()}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="text-xs font-bold text-gray-500 block mb-1">Detail:</label>
                        <textarea
                          value={checkEditForm.detail}
                          onChange={(e) => setCheckEditForm((f) => ({ ...f, detail: e.target.value }))}
                          rows={3}
                          className="w-full text-xs border border-gray-300 rounded px-2 py-1.5 resize-none"
                        />
                      </div>
                      <div className="flex gap-2 justify-end">
                        <Button size="small" onClick={() => setEditingCheck(null)}>Cancel</Button>
                        <Button size="small" type="primary" className="bg-primary border-primary" onClick={() => saveCheck('checks', ci)}>Save</Button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Rule-Based Checks (UCP 600 / Rule checks) */}
      {v.rule_checks?.length > 0 && (
        <div className="mt-4">
          <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 border-b border-gray-100 pb-1">
            UCP 600 / Rule-Based Checks
          </h4>
          <div className="space-y-2">
            {v.rule_checks.map((c, ci) => {
              const checkIcons = {
                pass: <CheckCircleOutlined className="text-green-500" />,
                fail: <CloseCircleOutlined className="text-red-500" />,
                warning: <ExclamationCircleOutlined className="text-orange-500" />,
                info: <InfoCircleOutlined className="text-blue-500" />,
              };
              const ref = c.rule_reference || {};
              const refTxt = ref.article
                ? `Art ${ref.article}${ref.sub_article ? ' §' + ref.sub_article : ''}`
                : '';
              const trueFalse = c.status === 'pass' ? 'TRUE' : c.status === 'fail' ? 'FALSE' : null;
              const borderColor =
                c.status === 'fail' ? 'border-l-red-500'
                  : c.status === 'warning' ? 'border-l-orange-400'
                    : 'border-l-blue-400';
              const isEditingThis = editingCheck?.arr === 'rule_checks' && editingCheck?.idx === ci;

              return (
                <div key={ci} data-edit-id={`rule_checks-${ci}`}>
                  <div className={`flex gap-2.5 items-start p-3 bg-gray-50 border border-gray-200 rounded-lg border-l-[3px] ${borderColor}`}>
                    <span className="text-lg mt-0.5 flex-shrink-0">
                      {checkIcons[c.status] || checkIcons.info}
                    </span>
                    <div className="flex-1">
                      <div className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-0.5">
                        {(c.check || '').replace(/_/g, ' ')}
                        {refTxt && (
                          <span className="text-primary font-bold ml-1.5 normal-case">[{refTxt}]</span>
                        )}
                        {trueFalse && (
                          <Tag
                            className={`ml-1.5 text-[10px] font-bold border ${
                              trueFalse === 'TRUE'
                                ? 'bg-green-50 text-green-600 border-green-200'
                                : 'bg-red-50 text-red-500 border-red-200'
                            }`}
                            style={{ margin: 0, padding: '0 4px', lineHeight: '16px' }}
                          >
                            {trueFalse}
                          </Tag>
                        )}
                      </div>
                      <div className="text-sm text-gray-700 leading-snug">{c.detail}</div>
                      {c.severity && (
                        <span className="text-[11px] text-gray-400 mt-1 inline-block">Severity: {c.severity}</span>
                      )}
                    </div>
                    {onUpdateVerification && !isEditingThis && (
                      <button
                        onClick={() => { setEditingCheck({ arr: 'rule_checks', idx: ci }); setCheckEditForm({ status: c.status, detail: c.detail || '' }); }}
                        title="Edit check"
                        className="text-gray-300 hover:text-primary text-base cursor-pointer border-0 bg-transparent flex-shrink-0"
                      >
                        ✎
                      </button>
                    )}
                  </div>
                  {isEditingThis && (
                    <div className="p-3 bg-blue-50/60 border border-primary/30 rounded-lg mt-1 space-y-2">
                      <div className="flex items-center gap-2">
                        <label className="text-xs font-bold text-gray-500 w-14">Status:</label>
                        <select
                          value={checkEditForm.status}
                          onChange={(e) => setCheckEditForm((f) => ({ ...f, status: e.target.value }))}
                          className="text-xs border border-gray-300 rounded px-2 py-1"
                        >
                          {['pass', 'fail', 'warning', 'info'].map((o) => (
                            <option key={o} value={o}>{o.toUpperCase()}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="text-xs font-bold text-gray-500 block mb-1">Detail:</label>
                        <textarea
                          value={checkEditForm.detail}
                          onChange={(e) => setCheckEditForm((f) => ({ ...f, detail: e.target.value }))}
                          rows={3}
                          className="w-full text-xs border border-gray-300 rounded px-2 py-1.5 resize-none"
                        />
                      </div>
                      <div className="flex gap-2 justify-end">
                        <Button size="small" onClick={() => setEditingCheck(null)}>Cancel</Button>
                        <Button size="small" type="primary" className="bg-primary border-primary" onClick={() => saveCheck('rule_checks', ci)}>Save</Button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default ChecklistPage;
