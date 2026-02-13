import { useState, useEffect, useRef } from 'react';
import {
  Checkbox,
  Button,
  message,
  Empty,
  Modal,
  Input,
  Spin,
  Alert,
  Tag,
  Typography,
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
} from '@ant-design/icons';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import MyButton from '../Components/Button/MyButton';

const { TextArea } = Input;
const { Title, Text } = Typography;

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

  // Verification state
  const [verificationId, setVerificationId] = useState(null);
  const [verificationSummary, setVerificationSummary] = useState(null);
  const [verifying, setVerifying] = useState(false);
  const [progressLogs, setProgressLogs] = useState([]);
  const [showProgress, setShowProgress] = useState(false);

  // Auditor notes (keyed by point index)
  const [notes, setNotes] = useState({});

  // Edit Modal
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editingIndex, setEditingIndex] = useState(null);
  const [editForm, setEditForm] = useState({ type: '47A', clauseNumber: '', text: '' });

  const progressEndRef = useRef(null);

  // Scroll progress log to bottom
  useEffect(() => {
    progressEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [progressLogs]);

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

      if (lc) {
        setLcData(lc);

        // Build simple fields map
        const cf = lc.consolidated_fields || {};
        const sf = {};
        for (const [k, v] of Object.entries(cf)) {
          if (!Array.isArray(v) && typeof v === 'object' && v?.value !== undefined) sf[k] = v;
        }
        setSimpleFields(sf);

        const checklist = buildChecklistPoints(lc);
        setPoints(checklist);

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

  const runVerification = async () => {
    const lcNum = lcData?.lc_number;
    if (!lcNum) return;

    setVerifying(true);
    setProgressLogs(['Starting verification...']);
    setShowProgress(true);

    try {
      const res = await fetch(`${API_BASE}/api/verify/${jobId}/${lcNum}`, { method: 'POST' });
      if (!res.ok) {
        const e = await res.json().catch(() => ({}));
        throw new Error(e.error || `Server ${res.status}`);
      }
      const data = await res.json();
      const vId = data.verification_id;
      setVerificationId(vId);
      setProgressLogs((prev) => [...prev, `ID: ${vId.substring(0, 8)}...`]);

      await pollVerification(vId);
    } catch (err) {
      setProgressLogs((prev) => [...prev, `Error: ${err.message}`]);
      setVerifying(false);
    }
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
          const rr = await fetch(`${API_BASE}/api/verify/result/${id}`);
          if (rr.ok) {
            const vd = await rr.json();
            const results = vd.results || [];
            const summary = vd.summary || null;
            setVerificationSummary(summary);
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

  const markVerified = (index) => {
    setPoints((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], checked: true };
      return updated;
    });
    message.success('Marked as verified by auditor');
  };

  const flagDiscrepancy = (index) => {
    const note = notes[index] || '';
    if (!note.trim()) {
      message.warning('Please add a note describing the discrepancy before flagging.');
      return;
    }
    setPoints((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], checked: false };
      return updated;
    });
    message.error('Discrepancy flagged');
  };

  // ════════════════════════════════════════════
  // FILTERS & STATS
  // ════════════════════════════════════════════

  const getFilteredPoints = () => {
    return points.filter((p) => {
      if (filter === 'all') return true;
      if (filter === 'amended') return p.amended;
      if (filter === 'fail') return p.verification?.status === 'non_compliant';
      if (filter === 'review') return p.verification?.status === 'review_required';
      return p.type === filter;
    });
  };

  const getFilterCounts = () => {
    const c = { all: points.length, '46A': 0, '47A': 0, '45A': 0, amended: 0, fail: 0, review: 0 };
    points.forEach((p) => {
      if (p.type === '46A') c['46A']++;
      if (p.type === '47A') c['47A']++;
      if (p.type === '45A') c['45A']++;
      if (p.amended) c.amended++;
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

  const filterOptions = [
    ['all', `All (${filterCounts.all})`],
    ['46A', `46A Docs (${filterCounts['46A']})`],
    ['47A', `47A Conditions (${filterCounts['47A']})`],
    ...(filterCounts['45A'] > 0 ? [['45A', `45A Goods (${filterCounts['45A']})`]] : []),
    ...(filterCounts.amended > 0 ? [['amended', `Amended (${filterCounts.amended})`]] : []),
    ...(filterCounts.fail > 0 ? [['fail', `Failed (${filterCounts.fail})`]] : []),
    ...(filterCounts.review > 0 ? [['review', `Review (${filterCounts.review})`]] : []),
  ];

  return (
    <div className="min-h-screen p-3">
      <div className="max-w-[1500px] mx-auto flex flex-col" style={{ height: 'calc(100vh - 24px)' }}>

        {/* ─── Header ─── */}
        <div className="px-5 py-3 bg-gradient-to-r from-primary to-primary/80 rounded-t-xl text-textPrimary flex justify-between items-center">
          <div className="flex items-center gap-3">
            <Button
              icon={<ArrowLeftOutlined />}
              onClick={() => navigate(-1)}
              type="text"
              className="!text-textPrimary hover:!bg-white/10"
            />
            <h2 className="m-0 text-lg font-bold text-textPrimary">
              LC Verification: {lcData.lc_number}
            </h2>
          </div>
          <div className="text-sm opacity-90 text-textPrimary">
            Issue: {lcData.original_issue_date || '—'} · {lcData.amendments_applied || 0} amendments · {points.length} clauses
          </div>
        </div>

        {/* ─── Summary Bar ─── */}
        <div className="flex items-center gap-2 flex-wrap px-5 py-2 bg-gray-50 border-x border-b border-gray-200">
          {vs ? (
            <>
              <Tag color="green" className="font-bold">{vs.compliant} Compliant</Tag>
              <Tag color="red" className="font-bold">{vs.non_compliant} Failed</Tag>
              <Tag color="orange" className="font-bold">{vs.review_required || 0} Review</Tag>
              <Tag className="font-bold">{vs.not_verified || 0} Unverified</Tag>
              <Tag color="blue" className="font-bold">{vs.compliance_rate || '—'}</Tag>
              <div className="ml-auto flex items-center gap-2">
                <Tag
                  className="font-extrabold text-sm px-3 py-1"
                  color={
                    vs.overall_verdict === 'COMPLIANT' ? 'green'
                      : vs.overall_verdict === 'NON_COMPLIANT' ? 'red'
                        : vs.overall_verdict === 'REVIEW_REQUIRED' ? 'orange' : 'default'
                  }
                >
                  {(vs.overall_verdict || '').replace(/_/g, ' ')}
                </Tag>
                <MyButton onClick={runVerification} disabled={verifying} className="!py-1">
                  {verifying
                    ? <><LoadingOutlined className="mr-1" /> Running...</>
                    : <><ReloadOutlined className="mr-1" /> Re-run</>}
                </MyButton>
              </div>
            </>
          ) : (
            <>
              <Tag className="font-bold">{points.length} clauses</Tag>
              <div className="ml-auto flex items-center gap-2">
                <Tag className="font-extrabold text-sm px-3 py-1">NOT VERIFIED</Tag>
                <MyButton onClick={runVerification} disabled={verifying} className="!py-1">
                  {verifying
                    ? <><LoadingOutlined className="mr-1" /> Running...</>
                    : <><PlayCircleOutlined className="mr-1" /> Run Verification</>}
                </MyButton>
              </div>
            </>
          )}
        </div>

        {/* ─── Main Two-Pane Layout ─── */}
        <div className="flex flex-1 overflow-hidden border-x border-b border-gray-200 rounded-b-xl bg-white">

          {/* ── Left Pane ── */}
          <div className="w-[38%] flex flex-col border-r border-gray-200 bg-gray-50/30">

            {/* Left header */}
            <div className="px-4 py-3 border-b border-gray-200 flex items-center justify-between bg-white">
              <span className="text-primary font-bold text-sm">Clause Checklist</span>
              <Text className="text-xs text-gray-500">{stats.checked}/{stats.total} verified</Text>
            </div>

            {/* Filter bar */}
            <div className="px-3 py-2 border-b border-gray-100 flex gap-1.5 flex-wrap bg-gray-50/50">
              {filterOptions.map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => setFilter(key)}
                  className={`px-2.5 py-1 rounded-full border text-xs font-medium transition-all cursor-pointer ${
                    filter === key
                      ? 'bg-primary text-white border-primary'
                      : 'bg-white border-gray-200 text-gray-600 hover:border-primary hover:text-primary'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Clause list */}
            <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
              {filteredPoints.length === 0 ? (
                <div className="text-center text-gray-400 py-8">No clauses match this filter</div>
              ) : (
                filteredPoints.map((point) => {
                  const realIndex = points.indexOf(point);
                  const vStatus = point.verification?.status || 'pending';
                  const statusCfg = STATUS_CONFIG[vStatus] || STATUS_CONFIG.pending;

                  return (
                    <div
                      key={point.id}
                      onClick={() => selectPoint(realIndex)}
                      className={`flex items-start gap-2.5 p-3 rounded-lg cursor-pointer transition-all border ${
                        selectedIndex === realIndex
                          ? 'bg-primary/5 border-primary shadow-md'
                          : 'bg-white border-gray-200 hover:border-primary/50 hover:shadow-sm'
                      } ${point.amended ? 'border-r-[3px] border-r-orange-400' : ''}`}
                      style={{
                        borderLeft: selectedIndex === realIndex
                          ? '4px solid rgb(var(--primary-color))'
                          : undefined,
                      }}
                    >
                      {/* Status dot */}
                      <div className={`w-2.5 h-2.5 rounded-full mt-1.5 flex-shrink-0 ${statusCfg.dotClass}`} />

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 mb-1 flex-wrap">
                          <code className="text-[11px] bg-primary/10 text-primary px-1.5 py-0.5 rounded font-bold font-mono">
                            {point.swiftFieldRef || point.type}
                          </code>
                          {point.clauseNumber && (
                            <span className="text-[11px] text-gray-500">Cl.{point.clauseNumber}</span>
                          )}
                          {point.amended && (
                            <span className="text-[10px] bg-orange-100 text-orange-700 px-1.5 py-0.5 rounded font-bold">
                              Amended
                            </span>
                          )}
                          {point.verification && (
                            <Tag
                              color={statusCfg.color}
                              className="text-[10px] leading-none"
                              style={{ margin: 0, padding: '1px 6px', lineHeight: '16px' }}
                            >
                              {STATUS_LABELS[vStatus]}
                            </Tag>
                          )}
                        </div>
                        <div className="text-[13px] text-gray-600 line-clamp-2 leading-snug">
                          {point.text}
                        </div>
                      </div>

                      <Checkbox
                        checked={point.checked}
                        onChange={(e) => {
                          e.stopPropagation();
                          toggleCheck(realIndex);
                        }}
                        className="mt-0.5 flex-shrink-0"
                      />
                    </div>
                  );
                })
              )}
            </div>

            {/* Add clause button */}
            <div className="p-3 border-t border-gray-200 bg-white">
              <Button
                type="primary"
                block
                icon={<PlusOutlined />}
                onClick={() => openEditModal()}
                className="bg-primary border-primary"
              >
                Add Manual Clause
              </Button>
            </div>
          </div>

          {/* ── Right Pane ── */}
          <div className="w-[62%] overflow-y-auto">
            {selectedPoint ? (
              <div>
                {/* Detail Header */}
                <div className="px-6 py-4 border-b border-gray-200 bg-gray-50/50">
                  <div className="flex justify-between items-center mb-3">
                    <div className="flex items-center gap-2">
                      <code className="text-sm bg-primary/10 text-primary px-2 py-1 rounded font-bold font-mono">
                        {selectedPoint.swiftFieldRef || selectedPoint.type}
                      </code>
                      {selectedPoint.clauseNumber && (
                        <span className="text-gray-600 text-sm">Clause {selectedPoint.clauseNumber}</span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-gray-500">{(selectedPoint.source || '').replace(/_/g, ' ')}</span>
                      <Button size="small" onClick={() => openEditModal(selectedIndex)} className="text-xs">
                        <EditOutlined /> Edit
                      </Button>
                    </div>
                  </div>
                  <div className="bg-white border border-gray-200 p-4 rounded-lg whitespace-pre-wrap text-sm leading-relaxed">
                    {selectedPoint.text}
                  </div>
                </div>

                <div className="px-6 py-5 space-y-5">

                  {/* Amendment info */}
                  {selectedPoint.amended && selectedPoint.amendedBy?.length > 0 && (
                    <div className="p-4 bg-orange-50 border border-orange-200 rounded-lg">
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
                    <VerificationDetail v={selectedPoint.verification} />
                  ) : (
                    <div className="flex items-center gap-3 p-4 rounded-lg border bg-gray-50 border-gray-200 text-gray-500">
                      <InfoCircleOutlined className="text-2xl" />
                      <div>
                        <div className="font-semibold">Not Yet Verified</div>
                        <div className="text-sm">Click &quot;Run Verification&quot; in the summary bar to check all clauses against shipping documents.</div>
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
                            <div key={k} className={`flex justify-between py-2 px-3 rounded text-sm ${f.amended ? 'bg-orange-50' : 'bg-gray-50'}`}>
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
                      >
                        <CheckCircleOutlined />
                        <span>Mark Verified</span>
                      </MyButton>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-20">
                <div className="w-24 h-24 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                  <FileTextOutlined className="text-5xl text-primary" />
                </div>
                <Title level={3} className="text-gray-600 mb-2">
                  Select a clause to verify
                </Title>
                <Text className="text-gray-500">
                  Run verification to check all clauses against shipping documents.
                </Text>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ─── Progress Toast ─── */}
      {showProgress && (
        <div className="fixed bottom-5 right-5 w-96 max-h-72 bg-white border border-gray-200 rounded-xl shadow-2xl z-50 overflow-hidden">
          <div className="px-3.5 py-2.5 bg-gray-50 border-b border-gray-200 flex justify-between items-center">
            <span className="text-sm font-bold text-primary flex items-center gap-1.5">
              {verifying ? <LoadingOutlined spin /> : <CheckCircleOutlined />} Verification Progress
            </span>
            <button
              onClick={() => setShowProgress(false)}
              className="text-gray-400 hover:text-gray-600 cursor-pointer bg-transparent border-0 text-sm"
            >
              ✕
            </button>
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
      )}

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
    </div>
  );
};

// ════════════════════════════════════════════
// Verification Detail Sub-component
// ════════════════════════════════════════════

const VerificationDetail = ({ v }) => {
  const cfg = STATUS_CONFIG[v.status] || STATUS_CONFIG.pending;

  return (
    <div>
      {/* Status Banner */}
      <div className={`flex items-center gap-3 p-4 rounded-lg border font-semibold ${cfg.bannerClass}`}>
        <span className="text-2xl">{cfg.icon}</span>
        <div>
          <div className="text-base">{STATUS_LABELS[v.status]}</div>
          <div className="text-sm font-normal opacity-80">{v.summary}</div>
        </div>
      </div>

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
                  {d.has_stamps && <span className="text-orange-500">●</span>}
                </span>
              );
            })}
          </div>
        </div>
      )}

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
              return (
                <div key={ci} className="flex gap-2.5 items-start p-3 bg-gray-50 border border-gray-200 rounded-lg">
                  <span className="text-lg mt-0.5 flex-shrink-0">
                    {checkIcons[c.status] || checkIcons.info}
                  </span>
                  <div className="flex-1">
                    <div className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-0.5">
                      {(c.check || '').replace(/_/g, ' ')}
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
