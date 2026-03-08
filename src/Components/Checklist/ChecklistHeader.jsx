import { memo } from 'react';
import {
  DownloadOutlined, PlayCircleFilled, ReloadOutlined, LoadingOutlined,
} from '@ant-design/icons';
import MyButton from '../Button/MyButton';
import { VERDICT_STYLES } from './checklistConstants';

const ChecklistHeader = memo(({
  lcNumber, issueDate, amendCount, amendRejectedCount,
  pointsLength, docsLength, vsum, verifying,
  onRunVerification, onDownloadReport, val40E,
}) => (
  <>
    {/* Header Gradient Bar */}
    <div className="px-6 py-3.5 bg-gradient-to-r from-primary to-tertiary text-white flex flex-col md:flex-row justify-between items-start md:items-center gap-2">
      <h2 className="m-0 text-lg font-bold">LC Verification: {lcNumber || ''}</h2>
      <div className="text-sm opacity-90">
        Issue: {issueDate} {'\u00B7'} {amendRejectedCount > 0 ? `${amendCount} amendments (${amendRejectedCount} rejected)` : `${amendCount} amendments`} {'\u00B7'} {pointsLength} clauses {'\u00B7'} {docsLength} docs
      </div>
    </div>

    {/* Summary Bar */}
    <div className="px-6 py-2 bg-secondary/10 border-b border-gray-200 flex items-center gap-2.5 flex-wrap min-h-[44px]">
      {vsum ? (
        <>
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-green-50 text-green-600"><b>{vsum.compliant}</b> Compliant</span>
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-red-50 text-red-600"><b>{vsum.non_compliant}</b> Failed</span>
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-600"><b>{vsum.review_required || 0}</b> Review</span>
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-600"><b>{vsum.not_verified || 0}</b> Unverified</span>
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-secondary/20 text-textTertiary">{vsum.compliance_rate || '\u2014'}</span>
        </>
      ) : (
        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-secondary/20 text-textTertiary"><b>{pointsLength}</b> clauses</span>
      )}
      <div className="ml-auto flex items-center gap-2">
        {/* Verdict */}
        {vsum ? (
          <span className={`px-4 py-1 rounded-md font-extrabold text-xs tracking-wide ${VERDICT_STYLES[vsum.overall_verdict] || VERDICT_STYLES.PENDING}`}>
            {(vsum.overall_verdict || 'PENDING').replace(/_/g, ' ')}
          </span>
        ) : (
          <span className={`px-4 py-1 rounded-md font-extrabold text-xs tracking-wide ${VERDICT_STYLES.PENDING}`}>NOT VERIFIED</span>
        )}
        {/* Download Report */}
        {vsum && (
          <MyButton onClick={onDownloadReport} icon={<DownloadOutlined />} className="!bg-tertiary !text-xs !px-4 !py-1.5">
            Download Report
          </MyButton>
        )}
        {/* Run / Re-run Verification */}
        <MyButton
          onClick={onRunVerification}
          disabled={verifying}
          icon={verifying ? <LoadingOutlined spin /> : vsum ? <ReloadOutlined /> : <PlayCircleFilled />}
          className={`!text-xs !px-4 !py-1.5 ${vsum ? '!bg-gray-200 !text-textTertiary hover:!bg-gray-300' : ''} ${verifying ? 'animate-pulse' : ''}`}
        >
          {verifying ? 'Running...' : vsum ? 'Re-run' : 'Run Verification'}
        </MyButton>
      </div>
    </div>
  </>
));

ChecklistHeader.displayName = 'ChecklistHeader';

export default ChecklistHeader;
