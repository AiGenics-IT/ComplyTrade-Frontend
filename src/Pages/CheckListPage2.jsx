import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Spin, Modal, Tooltip, Drawer, message } from 'antd';
import {
  CheckCircleFilled, CloseCircleFilled,
  PlusOutlined, WarningOutlined,
} from '@ant-design/icons';
import { useParams, useSearchParams } from 'react-router-dom';
import MyButton from '../Components/Button/MyButton';

// ── Checklist sub-components ──
import {
  KNOWN_RULESETS,
  parse40E, slp, getLCField,
} from '../Components/Checklist/checklistConstants';
import ChecklistHeader from '../Components/Checklist/ChecklistHeader';
import RulesetPanel from '../Components/Checklist/RulesetPanel';
import ClauseItem from '../Components/Checklist/ClauseItem';
import DetailPane from '../Components/Checklist/DetailPane';
import MT700Panel from '../Components/Checklist/MT700Panel';
import VesselTrackingPanel2 from '../Components/Checklist/VesselTrackingPanel2';
import ClauseEditorModal from '../Components/Checklist/ClauseEditorModal';
import ProgressToast from '../Components/Checklist/ProgressToast';
import EditBar from '../Components/Checklist/EditBar';

const API_BASE = import.meta.env.VITE_APP_API_BASE;

