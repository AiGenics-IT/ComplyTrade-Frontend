import { useState, useEffect, useRef } from 'react';
import { Input, Spin, Modal, Tooltip, ConfigProvider } from 'antd';
import {
  CloseOutlined,
  SearchOutlined,
  LoadingOutlined,
  ReloadOutlined,
  CompassOutlined,
  AimOutlined,
  EnvironmentOutlined,
  SwapOutlined,
  ClockCircleOutlined,
  GlobalOutlined,
  StopOutlined,
} from '@ant-design/icons';

const API_BASE = import.meta.env.VITE_APP_API_BASE;

const VesselTracking = ({ autoVesselName }) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [vessel, setVessel] = useState(null);
  const [error, setError] = useState(null);
  const [polling, setPolling] = useState(false);
  const pollRef = useRef(null);

  // Auto-populate from LC data
  useEffect(() => {
    if (autoVesselName && !vessel) {
      setQuery(autoVesselName);
    }
  }, [autoVesselName]);

  const searchVessel = async (name) => {
    const q = (name || query).trim();
    if (!q) return;
    setLoading(true);
    setError(null);
    setVessel(null);
    try {
      const res = await fetch(`${API_BASE}/api/vessel/search?name=${encodeURIComponent(q)}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setVessel(data);
      startPolling(q);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const startPolling = (name) => {
    stopPolling();
    setPolling(true);
    pollRef.current = setInterval(async () => {
      try {
        const res = await fetch(`${API_BASE}/api/vessel/search?name=${encodeURIComponent(name)}`);
        if (res.ok) {
          const data = await res.json();
          if (!data.error) setVessel(data);
        }
      } catch {
        // ignore polling errors
      }
    }, 60000);
  };

  const stopPolling = () => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
    setPolling(false);
  };

  useEffect(() => () => stopPolling(), []);

  const DETAIL_ROWS = [
    { key: 'flag', label: 'Flag', icon: <GlobalOutlined /> },
    { key: 'type', label: 'Type', icon: <SwapOutlined /> },
    { key: 'mmsi', label: 'MMSI', mono: true },
    { key: 'imo', label: 'IMO', mono: true },
    { key: 'status', label: 'Status' },
    { key: 'speed', label: 'Speed', suffix: ' kn' },
    { key: 'heading', label: 'Heading', suffix: '°', icon: <CompassOutlined /> },
    { key: 'destination', label: 'Destination', icon: <EnvironmentOutlined /> },
    { key: 'eta', label: 'ETA', icon: <ClockCircleOutlined /> },
  ];

  return (
    <>
      {/* Floating trigger button */}
      <Tooltip title="Vessel Tracking" placement="left">
        <button
          onClick={() => setOpen(true)}
          className={`fixed bottom-6 right-6 w-11 h-11 rounded-xl border-0 text-textPrimary text-base flex items-center justify-center cursor-pointer z-40 transition-all duration-300 ease-in-out hover:scale-105 ${
            vessel
              ? 'bg-primary hover:bg-tertiary shadow-[0_4px_14px_rgba(22,163,74,0.4)]'
              : 'bg-primary hover:bg-tertiary shadow-[0_4px_14px_rgba(0,149,145,0.35)]'
          } ${polling ? 'animate-pulse' : ''}`}
        >
          <AimOutlined />
        </button>
      </Tooltip>

      {/* Modal */}
      <ConfigProvider
        theme={{
          components: {
            Modal: {
              colorPrimary: 'rgb(var(--primary-color))',
              headerBg: 'transparent',
              titleFontSize: 16,
            },
          },
        }}
      >
        <Modal
          open={open}
          onCancel={() => setOpen(false)}
          footer={null}
          centered
          destroyOnClose
          width={480}
          title={null}
          closeIcon={null}
          styles={{
            body: { padding: 0 },
            content: { padding: 0, borderRadius: 16, overflow: 'hidden' },
          }}
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-primary to-tertiary px-5 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-white/20 flex items-center justify-center text-white text-base">
                <AimOutlined />
              </div>
              <div>
                <h3 className="m-0 text-sm font-bold text-white">Vessel Tracking</h3>
                <p className="m-0 text-[11px] text-white/60">Search & track vessels in real-time</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {polling && (
                <span className="flex items-center gap-1.5 text-[10px] text-white bg-white/15 px-2.5 py-1 rounded-full border border-white/20">
                  <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
                  Live
                </span>
              )}
              <button
                onClick={() => setOpen(false)}
                className="w-7 h-7 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white border-0 cursor-pointer transition-colors text-xs"
              >
                <CloseOutlined />
              </button>
            </div>
          </div>

          {/* Body */}
          <div className="p-5">
            {/* Search */}
            <div className="flex gap-2 mb-4">
              <ConfigProvider
                theme={{
                  components: {
                    Input: {
                      activeBorderColor: 'rgb(var(--primary-color))',
                      hoverBorderColor: 'rgb(var(--tertiary-color))',
                      activeShadow: '0 0 0 2px rgba(var(--primary-color), 0.15)',
                      colorPrimary: 'rgb(var(--primary-color))',
                    },
                  },
                }}
              >
                <Input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onPressEnter={() => searchVessel()}
                  placeholder="Vessel name (e.g. MV PACIFIC STAR)"
                  prefix={<SearchOutlined className="text-gray-300" />}
                  className="flex-1 rounded-lg"
                />
              </ConfigProvider>
              <button
                onClick={() => searchVessel()}
                disabled={loading || !query.trim()}
                className="flex items-center gap-1.5 px-4 py-0 bg-primary text-textPrimary border-0 rounded-lg cursor-pointer text-xs font-semibold hover:bg-tertiary transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed drop-shadow-md"
              >
                {loading ? <LoadingOutlined spin /> : <SearchOutlined />}
                Track
              </button>
            </div>

            {/* Error */}
            {error && (
              <div className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-xl p-3 mb-4 flex items-center gap-2">
                <CloseOutlined className="text-red-400 flex-shrink-0" />
                {error}
              </div>
            )}

            {/* Loading */}
            {loading && (
              <div className="text-center py-10">
                <Spin indicator={<LoadingOutlined className="text-primary text-2xl" spin />} />
                <div className="text-xs text-gray-400 mt-3">Searching vessel...</div>
              </div>
            )}

            {/* Empty state */}
            {!vessel && !loading && !error && (
              <div className="text-center py-10">
                <div className="w-14 h-14 bg-primary/10 rounded-2xl flex items-center justify-center mx-auto mb-3">
                  <AimOutlined className="text-2xl text-primary" />
                </div>
                <div className="text-sm font-semibold text-gray-400 mb-1">No vessel tracked</div>
                <div className="text-xs text-gray-300">Enter a vessel name and click Track to begin</div>
              </div>
            )}

            {/* Vessel data */}
            {vessel && !loading && (
              <div>
                {/* Vessel name header */}
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                      <AimOutlined className="text-primary text-sm" />
                    </div>
                    <div>
                      <div className="font-bold text-sm text-gray-800">{vessel.name || query}</div>
                      {vessel.callsign && (
                        <span className="text-[10px] text-gray-400 font-mono">{vessel.callsign}</span>
                      )}
                    </div>
                  </div>
                  <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${
                    polling
                      ? 'bg-green-50 text-green-600 border border-green-200'
                      : 'bg-primary/10 text-primary border border-primary/20'
                  }`}>
                    {polling ? 'TRACKING' : 'SEARCHED'}
                  </span>
                </div>

                {/* Vessel details */}
                <div className="bg-gray-50 rounded-xl border border-gray-100 p-3 mb-3">
                  <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                    {DETAIL_ROWS.map(({ key, label, icon, mono, suffix }) => {
                      if (vessel[key] == null) return null;
                      return (
                        <div key={key} className="flex items-center gap-2">
                          <span className="text-gray-300 text-xs flex-shrink-0">
                            {icon || <span className="w-3.5 inline-block" />}
                          </span>
                          <span className="text-[10px] text-gray-400 font-semibold uppercase min-w-[55px]">{label}</span>
                          <span className={`text-xs text-gray-700 ${mono ? 'font-mono' : ''}`}>
                            {vessel[key]}{suffix || ''}
                          </span>
                        </div>
                      );
                    })}
                    {vessel.lat != null && vessel.lon != null && (
                      <div className="col-span-2 flex items-center gap-2 pt-1 border-t border-gray-200 mt-1">
                        <span className="text-gray-300 text-xs flex-shrink-0"><EnvironmentOutlined /></span>
                        <span className="text-[10px] text-gray-400 font-semibold uppercase min-w-[55px]">Position</span>
                        <span className="text-xs text-gray-700 font-mono">{vessel.lat}, {vessel.lon}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Port calls */}
                {vessel.port_calls?.length > 0 && (
                  <div className="mb-3">
                    <h5 className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                      <EnvironmentOutlined className="text-primary" />
                      Port Call History
                    </h5>
                    <div className="rounded-xl border border-gray-100 overflow-hidden">
                      <div className="max-h-[160px] overflow-y-auto" style={{ scrollbarWidth: 'thin' }}>
                        {vessel.port_calls.map((p, i) => (
                          <div
                            key={i}
                            className={`flex items-center justify-between text-[11px] px-3 py-2 ${
                              i % 2 === 0 ? 'bg-white' : 'bg-gray-50'
                            } ${i !== vessel.port_calls.length - 1 ? 'border-b border-gray-100' : ''}`}
                          >
                            <span className="font-semibold text-primary min-w-[55px]">{p.event || p.type || ''}</span>
                            <span className="flex-1 text-gray-700 px-2">{p.port_name || p.port || ''}</span>
                            <span className="text-gray-400 text-[10px]">{p.date || p.time || ''}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Actions footer */}
                <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                  <span className="text-[10px] text-gray-400">
                    {vessel.last_updated ? `Updated: ${vessel.last_updated}` : 'Auto-refreshes every 60s'}
                  </span>
                  <div className="flex gap-2">
                    <button
                      onClick={() => searchVessel()}
                      className="flex items-center gap-1 text-[11px] text-primary bg-primary/10 px-3 py-1.5 rounded-lg border-0 cursor-pointer font-semibold hover:bg-primary/20 transition-colors"
                    >
                      <ReloadOutlined /> Refresh
                    </button>
                    {polling && (
                      <button
                        onClick={stopPolling}
                        className="flex items-center gap-1 text-[11px] text-red-500 bg-red-50 px-3 py-1.5 rounded-lg border border-red-200 cursor-pointer font-semibold hover:bg-red-100 transition-colors"
                      >
                        <StopOutlined /> Stop
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </Modal>
      </ConfigProvider>
    </>
  );
};

export default VesselTracking;
