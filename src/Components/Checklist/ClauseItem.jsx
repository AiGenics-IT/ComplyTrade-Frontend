import { memo } from 'react';
import { Tooltip, Checkbox } from 'antd';
import {
  ThunderboltOutlined, AimOutlined,
} from '@ant-design/icons';
import { STATUS_CONFIG, STATUS_LABELS } from './checklistConstants';

const renderStatusDot = (status) => {
  const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.pending;
  return <div className={`w-2.5 h-2.5 rounded-full flex-shrink-0 mt-1 ${cfg.dot}`} />;
};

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

const renderStatusTag = (status) => {
  const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.pending;
  return <span className={`text-[0.68em] px-2 py-0.5 rounded font-bold ${cfg.tag}`}>{STATUS_LABELS[status] || status}</span>;
};

const renderTruthTag = (status) => {
  const isTrue = status === 'compliant';
  return (
    <span className={`text-[0.68em] px-2 py-0.5 rounded font-extrabold border ${
      isTrue ? 'bg-green-50 text-green-600 border-green-200' : 'bg-red-50 text-red-600 border-red-200'
    }`}>
      {isTrue ? 'TRUE' : 'FALSE'}
    </span>
  );
};

const ClauseItem = memo(({ point, isSelected, index, onSelect, onToggleChecked }) => {
  const vs = point.v?.status || 'pending';
  return (
    <div
      onClick={() => onSelect(index)}
      className={`flex items-start gap-2.5 p-3 bg-white border rounded-lg mb-1.5 cursor-pointer transition-all ${
        isSelected ? 'border-l-4 border-l-primary bg-secondary/5 shadow-sm' : 'border-gray-200 hover:border-primary hover:bg-secondary/5'
      } ${point.amended ? 'border-r-4 border-r-amber-400' : ''}`}>
      {renderStatusDot(vs)}
      <div className="flex-1 min-w-0">
        <div className="flex items-center flex-wrap gap-1 mb-1">
          {renderFieldBadge(point)}
          {point.cn && <span className="text-xs text-gray-400">Cl.{point.cn}</span>}
          {point.amended && <span className="text-[0.7em] bg-amber-50 px-1.5 py-0.5 rounded font-bold text-amber-700"><ThunderboltOutlined /> Amended</span>}
          {point.v && renderStatusTag(vs)}
          {point.v && renderTruthTag(vs)}
        </div>
        <div className="text-sm text-gray-500 line-clamp-2 leading-snug">
          {point.text.substring(0, 80)}{point.text.length > 80 ? '...' : ''}
        </div>
      </div>
      <Checkbox checked={point.checked}
        onClick={(e) => { e.stopPropagation(); onToggleChecked(index); }}
        className="mt-0.5 flex-shrink-0" />
    </div>
  );
});

ClauseItem.displayName = 'ClauseItem';

export default ClauseItem;
