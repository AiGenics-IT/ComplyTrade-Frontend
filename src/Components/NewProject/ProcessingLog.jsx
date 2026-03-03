import { useEffect, useRef } from 'react';
import { CodeOutlined, LoadingOutlined, WarningOutlined } from '@ant-design/icons';

const STAGE_STYLES = {
    upload:            { text: 'text-blue-400',    bg: 'bg-blue-500/15',    border: 'border-blue-500/20' },
    extraction:        { text: 'text-sky-400',     bg: 'bg-sky-500/15',     border: 'border-sky-500/20' },
    ocr:               { text: 'text-amber-400',   bg: 'bg-amber-500/15',   border: 'border-amber-500/20' },
    classification:    { text: 'text-violet-400',  bg: 'bg-violet-500/15',  border: 'border-violet-500/20' },
    stamps:            { text: 'text-rose-400',    bg: 'bg-rose-500/15',    border: 'border-rose-500/20' },
    extraction_fields: { text: 'text-emerald-400', bg: 'bg-emerald-500/15', border: 'border-emerald-500/20' },
    summary:           { text: 'text-cyan-400',    bg: 'bg-cyan-500/15',    border: 'border-cyan-500/20' },
};

const DEFAULT_STYLE = { text: 'text-gray-400', bg: 'bg-gray-500/15', border: 'border-gray-500/20' };

const formatTime = (timeStr) => {
    if (!timeStr) return '';
    try {
        const d = new Date(timeStr);
        return d.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
    } catch {
        return '';
    }
};

const ProcessingLog = ({ logs = [], isActive = false, error = null }) => {
    const scrollRef = useRef(null);

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [logs.length]);

    return (
        <div className="rounded-2xl overflow-hidden border border-gray-800 bg-[#0b1120] shadow-2xl">
            {/* ── Terminal header ── */}
            <div className="flex items-center gap-3 px-4 py-2.5 bg-gradient-to-r from-gray-900 to-gray-900/90 border-b border-gray-700/50">
                <div className="flex items-center gap-1.5">
                    <div className="w-3 h-3 rounded-full bg-red-500/70 border border-red-500/30" />
                    <div className="w-3 h-3 rounded-full bg-yellow-500/70 border border-yellow-500/30" />
                    <div className="w-3 h-3 rounded-full bg-green-500/70 border border-green-500/30" />
                </div>
                <div className="flex items-center gap-2 ml-1">
                    <CodeOutlined className="text-gray-500 text-xs" />
                    <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-widest">
                        Processing Log
                    </span>
                </div>
                <div className="ml-auto flex items-center gap-2">
                    {logs.length > 0 && (
                        <span className="text-[10px] text-gray-600 bg-gray-800/80 px-2 py-0.5 rounded-full">
                            {logs.length} entries
                        </span>
                    )}
                    {isActive && !error && (
                        <span className="flex items-center gap-1.5 text-[10px] text-green-400 bg-green-500/10 px-2 py-0.5 rounded-full border border-green-500/20">
                            <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
                            Live
                        </span>
                    )}
                    {error && (
                        <span className="flex items-center gap-1.5 text-[10px] text-red-400 bg-red-500/10 px-2 py-0.5 rounded-full border border-red-500/20">
                            <WarningOutlined />
                            Error
                        </span>
                    )}
                </div>
            </div>

            {/* ── Log content ── */}
            <div
                ref={scrollRef}
                className="min-h-[240px] max-h-[420px] overflow-y-auto font-mono"
                style={{ scrollbarWidth: 'thin', scrollbarColor: '#334155 #0f172a' }}
            >
                {/* Error banner */}
                {error && (
                    <div className="mx-3 mt-3 px-3 py-2 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-xs">
                        <WarningOutlined className="mr-1.5" />
                        Status check failed: {error}
                    </div>
                )}

                {logs.length === 0 && !error ? (
                    <div className="flex flex-col items-center justify-center h-[240px] gap-3">
                        <LoadingOutlined className="text-primary text-xl" spin />
                        <span className="text-gray-600 text-xs">Waiting for processing logs...</span>
                    </div>
                ) : logs.length === 0 && error ? (
                    <div className="flex flex-col items-center justify-center h-[200px] gap-3">
                        <WarningOutlined className="text-red-400 text-xl" />
                        <span className="text-gray-500 text-xs">Could not fetch logs from server</span>
                        <span className="text-gray-600 text-[10px]">Retrying automatically...</span>
                    </div>
                ) : (
                    <div className="p-1.5">
                        {logs.map((entry, i) => {
                            const s = STAGE_STYLES[entry.stage] || DEFAULT_STYLE;
                            const time = formatTime(entry.time);
                            const isLatest = i === logs.length - 1;
                            return (
                                <div
                                    key={i}
                                    className={`flex items-start gap-3 px-3 py-2 rounded-lg transition-colors ${
                                        isLatest ? 'bg-white/[0.04]' : 'hover:bg-white/[0.02]'
                                    }`}
                                >
                                    {/* Timestamp */}
                                    {time && (
                                        <span className="text-[11px] text-gray-600 flex-shrink-0 mt-[3px] tabular-nums">
                                            {time}
                                        </span>
                                    )}
                                    {/* Stage badge */}
                                    <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded border flex-shrink-0 mt-[2px] min-w-[70px] text-center ${s.bg} ${s.text} ${s.border}`}>
                                        {entry.stage?.replace('_', ' ') || 'info'}
                                    </span>
                                    {/* Message */}
                                    <span className={`text-[13px] leading-relaxed break-words flex-1 ${s.text}`}>
                                        {entry.message}
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
};

export default ProcessingLog;
