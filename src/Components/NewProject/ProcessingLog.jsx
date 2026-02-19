import { useEffect, useRef } from 'react';
import { CodeOutlined } from '@ant-design/icons';

// Stage → color mapping using Tailwind classes
const STAGE_COLORS = {
    upload: 'text-gray-400',
    extraction: 'text-sky-400',
    ocr: 'text-amber-400',
    classification: 'text-violet-400',
    stamps: 'text-red-400',
    extraction_fields: 'text-emerald-400',
    summary: 'text-cyan-400',
};

const ProcessingLog = ({ logs = [] }) => {
    const logEndRef = useRef(null);

    useEffect(() => {
        logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [logs.length]);

    if (logs.length === 0) return null;

    return (
        <div className="mt-4 rounded-xl overflow-hidden border border-gray-800">
            {/* Header */}
            <div className="flex items-center gap-2 px-4 py-2.5 bg-gray-900 border-b border-gray-800">
                <CodeOutlined className="text-primary text-xs" />
                <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
                    Live Processing Log
                </span>
                <span className="ml-auto text-[10px] text-gray-500 bg-gray-800 px-2 py-0.5 rounded-full">
                    {logs.length} entries
                </span>
            </div>

            {/* Log Lines */}
            <div
                className="bg-[#0f172a] px-4 py-3 max-h-[280px] overflow-y-auto font-mono text-[13px] leading-relaxed"
                style={{ scrollbarWidth: 'thin', scrollbarColor: 'rgb(var(--primary-color)) #1e293b' }}
            >
                {logs.map((entry, i) => {
                    const colorClass = STAGE_COLORS[entry.stage] || 'text-gray-300';
                    const isLast = i === logs.length - 1;
                    return (
                        <div
                            key={i}
                            className={`py-1.5 ${colorClass} break-words${isLast ? '' : ' border-b border-white/5'}`}
                        >
                            {entry.message}
                        </div>
                    );
                })}
                <div ref={logEndRef} />
            </div>
        </div>
    );
};

export default ProcessingLog;
