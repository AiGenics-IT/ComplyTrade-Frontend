import { memo } from 'react';
import { Checkbox } from 'antd';
import { KNOWN_RULESETS } from './checklistConstants';

const RulesetPanel = memo(({
  val40E, rspVisible, onToggleRsp,
  availableRulesets, detectedRulesets, selectedRulesets, onToggleRuleset,
}) => (
  <div className="px-6 py-2.5 bg-secondary/5 border-b border-gray-200">
    <div className="flex justify-between items-center mb-2">
      <div className="flex items-center gap-3">
        <span className="font-bold text-sm text-textTertiary">Applicable Rules</span>
        <span className="text-xs text-gray-500 bg-white px-3 py-1 rounded-md border border-gray-200">
          40E: <b className="text-primary">{val40E ? val40E.substring(0, 60) : 'Not specified'}</b>
        </span>
      </div>
      <button onClick={onToggleRsp} className="text-xs text-primary cursor-pointer font-semibold underline bg-transparent border-none">
        {rspVisible ? 'Hide' : 'Show rules'}
      </button>
    </div>
    {rspVisible && (
      <div className="flex flex-wrap gap-1.5 mb-2">
        {KNOWN_RULESETS.map((rs) => {
          const isUploaded = availableRulesets.map((t) => t.toUpperCase()).includes(rs.toUpperCase());
          const isDetected = detectedRulesets.includes(rs);
          const isSelected = selectedRulesets.includes(rs);
          return (
            <label key={rs} className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border cursor-pointer text-xs font-medium transition-all select-none ${
              !isUploaded ? 'opacity-45 cursor-not-allowed bg-gray-50 border-gray-200' :
              isSelected ? 'border-primary bg-secondary/20 text-primary font-bold' : 'border-gray-200 bg-white hover:border-primary hover:bg-secondary/5'
            }`}>
              <Checkbox checked={isSelected} disabled={!isUploaded} onChange={() => isUploaded && onToggleRuleset(rs)} size="small" />
              <span>{rs}</span>
              {isDetected && <span className="text-[0.68em] bg-green-50 text-green-600 px-1.5 py-px rounded font-bold">40E</span>}
              {!isUploaded && <span className="text-[0.68em] bg-gray-100 text-gray-400 px-1.5 py-px rounded">not uploaded</span>}
            </label>
          );
        })}
      </div>
    )}
  </div>
));

RulesetPanel.displayName = 'RulesetPanel';

export default RulesetPanel;
