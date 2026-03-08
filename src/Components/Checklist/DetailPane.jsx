import { memo } from 'react';
import { Tooltip, Tag, ConfigProvider, Select } from 'antd';
import {
  CheckCircleFilled, CloseCircleFilled,
  CheckOutlined, CloseOutlined, ExclamationCircleOutlined, InfoCircleOutlined,
  EditOutlined, FileTextOutlined, ThunderboltOutlined, LoadingOutlined,
  AimOutlined, FlagOutlined, CaretDownOutlined, CaretUpOutlined,
} from '@ant-design/icons';
import MyButton from '../Button/MyButton';
import MyInput from '../Input/MyInput';
import {
  STATUS_CONFIG, STATUS_LABELS, CHECK_ICONS, CHECK_COLORS,
  SUB_CAT_STYLES, KEY_FIELDS, fmtDate, selectTheme,
} from './checklistConstants';

// ── Render a single compliance check row ──
const CheckRow = ({
  c, cj, arr, vri, pi,
  editingCheck, checkEditForm, onStartEditCheck, onSaveCheck,
  onSetEditingCheck, onSetCheckEditForm,
}) => {
  const isEditing = editingCheck?.vri === vri && editingCheck?.cj === cj && editingCheck?.arr === arr;
  const cmp = c.status === 'pass' ? 'TRUE' : c.status === 'fail' ? 'FALSE' : '\u2014';
  return (
    <div key={`${arr}-${cj}`} className={`flex gap-2.5 items-start p-2.5 bg-white border border-gray-200 rounded-lg mb-1.5 ${arr === 'rule_checks' ? 'border-l-3' : ''}`}
      style={arr === 'rule_checks' ? { borderLeftWidth: 3, borderLeftColor: c.status === 'fail' ? '#dc2626' : c.status === 'warning' ? '#d97706' : '#2563eb' } : {}}>
      <span className={`text-lg flex-shrink-0 mt-0.5 ${CHECK_COLORS[c.status] || 'text-gray-400'}`}>
        {CHECK_ICONS[c.status] || <InfoCircleOutlined />}
      </span>
      <div className="flex-1 min-w-0">
        <div className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-0.5 flex items-center gap-1.5 flex-wrap">
          {c.check?.replace(/_/g, ' ')}
          {c.lc_ref && <span className="text-primary font-bold">[{c.lc_ref}]</span>}
          {arr === 'rule_checks' && c.rule_reference?.article && (
            <span className="text-primary font-bold">[Art {c.rule_reference.article}{c.rule_reference.sub_article ? ' \u00A7' + c.rule_reference.sub_article : ''}]</span>
          )}
          {(c.status === 'pass' || c.status === 'fail') && (
            <span className={`px-2 py-0.5 rounded text-[0.68em] font-extrabold border ${
              c.status === 'pass' ? 'bg-green-50 text-green-600 border-green-200' : 'bg-red-50 text-red-600 border-red-200'
            }`}>{cmp}</span>
          )}
        </div>
        <div className="text-sm text-gray-700 leading-snug">{c.detail}</div>
        {arr === 'rule_checks' && c.severity && (
          <span className="text-[0.7em] text-gray-400 mt-0.5 inline-block">Severity: {c.severity}</span>
        )}
        {c.documents_found?.length > 0 && (
          <div className="mt-1.5 flex flex-wrap gap-1">
            {c.documents_found.map((d, di) => (
              <span key={di} className="inline-flex items-center gap-1 bg-secondary/10 border border-secondary/20 rounded px-2 py-0.5 text-xs font-medium">
                <span className="text-primary font-semibold">{d.type}</span>
                <span className="text-gray-400 font-mono text-[0.92em]">pg {d.page}</span>
                {d.title && <span className="text-gray-400">{d.title.substring(0, 28)}</span>}
                <span className="text-gray-300 font-mono text-[0.9em]">{(d.confidence * 100).toFixed(0)}%</span>
              </span>
            ))}
          </div>
        )}
        {/* Inline edit form */}
        {isEditing && (
          <div className="mt-2 p-2.5 bg-gray-50 border border-primary/30 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <label className="text-xs font-bold text-gray-500">Status:</label>
              <ConfigProvider theme={selectTheme}>
                <Select size="small" value={checkEditForm.status}
                  onChange={(v) => onSetCheckEditForm((f) => ({ ...f, status: v }))}
                  options={[
                    { value: 'pass', label: 'PASS' }, { value: 'fail', label: 'FAIL' },
                    { value: 'warning', label: 'WARNING' }, { value: 'info', label: 'INFO' },
                  ]} className="w-28" />
              </ConfigProvider>
            </div>
            <label className="text-xs font-bold text-gray-500">Detail:</label>
            <MyInput.TextArea value={checkEditForm.detail} rows={2}
              onChange={(e) => onSetCheckEditForm((f) => ({ ...f, detail: e.target.value }))} className="mt-1" />
            <div className="flex gap-1.5 mt-2">
              <MyButton className="!px-3 !py-1 !text-xs" onClick={onSaveCheck}>Save</MyButton>
              <button onClick={() => onSetEditingCheck(null)}
                className="px-3 py-1 text-xs rounded bg-gray-300 text-gray-700 hover:bg-gray-400 cursor-pointer">Cancel</button>
            </div>
          </div>
        )}
      </div>
      {vri >= 0 && !isEditing && (
        <Tooltip title="Edit check">
          <button onClick={() => onStartEditCheck(vri, cj, arr, pi)}
            className="flex-shrink-0 text-xs px-1.5 py-0.5 border border-gray-200 rounded text-gray-400 hover:text-primary hover:border-primary cursor-pointer bg-transparent transition-colors">
            <EditOutlined />
          </button>
        </Tooltip>
      )}
    </div>
  );
};