// ══════════════════════════════════════════════════════════════
// COMPONENT
// ══════════════════════════════════════════════════════════════
const CheckListPage2 = () => {
  const { jobId } = useParams();
  const [searchParams] = useSearchParams();
  const lcParam = searchParams.get('lc');
  const [lcNumber, setLcNumber] = useState(lcParam || '');

  // ── Core state ──
  const [loading, setLoading] = useState(true);
  const [loadingMsg, setLoadingMsg] = useState('Fetching Consolidated LC Data...');
  const [lcData, setLcData] = useState(null);
  const [points, setPoints] = useState([]);
  const [simpleFields, setSimpleFields] = useState({});
  const [consolidatedFields, setConsolidatedFields] = useState({});
  const [documents, setDocuments] = useState([]);
  const [warnings, setWarnings] = useState([]);
  const [issueDate, setIssueDate] = useState('');
  const [amendCount, setAmendCount] = useState(0);
  const [amendRejectedCount, setAmendRejectedCount] = useState(0);
  const [amendmentsSummary, setAmendmentsSummary] = useState([]);

  // ── Selection & Filter ──
  const [selectedIndex, setSelectedIndex] = useState(null);
  const [filter, setFilter] = useState('all');
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);

  // ── Verification state ──
  const [verificationId, setVerificationId] = useState(null);
  const [vres, setVres] = useState(null);
  const [vsum, setVsum] = useState(null);
  const [mt700Compliance, setMt700Compliance] = useState(null);
  const [urr725Compliance, setUrr725Compliance] = useState(null);
  const [isbp821Compliance, setIsbp821Compliance] = useState(null);
  const [isp98Compliance, setIsp98Compliance] = useState(null);
  const [feCompliance, setFeCompliance] = useState(null);
  const [vesselCompliance, setVesselCompliance] = useState(null);
  const [amountDateCompliance, setAmountDateCompliance] = useState(null);

  // ── Verification run state ──
  const [verifying, setVerifying] = useState(false);
  const [progressLogs, setProgressLogs] = useState([]);
  const [showProgress, setShowProgress] = useState(false);

  // ── Rulesets ──
  const [availableRulesets, setAvailableRulesets] = useState([]);
  const [detectedRulesets, setDetectedRulesets] = useState([]);
  const [selectedRulesets, setSelectedRulesets] = useState([]);
  const [rspVisible, setRspVisible] = useState(true);

  // ── MT700 expand ──
  const [mt700Expanded, setMt700Expanded] = useState(false);

  // ── Auditor notes ──
  const [notes, setNotes] = useState({});

  // ── Clause editor modal ──
  const [editorModalOpen, setEditorModalOpen] = useState(false);
  const [editingIndex, setEditingIndex] = useState(null);
  const [editForm, setEditForm] = useState({ type: '47A', clauseNumber: '', text: '' });

  // ── Inline editing tracking ──
  const [hasEdits, setHasEdits] = useState(false);
  const [editCount, setEditCount] = useState(0);

  // ── Inline check editing ──
  const [editingClauseStatus, setEditingClauseStatus] = useState(null);
  const [editingCheck, setEditingCheck] = useState(null);
  const [checkEditForm, setCheckEditForm] = useState({ status: '', detail: '' });
  const [editingRsCheck, setEditingRsCheck] = useState(null);
  const [rsCheckEditForm, setRsCheckEditForm] = useState({ status: '', detail: '' });

  // ── Sub-conditions expand ──
  const [subCondExpanded, setSubCondExpanded] = useState(true);

  // ── Vessel tracking panel ──
  const [vesselPanelOpen, setVesselPanelOpen] = useState(false);
  const [vtQuery, setVtQuery] = useState('');
  const [vtLoading, setVtLoading] = useState(false);
  const [vtData, setVtData] = useState(null);
  const [vtJobId, setVtJobId] = useState(null);
  const [vtError, setVtError] = useState(null);

  // ── Refs ──
  const pollTimerRef = useRef(null);
  const vtPollTimerRef = useRef(null);
  const scrollRef = useRef(null);
  const detailScrollRef = useRef(null);

  // ══════════════════════════════════════════════════════════════
  // DERIVED VALUES
  // ══════════════════════════════════════════════════════════════
  const val40E = useMemo(() => {
    const ar = simpleFields.Applicable_Rules || consolidatedFields.Applicable_Rules;
    return ar ? (typeof ar === 'object' ? ar.value : ar) : '';
  }, [simpleFields, consolidatedFields]);

  const filteredPoints = useMemo(() => {
    return points.filter((p) => {
      if (filter === 'all') return true;
      if (filter === 'amended') return p.amended;
      if (filter === 'fail') return p.v?.status === 'non_compliant';
      if (filter === 'review') return p.v?.status === 'review_required';
      if (filter === 'VESSEL') return p.isVesselCheck;
      return p.sf === filter;
    });
  }, [points, filter]);

  const filterCounts = useMemo(() => {
    const c = { all: points.length, '46A': 0, '47A': 0, '45A': 0, VESSEL: 0, amended: 0, fail: 0, review: 0 };
    points.forEach((p) => {
      if (p.sf === '46A') c['46A']++;
      if (p.sf === '47A') c['47A']++;
      if (p.sf === '45A') c['45A']++;
      if (p.sf === 'VESSEL') c.VESSEL++;
      if (p.amended) c.amended++;
      if (p.v?.status === 'non_compliant') c.fail++;
      if (p.v?.status === 'review_required') c.review++;
    });
    return c;
  }, [points]);

  const verifiedCount = useMemo(() => points.filter((p) => p.checked).length, [points]);

  const lcMismatchWarnings = useMemo(() => {
    return (warnings || []).filter((w) => w.code === 'lc_number_mismatch');
  }, [warnings]);

  const rejectedAmendments = useMemo(() => {
    return (amendmentsSummary || []).filter((a) => a.status === 'REJECTED');
  }, [amendmentsSummary]);

  // ══════════════════════════════════════════════════════════════
  // MAP VERIFICATION RESULTS TO CLAUSE POINTS
  // ══════════════════════════════════════════════════════════════
  const mapVerification = useCallback((pts, results) => {
    if (!results) return pts;
    const used = new Set();
    const mapped = pts.map((p) => ({ ...p }));
    results.forEach((vr) => {
      let idx = mapped.findIndex((p, i) => !used.has(i) && p.cn && p.cn === vr.clauseNumber);
      if (idx < 0) {
        const vrTxt = (vr.requirement || '').trim().substring(0, 80);
        idx = mapped.findIndex((p, i) => !used.has(i) && p.text && p.text.trim().substring(0, 80) === vrTxt);
      }
      if (idx < 0) {
        const vrTxt50 = (vr.requirement || '').trim().substring(0, 50);
        if (vrTxt50.length >= 20) {
          idx = mapped.findIndex((p, i) => !used.has(i) && p.text && p.text.trim().substring(0, 50) === vrTxt50);
        }
      }
      if (idx >= 0) {
        used.add(idx);
        mapped[idx] = { ...mapped[idx], v: vr, checked: vr.status === 'compliant' ? true : mapped[idx].checked };
      }
    });
    return mapped;
  }, []);

  // ══════════════════════════════════════════════════════════════
  // INJECT VESSEL CHECKS AS CLAUSE ITEMS
  // ══════════════════════════════════════════════════════════════
  const injectVesselChecks = useCallback((pts, vc) => {
    const filtered = pts.filter((p) => !p.isVesselCheck);
    if (!vc?.checks?.length) return filtered;
    const vname = vc.vessel_name || 'Unknown Vessel';
    const checkLabels = {
      vessel_tracking: 'Vessel Tracking Status',
      vessel_name_consistency: 'Vessel Name Consistency',
      vessel_port_of_loading: 'Port of Loading Verification (AIS)',
      vessel_port_of_discharge: 'Port of Discharge / Destination (AIS)',
      vessel_eta_shipment_date: 'ETA vs Latest Shipment Date',
      vessel_movement_status: 'Vessel Movement Status',
      vessel_type_cargo: 'Vessel Type vs Cargo Match',
    };
    const injected = [...filtered];
    vc.checks.forEach((c, ci) => {
      const st = c.status === 'pass' ? 'compliant' : c.status === 'fail' ? 'non_compliant' : c.status === 'warning' ? 'review_required' : 'not_verified';
      const label = checkLabels[c.check] || c.check.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase());
      injected.push({
        id: injected.length + 1, sf: 'VESSEL', sfr: 'VESSEL', cn: null,
        text: `[${vname}] ${label}: ${c.detail || ''}`, amended: false, aby: [],
        src: 'Vessel Tracking', checked: c.status === 'pass', isVesselCheck: true,
        vesselCheckIdx: ci,
        v: {
          status: st, summary: c.detail || '', requirement: label, clauseNumber: null,
          checks: [c], rule_checks: [], matched_documents: [],
        },
      });
    });
    return injected;
  }, []);

  // ══════════════════════════════════════════════════════════════
  // RECALCULATE SUMMARY FROM VRES
  // ══════════════════════════════════════════════════════════════
  const recalcSummary = useCallback((results) => {
    if (!results) return null;
    let comp = 0, nc = 0, rr = 0, nv = 0;
    results.forEach((v) => {
      if (v.status === 'compliant') comp++;
      else if (v.status === 'non_compliant') nc++;
      else if (v.status === 'review_required') rr++;
      else nv++;
    });
    const total = results.length;
    const rate = total > 0 ? ((comp / total) * 100).toFixed(1) + '%' : '0%';
    const verdict = nc > 0 ? 'NON_COMPLIANT' : rr > 0 ? 'REVIEW_REQUIRED' : 'COMPLIANT';
    return {
      total_clauses: total, compliant: comp, non_compliant: nc, review_required: rr,
      not_verified: nv, compliance_rate: rate, overall_verdict: verdict,
      overall_message: `${comp}/${total} clauses compliant`,
    };
  }, []);

  const recalcClauseStatus = useCallback((results, ci) => {
    const v = results[ci];
    if (!v) return results;
    const all = [...(v.checks || []), ...(v.rule_checks || [])];
    if (!all.length) return results;
    const hasFail = all.some((c) => c.status === 'fail');
    const hasWarn = all.some((c) => c.status === 'warning');
    const updated = [...results];
    updated[ci] = {
      ...updated[ci],
      status: hasFail ? 'non_compliant' : hasWarn ? 'review_required' : 'compliant',
      summary: hasFail ? 'One or more checks failed' : hasWarn ? 'Some checks require review' : 'All checks passed',
    };
    return updated;
  }, []);

  // ══════════════════════════════════════════════════════════════
  // MARK EDITED HELPER
  // ══════════════════════════════════════════════════════════════
  const markEdited = useCallback(() => {
    setHasEdits(true);
    setEditCount((c) => c + 1);
  }, []);

  // ══════════════════════════════════════════════════════════════
  // FULL STATE REFRESH AFTER EDIT
  // ══════════════════════════════════════════════════════════════
  const refreshAfterEdit = useCallback((newVres, newVc, pi) => {
    const summary = recalcSummary(newVres);
    setVres(newVres);
    setVsum(summary);
    let pts = mapVerification(points.filter((p) => !p.isVesselCheck), newVres);
    pts = injectVesselChecks(pts, newVc || vesselCompliance);
    setPoints(pts);
    markEdited();
    setSelectedIndex(pi);
    message.success('Edit saved \u2014 click Apply Changes to persist');
  }, [points, vesselCompliance, mapVerification, injectVesselChecks, recalcSummary, markEdited]);

  // ══════════════════════════════════════════════════════════════
  // DATA LOADING
  // ══════════════════════════════════════════════════════════════
  const buildLcFromFinalDoc = (finalDoc) => {
    const d = finalDoc.data || {};
    return {
      lc_number: d.DC_Number || 'Unknown',
      original_issue_date: d.Date_of_Issue || '',
      amendments_applied: d.total_amendments_applied || 0,
      amendments_rejected: 0,
      amendments_summary: d.amendments_summary || [],
      consolidated_fields: d.consolidated_fields || {},
    };
  };

  const buildLcFromLcDoc = (lcDoc) => {
    const d = lcDoc.data || {};
    return {
      lc_number: d.DC_Number || 'Unknown',
      original_issue_date: d.Date_of_Issue || '',
      amendments_applied: 0,
      amendments_rejected: 0,
      amendments_summary: [],
      consolidated_fields: {},
    };
  };

  const loadLCData = useCallback(async () => {
    if (!jobId) {
      setLoadingMsg('Missing job_id parameter');
      return;
    }
    try {
      setLoadingMsg(`Fetching results for job: ${jobId}`);
      const r = await fetch(`${API_BASE}/api/result/${jobId}`);
      if (!r.ok) throw new Error(`Server ${r.status}`);
      const data = await r.json();

      let flc = null;
      if (lcNumber) {
        flc = (data.consolidated_lcs || []).find((i) => i.lc_number === lcNumber);
        if (!flc) {
          const finalDoc = (data.documents || []).find(
            (d) => d.category === 'final_lc' && d.data?.DC_Number === lcNumber
          );
          if (finalDoc) flc = buildLcFromFinalDoc(finalDoc);
        }
      } else if (data.consolidated_lcs?.length > 0) {
        flc = data.consolidated_lcs[0];
      } else {
        const finalDoc = (data.documents || []).find((d) => d.category === 'final_lc');
        if (finalDoc) flc = buildLcFromFinalDoc(finalDoc);
        else {
          const lcDoc = (data.documents || []).find((d) => d.category === 'lc');
          if (lcDoc) flc = buildLcFromLcDoc(lcDoc);
        }
      }
      if (!flc) throw new Error('No LC data found.');
      // Update lcNumber from resolved LC if it was empty
      if (!lcNumber && flc.lc_number) setLcNumber(flc.lc_number);
      const cf = flc.consolidated_fields || {};
      const pts = [];
      ['Documents_Required', 'Additional_Conditions', 'Description_of_Goods'].forEach((fn) => {
        const fd = cf[fn];
        if (Array.isArray(fd)) {
          fd.forEach((c) => {
            pts.push({
              id: pts.length + 1, sf: c.swift_field || '', sfr: c.swift_field_ref || c.swift_field || '',
              cn: c.clause_number || null, text: c.text || '', amended: c.amended || false,
              aby: c.amended_by || [], src: fn, checked: false, v: null,
            });
          });
        }
      });
      const sfl = {};
      for (const [k, v] of Object.entries(cf)) {
        if (!Array.isArray(v) && typeof v === 'object' && v.value !== undefined) sfl[k] = v;
      }
      setLcData(flc);
      setConsolidatedFields(cf);
      setSimpleFields(sfl);
      setDocuments(data.documents || []);
      setWarnings(data.warnings || []);
      setIssueDate(flc.original_issue_date || '');
      setAmendCount(flc.amendments_applied || 0);
      setAmendRejectedCount(flc.amendments_rejected || 0);
      setAmendmentsSummary(flc.amendments_summary || []);

      let finalPts = pts;
      let vc = null;
      try {
        const vr = await fetch(`${API_BASE}/api/verify/history/${jobId}`);
        if (vr.ok) {
          const vd = await vr.json();
          const last = (vd.verifications || []).find((v) => v.lc_number === lcNumber && v.status === 'completed');
          if (last) {
            setVerificationId(last.verification_id);
            const rr = await fetch(`${API_BASE}/api/verify/result/${last.verification_id}`);
            if (rr.ok) {
              const vdata = await rr.json();
              const results = vdata.results || [];
              const summary = vdata.summary || null;
              setVres(results);
              setVsum(summary);
              setMt700Compliance(vdata.mt700_compliance || null);
              setUrr725Compliance(vdata.urr725_compliance || null);
              setIsbp821Compliance(vdata.isbp821_compliance || null);
              setIsp98Compliance(vdata.isp98_compliance || null);
              setFeCompliance(vdata.fe_manual_compliance || null);
              vc = vdata.vessel_compliance || null;
              setVesselCompliance(vc);
              setAmountDateCompliance(vdata.amount_date_compliance || null);
              finalPts = mapVerification(pts, results);
              finalPts = injectVesselChecks(finalPts, vc);
              if (vc && vc.tracking_status !== 'unavailable') {
                setVtData({
                  vessel: vc.vessel_details || {}, position: vc.position || {},
                  port_calls: vc.port_calls || [], status: vc.tracking_status, job_id: '',
                });
                setVtQuery(vc.vessel_name || '');
              }
            }
          }
        }
      } catch (_) { /* ignore */ }

      // Load rulesets
      try {
        const rr = await fetch(`${API_BASE}/api/compliance/rulesets`);
        if (rr.ok) {
          const rd = await rr.json();
          const titles = (rd.rulesets || []).map((rs) => rs.title);
          setAvailableRulesets(titles);
          setSelectedRulesets(titles.filter((t) => KNOWN_RULESETS.map((k) => k.toUpperCase()).includes(t.toUpperCase())));
        }
      } catch (_) { /* ignore */ }

      const ar = sfl.Applicable_Rules || cf.Applicable_Rules;
      const val40eRaw = ar ? (typeof ar === 'object' ? ar.value : ar) : '';
      setDetectedRulesets(parse40E(val40eRaw));

      setPoints(finalPts);
      setLoading(false);
    } catch (e) {
      setLoadingMsg('Error: ' + e.message);
      setLoading(false);
      message.error('Error: ' + e.message);
    }
  }, [jobId, lcNumber, mapVerification, injectVesselChecks]);

  useEffect(() => {
    if (jobId) loadLCData();
  }, [jobId]);

  // Cleanup polling on unmount
  useEffect(() => {
    return () => {
      if (pollTimerRef.current) clearTimeout(pollTimerRef.current);
      if (vtPollTimerRef.current) clearInterval(vtPollTimerRef.current);
    };
  }, []);

  // ══════════════════════════════════════════════════════════════
  // RULESET TOGGLE
  // ══════════════════════════════════════════════════════════════
  const toggleRuleset = (rs) => {
    setSelectedRulesets((prev) =>
      prev.includes(rs) ? prev.filter((r) => r !== rs) : [...prev, rs]
    );
  };

  // ══════════════════════════════════════════════════════════════
  // RUN VERIFICATION
  // ══════════════════════════════════════════════════════════════
  const runVerification = async () => {
    setVerifying(true);
    setShowProgress(true);
    setProgressLogs(['Starting verification...']);
    const body = selectedRulesets.length > 0 ? { rulesets: selectedRulesets } : {};
    setProgressLogs((l) => [...l, `Rulesets: ${selectedRulesets.length > 0 ? selectedRulesets.join(', ') : 'auto-detect from 40E'}`]);
    try {
      const r = await fetch(`${API_BASE}/api/verify/${jobId}/${lcNumber}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (!r.ok) {
        const e = await r.json().catch(() => ({}));
        throw new Error(e.error || `Server ${r.status}`);
      }
      const d = await r.json();
      setVerificationId(d.verification_id);
      setProgressLogs((l) => [...l, `ID: ${d.verification_id.substring(0, 8)}...`]);
      await pollVerification(d.verification_id);
    } catch (e) {
      setProgressLogs((l) => [...l, `Error: ${e.message}`]);
      setVerifying(false);
    }
  };

  // ══════════════════════════════════════════════════════════════
  // POLL VERIFICATION STATUS
  // ══════════════════════════════════════════════════════════════
  const pollVerification = async (id) => {
    let attempts = 0;
    let lastLogCount = 0;
    let stalledTicks = 0;
    while (attempts < 900) {
      await slp(1000);
      attempts++;
      try {
        const r = await fetch(`${API_BASE}/api/verify/status/${id}`);
        if (!r.ok) continue;
        const d = await r.json();
        const logs = d.progress_log || [];
        if (logs.length) {
          setProgressLogs(logs.map((l) => l.message));
          if (logs.length > lastLogCount) { stalledTicks = 0; lastLogCount = logs.length; }
          else {
            stalledTicks++;
            if (stalledTicks % 15 === 0) {
              setProgressLogs((prev) => [...prev, `Still processing... (${Math.floor(attempts / 60)}m ${attempts % 60}s elapsed)`]);
            }
          }
        }
        if (d.status === 'completed') {
          setProgressLogs((prev) => [...prev, 'Verification complete!']);
          const rr = await fetch(`${API_BASE}/api/verify/result/${id}`);
          if (rr.ok) {
            const vdata = await rr.json();
            const results = vdata.results || [];
            setVres(results);
            setVsum(vdata.summary || null);
            setMt700Compliance(vdata.mt700_compliance || null);
            setUrr725Compliance(vdata.urr725_compliance || null);
            setIsbp821Compliance(vdata.isbp821_compliance || null);
            setIsp98Compliance(vdata.isp98_compliance || null);
            setFeCompliance(vdata.fe_manual_compliance || null);
            const vc = vdata.vessel_compliance || null;
            setVesselCompliance(vc);
            setAmountDateCompliance(vdata.amount_date_compliance || null);
            let pts = mapVerification(points.filter((p) => !p.isVesselCheck), results);
            pts = injectVesselChecks(pts, vc);
            setPoints(pts);
            if (vc && vc.tracking_status !== 'unavailable') {
              setVtData({
                vessel: vc.vessel_details || {}, position: vc.position || {},
                port_calls: vc.port_calls || [], status: vc.tracking_status, job_id: '',
              });
              setVtQuery(vc.vessel_name || '');
            }
          }
          setVerifying(false);
          setTimeout(() => setShowProgress(false), 3000);
          return;
        }
        if (d.status === 'failed') {
          setProgressLogs((prev) => [...prev, `Failed: ${d.message}`]);
          setVerifying(false);
          return;
        }
      } catch (_) { /* ignore */ }
    }
    setProgressLogs((prev) => [...prev, 'Polling timed out after 15 minutes.']);
    setVerifying(false);
  };

  // ══════════════════════════════════════════════════════════════
  // APPLY / DISCARD EDITS
  // ══════════════════════════════════════════════════════════════
  const applyEdits = async () => {
    if (!verificationId) { message.error('No verification to update'); return; }
    const summary = recalcSummary(vres);
    const body = { results: vres, summary };
    if (mt700Compliance) body.mt700_compliance = mt700Compliance;
    if (urr725Compliance) body.urr725_compliance = urr725Compliance;
    if (isbp821Compliance) body.isbp821_compliance = isbp821Compliance;
    if (isp98Compliance) body.isp98_compliance = isp98Compliance;
    if (feCompliance) body.fe_manual_compliance = feCompliance;
    try {
      const r = await fetch(`${API_BASE}/api/verify/update/${verificationId}`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (!r.ok) {
        const e = await r.json().catch(() => ({}));
        throw new Error(e.error || 'Server error');
      }
      setHasEdits(false);
      setEditCount(0);
      message.success('Changes saved \u2014 report will reflect edits');
    } catch (e) { message.error('Failed to save: ' + e.message); }
  };

  const discardEdits = async () => {
    if (!verificationId) return;
    try {
      const rr = await fetch(`${API_BASE}/api/verify/result/${verificationId}`);
      if (rr.ok) {
        const vdata = await rr.json();
        const results = vdata.results || [];
        setVres(results);
        setVsum(vdata.summary || null);
        setMt700Compliance(vdata.mt700_compliance || null);
        setUrr725Compliance(vdata.urr725_compliance || null);
        setIsbp821Compliance(vdata.isbp821_compliance || null);
        setIsp98Compliance(vdata.isp98_compliance || null);
        setFeCompliance(vdata.fe_manual_compliance || null);
        const vc = vdata.vessel_compliance || null;
        setVesselCompliance(vc);
        setAmountDateCompliance(vdata.amount_date_compliance || null);
        let pts = mapVerification(points.filter((p) => !p.isVesselCheck), results);
        pts = injectVesselChecks(pts, vc);
        setPoints(pts);
      }
    } catch (_) { /* ignore */ }
    setHasEdits(false);
    setEditCount(0);
    message.success('Edits discarded');
  };

  // ══════════════════════════════════════════════════════════════
  // DOWNLOAD REPORT
  // ══════════════════════════════════════════════════════════════
  const downloadReport = async () => {
    try {
      const r = await fetch(`${API_BASE}/api/report/${jobId}/${lcNumber}`);
      if (!r.ok) {
        const e = await r.json().catch(() => ({}));
        message.error(e.error || 'Failed to generate report');
        return;
      }
      const blob = await r.blob();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `${lcNumber}_compliance_report.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(a.href);
    } catch (e) { message.error('Download failed: ' + e.message); }
  };

  // ══════════════════════════════════════════════════════════════
  // CLAUSE EDITOR (Add / Edit / Delete)
  // ══════════════════════════════════════════════════════════════
  const openEditor = (idx = null) => {
    setEditingIndex(idx);
    if (idx !== null) {
      const p = points[idx];
      setEditForm({ type: p.sf, clauseNumber: p.cn || '', text: p.text });
    } else {
      setEditForm({ type: '47A', clauseNumber: '', text: '' });
    }
    setEditorModalOpen(true);
  };

  const saveClause = () => {
    const { type, clauseNumber, text } = editForm;
    const sf = type || 'MANUAL';
    const cn = clauseNumber || null;
    const ref = cn ? `${sf}-${cn}` : sf;
    setPoints((prev) => {
      if (editingIndex !== null) {
        const updated = [...prev];
        updated[editingIndex] = { ...updated[editingIndex], sf, cn, sfr: ref, text: text || 'No content' };
        return updated;
      }
      return [...prev, {
        id: prev.length + 1, sf, sfr: ref, cn, text: text || 'No content',
        amended: false, aby: [], src: 'Manual', checked: false, v: null,
      }];
    });
    setEditorModalOpen(false);
  };

  const deleteClause = () => {
    if (editingIndex === null) return;
    Modal.confirm({
      title: 'Delete this clause?',
      onOk: () => {
        setPoints((prev) => prev.filter((_, i) => i !== editingIndex).map((p, i) => ({ ...p, id: i + 1 })));
        setSelectedIndex(null);
        setEditorModalOpen(false);
      },
    });
  };

  // ══════════════════════════════════════════════════════════════
  // SELECT CLAUSE
  // ══════════════════════════════════════════════════════════════
  const selectClause = (idx) => {
    setSelectedIndex(idx);
    setEditingClauseStatus(null);
    setEditingCheck(null);
    setEditingRsCheck(null);
    if (window.innerWidth < 768) {
      setMobileDetailOpen(true);
    }
    if (detailScrollRef.current) detailScrollRef.current.scrollTop = 0;
  };

  // ══════════════════════════════════════════════════════════════
  // MARK VERIFIED / FLAG DISCREPANCY
  // ══════════════════════════════════════════════════════════════
  const markOk = (idx) => {
    const note = notes[idx] || '';
    const p = points[idx];
    const cn = p.cn;
    const sf = p.sf;
    const targets = cn ? points.reduce((acc, pt, j) => pt.cn === cn && pt.sf === sf ? [...acc, j] : acc, []) : [idx];
    if (!targets.length) return;

    let newVres = vres ? [...vres] : null;
    let newVc = vesselCompliance;
    for (const ti of targets) {
      const pt = points[ti];
      if (pt.isVesselCheck && pt.v) {
        if (newVc?.checks) {
          const checks = [...newVc.checks];
          checks[pt.vesselCheckIdx] = { ...checks[pt.vesselCheckIdx], status: 'pass' };
          newVc = { ...newVc, checks };
          setVesselCompliance(newVc);
        }
      } else if (pt.v && newVres) {
        const vri = newVres.indexOf(pt.v);
        if (vri >= 0) {
          newVres[vri] = {
            ...newVres[vri],
            status: 'compliant',
            summary: note.trim() ? 'Auditor: ' + note.trim() : 'Manually marked compliant by auditor',
            checks: (newVres[vri].checks || []).map((c) => ({
              ...c,
              status: c.status === 'fail' || c.status === 'warning' ? 'pass' : c.status,
              detail: c.detail.includes('[Auditor override]') ? c.detail : c.detail + ' [Auditor override]',
            })),
            rule_checks: (newVres[vri].rule_checks || []).map((c) => ({
              ...c,
              status: c.status === 'fail' || c.status === 'warning' ? 'pass' : c.status,
              detail: c.detail.includes('[Auditor override]') ? c.detail : c.detail + ' [Auditor override]',
            })),
          };
        }
      }
    }
    setPoints((prev) => prev.map((pt, i) => targets.includes(i) ? { ...pt, checked: true } : pt));
    if (newVres) refreshAfterEdit(newVres, newVc, idx);
    message.success(`Marked as COMPLIANT by auditor${targets.length > 1 ? ` (${targets.length} points)` : ''}`);
  };

  const markFail = (idx) => {
    const note = notes[idx] || '';
    if (!note.trim()) {
      message.warning('Please add a note describing the discrepancy before flagging.');
      return;
    }
    const p = points[idx];
    const cn = p.cn;
    const sf = p.sf;
    const targets = cn ? points.reduce((acc, pt, j) => pt.cn === cn && pt.sf === sf ? [...acc, j] : acc, []) : [idx];

    let newVres = vres ? [...vres] : null;
    let newVc = vesselCompliance;
    for (const ti of targets) {
      const pt = points[ti];
      if (pt.isVesselCheck && pt.v) {
        if (newVc?.checks) {
          const checks = [...newVc.checks];
          checks[pt.vesselCheckIdx] = { ...checks[pt.vesselCheckIdx], status: 'fail' };
          newVc = { ...newVc, checks };
          setVesselCompliance(newVc);
        }
      } else if (pt.v && newVres) {
        const vri = newVres.indexOf(pt.v);
        if (vri >= 0) {
          newVres[vri] = { ...newVres[vri], status: 'non_compliant', summary: 'Auditor flagged: ' + note.trim() };
        }
      }
    }
    setPoints((prev) => prev.map((pt, i) => targets.includes(i) ? { ...pt, checked: false } : pt));
    setNotes((prev) => {
      const n = { ...prev };
      targets.forEach((ti) => { n[ti] = note; });
      return n;
    });
    if (newVres) refreshAfterEdit(newVres, newVc, idx);
    message.error(`Flagged as NON-COMPLIANT by auditor${targets.length > 1 ? ` (${targets.length} points)` : ''}`);
  };

  // ══════════════════════════════════════════════════════════════
  // INLINE EDIT: CLAUSE STATUS
  // ══════════════════════════════════════════════════════════════
  const startEditClauseStatus = (vri, pi) => {
    setEditingClauseStatus({ vri, pi, value: vres[vri]?.status || 'not_verified' });
  };

  const saveClauseStatus = () => {
    if (!editingClauseStatus || !vres) return;
    const { vri, pi, value } = editingClauseStatus;
    const newVres = [...vres];
    newVres[vri] = {
      ...newVres[vri], status: value,
      summary: value === 'compliant' ? 'Manually marked compliant by auditor' :
        value === 'non_compliant' ? 'Manually marked non-compliant by auditor' :
          value === 'review_required' ? 'Marked for review by auditor' : 'Status set by auditor',
    };
    setEditingClauseStatus(null);
    refreshAfterEdit(newVres, vesselCompliance, pi);
  };

  // ══════════════════════════════════════════════════════════════
  // INLINE EDIT: INDIVIDUAL CHECK
  // ══════════════════════════════════════════════════════════════
  const startEditCheck = (vri, cj, arr, pi) => {
    const c = vres?.[vri]?.[arr]?.[cj];
    if (!c) return;
    setEditingCheck({ vri, cj, arr, pi });
    setCheckEditForm({ status: c.status, detail: c.detail || '' });
  };

  const saveCheck = () => {
    if (!editingCheck || !vres) return;
    const { vri, cj, arr, pi } = editingCheck;
    let newVres = [...vres];
    const list = [...(newVres[vri][arr] || [])];
    list[cj] = { ...list[cj], status: checkEditForm.status, detail: checkEditForm.detail };
    newVres[vri] = { ...newVres[vri], [arr]: list };
    newVres = recalcClauseStatus(newVres, vri);
    setEditingCheck(null);
    refreshAfterEdit(newVres, vesselCompliance, pi);
  };

  // ══════════════════════════════════════════════════════════════
  // INLINE EDIT: RULESET CHECK
  // ══════════════════════════════════════════════════════════════
  const startEditRsCheck = (rsKey, cj) => {
    const comp = { urr725: urr725Compliance, isbp821: isbp821Compliance, isp98: isp98Compliance, fe: feCompliance }[rsKey];
    const c = comp?.checks?.[cj];
    if (!c) return;
    setEditingRsCheck({ rsKey, cj });
    setRsCheckEditForm({ status: c.status, detail: c.detail || '' });
  };

  const saveRsCheck = () => {
    if (!editingRsCheck) return;
    const { rsKey, cj } = editingRsCheck;
    const setters = { urr725: setUrr725Compliance, isbp821: setIsbp821Compliance, isp98: setIsp98Compliance, fe: setFeCompliance };
    const comps = { urr725: urr725Compliance, isbp821: isbp821Compliance, isp98: isp98Compliance, fe: feCompliance };
    const comp = comps[rsKey];
    if (!comp) return;
    const checks = [...(comp.checks || [])];
    checks[cj] = { ...checks[cj], status: rsCheckEditForm.status, detail: rsCheckEditForm.detail };
    const summary = {
      total: checks.length,
      passed: checks.filter((c) => c.status === 'pass').length,
      failed: checks.filter((c) => c.status === 'fail').length,
      warnings: checks.filter((c) => c.status === 'warning').length,
    };
    setters[rsKey]({ ...comp, checks, summary });
    setEditingRsCheck(null);
    markEdited();
    if (vres) setVsum(recalcSummary(vres));
    message.success('Ruleset check edited \u2014 click Apply Changes to persist');
  };

  // ══════════════════════════════════════════════════════════════
  // VESSEL TRACKING
  // ══════════════════════════════════════════════════════════════
  const startVesselTrack = async () => {
    const name = vtQuery.trim();
    if (name.length < 3) { message.error('Vessel name must be at least 3 characters'); return; }
    setVtLoading(true);
    setVtError(null);
    try {
      const r = await fetch(`${API_BASE}/api/vessel/track`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          vessel_name: name,
          port_of_loading: getLCField(consolidatedFields, 'Port_of_Loading'),
          port_of_discharge: getLCField(consolidatedFields, 'Port_of_Discharge'),
          lc_number: lcNumber || '',
        }),
      });
      const d = await r.json();
      if (d.error) throw new Error(d.error);
      setVtJobId(d.job_id);
      setVtData(d);
      startVesselPolling(d.job_id);
    } catch (e) {
      setVtError(e.message);
    } finally {
      setVtLoading(false);
    }
  };

  const startVesselPolling = (jid) => {
    if (vtPollTimerRef.current) clearInterval(vtPollTimerRef.current);
    vtPollTimerRef.current = setInterval(async () => {
      if (!jid) return;
      try {
        const r = await fetch(`${API_BASE}/api/vessel/status/${jid}`);
        if (!r.ok) return;
        const d = await r.json();
        if (d.error) return;
        setVtData(d);
      } catch (_) { /* ignore */ }
    }, 100000);
  };

  const stopVesselTrack = async () => {
    if (vtPollTimerRef.current) { clearInterval(vtPollTimerRef.current); vtPollTimerRef.current = null; }
    if (vtJobId) {
      try { await fetch(`${API_BASE}/api/vessel/track/${vtJobId}`, { method: 'DELETE' }); } catch (_) { /* ignore */ }
    }
    setVtJobId(null);
    setVtData(null);
    setVtLoading(false);
  };

  // ══════════════════════════════════════════════════════════════
  // CHECKBOX TOGGLE
  // ══════════════════════════════════════════════════════════════
  const toggleChecked = (idx) => {
    setPoints((prev) => prev.map((p, i) => i === idx ? { ...p, checked: !p.checked } : p));
  };

  // ══════════════════════════════════════════════════════════════
  // SELECTED POINT FOR DETAIL PANE
  // ══════════════════════════════════════════════════════════════
  const selectedPoint = selectedIndex !== null ? points[selectedIndex] : null;

  // ══════════════════════════════════════════════════════════════
  // DETAIL PANE CONTENT (shared between desktop and mobile drawer)
  // ══════════════════════════════════════════════════════════════
  const detailPaneContent = (
    <DetailPane
      selectedPoint={selectedPoint}
      selectedIndex={selectedIndex}
      points={points}
      vres={vres}
      documents={documents}
      simpleFields={simpleFields}
      vesselCompliance={vesselCompliance}
      notes={notes}
      onSetNotes={setNotes}
      onMarkOk={markOk}
      onMarkFail={markFail}
      editingClauseStatus={editingClauseStatus}
      onStartEditClauseStatus={startEditClauseStatus}
      onSaveClauseStatus={saveClauseStatus}
      onSetEditingClauseStatus={setEditingClauseStatus}
      editingCheck={editingCheck}
      checkEditForm={checkEditForm}
      onStartEditCheck={startEditCheck}
      onSaveCheck={saveCheck}
      onSetEditingCheck={setEditingCheck}
      onSetCheckEditForm={setCheckEditForm}
      subCondExpanded={subCondExpanded}
      onToggleSubCond={() => setSubCondExpanded(!subCondExpanded)}
      onOpenEditor={openEditor}
    />
  );

  // ══════════════════════════════════════════════════════════════
  // MAIN RENDER
  // ══════════════════════════════════════════════════════════════
  return (
    <div className="flex justify-center p-2 font-[Poppins]">
      <div className="w-[96%] max-w-[1500px] bg-white rounded-xl shadow-lg flex flex-col h-[94vh] overflow-hidden relative">

        {/* Loading Overlay */}
        {loading && (
          <div className="absolute inset-0 bg-white/95 flex flex-col justify-center items-center z-50">
            <Spin size="large" />
            <strong className="mt-3 text-gray-600">{loadingMsg}</strong>
          </div>
        )}

        {/* Header + Summary Bar */}
        <ChecklistHeader
          lcNumber={lcNumber}
          issueDate={issueDate}
          amendCount={amendCount}
          amendRejectedCount={amendRejectedCount}
          pointsLength={points.length}
          docsLength={documents.length}
          vsum={vsum}
          verifying={verifying}
          onRunVerification={runVerification}
          onDownloadReport={downloadReport}
          val40E={val40E}
        />

        {/* Ruleset Selection Panel */}
        <RulesetPanel
          val40E={val40E}
          rspVisible={rspVisible}
          onToggleRsp={() => setRspVisible(!rspVisible)}
          availableRulesets={availableRulesets}
          detectedRulesets={detectedRulesets}
          selectedRulesets={selectedRulesets}
          onToggleRuleset={toggleRuleset}
        />

        {/* Main Content: Two Panes */}
        <div className="flex flex-1 overflow-hidden">
          {/* LEFT PANE */}
          <div className="w-full md:w-[38%] border-r border-gray-200 flex flex-col bg-gray-50/50 min-h-0 overflow-hidden">
            {/* Pane header */}
            <div className="px-4 py-3 border-b border-gray-200 font-bold text-textTertiary bg-white flex justify-between items-center flex-shrink-0">
              <span>Clause Checklist</span>
              <div className="text-sm font-normal text-gray-400">{verifiedCount}/{points.length} verified</div>
            </div>

            {/* Filter chips */}
            <div className="px-3 py-2 bg-secondary/5 border-b border-gray-200 flex gap-1.5 flex-wrap flex-shrink-0">
              {[
                ['all', `All (${filterCounts.all})`],
                ['46A', `46A Docs (${filterCounts['46A']})`],
                ['47A', `47A Conditions (${filterCounts['47A']})`],
                ...(filterCounts['45A'] ? [['45A', `45A Goods (${filterCounts['45A']})`]] : []),
                ...(filterCounts.VESSEL ? [['VESSEL', `Vessel (${filterCounts.VESSEL})`]] : []),
                ...(filterCounts.amended ? [['amended', `Amended (${filterCounts.amended})`]] : []),
                ...(filterCounts.fail ? [['fail', `Failed (${filterCounts.fail})`]] : []),
                ...(filterCounts.review ? [['review', `Review (${filterCounts.review})`]] : []),
              ].map(([key, label]) => (
                <button key={key} onClick={() => setFilter(key)}
                  className={`px-3 py-1 rounded-full border text-xs font-medium cursor-pointer transition-all ${
                    filter === key ? 'bg-primary text-white border-primary' : 'bg-white border-gray-200 hover:bg-primary hover:text-white hover:border-primary'
                  }`}>
                  {label}
                </button>
              ))}
            </div>

            {/* Amendment status bar */}
            {rejectedAmendments.length > 0 && (
              <div className="px-3 py-2 bg-white border-b border-gray-200 flex-shrink-0">
                <div className="text-xs font-bold text-textTertiary mb-1">Amendment Status</div>
                {amendmentsSummary.filter((a) => a.status).map((a, ai) => {
                  const isRejected = a.status === 'REJECTED';
                  return (
                    <div key={ai} className={`flex items-center gap-1.5 px-1.5 py-0.5 rounded text-xs mb-0.5 ${isRejected ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-600'}`}>
                      <span className="font-bold text-sm">{isRejected ? <CloseCircleFilled /> : <CheckCircleFilled />}</span>
                      <span className="font-bold">#{a.amendment_number}</span>
                      <span>{isRejected ? 'REJECTED' : 'Applied'}</span>
                      {isRejected && a.rejection_reason && (
                        <Tooltip title={a.rejection_reason}>
                          <span className="text-gray-400 italic truncate max-w-[200px]">{a.rejection_reason}</span>
                        </Tooltip>
                      )}
                      {isRejected && a.rejection_source && <span className="text-gray-400 italic">({a.rejection_source})</span>}
                    </div>
                  );
                })}
              </div>
            )}

            {/* LC Mismatch Warning Banner */}
            {lcMismatchWarnings.length > 0 && (
              <div className="mx-3 my-2 p-3 bg-gradient-to-r from-red-50 to-red-100 border-2 border-red-400 rounded-lg text-sm flex-shrink-0 max-h-[30vh] overflow-y-auto">
                <div className="font-bold text-red-600 text-sm mb-1.5 flex items-center gap-1.5">
                  <WarningOutlined /> LC NUMBER MISMATCH DETECTED
                </div>
                {lcMismatchWarnings.map((w, wi) => (
                  <div key={wi}>
                    <div className="text-xs text-red-800 mb-1.5">{(w.mismatched_documents || []).length} document(s) reference a different LC:</div>
                    {(w.mismatched_documents || []).map((d, di) => (
                      <div key={di} className="flex items-center gap-1.5 px-1.5 py-0.5 bg-white border border-red-300 rounded text-xs mb-0.5">
                        <span className="font-bold text-red-900 min-w-[100px]">{d.document_type}</span>
                        <span className="text-gray-400">pg {d.page_reference}</span>
                        <span className="text-gray-500">{'\u2192'}</span>
                        <span className="text-red-600 font-mono font-bold">{d.referenced_lc}</span>
                        <span className="text-gray-400 text-xs">(expected: {d.expected_lc})</span>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            )}

            {/* Scrollable clause list */}
            <div className="flex-1 overflow-y-auto p-3" ref={scrollRef}>
              {filteredPoints.length === 0 ? (
                <p className="text-center text-gray-400 py-8">No clauses match this filter</p>
              ) : (
                filteredPoints.map((p) => {
                  const i = points.indexOf(p);
                  return (
                    <ClauseItem
                      key={p.id}
                      point={p}
                      isSelected={selectedIndex === i}
                      index={i}
                      onSelect={selectClause}
                      onToggleChecked={toggleChecked}
                    />
                  );
                })
              )}
            </div>

            {/* MT700 Field Compliance Section */}
            <MT700Panel
              mt700Compliance={mt700Compliance}
              mt700Expanded={mt700Expanded}
              onToggle={() => setMt700Expanded(!mt700Expanded)}
              urr725Compliance={urr725Compliance}
              isbp821Compliance={isbp821Compliance}
              isp98Compliance={isp98Compliance}
              feCompliance={feCompliance}
              vesselCompliance={vesselCompliance}
              amountDateCompliance={amountDateCompliance}
              editingRsCheck={editingRsCheck}
              rsCheckEditForm={rsCheckEditForm}
              onStartEditRsCheck={startEditRsCheck}
              onSaveRsCheck={saveRsCheck}
              onSetEditingRsCheck={setEditingRsCheck}
              onSetRsCheckEditForm={setRsCheckEditForm}
            />

            {/* Add Manual Clause button */}
            <div className="px-3 py-2.5 border-t border-gray-200 bg-white flex-shrink-0">
              <MyButton onClick={() => openEditor()} icon={<PlusOutlined />} className="!w-full">
                Add Manual Clause
              </MyButton>
            </div>
          </div>

          {/* RIGHT PANE (Desktop) */}
          <div className="hidden md:block md:w-[62%] overflow-y-auto bg-white" ref={detailScrollRef}>
            {detailPaneContent}
          </div>
        </div>

        {/* MOBILE DETAIL DRAWER */}
        <Drawer
          open={mobileDetailOpen}
          onClose={() => setMobileDetailOpen(false)}
          placement="bottom"
          height="85vh"
          title="Clause Detail"
          className="md:hidden"
          styles={{ body: { padding: 0, overflow: 'auto' } }}
        >
          {detailPaneContent}
        </Drawer>

        {/* CLAUSE EDITOR MODAL */}
        <ClauseEditorModal
          open={editorModalOpen}
          onClose={() => setEditorModalOpen(false)}
          editingIndex={editingIndex}
          editForm={editForm}
          onSetEditForm={setEditForm}
          onSave={saveClause}
          onDelete={deleteClause}
        />

        {/* VERIFICATION PROGRESS TOAST */}
        <ProgressToast
          visible={showProgress}
          logs={progressLogs}
          onClose={() => setShowProgress(false)}
        />

        {/* EDIT BAR */}
        <EditBar
          hasEdits={hasEdits}
          editCount={editCount}
          onApply={applyEdits}
          onDiscard={discardEdits}
        />

        {/* VESSEL TRACKING FLOATING BUTTON + PANEL */}
        <VesselTrackingPanel2
          vesselPanelOpen={vesselPanelOpen}
          onToggle={() => setVesselPanelOpen(!vesselPanelOpen)}
          vtQuery={vtQuery}
          onSetVtQuery={setVtQuery}
          vtLoading={vtLoading}
          vtData={vtData}
          vtJobId={vtJobId}
          vtError={vtError}
          onStartTrack={startVesselTrack}
          onStopTrack={stopVesselTrack}
          hasEdits={hasEdits}
        />

      </div>
    </div>
  );
};

export default CheckListPage2;
