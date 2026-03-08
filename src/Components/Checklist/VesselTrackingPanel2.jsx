import { memo } from 'react';
import { Tag } from 'antd';
import {
  AimOutlined, CloseOutlined, StopOutlined,
} from '@ant-design/icons';
import MyButton from '../Button/MyButton';
import MyInput from '../Input/MyInput';
import { fmtDate } from './checklistConstants';

const VesselTrackingPanel2 = memo(({
  vesselPanelOpen, onToggle, vtQuery, onSetVtQuery,
  vtLoading, vtData, vtJobId, vtError,
  onStartTrack, onStopTrack, hasEdits,
}) => (
  <>
    {/* Floating Button */}
    <button
      onClick={onToggle}
      title="Vessel Tracking"
      className={`fixed bottom-5 right-3 w-[50px] h-[50px] rounded-full text-white border-none cursor-pointer text-xl shadow-lg z-[3500] flex items-center justify-center transition-all hover:scale-110 ${
        vtData ? 'bg-gradient-to-r from-green-700 to-green-500' : 'bg-gradient-to-r from-tertiary to-primary'
      } ${vtJobId ? 'animate-pulse' : ''}`}
      style={hasEdits ? { bottom: '80px' } : {}}
    >
      <AimOutlined />
    </button>

    {/* Panel */}
    {vesselPanelOpen && (
      <div className="fixed top-16 right-5 w-[400px] bg-white border border-gray-200 rounded-xl shadow-xl z-[4000] overflow-hidden max-h-[80vh] text-sm">
        <div className="px-4 py-3 bg-gradient-to-r from-tertiary to-primary text-white flex justify-between items-center">
          <h4 className="m-0 text-base"><AimOutlined className="mr-1.5" /> Vessel Tracking</h4>
          <button onClick={onToggle} className="text-white/80 hover:text-white cursor-pointer bg-transparent border-none text-lg">
            <CloseOutlined />
          </button>
        </div>
        <div className="p-3.5 max-h-[60vh] overflow-y-auto">
          {/* Search */}
          <div className="flex gap-2 mb-3">
            <MyInput value={vtQuery} onChange={(e) => onSetVtQuery(e.target.value)}
              placeholder="Vessel name (e.g. MV PACIFIC STAR)"
              onPressEnter={onStartTrack}
              className="flex-1" />
            <MyButton onClick={onStartTrack} disabled={vtLoading || (vtData && !vtJobId)}
              className="!text-xs !px-4 !whitespace-nowrap">
              {vtLoading ? 'Searching...' : vtData && !vtJobId ? 'Auto-tracked' : 'Track'}
            </MyButton>
          </div>
          {vtError && <div className="text-red-600 font-semibold text-sm mb-2">Error: {vtError}</div>}
          {/* Vessel status display */}
          {vtData && (
            <div className="p-3 bg-secondary/5 border border-gray-200 rounded-lg">
              <div className="flex justify-between items-center mb-2">
                <div className="font-bold text-textTertiary text-base">{vtData.vessel?.name || 'Unknown'}</div>
                <Tag color={(vtData.status || '') === 'tracking' ? 'green' : (vtData.status || '') === 'error' ? 'red' : 'blue'}>
                  {(vtData.status || '').toUpperCase()}
                </Tag>
              </div>
              {(vtData.vessel?.mmsi || vtData.vessel?.imo) && (
                <div className="text-xs text-gray-400 mb-2">
                  {vtData.vessel?.mmsi && `MMSI: ${vtData.vessel.mmsi}`}
                  {vtData.vessel?.imo && ` \u00B7 IMO: ${vtData.vessel.imo}`}
                  {vtData.vessel?.vessel_type && ` \u00B7 ${vtData.vessel.vessel_type}`}
                  {vtData.vessel?.flag && ` \u00B7 ${vtData.vessel.flag}`}
                </div>
              )}
              {vtData.position?.lat != null && (
                <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
                  {[
                    ['Position', `${vtData.position.lat}, ${vtData.position.lng}`],
                    ['Speed', `${vtData.position.speed || '\u2014'} kn`],
                    ['Course', `${vtData.position.course || '\u2014'}\u00B0`],
                    ['Nav Status', vtData.position.nav_status || '\u2014'],
                    ['Destination', vtData.position.destination || '\u2014'],
                    ['ETA', vtData.position.eta ? fmtDate(vtData.position.eta) : '\u2014'],
                    ['Draught', `${vtData.position.draught || '\u2014'} m`],
                    ['Updated', vtData.position.last_updated ? fmtDate(vtData.position.last_updated) : '\u2014'],
                  ].map(([lbl, val]) => (
                    <div key={lbl}>
                      <div className="text-[0.75em] text-gray-400 uppercase font-semibold tracking-wide">{lbl}</div>
                      <div className="text-gray-700 mb-1">{val}</div>
                    </div>
                  ))}
                </div>
              )}
              {/* Port calls */}
              {(vtData.port_calls || []).length > 0 && (
                <div className="border-t border-gray-200 pt-2 mt-2">
                  <h5 className="m-0 mb-1.5 text-xs font-bold text-textTertiary">Recent Port Calls</h5>
                  {vtData.port_calls.slice(0, 8).map((c, ci) => (
                    <div key={ci} className={`flex justify-between py-1 px-2 text-xs rounded mb-0.5 ${ci % 2 === 1 ? 'bg-secondary/5' : ''}`}>
                      <span className="font-semibold text-primary min-w-[70px]">{c.event || ''}</span>
                      <span className="flex-1 text-gray-700">{c.port_name || ''}{c.unloco ? ` (${c.unloco})` : ''}</span>
                      <span className="text-gray-400 text-[0.9em]">{c.time_utc ? fmtDate(c.time_utc) : ''}</span>
                    </div>
                  ))}
                </div>
              )}
              {vtJobId && (
                <>
                  <div className="text-[0.72em] text-gray-400 mt-2 text-right">Next refresh in ~100s {'\u00B7'} Job: {(vtJobId || '').substring(0, 12)}</div>
                  <div className="text-center mt-2.5">
                    <button onClick={onStopTrack}
                      className="px-4 py-1.5 bg-red-600 text-white border-none rounded-md cursor-pointer font-semibold text-xs hover:bg-red-700 transition-colors">
                      <StopOutlined className="mr-1" /> Stop Tracking
                    </button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    )}
  </>
));

VesselTrackingPanel2.displayName = 'VesselTrackingPanel2';

export default VesselTrackingPanel2;
