import { useState, useEffect } from 'react';
import { Modal } from 'antd';
import {
    CloudUploadOutlined,
    FileSearchOutlined,
    FileDoneOutlined,
    CheckCircleOutlined,
    ThunderboltOutlined,
    ScanOutlined,
    SafetyCertificateOutlined,
} from '@ant-design/icons';
import MyButton from '../Button/MyButton';

const STEPS = [
    { step: 1, title: 'Upload Documents', desc: 'Drop your original LC documents (MT700 format) and any amendments (MT707 format)', icon: <CloudUploadOutlined /> },
    { step: 2, title: 'Auto Identification', desc: 'The system automatically identifies document types and matches amendments to their originals', icon: <FileSearchOutlined /> },
    { step: 3, title: 'Smart Consolidation', desc: 'All amendments are merged and consolidated into the original LC document', icon: <FileDoneOutlined /> },
    { step: 4, title: 'Review Results', desc: 'View detailed results, download the final consolidated JSON files', icon: <CheckCircleOutlined /> },
];

const PIPELINE = [
    { icon: <CloudUploadOutlined />, label: 'Upload' },
    { icon: <FileSearchOutlined />, label: 'Extract' },
    { icon: <ScanOutlined />, label: 'OCR' },
    { icon: <FileDoneOutlined />, label: 'Classify' },
    { icon: <SafetyCertificateOutlined />, label: 'Stamps' },
    { icon: <ThunderboltOutlined />, label: 'Fields' },
    { icon: <CheckCircleOutlined />, label: 'Summary' },
];

const STEP_DELAY = 800;      // ms between each step filling
const LOOP_PAUSE = 2000;     // ms pause after all steps before restart

const HowItWorksModal = ({ open, onClose }) => {
    const [activeStep, setActiveStep] = useState(0);

    useEffect(() => {
        if (!open) { setActiveStep(0); return; }
        let cancelled = false;
        const run = () => {
            if (cancelled) return;
            setActiveStep(0);
            const timers = [1, 2, 3, 4].map((i) =>
                setTimeout(() => { if (!cancelled) setActiveStep(i); }, i * STEP_DELAY)
            );
            const restart = setTimeout(() => run(), 4 * STEP_DELAY + LOOP_PAUSE);
            return [...timers, restart];
        };
        const ids = run();
        return () => { cancelled = true; ids?.forEach(clearTimeout); };
    }, [open]);

    return (
        <Modal
            open={open}
            onCancel={onClose}
            footer={null}
            width={520}
            centered
            closable={false}
            styles={{ body: { padding: 0 }, content: { borderRadius: 16, overflow: 'hidden', padding: 0 } }}
        >
            {/* Gradient header */}
            <div className="bg-gradient-to-r from-primary to-tertiary px-6 py-2 rounded-md relative">
                <button
                    onClick={onClose}
                    className="absolute top-4 right-4 w-7 h-7 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center text-white text-xs border-0 cursor-pointer transition-colors"
                >
                    ✕
                </button>
                <h3 className="text-white text-lg font-bold m-0">How It Works</h3>
                <p className="text-white/70 text-sm m-0 mt-1">Simple 4-step process to analyze your LC documents</p>
            </div>

            <div className="py-2">
                {/* Animated Steps */}
                <div className="relative pl-1 mb-6">
                    {/* Vertical line */}
                    <div className="absolute left-[15px] top-4 bottom-4 w-[2px] bg-gray-100 rounded-full overflow-hidden">
                        <div
                            className="w-full bg-gradient-to-b from-primary to-tertiary rounded-full transition-all duration-700 ease-out"
                            style={{ height: `${(Math.min(activeStep, 4) / 4) * 100}%` }}
                        />
                    </div>

                    <div className="space-y-5">
                        {STEPS.map((item) => {
                            const isActive = activeStep >= item.step;
                            return (
                                <div
                                    key={item.step}
                                    className="flex items-start gap-4 relative transition-all duration-500"
                                    style={{
                                        opacity: isActive ? 1 : 0.3,
                                        transform: isActive ? 'translateX(0)' : 'translateX(-8px)',
                                    }}
                                >
                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 z-10 transition-all duration-500 ${
                                        isActive
                                            ? 'bg-primary shadow-md shadow-primary/25'
                                            : 'bg-gray-100 border border-gray-200'
                                    }`}>
                                        <span className={`text-xs transition-colors duration-500 ${
                                            isActive ? 'text-textPrimary' : 'text-gray-400'
                                        }`}>
                                            {isActive ? item.icon : item.step}
                                        </span>
                                    </div>
                                    <div className="pt-1">
                                        <div className={`text-sm font-semibold transition-colors duration-500 ${
                                            isActive ? 'text-gray-800' : 'text-gray-400'
                                        }`}>{item.title}</div>
                                        <div className="text-xs text-gray-400 leading-relaxed mt-0.5">{item.desc}</div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Pipeline mini preview */}
                <div className="bg-gray-50 rounded-xl p-4 mb-5">
                    <div className="text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-3">Processing Pipeline</div>
                    <div className="flex items-center justify-between">
                        {PIPELINE.map((stage, i) => (
                            <div key={i} className="flex items-center">
                                <div className="flex flex-col items-center gap-1">
                                    <div className="w-7 h-7 rounded-lg bg-white border border-gray-200 flex items-center justify-center text-primary text-[11px] shadow-sm">
                                        {stage.icon}
                                    </div>
                                    <span className="text-[9px] font-medium text-gray-400">{stage.label}</span>
                                </div>
                                {i < PIPELINE.length - 1 && (
                                    <div className="w-2 sm:w-3 h-[1px] border-t border-dashed border-gray-300 mx-0.5 mb-3" />
                                )}
                            </div>
                        ))}
                    </div>
                </div>

                {/* Tip */}
                <div className="bg-primary/5 rounded-xl border border-primary/10 p-3.5 mb-5">
                    <p className="m-0 text-xs text-gray-400 leading-relaxed">
                        <strong className="text-primary">Tip:</strong> You can upload multiple LC documents and their amendments at once. The system will automatically match and consolidate them.
                    </p>
                </div>

                {/* Action */}
                <div className="flex justify-end">
                    <MyButton onClick={onClose}>Got It</MyButton>
                </div>
            </div>
        </Modal>
    );
};

export default HowItWorksModal;