// ── Render field badge ──
const renderFieldBadge = (p) => (
  <span className={`text-[0.7em] font-mono font-bold px-1.5 py-0.5 rounded ${
    p.isVesselCheck
      ? 'bg-gradient-to-r from-tertiary to-primary text-white'
      : 'bg-secondary/30 text-primary'
  }`}>
    {p.isVesselCheck && <AimOutlined className="mr-1" />}
    {p.sfr || p.sf}
  </span>
);

// ── LC Key Fields + Auditor Notes section ──
const LCFieldsAndAuditor = ({
  simpleFields, selectedIndex, notes, onSetNotes, onMarkOk, onMarkFail,
}) => (
  <>
    <div className="text-xs font-bold text-textTertiary uppercase tracking-wide mb-2 border-b border-gray-100 pb-1 mt-5">LC Key Fields</div>
    <div className="mb-4">
      {KEY_FIELDS.map((k) => {
        const f = simpleFields[k];
        if (!f) return null;
        return (
          <div key={k} className={`flex justify-between py-1.5 px-3 rounded text-sm mb-0.5 ${f.amended ? 'bg-amber-50' : 'even:bg-secondary/5'}`}>
            <span className="text-gray-400 font-medium min-w-[150px]">{k.replace(/_/g, ' ')} [{f.swift_field || ''}]</span>
            <span className="text-gray-700 text-right break-all max-w-[65%]">
              {String(f.value).substring(0, 80)}{String(f.value).length > 80 ? '...' : ''} {f.amended && <ThunderboltOutlined className="text-amber-600" />}
            </span>
          </div>
        );
      })}
    </div>
    <div className="border-t-2 border-gray-100 pt-4 mt-5">
      <div className="text-xs font-bold text-textTertiary uppercase tracking-wide mb-2">Auditor Notes</div>
      <MyInput.TextArea
        value={notes[selectedIndex] || ''}
        onChange={(e) => onSetNotes((prev) => ({ ...prev, [selectedIndex]: e.target.value }))}
        placeholder="Note any discrepancies or observations..."
        rows={3}
        className="mb-3"
      />
      <div className="flex gap-2">
        <MyButton onClick={() => onMarkOk(selectedIndex)} icon={<CheckOutlined />} className="!bg-green-600 hover:!bg-green-700">
          Mark Verified
        </MyButton>
        <button onClick={() => onMarkFail(selectedIndex)}
          className="flex items-center gap-1.5 px-4 py-2 rounded-md bg-red-600 text-white font-semibold text-sm hover:bg-red-700 cursor-pointer transition-colors drop-shadow-md">
          <FlagOutlined /> Flag Discrepancy
        </button>
      </div>
    </div>
  </>
);

