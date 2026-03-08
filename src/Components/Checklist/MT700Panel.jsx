import { memo } from 'react';
import { Tooltip, Tag, ConfigProvider, Select } from 'antd';
import {
  CheckCircleFilled, CloseCircleFilled,
  CheckOutlined, CloseOutlined, ExclamationCircleOutlined, InfoCircleOutlined,
  EditOutlined, AimOutlined, CaretDownOutlined, CaretUpOutlined,
} from '@ant-design/icons';
import MyButton from '../Button/MyButton';
import MyInput from '../Input/MyInput';
import { CHECK_ICONS, CHECK_COLORS, fmtDate, selectTheme } from './checklistConstants';

// ── Render ruleset section ──
const RulesetSection = ({ comp, title, rsKey, editingRsCheck, rsCheckEditForm, onStartEditRsCheck, onSaveRsCheck, onSetEditingRsCheck, onSetRsCheckEditForm }) => {
  if (!comp?.checks?.length) return null;
  const sm = comp.summary || {};
  return (
    <div className="mt-3 border-t border-gray-200 pt-2">
      <div className="font-bold text-sm text-textTertiary mb-1">
        {title}: {sm.passed || 0}/{sm.total || 0}
        <span className="font-normal text-xs ml-2">{sm.failed ? `! ${sm.failed} issues` : 'All OK'}</span>
      </div>
      {comp.checks.map((c, cj) => {
        const ok = c.status === 'pass';
        const warn = c.status === 'warning';
        const info = c.status === 'info';
        const ref = c.rule_reference || {};
        const refTxt = ref.short || ref.sub_point || (ref.article ? `Art ${ref.article}` : '');
        const isEditing = editingRsCheck?.rsKey === rsKey && editingRsCheck?.cj === cj;
        return (
          <div key={cj}>
            <div className={`flex justify-between items-center py-1.5 px-2 rounded text-xs mb-0.5 ${
              !ok && !warn && !info ? 'bg-red-50' : warn ? 'bg-amber-50' : info ? 'bg-blue-50' : cj % 2 === 1 ? 'bg-secondary/5' : ''
            }`}>
              <span className="font-mono text-gray-500 min-w-[50px]">{refTxt}</span>
              <span className="flex-1 px-2 text-gray-700">{c.check || ''}</span>
              <Tooltip title={c.detail || ''}>
                <span className="max-w-[40%] text-right truncate text-gray-500">{(c.detail || '').substring(0, 60)}</span>
              </Tooltip>
              <span className={`ml-1 text-[0.7em] px-2 py-0.5 rounded font-bold ${
                ok ? 'bg-green-50 text-green-600 border border-green-200' : warn ? 'bg-amber-50 text-amber-600 border border-amber-200' : info ? '' : 'bg-red-50 text-red-600 border border-red-200'
              }`}>{ok ? 'PASS' : warn ? 'WARN' : info ? 'INFO' : 'FAIL'}</span>
              {!isEditing && (
                <Tooltip title="Edit">
                  <button onClick={() => onStartEditRsCheck(rsKey, cj)}
                    className="ml-1 text-xs px-1 py-0.5 border border-gray-200 rounded text-gray-400 hover:text-primary hover:border-primary cursor-pointer bg-transparent">
                    <EditOutlined />
                  </button>
                </Tooltip>
              )}
            </div>
            {isEditing && (
              <div className="p-2 bg-gray-50 border border-primary/30 rounded-lg mb-1 mx-2">
                <div className="flex items-center gap-2 mb-1.5">
                  <label className="text-xs font-bold text-gray-500">Status:</label>
                  <ConfigProvider theme={selectTheme}>
                    <Select size="small" value={rsCheckEditForm.status}
                      onChange={(v) => onSetRsCheckEditForm((f) => ({ ...f, status: v }))}
                      options={[
                        { value: 'pass', label: 'PASS' }, { value: 'fail', label: 'FAIL' },
                        { value: 'warning', label: 'WARNING' }, { value: 'info', label: 'INFO' },
                      ]} className="w-28" />
                  </ConfigProvider>
                </div>
                <label className="text-xs font-bold text-gray-500">Detail:</label>
                <MyInput.TextArea value={rsCheckEditForm.detail} rows={2}
                  onChange={(e) => onSetRsCheckEditForm((f) => ({ ...f, detail: e.target.value }))} className="mt-1" />
                <div className="flex gap-1.5 mt-2">
                  <MyButton className="!px-3 !py-1 !text-xs" onClick={onSaveRsCheck}>Save</MyButton>
                  <button onClick={() => onSetEditingRsCheck(null)}
                    className="px-3 py-1 text-xs rounded bg-gray-300 text-gray-700 hover:bg-gray-400 cursor-pointer">Cancel</button>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

// ── Vessel compliance section ──
const VesselComplianceSection = ({ vesselCompliance }) => {
  if (!vesselCompliance?.checks?.length) return null;
  const s = vesselCompliance.summary || {};
  const v = vesselCompliance.vessel_details || {};
  const p = vesselCompliance.position || {};
  const calls = vesselCompliance.port_calls || [];
  const checks = vesselCompliance.checks || [];
  return (
    <div className="mt-4 border border-gray-200 rounded-xl overflow-hidden">
      <div className="px-3.5 py-2.5 bg-gradient-to-r from-tertiary to-primary text-white flex justify-between items-center">
        <span className="font-bold text-sm"><AimOutlined className="mr-1.5" /> Vessel Tracking & Compliance</span>
        <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${s.failed > 0 ? 'bg-red-50 text-red-600' : s.warnings > 0 ? 'bg-amber-50 text-amber-600' : 'bg-green-50 text-green-600'}`}>
          {s.passed || 0}P / {s.failed || 0}F / {s.warnings || 0}W
        </span>
      </div>
      <div className="p-3.5">
        <div className="flex justify-between items-center mb-2">
          <span className="font-bold text-textTertiary">{vesselCompliance.vessel_name || 'Unknown'}</span>
          <Tag color={vesselCompliance.tracking_status === 'tracking' ? 'green' : 'blue'}>{(vesselCompliance.tracking_status || '').toUpperCase()}</Tag>
        </div>
        {(v.mmsi || v.flag || v.vessel_type) && (
          <div className="text-xs text-gray-400 mb-2">
            {v.mmsi && `MMSI: ${v.mmsi}`}{v.imo && ` \u00B7 IMO: ${v.imo}`}{v.vessel_type && ` \u00B7 ${v.vessel_type}`}{v.flag && ` \u00B7 ${v.flag}`}
          </div>
        )}
        {p.lat != null && (
          <div className="grid grid-cols-4 gap-2 text-xs mb-2">
            <div><div className="text-gray-400 text-[0.85em] uppercase font-semibold">Position</div><div className="font-semibold">{p.lat}, {p.lng}</div></div>
            <div><div className="text-gray-400 text-[0.85em] uppercase font-semibold">Speed</div><div className="font-semibold">{p.speed || '\u2014'} kn</div></div>
            <div><div className="text-gray-400 text-[0.85em] uppercase font-semibold">Destination</div><div className="font-semibold">{p.destination || '\u2014'}</div></div>
            <div><div className="text-gray-400 text-[0.85em] uppercase font-semibold">ETA</div><div className="font-semibold">{p.eta ? fmtDate(p.eta) : '\u2014'}</div></div>
          </div>
        )}
        <div className="border-t border-gray-200 pt-2 mt-1">
          {checks.map((c, ci) => (
            <div key={ci} className="flex gap-2 mb-1.5 text-sm">
              <span className={`font-bold min-w-[18px] text-center ${CHECK_COLORS[c.status] || 'text-gray-400'}`}>
                {CHECK_ICONS[c.status] || <InfoCircleOutlined />}
              </span>
              <span>{c.detail || ''}</span>
            </div>
          ))}
        </div>
        {calls.length > 0 && (
          <div className="border-t border-gray-200 pt-2 mt-2">
            <div className="text-xs font-bold text-textTertiary mb-1">Recent Port Calls</div>
            {calls.slice(0, 6).map((c, ci) => (
              <div key={ci} className={`flex justify-between py-1 px-2 text-xs rounded ${ci % 2 === 1 ? 'bg-secondary/5' : ''}`}>
                <span className="font-semibold text-primary min-w-[70px]">{c.event || ''}</span>
                <span className="flex-1 text-gray-700">{c.port_name || ''}{c.unloco ? ` (${c.unloco})` : ''}</span>
                <span className="text-gray-400 text-[0.9em]">{c.time_utc ? fmtDate(c.time_utc) : ''}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

// ── Amount/Date compliance section ──
const AmountDateSection = ({ amountDateCompliance }) => {
  if (!amountDateCompliance?.checks?.length) return null;
  const s = amountDateCompliance.summary || {};
  const amts = amountDateCompliance.amounts || {};
  const dts = amountDateCompliance.dates || {};
  const checks = amountDateCompliance.checks || [];
  const fmtAmt = (v, c) => v != null ? (c ? c + ' ' : '') + Number(v).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : 'N/A';
  const lcA = amts.lc_amount || {};
  const invA = amts.invoice_total || {};
  const dateLabels = [['LC Issue', 'lc_issue'], ['Latest Shipment', 'latest_shipment'], ['BL Date', 'bl_date'], ['Pres. Deadline', 'presentation_deadline'], ['LC Expiry', 'lc_expiry']];
  const hasAnyDate = dateLabels.some(([, k]) => dts[k]);
  return (
    <div className="mt-4 border border-gray-200 rounded-xl overflow-hidden">
      <div className="px-3.5 py-2.5 bg-gradient-to-r from-green-800 to-green-600 text-white flex justify-between items-center">
        <span className="font-bold text-sm">Amount & Date Cross-Validation</span>
        <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${s.failed > 0 ? 'bg-red-50 text-red-600' : s.warnings > 0 ? 'bg-amber-50 text-amber-600' : 'bg-green-50 text-green-600'}`}>
          {s.passed || 0}P / {s.failed || 0}F / {s.warnings || 0}W
        </span>
      </div>
      <div className="p-3.5">
        {(lcA.value != null || invA.value != null) && (
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-2.5 mb-2.5">
            <div className="grid grid-cols-3 gap-2 text-center">
              <div>
                <div className="text-[0.7em] text-gray-400 uppercase tracking-wider">LC Amount</div>
                <div className="font-bold text-textTertiary">{fmtAmt(lcA.value, lcA.currency)}</div>
              </div>
              <div>
                <div className="text-[0.7em] text-gray-400 uppercase tracking-wider">Invoice Total</div>
                <div className="font-bold">{fmtAmt(invA.value, invA.currency)}</div>
              </div>
              <div>
                <div className="text-[0.7em] text-gray-400 uppercase tracking-wider">Tolerance ({amts.tolerance || 'N/A'})</div>
                <div className={`font-bold text-sm ${amts.within_tolerance === true ? 'text-green-600' : amts.within_tolerance === false ? 'text-red-600' : 'text-gray-400'}`}>
                  {amts.within_tolerance === true ? 'WITHIN TOLERANCE' : amts.within_tolerance === false ? 'EXCEEDS TOLERANCE' : 'N/A'}
                </div>
              </div>
            </div>
          </div>
        )}
        {hasAnyDate && (
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-2.5 mb-2.5">
            <div className="text-[0.72em] text-gray-400 uppercase tracking-wider mb-1.5">Date Timeline</div>
            <div className="flex items-center gap-0 overflow-x-auto">
              {dateLabels.map(([lbl, key], i) => {
                const val = dts[key] || '';
                if (!val) return null;
                return (
                  <div key={key} className="flex items-center flex-shrink-0">
                    {i > 0 && dateLabels.slice(0, i).some(([, k]) => dts[k]) && (
                      <span className="text-gray-300 text-xs px-1.5">{'\u279E'}</span>
                    )}
                    <div className="text-center">
                      <div className="text-[0.68em] text-gray-400">{lbl}</div>
                      <div className="text-xs font-semibold text-textTertiary">{val}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
        <div className="border-t border-gray-200 pt-2 mt-1">
          {checks.map((c, ci) => (
            <div key={ci} className="flex gap-2 mb-1.5 text-sm">
              <span className={`font-bold min-w-[18px] text-center ${CHECK_COLORS[c.status] || 'text-gray-400'}`}>
                {CHECK_ICONS[c.status] || <InfoCircleOutlined />}
              </span>
              <span>{c.detail || ''}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// ── Main MT700Panel component ──
const MT700Panel = memo(({
  mt700Compliance, mt700Expanded, onToggle,
  urr725Compliance, isbp821Compliance, isp98Compliance, feCompliance,
  vesselCompliance, amountDateCompliance,
  editingRsCheck, rsCheckEditForm, onStartEditRsCheck, onSaveRsCheck,
  onSetEditingRsCheck, onSetRsCheckEditForm,
}) => {
  if (!mt700Compliance) return null;

  const rsProps = { editingRsCheck, rsCheckEditForm, onStartEditRsCheck, onSaveRsCheck, onSetEditingRsCheck, onSetRsCheckEditForm };

  return (
    <div className="mx-3 mb-2 bg-secondary/5 border border-gray-200 rounded-lg overflow-hidden">
      <div className="px-3.5 py-2.5 bg-gradient-to-r from-primary to-tertiary text-white font-bold text-sm cursor-pointer flex justify-between items-center"
        onClick={onToggle}>
        <span>MT700 Field Compliance: {mt700Compliance.summary?.compliant || 0}/{mt700Compliance.summary?.total || 0}</span>
        <span className="font-normal text-xs">
          {mt700Compliance.summary?.non_compliant ? `! ${mt700Compliance.summary.non_compliant} issues` : 'All OK'}
          {' '}{mt700Expanded ? <CaretUpOutlined /> : <CaretDownOutlined />}
        </span>
      </div>
      {mt700Expanded && (
        <div className="p-2.5 max-h-[280px] overflow-y-auto text-xs">
          {/* Mandatory fields */}
          <div className="font-bold mb-1 text-textTertiary">Mandatory Fields</div>
          {(mt700Compliance.mandatory_fields || []).map((f, fi) => (
            <div key={fi} className={`flex justify-between py-1 px-2 rounded mb-0.5 items-center ${!f.compliant ? 'bg-red-50' : fi % 2 === 1 ? 'bg-secondary/5' : ''}`}>
              <span className="font-mono text-gray-400 min-w-[35px]">{f.tag}</span>
              <span className="flex-1 px-2 text-gray-700">{f.name}</span>
              <Tooltip title={f.value}><span className="max-w-[40%] text-right truncate text-gray-500">{(f.value || '').substring(0, 40)}</span></Tooltip>
              <span className={`ml-1 text-[0.7em] px-2 py-0.5 rounded font-bold border ${f.compliant ? 'bg-green-50 text-green-600 border-green-200' : 'bg-red-50 text-red-600 border-red-200'}`}>{f.compliant ? 'TRUE' : 'FALSE'}</span>
            </div>
          ))}
          {/* Optional fields */}
          <div className="font-bold mt-2 mb-1 text-textTertiary">Optional Fields</div>
          {(mt700Compliance.optional_fields || []).map((f, fi) => (
            <div key={fi} className={`flex justify-between py-1 px-2 rounded mb-0.5 items-center ${fi % 2 === 1 ? 'bg-secondary/5' : ''}`}>
              <span className="font-mono text-gray-400 min-w-[35px]">{f.tag}</span>
              <span className="flex-1 px-2 text-gray-700">{f.name}</span>
              <Tooltip title={f.value}><span className="max-w-[40%] text-right truncate text-gray-500">{(f.value || f.status || '').substring(0, 40)}</span></Tooltip>
              <span className={`ml-1 text-[0.7em] px-2 py-0.5 rounded font-bold border ${f.compliant ? 'bg-green-50 text-green-600 border-green-200' : 'bg-red-50 text-red-600 border-red-200'}`}>{f.compliant ? 'TRUE' : 'FALSE'}</span>
            </div>
          ))}
          {/* MT701 checks */}
          {mt700Compliance.mt701_checks?.length > 0 && (
            <>
              <div className="font-bold mt-2 mb-1 text-textTertiary">MT701 Checks</div>
              {mt700Compliance.mt701_checks.map((c, ci) => (
                <div key={ci} className={`flex justify-between py-1 px-2 rounded mb-0.5 items-center ${!c.compliant ? 'bg-red-50' : ''}`}>
                  <span className="flex-1 text-gray-700">{c.name || c.check || ''}</span>
                  <span className="max-w-[40%] text-right truncate text-gray-500">{(c.detail || '').substring(0, 60)}</span>
                  <span className={`ml-1 text-[0.7em] px-2 py-0.5 rounded font-bold border ${c.compliant ? 'bg-green-50 text-green-600 border-green-200' : 'bg-red-50 text-red-600 border-red-200'}`}>{c.compliant ? 'TRUE' : 'FALSE'}</span>
                </div>
              ))}
            </>
          )}
          {/* Ruleset sections */}
          <RulesetSection comp={urr725Compliance} title="URR 725 Reimbursement" rsKey="urr725" {...rsProps} />
          <RulesetSection comp={isbp821Compliance} title="ISBP 821 Document Examination" rsKey="isbp821" {...rsProps} />
          <RulesetSection comp={isp98Compliance} title="ISP98 Standby Practices" rsKey="isp98" {...rsProps} />
          <RulesetSection comp={feCompliance} title="FE Manual Foreign Exchange" rsKey="fe" {...rsProps} />
          <VesselComplianceSection vesselCompliance={vesselCompliance} />
          <AmountDateSection amountDateCompliance={amountDateCompliance} />
        </div>
      )}
    </div>
  );
});

MT700Panel.displayName = 'MT700Panel';

export default MT700Panel;
