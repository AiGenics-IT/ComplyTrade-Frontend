import { memo, useRef, useEffect } from 'react';
import { LoadingOutlined, CloseOutlined } from '@ant-design/icons';

const ProgressToast = memo(({ visible, logs, onClose }) => {
  const progressEndRef = useRef(null);

  useEffect(() => {
    progressEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  if (!visible) return null;

  return (
    <div className="fixed bottom-20 right-5 w-[380px] max-h-[300px] bg-white border border-gray-200 rounded-xl shadow-xl z-[5000] overflow-hidden">
      <div className="px-3.5 py-2.5 bg-secondary/10 border-b border-gray-200 flex justify-between items-center text-sm font-bold text-textTertiary">
        <span><LoadingOutlined spin className="mr-1.5" /> Verification Progress</span>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600 cursor-pointer bg-transparent border-none text-base">
          <CloseOutlined />
        </button>
      </div>
      <div className="p-2.5 max-h-[230px] overflow-y-auto text-xs font-mono text-gray-500">
        {logs.map((log, i) => (
          <div key={i} className={`px-1.5 py-0.5 rounded mb-0.5 ${i === logs.length - 1 ? 'text-primary bg-secondary/10 font-semibold' : ''}`}>
            {log}
          </div>
        ))}
        <div ref={progressEndRef} />
      </div>
    </div>
  );
});

ProgressToast.displayName = 'ProgressToast';

export default ProgressToast;