// ── Main DetailPane component ──
const DetailPane = memo(({
  selectedPoint, selectedIndex, points, vres, documents,
  simpleFields, vesselCompliance, notes, onSetNotes,
  onMarkOk, onMarkFail,
  editingClauseStatus, onStartEditClauseStatus, onSaveClauseStatus, onSetEditingClauseStatus,
  editingCheck, checkEditForm, onStartEditCheck, onSaveCheck, onSetEditingCheck, onSetCheckEditForm,
  subCondExpanded, onToggleSubCond, onOpenEditor,
}) => {
  if (selectedIndex === null || !selectedPoint) {
    return (
      <div className="text-center mt-20 text-gray-400">
        <FileTextOutlined className="text-5xl mb-3 text-gray-300" />
        <h3 className="text-lg font-semibold text-gray-400">Select a clause to verify</h3>
        <p className="text-sm mt-1">Run verification to check all clauses against shipping documents.</p>
      </div>
    );
  }

  const p = selectedPoint;
  const v = p.v;
  const vri = vres ? vres.indexOf(v) : -1;

  // ── VESSEL CHECK DETAIL ──
  if (p.isVesselCheck) {
    const vc = vesselCompliance || {};
    const vd = vc.vessel_details || {};
    const vp = vc.position || {};
    const chk = (vc.checks || [])[p.vesselCheckIdx] || {};
    const st = chk.status || 'info';
    return (
      <>
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200 bg-gray-50/50">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2">
              {renderFieldBadge(p)}
              <span className="text-gray-500 text-sm">{vc.vessel_name || 'Unknown'}</span>
            </div>
            <span className={`text-xs px-2 py-0.5 rounded font-extrabold border ${
              st === 'pass' ? 'bg-green-50 text-green-600 border-green-200' : st === 'fail' ? 'bg-red-50 text-red-600 border-red-200' : 'bg-amber-50 text-amber-600 border-amber-200'
            }`}>{st.toUpperCase()}</span>
          </div>
          <div className={`mt-2.5 p-4 rounded-lg border-l-4 ${
            st === 'pass' ? 'bg-green-50/50 border-l-green-500' : st === 'fail' ? 'bg-red-50/50 border-l-red-500' : 'bg-amber-50/50 border-l-amber-500'
          }`}>
            <span className={`mr-2 ${CHECK_COLORS[st]}`}>{CHECK_ICONS[st]}</span>
            {chk.detail || ''}
          </div>
        </div>
        {/* Detail body */}
        <div className="px-6 py-4">
          {/* Vessel info card */}
          <div className="bg-gradient-to-r from-secondary/20 to-secondary/10 border border-secondary/30 rounded-lg p-3.5 mb-3">
            <div className="font-bold text-textTertiary mb-1.5">
              <AimOutlined className="mr-1.5" /> {vc.vessel_name || 'Unknown Vessel'}
              <Tag color={vc.tracking_status === 'tracking' ? 'green' : 'blue'} className="ml-2">{(vc.tracking_status || '').toUpperCase()}</Tag>
            </div>
            {(vd.mmsi || vd.imo || vd.vessel_type || vd.flag) && (
              <div className="text-xs text-gray-500 mb-1.5">
                {vd.mmsi && `MMSI: ${vd.mmsi} `}{vd.imo && `\u00B7 IMO: ${vd.imo} `}{vd.vessel_type && `\u00B7 Type: ${vd.vessel_type} `}{vd.flag && `\u00B7 Flag: ${vd.flag}`}
              </div>
            )}
            {vp.lat != null && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
                <div><span className="text-gray-400 block text-[0.85em]">Position</span><b>{vp.lat}, {vp.lng}</b></div>
                <div><span className="text-gray-400 block text-[0.85em]">Speed</span><b>{vp.speed || '\u2014'} kn</b></div>
                <div><span className="text-gray-400 block text-[0.85em]">Destination</span><b>{vp.destination || '\u2014'}</b></div>
                <div><span className="text-gray-400 block text-[0.85em]">ETA</span><b>{vp.eta ? fmtDate(vp.eta) : '\u2014'}</b></div>
              </div>
            )}
          </div>
          {/* All vessel checks */}
          <div className="text-xs font-bold text-textTertiary uppercase tracking-wide mb-2 border-b border-gray-100 pb-1 mt-4">All Vessel Compliance Checks</div>
          {(vc.checks || []).map((c, ci) => {
            const isCurrent = ci === p.vesselCheckIdx;
            return (
              <div key={ci} className={`flex gap-2 mb-1.5 text-sm p-1.5 rounded-md ${isCurrent ? 'bg-secondary/10 border border-secondary/20' : 'bg-gray-50'}`}>
                <span className={`font-bold min-w-[18px] text-center ${CHECK_COLORS[c.status] || 'text-gray-400'}`}>{CHECK_ICONS[c.status]}</span>
                <span className="flex-1">{c.detail || ''}</span>
                <span className={`text-xs font-bold ${CHECK_COLORS[c.status]}`}>{(c.status || '').toUpperCase()}</span>
              </div>
            );
          })}
          {/* Port calls */}
          {(vc.port_calls || []).length > 0 && (
            <>
              <div className="text-xs font-bold text-textTertiary uppercase tracking-wide mb-2 border-b border-gray-100 pb-1 mt-4">Recent Port Calls</div>
              {vc.port_calls.slice(0, 6).map((c, ci) => (
                <div key={ci} className={`flex justify-between py-1 px-2 text-xs rounded ${ci % 2 === 1 ? 'bg-secondary/5' : ''}`}>
                  <span className="font-semibold text-primary min-w-[70px]">{c.event || ''}</span>
                  <span className="flex-1 text-gray-700">{c.port_name || ''}{c.unloco ? ` (${c.unloco})` : ''}</span>
                  <span className="text-gray-400 text-[0.9em]">{c.time_utc ? fmtDate(c.time_utc) : ''}</span>
                </div>
              ))}
            </>
          )}
          {/* LC Key Fields + Auditor section */}
          <LCFieldsAndAuditor
            simpleFields={simpleFields}
            selectedIndex={selectedIndex}
            notes={notes}
            onSetNotes={onSetNotes}
            onMarkOk={onMarkOk}
            onMarkFail={onMarkFail}
          />
        </div>
      </>
    );
  }

  // ── NORMAL CLAUSE DETAIL ──
  return (
    <>
      {/* Header */}
      <div className="px-6 py-4 border-b border-gray-200 bg-gray-50/50">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-2">
            {renderFieldBadge(p)}
            {p.cn && <span className="text-sm text-gray-500">Clause {p.cn}</span>}
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-400">{p.src?.replace(/_/g, ' ')}</span>
            <button onClick={() => onOpenEditor(selectedIndex)}
              className="px-2.5 py-1 text-xs rounded bg-gray-200 text-textTertiary hover:bg-secondary/30 cursor-pointer font-semibold transition-colors">
              <EditOutlined className="mr-1" /> Edit
            </button>
          </div>
        </div>
        <div className="mt-2.5 bg-gray-50 border border-gray-200 p-4 rounded-lg whitespace-pre-wrap text-sm leading-relaxed">{p.text}</div>
      </div>
      {/* Detail body */}
      <div className="px-6 py-4">
        {/* Amendment info */}
        {p.amended && p.aby?.length > 0 && (
          <div className="bg-amber-50 border border-amber-200 p-3.5 rounded-lg mb-4">
            <h4 className="m-0 mb-2 text-amber-700 text-sm font-bold"><ThunderboltOutlined className="mr-1" /> This clause was amended</h4>
            {p.aby.map((a, ai) => (
              <div key={ai} className="text-sm text-amber-700 mb-1 leading-snug">
                <strong>Amendment #{a.amendment_number}</strong> ({a.amendment_date || ''}) {'\u2014'} Page {a.amendment_page || '?'}
                <br /><em>{a.change_description || a.change || ''}</em>
              </div>
            ))}
          </div>
        )}

        {/* Verification status banner */}
        {v ? (
          <>
            <div className={`flex items-center gap-3.5 p-3.5 rounded-xl mb-4 font-semibold ${STATUS_CONFIG[v.status]?.banner || STATUS_CONFIG.pending.banner}`}>
              <span className="text-2xl">{STATUS_CONFIG[v.status]?.iconLg}</span>
              <div className="flex-1">
                <div className="text-base">{STATUS_LABELS[v.status] || v.status}</div>
                <div className="text-xs font-normal text-gray-600 mt-0.5 max-w-full">
                  {v.summary}
                  {/* Show failing/warning checks inline */}
                  {[...(v.checks || []), ...(v.rule_checks || [])].filter((c) => c.status === 'fail').map((c, i) => (
                    <div key={`f-${i}`} className="mt-1 px-2 py-1 bg-red-500/5 rounded text-xs">
                      <span className="text-red-600 font-bold"><CloseOutlined className="mr-1" />{c.check?.replace(/_/g, ' ')}</span>: {(c.detail || '').substring(0, 200)}
                    </div>
                  ))}
                  {[...(v.checks || []), ...(v.rule_checks || [])].filter((c) => c.status === 'warning').map((c, i) => (
                    <div key={`w-${i}`} className="mt-1 px-2 py-1 bg-amber-500/5 rounded text-xs">
                      <span className="text-amber-600 font-bold"><ExclamationCircleOutlined className="mr-1" />{c.check?.replace(/_/g, ' ')}</span>: {(c.detail || '').substring(0, 200)}
                    </div>
                  ))}
                  {[...(v.checks || []), ...(v.rule_checks || [])].filter((c) => c.status === 'fail').length === 0 &&
                   [...(v.checks || []), ...(v.rule_checks || [])].filter((c) => c.status === 'warning').length === 0 &&
                   [...(v.checks || []), ...(v.rule_checks || [])].filter((c) => c.status === 'pass').slice(0, 3).map((c, i) => (
                    <div key={`p-${i}`} className="mt-1 px-2 py-1 bg-green-500/5 rounded text-xs">
                      <span className="text-green-600 font-bold"><CheckOutlined className="mr-1" />{c.check?.replace(/_/g, ' ')}</span>: {(c.detail || '').substring(0, 150)}
                    </div>
                  ))}
                </div>
              </div>
              {vri >= 0 && (
                <div>
                  {editingClauseStatus?.vri === vri ? (
                    <div className="flex items-center gap-1.5">
                      <ConfigProvider theme={selectTheme}>
                        <Select size="small" value={editingClauseStatus.value}
                          onChange={(val) => onSetEditingClauseStatus((s) => ({ ...s, value: val }))}
                          options={Object.entries(STATUS_LABELS).filter(([k]) => k !== 'pending').map(([k, l]) => ({ value: k, label: l }))}
                          className="w-36" />
                      </ConfigProvider>
                      <MyButton className="!px-2 !py-0.5 !text-xs" onClick={onSaveClauseStatus}>Save</MyButton>
                    </div>
                  ) : (
                    <Tooltip title="Edit status">
                      <button onClick={() => onStartEditClauseStatus(vri, selectedIndex)}
                        className="text-xs px-1.5 py-0.5 border border-gray-200 rounded text-gray-400 hover:text-primary hover:border-primary cursor-pointer bg-transparent transition-colors">
                        <EditOutlined /> Status
                      </button>
                    </Tooltip>
                  )}
                </div>
              )}
            </div>

            {/* Matched documents */}
            {v.matched_documents?.length > 0 && (
              <>
                <div className="text-xs font-bold text-textTertiary uppercase tracking-wide mb-2 border-b border-gray-100 pb-1">Matched Documents</div>
                <div className="mb-3.5 flex flex-wrap gap-1">
                  {v.matched_documents.map((d, di) => {
                    const cpCls = d.copy_status === 'original' ? 'text-green-700 bg-green-50 border-green-200' : (d.copy_status === 'copy' || d.copy_status === 'non_negotiable_copy') ? 'text-indigo-700 bg-indigo-50 border-indigo-200' : 'text-gray-500 bg-gray-50 border-gray-200';
                    const mmDoc = (documents || []).find((md) => md.page_reference === d.page && md.lc_mismatch);
                    return (
                      <span key={di} className="inline-flex items-center gap-1 bg-secondary/10 border border-secondary/20 rounded px-2.5 py-1 text-xs font-medium">
                        <span className="text-primary font-semibold">{d.type}</span>
                        <span className="text-gray-400 font-mono text-[0.92em]">pg {d.page}</span>
                        {d.title && <span className="text-gray-400">{'\u2014'} {d.title.substring(0, 35)}</span>}
                        {(d.copy_label || d.copy_status) && (
                          <span className={`px-1.5 py-px rounded text-[0.7em] font-bold border ${cpCls}`}>{d.copy_label || d.copy_status}</span>
                        )}
                        {d.marking_status === 'stamped_and_signed' && <span className="text-[0.75em] px-1 py-px rounded bg-red-50 text-red-600 border border-red-200 font-bold">S&S</span>}
                        {d.marking_status === 'stamped_only' && <span className="text-[0.75em] px-1 py-px rounded bg-red-50 text-red-600 border border-red-200 font-bold">S</span>}
                        {d.marking_status === 'signed_only' && <span className="text-[0.75em] px-1 py-px rounded bg-blue-50 text-blue-600 border border-blue-200 font-bold">Sig</span>}
                        {mmDoc && (
                          <Tooltip title={`References ${mmDoc.referenced_lc || '?'} instead of ${mmDoc.expected_lc || '?'}`}>
                            <span className="text-[0.68em] font-extrabold bg-red-50 text-red-600 border border-red-300 px-1.5 py-px rounded">WRONG LC</span>
                          </Tooltip>
                        )}
                      </span>
                    );
                  })}
                </div>
              </>
            )}

            {/* Extracted Document Fields */}
            {(v.matched_documents || []).filter((d) => d.extracted_fields && Object.keys(d.extracted_fields).length > 0).length > 0 && (
              <>
                <div className="text-xs font-bold text-textTertiary uppercase tracking-wide mb-2 border-b border-gray-100 pb-1">Extracted Document Fields</div>
                {(v.matched_documents || []).filter((d) => d.extracted_fields && Object.keys(d.extracted_fields).length > 0).map((d, di) => (
                  <div key={di} className="mb-2.5 bg-secondary/5 border border-gray-200 rounded-lg p-3">
                    <div className="font-bold text-xs text-primary mb-1.5">{d.type} (pg {d.page})</div>
                    {Object.entries(d.extracted_fields).map(([k, val]) => (
                      <div key={k} className="flex justify-between py-1 px-2 rounded text-sm mb-0.5 even:bg-secondary/5">
                        <span className="text-gray-400 font-medium min-w-[140px] text-xs">{k.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase())}</span>
                        <span className="text-gray-700 text-right text-xs break-all max-w-[65%]">{typeof val === 'number' ? val.toLocaleString() : String(val).substring(0, 120)}</span>
                      </div>
                    ))}
                  </div>
                ))}
              </>
            )}

            {/* Compliance Checks */}
            {v.checks?.length > 0 && (
              <>
                <div className="text-xs font-bold text-textTertiary uppercase tracking-wide mb-2 border-b border-gray-100 pb-1 mt-4">Compliance Checks</div>
                {v.checks.map((c, cj) => (
                  <CheckRow key={`checks-${cj}`}
                    c={c} cj={cj} arr="checks" vri={vri} pi={selectedIndex}
                    editingCheck={editingCheck} checkEditForm={checkEditForm}
                    onStartEditCheck={onStartEditCheck} onSaveCheck={onSaveCheck}
                    onSetEditingCheck={onSetEditingCheck} onSetCheckEditForm={onSetCheckEditForm}
                  />
                ))}
              </>
            )}

            {/* Rule-Based Checks */}
            {v.rule_checks?.length > 0 && (
              <>
                <div className="text-xs font-bold text-textTertiary uppercase tracking-wide mb-2 border-b border-gray-100 pb-1 mt-4">UCP 600 / Rule-Based Checks</div>
                {v.rule_checks.map((c, cj) => (
                  <CheckRow key={`rule_checks-${cj}`}
                    c={c} cj={cj} arr="rule_checks" vri={vri} pi={selectedIndex}
                    editingCheck={editingCheck} checkEditForm={checkEditForm}
                    onStartEditCheck={onStartEditCheck} onSaveCheck={onSaveCheck}
                    onSetEditingCheck={onSetEditingCheck} onSetCheckEditForm={onSetCheckEditForm}
                  />
                ))}
              </>
            )}

            {/* Sub-Conditions Breakdown */}
            {v.sub_conditions?.length > 0 && (() => {
              const scPass = v.sub_conditions.filter((s) => s.status === 'pass').length;
              const scFail = v.sub_conditions.filter((s) => s.status === 'fail').length;
              const scWarn = v.sub_conditions.filter((s) => s.status === 'warning').length;
              const scTotal = v.sub_conditions.length;
              const scPct = scTotal > 0 ? Math.round((scPass / scTotal) * 100) : 0;
              return (
                <div className="mt-4 border border-gray-200 rounded-lg overflow-hidden">
                  <div className="px-3.5 py-2.5 bg-gradient-to-r from-primary to-tertiary text-white font-bold text-sm cursor-pointer flex justify-between items-center"
                    onClick={onToggleSubCond}>
                    <span>Requirement Sub-Conditions: {scPass}/{scTotal} verified ({scPct}%)</span>
                    <span className="flex gap-2 items-center">
                      {scFail > 0 && <span className="bg-white/15 px-2 py-0.5 rounded-full text-xs"><CloseOutlined /> {scFail}</span>}
                      {scWarn > 0 && <span className="bg-white/15 px-2 py-0.5 rounded-full text-xs"><ExclamationCircleOutlined /> {scWarn}</span>}
                      {subCondExpanded ? <CaretUpOutlined /> : <CaretDownOutlined />}
                    </span>
                  </div>
                  {subCondExpanded && (
                    <div className="p-2.5 max-h-[400px] overflow-y-auto">
                      <div className="flex gap-2 px-2.5 py-1.5 mb-1.5 bg-secondary/10 rounded text-xs font-semibold">
                        <span className="text-green-600"><CheckOutlined /> {scPass} Pass</span>
                        <span className="text-red-600"><CloseOutlined /> {scFail} Fail</span>
                        <span className="text-amber-600"><ExclamationCircleOutlined /> {scWarn} Review</span>
                      </div>
                      {v.sub_conditions.map((sc, sci) => (
                        <div key={sci} className="flex items-start gap-2 p-2 mb-0.5 rounded-md border border-gray-100 bg-white hover:border-primary/30 transition-colors">
                          <span className={`text-base flex-shrink-0 mt-0.5 ${CHECK_COLORS[sc.status] || 'text-gray-400'}`}>{CHECK_ICONS[sc.status]}</span>
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-bold text-gray-700 flex items-center gap-1.5">
                              {sc.label}
                              {sc.category && (
                                <span className={`text-[0.65em] px-1.5 py-px rounded-full font-semibold uppercase tracking-wide ${SUB_CAT_STYLES[sc.category] || 'bg-gray-100 text-gray-600'}`}>
                                  {sc.category}
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-gray-400 leading-snug mt-0.5">{sc.detail || ''}</div>
                          </div>
                          <span className={`text-[0.68em] px-2 py-0.5 rounded font-extrabold flex-shrink-0 border ${
                            sc.status === 'pass' ? 'bg-green-50 text-green-600 border-green-200' :
                            sc.status === 'fail' ? 'bg-red-50 text-red-600 border-red-200' :
                            sc.status === 'warning' ? 'bg-amber-50 text-amber-600 border-amber-200' : 'bg-blue-50 text-blue-600 border-blue-200'
                          }`}>{sc.status === 'pass' ? 'PASS' : sc.status === 'fail' ? 'FAIL' : sc.status === 'warning' ? 'REVIEW' : 'INFO'}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })()}
          </>
        ) : (
          <div className={`flex items-center gap-3.5 p-3.5 rounded-xl mb-4 font-semibold ${STATUS_CONFIG.not_verified.banner}`}>
            <span className="text-2xl"><InfoCircleOutlined /></span>
            <div>
              <div className="text-base">Not Yet Verified</div>
              <div className="text-xs font-normal text-gray-500 mt-0.5">Click "Run Verification" in the top bar to check all clauses against shipping documents.</div>
            </div>
          </div>
        )}

        {/* LC Key Fields + Auditor */}
        <LCFieldsAndAuditor
          simpleFields={simpleFields}
          selectedIndex={selectedIndex}
          notes={notes}
          onSetNotes={onSetNotes}
          onMarkOk={onMarkOk}
          onMarkFail={onMarkFail}
        />
      </div>
    </>
  );
});

DetailPane.displayName = 'DetailPane';

export default DetailPane;
