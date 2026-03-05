import { useState, useEffect, useRef } from 'react';
import { Upload, Progress, message, Tooltip, Modal } from 'antd';
import {
    DeleteOutlined,
    CloudUploadOutlined,
    FileTextOutlined,
    RocketOutlined,
    CheckCircleOutlined,
    ClockCircleOutlined,
    LoadingOutlined,
    CloseCircleOutlined,
    QuestionCircleOutlined,
    WarningOutlined,
    ExclamationCircleOutlined,
    FileDoneOutlined,
    FileSearchOutlined,
    SafetyCertificateOutlined,
    ThunderboltOutlined,
    ScanOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import MyButton from '../Components/Button/MyButton';
import HowItWorksModal from '../Components/NewProject/HowItWorksModal';
import ProcessingLog from '../Components/NewProject/ProcessingLog';

const { Dragger } = Upload;
const API_BASE = import.meta.env.VITE_APP_API_BASE;

const STAGE_PROGRESS = {
    upload: 5,
    extraction: 15,
    ocr: 35,
    classification: 55,
    stamps: 80,
    extraction_fields: 90,
    summary: 95,
};

const STAGES = [
    { key: 'upload', label: 'Upload', icon: <CloudUploadOutlined /> },
    { key: 'extraction', label: 'Extract', icon: <FileSearchOutlined /> },
    { key: 'ocr', label: 'OCR', icon: <ScanOutlined /> },
    { key: 'classification', label: 'Classify', icon: <FileDoneOutlined /> },
    { key: 'stamps', label: 'Stamps', icon: <SafetyCertificateOutlined /> },
    { key: 'extraction_fields', label: 'Fields', icon: <ThunderboltOutlined /> },
    { key: 'summary', label: 'Summary', icon: <CheckCircleOutlined /> },
];

const CreateNewProject = () => {
    const navigate = useNavigate();
    const [fileList, setFileList] = useState([]);
    const [processing, setProcessing] = useState(false);
    const [jobId, setJobId] = useState(null);
    const [status, setStatus] = useState(null);
    const [progress, setProgress] = useState(0);
    const [progressLabel, setProgressLabel] = useState('');
    const [showHowItWorks, setShowHowItWorks] = useState(false);
    const [logs, setLogs] = useState([]);
    const [jobFiles, setJobFiles] = useState([]);
    const [warnings, setWarnings] = useState([]);
    const [pollError, setPollError] = useState(null);
    const lastLogCountRef = useRef(0);
    const elapsedRef = useRef(0);
    const [elapsedSeconds, setElapsedSeconds] = useState(0);
    const [timerRunning, setTimerRunning] = useState(false);
    const [finalElapsed, setFinalElapsed] = useState(null);
    const [activeStep, setActiveStep] = useState(0);
    const [lcOptions, setLcOptions] = useState(null);
    const [lcModalVisible, setLcModalVisible] = useState(false);
    const [pollTrigger, setPollTrigger] = useState(0);
    const LOOP_ANIMATION = true;
    const STEP_DELAY = 1500;      // ms between each step filling
    const LOOP_PAUSE = 3000;     // ms pause after all steps before restart

    // Animate How It Works steps — continuous loop
    useEffect(() => {
        if (processing) { setActiveStep(0); return; }
        let cancelled = false;
        const run = () => {
            if (cancelled) return;
            setActiveStep(0);
            const timers = [1, 2, 3, 4].map((i) =>
                setTimeout(() => { if (!cancelled) setActiveStep(i); }, i * STEP_DELAY)
            );
            const restart = LOOP_ANIMATION
                ? setTimeout(() => run(), 4 * STEP_DELAY + LOOP_PAUSE)
                : null;
            return [...timers, restart].filter(Boolean);
        };
        const ids = run();
        return () => { cancelled = true; ids?.forEach(clearTimeout); };
    }, [processing]);

    useEffect(() => {
        if (!timerRunning) return;
        const interval = setInterval(() => setElapsedSeconds((p) => {
            elapsedRef.current = p + 1;
            return p + 1;
        }), 1000);
        return () => clearInterval(interval);
    }, [timerRunning]);

    const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

    useEffect(() => {
        if (!jobId || !processing) return;
        let cancelled = false;
        let timerId = null;

        const poll = async () => {
            if (cancelled) return;
            try {
                const url = `${API_BASE}/api/status/${jobId}`;
                const res = await fetch(url);
                if (!res.ok) throw new Error(`HTTP ${res.status} from ${url}`);
                const data = await res.json();
                if (cancelled) return;

                setPollError(null);
                setStatus(data);
                if (data.filenames?.length) setJobFiles(data.filenames);
                if (data.warnings?.length) setWarnings(data.warnings);

                if (data.status === 'processing') {
                    const stage = data.current_stage || 'upload';
                    setProgress(STAGE_PROGRESS[stage] || 10);
                    setProgressLabel(stage);
                    // Direct-set the full progress_log array (no incremental ref tracking)
                    if (data.progress_log?.length) {
                        setLogs(data.progress_log);
                    }
                }
                if (data.status === 'completed') {
                    setProgress(100);
                    setProgressLabel('summary');
                    setTimerRunning(false);
                    const finalTime = elapsedRef.current;
                    setFinalElapsed(finalTime);
                    // Persist processing time so ProjectDetailsPage can display it
                    try {
                        const stored = JSON.parse(localStorage.getItem('create_timer') || '{}');
                        stored[jobId] = finalTime;
                        localStorage.setItem('create_timer', JSON.stringify(stored));
                    } catch { /* ignore quota/parse errors */ }
                    // Pass any collected warnings so ProjectDetailsPage can show them
                    navigate(`/projects/${jobId}`, {
                        state: { warnings: data.warnings?.length ? data.warnings : undefined },
                    });
                    return; // stop polling
                } else if (data.status === 'failed') {
                    setTimerRunning(false);
                    setFinalElapsed(elapsedSeconds);
                    setProcessing(false);
                    message.error(data.message || 'Processing failed');
                    return; // stop polling
                } else if (data.status === 'lc_selection_required' && data.lc_options?.length) {
                    setTimerRunning(false);
                    setLcOptions(data.lc_options);
                    setLcModalVisible(true);
                    return; // pause polling — selectLc will restart it
                }
            } catch (err) {
                console.error('Status check failed:', err);
                if (!cancelled) setPollError(err.message);
            }
            // Schedule next poll
            if (!cancelled) { timerId = setTimeout(poll, 2000); }
        };

        // Immediate first poll
        poll();

        return () => {
            cancelled = true;
            if (timerId) clearTimeout(timerId);
        };
    }, [jobId, processing, pollTrigger]);

    const uploadProps = {
        name: 'files',
        multiple: true,
        fileList,
        beforeUpload: (file) => { setFileList((p) => [...p, file]); return false; },
        onRemove: (file) => setFileList((p) => p.filter((f) => f.uid !== file.uid)),
        showUploadList: false,
    };

    const handleProcess = async () => {
        if (!fileList.length) { message.warning('Please select files to process'); return; }
        const formData = new FormData();
        fileList.forEach((f) => formData.append('files', f));

        setProcessing(true);
        setProgress(0);
        setProgressLabel('');
        setLogs([]);
        setWarnings([]);
        setPollError(null);
        lastLogCountRef.current = 0;
        setElapsedSeconds(0);
        setTimerRunning(true);
        setFinalElapsed(null);

        try {
            const res = await fetch(`${API_BASE}/api/upload`, { method: 'POST', body: formData });
            if (!res.ok) throw new Error('Upload failed');
            const data = await res.json();
            setJobId(data.job_id);
            setJobFiles(data.files || []);
            setProgress(5);
            setProgressLabel('upload');
            message.success('Files uploaded successfully!');
        } catch (err) {
            message.error('Upload failed: ' + err.message);
            setProcessing(false);
            setTimerRunning(false);
            setFinalElapsed(elapsedSeconds);
        }
    };

    const handleClearAll = () => {
        setFileList([]);
        setProcessing(false);
        setJobId(null);
        setStatus(null);
        setProgress(0);
        setProgressLabel('');
        setLogs([]);
        setJobFiles([]);
        setWarnings([]);
        setPollError(null);
        lastLogCountRef.current = 0;
        setElapsedSeconds(0);
        setTimerRunning(false);
        setFinalElapsed(null);
    };

    const selectLc = async (dcNumber) => {
        setLcModalVisible(false);
        setLcOptions(null);
        setTimerRunning(true);
        try {
            const res = await fetch(`${API_BASE}/api/select-lc/${jobId}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ lc_number: dcNumber }),
            });
            if (!res.ok) {
                const err = await res.json().catch(() => ({}));
                message.error('LC selection failed: ' + (err.error || 'Unknown error'));
                setProcessing(false);
                setTimerRunning(false);
                return;
            }
            // Restart the polling effect by bumping the trigger
            setPollTrigger((t) => t + 1);
        } catch (err) {
            message.error('LC selection failed: ' + err.message);
            setProcessing(false);
            setTimerRunning(false);
        }
    };

    const fmtSize = (b) => b < 1024 ? b + ' B' : b < 1048576 ? (b / 1024).toFixed(1) + ' KB' : (b / 1048576).toFixed(2) + ' MB';

    const elapsed = finalElapsed ?? elapsedSeconds;
    const isDone = finalElapsed !== null && !timerRunning;
    const isProcessing = processing || status;
    const currentStageKey = progressLabel.replace(/ /g, '_');

    return (
        <div className="min-h-screen relative">
            {/* ─── Floating Toast ─── */}
            {(timerRunning || finalElapsed !== null) && (
                <div className="fixed top-2 right-4 z-50 w-[340px] rounded-2xl bg-white shadow-xl border border-gray-100 overflow-hidden">
                    <div className="h-1 bg-gradient-to-r from-primary to-tertiary" />
                    <div className="flex items-center gap-3 px-4 py-3">
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${isDone ? 'bg-primary' : 'bg-primary/10'}`}>
                            {isDone ? <CheckCircleOutlined className="!text-textPrimary text-sm" /> : <LoadingOutlined className="text-primary text-sm" />}
                        </div>
                        <div className="flex-1 min-w-0">
                            <div className="text-sm font-semibold text-gray-800">{isDone ? 'Complete!' : 'Processing...'}</div>
                            <div className="text-[11px] text-gray-400">{isDone ? 'Redirecting to results' : 'Keep this page open'}</div>
                        </div>
                        <div className="flex items-center gap-1 px-2 py-1 rounded-lg bg-primary/10 flex-shrink-0">
                            <ClockCircleOutlined className="text-primary text-[10px]" />
                            <span className="font-mono text-xs font-bold text-primary">{fmt(elapsed)}</span>
                        </div>
                    </div>
                </div>
            )}

            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
                {/* ─── Header ─── */}
                <div className="flex justify-between items-start mb-6 sm:mb-8 gap-3">
                    <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                        <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-primary flex items-center justify-center shadow-lg shadow-primary/20 flex-shrink-0">
                            <FileDoneOutlined className="text-lg sm:text-xl !text-textPrimary" />
                        </div>
                        <div className="min-w-0">
                            <h1 className="text-xl sm:text-2xl font-bold text-gray-800 m-0">New Project</h1>
                            <p className="text-xs sm:text-sm text-gray-400 m-0 mt-0.5 truncate">Upload LC documents for automated processing</p>
                        </div>
                    </div>
                    <button
                        onClick={() => setShowHowItWorks(true)}
                        className="flex lg:hidden items-center gap-1.5 px-4 py-2 rounded-xl border border-gray-200 bg-white text-gray-500 text-xs font-medium hover:border-primary/40 hover:text-primary transition-colors cursor-pointer"
                    >
                        <QuestionCircleOutlined /> How It Works
                    </button>
                </div>

                {!isProcessing ? (
                    /* ═══════════════════════════════════════════════════════
                       UPLOAD STATE
                       ═══════════════════════════════════════════════════════ */
                    <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-6">
                        {/* ── Left: Upload ── */}
                        <div>
                            {/* Upload card */}
                            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
                                <div className="h-1 bg-gradient-to-r from-primary via-tertiary to-primary" />

                                <div className="p-4 sm:p-6">
                                    <Dragger
                                        {...uploadProps}
                                        className="!bg-transparent !rounded-2xl !border-2 !border-dashed !border-primary/20 hover:!border-primary/50 transition-all"
                                        disabled={processing}
                                    >
                                        <div className="py-6 sm:py-8">
                                            <div className="mx-auto mb-5 relative w-fit">
                                                <div className="w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-2xl bg-gradient-to-br from-primary/15 to-tertiary/10 flex items-center justify-center">
                                                    <CloudUploadOutlined className="!text-primary text-3xl sm:text-4xl" />
                                                </div>
                                                <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-tertiary flex items-center justify-center shadow-md">
                                                    <span className="text-white text-[10px] font-bold">+</span>
                                                </div>
                                            </div>
                                            <p className="text-base sm:text-lg font-bold text-gray-800 m-0 mb-1">
                                                Drop your LC documents here
                                            </p>
                                            <p className="text-sm text-gray-400 m-0 mb-5">
                                                or <span className="text-primary font-semibold cursor-pointer hover:underline">click to browse</span> your files
                                            </p>
                                            <div className="flex items-center justify-center gap-2 flex-wrap">
                                                {['PDF', 'JPG', 'PNG', 'TXT'].map((ext) => (
                                                    <span key={ext} className="px-3 py-1.5 rounded-lg bg-gray-50 border border-gray-100 text-[11px] font-bold text-gray-400 uppercase tracking-wider">
                                                        .{ext}
                                                    </span>
                                                ))}
                                            </div>
                                        </div>
                                    </Dragger>
                                </div>

                                {/* File list */}
                                {fileList.length > 0 && (
                                    <div className="border-t border-gray-100">
                                        <div className="flex items-center justify-between px-4 sm:px-6 py-3">
                                            <div className="flex items-center gap-2">
                                                <div className="w-5 h-5 rounded-md bg-primary/10 flex items-center justify-center">
                                                    <span className="text-[10px] font-bold text-primary">{fileList.length}</span>
                                                </div>
                                                <span className="text-xs font-semibold text-gray-600">
                                                    file{fileList.length > 1 ? 's' : ''} selected
                                                </span>
                                            </div>
                                            <button
                                                onClick={handleClearAll}
                                                className="text-[11px] text-red-400 hover:text-red-500 font-semibold bg-transparent border-0 cursor-pointer flex items-center gap-1 transition-colors"
                                            >
                                                <DeleteOutlined /> Clear all
                                            </button>
                                        </div>
                                        <div className="px-3 sm:px-4 pb-4 max-h-56 overflow-y-auto space-y-1.5" style={{ scrollbarWidth: 'thin' }}>
                                            {fileList.map((file) => (
                                                <div
                                                    key={file.uid}
                                                    className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-gray-50/80 border border-gray-100 group hover:border-primary/20 hover:bg-primary/[0.02] transition-all"
                                                >
                                                    <div className="w-9 h-9 rounded-xl bg-white border border-gray-100 flex items-center justify-center flex-shrink-0 shadow-sm">
                                                        <FileTextOutlined className="text-primary text-sm" />
                                                    </div>
                                                    <div className="flex-1 min-w-0">
                                                        <div className="text-sm font-medium text-gray-700 truncate">{file.name}</div>
                                                        <div className="text-[11px] text-gray-400">{fmtSize(file.size)}</div>
                                                    </div>
                                                    <Tooltip title="Remove">
                                                        <button
                                                            onClick={() => uploadProps.onRemove(file)}
                                                            className="w-7 h-7 flex items-center justify-center rounded-lg text-gray-300 hover:bg-red-50 hover:text-red-400 transition-all border-0 bg-transparent cursor-pointer opacity-0 group-hover:opacity-100"
                                                        >
                                                            <DeleteOutlined className="text-xs" />
                                                        </button>
                                                    </Tooltip>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* Process button */}
                                <div className="px-4 sm:px-6 pb-6 pt-2">
                                    <MyButton
                                        onClick={handleProcess}
                                        disabled={fileList.length === 0}
                                        className="w-full !py-3.5 !text-sm !rounded-xl !font-semibold"
                                    >
                                        <RocketOutlined /> Start Processing
                                    </MyButton>
                                </div>
                            </div>

                            {/* Accepted document types */}
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4">
                                {[
                                    { icon: <FileTextOutlined />, title: 'LC Documents', desc: 'MT700 format' },
                                    { icon: <FileDoneOutlined />, title: 'Amendments', desc: 'MT707 format' },
                                    { icon: <SafetyCertificateOutlined />, title: 'Supporting Docs', desc: 'Shipping & trade' },
                                ].map((item, i) => (
                                    <div key={i} className="flex items-center gap-3 p-3.5 bg-white rounded-xl border border-gray-100 hover:border-primary/20 hover:shadow-sm transition-all">
                                        <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0 text-primary text-sm">
                                            {item.icon}
                                        </div>
                                        <div>
                                            <div className="text-xs font-semibold text-gray-700">{item.title}</div>
                                            <div className="text-[11px] text-gray-400">{item.desc}</div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* ── Right: How It Works + Pipeline (lg+ only) ── */}
                        <div className="hidden lg:flex lg:flex-col gap-5">
                            {/* How It Works — animated timeline */}
                            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
                                <div className="h-1 bg-gradient-to-r from-tertiary via-primary to-tertiary" />
                                <div className="px-5 py-5">
                                    <div className="flex items-center gap-2.5 mb-5">
                                        <div className="w-8 h-8 rounded-xl bg-primary/10 flex items-center justify-center">
                                            <QuestionCircleOutlined className="text-primary text-sm" />
                                        </div>
                                        <span className="text-sm font-bold text-gray-800">How It Works</span>
                                    </div>

                                    {/* Timeline */}
                                    <div className="relative pl-1">
                                        {/* Vertical connecting line */}
                                        <div className="absolute left-[13px] top-3 bottom-3 w-[2px] bg-gray-100 rounded-full overflow-hidden">
                                            <div
                                                className="w-full bg-gradient-to-b from-primary to-tertiary rounded-full transition-all duration-700 ease-out"
                                                style={{ height: `${(Math.min(activeStep, 4) / 4) * 100}%` }}
                                            />
                                        </div>

                                        <div className="space-y-4">
                                            {[
                                                { step: 1, title: 'Upload Documents', desc: 'Drop LC originals (MT700) & amendments (MT707)', icon: <CloudUploadOutlined /> },
                                                { step: 2, title: 'Auto Identification', desc: 'System identifies types & matches amendments', icon: <FileSearchOutlined /> },
                                                { step: 3, title: 'Smart Consolidation', desc: 'Amendments merged into original LC', icon: <FileDoneOutlined /> },
                                                { step: 4, title: 'Review Results', desc: 'View results & download consolidated JSON', icon: <CheckCircleOutlined /> },
                                            ].map((item) => {
                                                const isActive = activeStep >= item.step;
                                                return (
                                                    <div
                                                        key={item.step}
                                                        className="flex items-start gap-3 relative transition-all duration-500"
                                                        style={{
                                                            opacity: isActive ? 1 : 0.3,
                                                            transform: isActive ? 'translateX(0)' : 'translateX(-6px)',
                                                        }}
                                                    >
                                                        <div className={`w-[26px] h-[26px] rounded-full flex items-center justify-center flex-shrink-0 z-10 transition-all duration-500 ${
                                                            isActive
                                                                ? 'bg-primary shadow-md shadow-primary/25'
                                                                : 'bg-gray-100 border border-gray-200'
                                                        }`}>
                                                            <span className={`text-[11px] transition-colors duration-500 ${
                                                                isActive ? 'text-textPrimary' : 'text-gray-400'
                                                            }`}>
                                                                {isActive ? item.icon : item.step}
                                                            </span>
                                                        </div>
                                                        <div className="pt-0.5 min-w-0">
                                                            <div className={`text-[13px] font-semibold transition-colors duration-500 ${
                                                                isActive ? 'text-gray-800' : 'text-gray-400'
                                                            }`}>{item.title}</div>
                                                            <div className="text-[11px] text-gray-400 leading-relaxed mt-0.5">{item.desc}</div>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* 7 Stage Pipeline */}
                            <div className="rounded-2xl bg-primary p-5 relative overflow-hidden">
                                {/* Decorative circles */}
                                <div className="absolute -top-6 -right-6 w-20 h-20 rounded-full bg-white/[0.07]" />
                                <div className="absolute -bottom-4 -left-4 w-16 h-16 rounded-full bg-white/[0.05]" />

                                <div className="relative">
                                    <div className="flex items-center justify-between mb-4">
                                        <h4 className="text-sm font-bold text-textPrimary m-0">Processing Pipeline</h4>
                                        <span className="text-[10px] font-bold text-textPrimary/80 bg-white/15 px-2 py-0.5 rounded-full">7 stages</span>
                                    </div>

                                    {/* Stages grid: 4 + 3 */}
                                    <div className="grid grid-cols-4 gap-x-2 gap-y-3">
                                        {STAGES.map((stage, i) => (
                                            <div key={stage.key} className={`flex flex-col items-center gap-1.5 ${i >= 4 ? 'first:col-start-1' : ''}`}>
                                                <div className="w-9 h-9 rounded-xl bg-white/15 backdrop-blur-sm flex items-center justify-center text-textPrimary text-sm">
                                                    {stage.icon}
                                                </div>
                                                <span className="text-[9px] font-semibold text-textPrimary/80 text-center leading-tight">{stage.label}</span>
                                            </div>
                                        ))}
                                    </div>

                                    <div className="mt-4 pt-3 border-t border-white/15">
                                        <p className="m-0 text-[11px] text-textPrimary/90 leading-relaxed">
                                            Upload multiple LCs and amendments — auto matched and consolidated.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                ) : (
                    /* ═══════════════════════════════════════════════════════
                       PROCESSING STATE — full width with pipeline view
                       ═══════════════════════════════════════════════════════ */
                    <div className="space-y-5">
                        {/* Pipeline stages */}
                        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
                            <div className="flex items-center justify-between mb-5">
                                <div className="flex items-center gap-3">
                                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                                        status?.status === 'failed' ? 'bg-red-50' : 'bg-primary/10'
                                    }`}>
                                        {status?.status === 'failed'
                                            ? <CloseCircleOutlined className="text-red-500" />
                                            : <LoadingOutlined className="text-primary" />
                                        }
                                    </div>
                                    <div>
                                        <h3 className="text-sm font-bold text-gray-800 m-0">
                                            {status?.status === 'failed' ? 'Processing Failed' : 'Processing Pipeline'}
                                        </h3>
                                        <p className="text-[11px] text-gray-400 m-0">
                                            {status?.message || 'Uploading files...'}
                                        </p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3">
                                    {status && (
                                        <span className={`text-[11px] font-bold uppercase px-3 py-1.5 rounded-full ${
                                            status.status === 'completed' ? 'bg-green-50 text-green-600' :
                                            status.status === 'failed' ? 'bg-red-50 text-red-600' :
                                            'bg-primary/10 text-primary'
                                        }`}>
                                            {status.status}
                                        </span>
                                    )}
                                    {/* <div className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-50 rounded-full">
                                        <ClockCircleOutlined className="text-gray-400 text-[10px]" />
                                        <span className="font-mono text-xs font-bold text-gray-600">{fmt(elapsed)}</span>
                                    </div> */}
                                </div>
                            </div>

                            {/* Stage pipeline visual */}
                            <div className="flex items-center gap-1 mb-5">
                                {STAGES.map((stage, i) => {
                                    const stageIdx = STAGES.findIndex((s) => s.key === currentStageKey);
                                    const thisIdx = i;
                                    const isCompleted = stageIdx > thisIdx || progress === 100;
                                    const isCurrent = stageIdx === thisIdx && progress < 100;
                                    return (
                                        <Tooltip key={stage.key} title={stage.label}>
                                            <div className="flex-1 flex flex-col items-center gap-1.5">
                                                <div className={`w-full h-2 rounded-full transition-all duration-500 ${
                                                    isCompleted ? 'bg-primary' :
                                                    isCurrent ? 'bg-primary/40 animate-pulse' :
                                                    'bg-gray-100'
                                                }`} />
                                                <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs transition-all duration-500 ${
                                                    isCompleted ? 'bg-primary text-textPrimary' :
                                                    isCurrent ? 'bg-primary/15 text-primary ring-2 ring-primary/30' :
                                                    'bg-gray-50 text-gray-300'
                                                }`}>
                                                    {isCompleted ? <CheckCircleOutlined /> : stage.icon}
                                                </div>
                                                <span className={`text-[10px] font-semibold transition-colors ${
                                                    isCompleted ? 'text-primary' :
                                                    isCurrent ? 'text-primary' :
                                                    'text-gray-300'
                                                }`}>
                                                    {stage.label}
                                                </span>
                                            </div>
                                        </Tooltip>
                                    );
                                })}
                            </div>

                            {/* Progress bar */}
                            <Progress
                                percent={Math.round(progress)}
                                status={status?.status === 'completed' ? 'success' : status?.status === 'failed' ? 'exception' : 'active'}
                                strokeColor={{
                                    '0%': 'rgb(var(--primary-color))',
                                    '100%': 'rgb(var(--tertiary-color))',
                                }}
                                size="small"
                            />
                        </div>

                        {/* Two-column: Log + Sidebar */}
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                            {/* Processing Log - main area */}
                            <div className="lg:col-span-2">
                                <ProcessingLog logs={logs} isActive={timerRunning} error={pollError} />
                            </div>

                            {/* Sidebar */}
                            <div className="space-y-4">
                                {/* Job files */}
                                {jobFiles.length > 0 && (
                                    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
                                        <div className="flex items-center gap-2 px-4 py-3 border-b border-gray-100">
                                            <FileTextOutlined className="text-primary text-xs" />
                                            <span className="text-xs font-bold text-gray-600 uppercase tracking-wide">Files in Job</span>
                                            <span className="ml-auto text-[10px] text-gray-400 bg-gray-50 px-2 py-0.5 rounded-full">{jobFiles.length}</span>
                                        </div>
                                        <div className="p-3 space-y-1 max-h-40 overflow-y-auto" style={{ scrollbarWidth: 'thin' }}>
                                            {jobFiles.map((name, i) => (
                                                <div key={i} className="flex items-center gap-2 px-2.5 py-1.5 bg-primary/[0.03] rounded-lg">
                                                    <FileTextOutlined className="text-primary/50 text-[10px]" />
                                                    <span className="text-xs text-gray-600 truncate">{name}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* Warnings */}
                                {warnings.length > 0 && (
                                    <div className="bg-white rounded-2xl border border-orange-200 overflow-hidden">
                                        <div className="flex items-center gap-2 px-4 py-2.5 bg-orange-50 border-b border-orange-100">
                                            <WarningOutlined className="text-orange-500 text-xs" />
                                            <span className="text-xs font-bold text-orange-700 uppercase tracking-wide">Warnings</span>
                                            <span className="ml-auto text-[10px] text-orange-400 bg-orange-100 px-2 py-0.5 rounded-full">{warnings.length}</span>
                                        </div>
                                        <div className="p-3 space-y-1.5 max-h-44 overflow-y-auto" style={{ scrollbarWidth: 'thin' }}>
                                            {warnings.map((w, i) => {
                                                const isCritical = typeof w === 'object' && w.level === 'critical';
                                                const text = typeof w === 'object' ? w.message : w;
                                                return (
                                                    <div key={i} className={`flex items-start gap-2 p-2 rounded-lg text-xs ${isCritical ? 'bg-red-50' : 'bg-orange-50/50'}`}>
                                                        <ExclamationCircleOutlined className={`flex-shrink-0 mt-0.5 text-[10px] ${isCritical ? 'text-red-400' : 'text-orange-400'}`} />
                                                        <span className={isCritical ? 'text-red-700' : 'text-orange-700'}>{text}</span>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                )}

                                {/* Type summary chips */}
                                {status?.type_summary && Object.keys(status.type_summary).length > 0 && (
                                    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
                                        <div className="flex items-center gap-2 px-4 py-3 border-b border-gray-100">
                                            <FileDoneOutlined className="text-primary text-xs" />
                                            <span className="text-xs font-bold text-gray-600 uppercase tracking-wide">Detected Types</span>
                                        </div>
                                        <div className="p-3 flex flex-wrap gap-1.5">
                                            {Object.entries(status.type_summary).map(([type, count]) => (
                                                <span key={type} className="inline-flex items-center gap-1 px-2.5 py-1 bg-primary/5 border border-primary/15 rounded-lg text-[11px]">
                                                    <span className="text-gray-600">{type}</span>
                                                    <span className="font-bold text-primary">{count}</span>
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* Uploaded files list */}
                                {fileList.length > 0 && (
                                    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
                                        <div className="flex items-center gap-2 px-4 py-3 border-b border-gray-100">
                                            <CloudUploadOutlined className="text-primary text-xs" />
                                            <span className="text-xs font-bold text-gray-600 uppercase tracking-wide">Uploaded</span>
                                            <span className="ml-auto text-[10px] text-gray-400 bg-gray-50 px-2 py-0.5 rounded-full">{fileList.length}</span>
                                        </div>
                                        <div className="p-3 space-y-1 max-h-32 overflow-y-auto" style={{ scrollbarWidth: 'thin' }}>
                                            {fileList.map((file) => (
                                                <div key={file.uid} className="flex items-center gap-2 px-2.5 py-1.5 bg-gray-50 rounded-lg">
                                                    <FileTextOutlined className="text-gray-400 text-[10px]" />
                                                    <span className="text-xs text-gray-500 truncate">{file.name}</span>
                                                    <span className="text-[10px] text-gray-300 ml-auto flex-shrink-0">{fmtSize(file.size)}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </div>

            <HowItWorksModal open={showHowItWorks} onClose={() => setShowHowItWorks(false)} />

            {/* ─── LC Selection Modal ─── */}
            <Modal
                open={lcModalVisible}
                footer={null}
                closable={false}
                centered
                width={700}
                styles={{ body: { padding: 0 } }}
            >
                {/* Amber header */}
                <div className="px-8 py-6 text-center rounded-t-lg"
                    style={{ background: 'linear-gradient(135deg, #f59e0b, #d97706)' }}>
                    <div className="text-3xl mb-2">⚠️</div>
                    <h2 className="text-white text-xl font-bold m-0 mb-1">Multiple LCs Detected</h2>
                    <p className="text-white/90 text-sm m-0">
                        Select the primary LC for Final LC consolidation and verification
                    </p>
                </div>

                <div className="px-7 py-5">
                    <p className="text-gray-500 text-sm mb-5 leading-relaxed">
                        The uploaded documents contain <strong>multiple different Letters of Credit</strong>.
                        Select which LC should be used for Final LC consolidation and compliance verification.
                        Other LCs will remain in the document list but will not be used for verification.
                    </p>

                    <div className="space-y-3 max-h-[50vh] overflow-y-auto pr-1">
                        {(lcOptions || []).map((opt) => {
                            const amt = opt.amount ? `${opt.currency || ''} ${opt.amount}`.trim() : '';
                            return (
                                <div
                                    key={opt.dc_number}
                                    onClick={() => selectLc(opt.dc_number)}
                                    className="border-2 border-gray-200 rounded-xl p-4 cursor-pointer transition-all hover:border-amber-400 hover:bg-amber-50 hover:shadow-md group"
                                >
                                    <div className="flex items-start justify-between gap-4">
                                        <div className="flex-1 min-w-0">
                                            <div className="text-base font-bold text-gray-800 font-mono mb-2">
                                                {opt.dc_number}
                                            </div>
                                            <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-sm text-gray-600">
                                                {amt && <div><span className="font-semibold text-gray-400">Amount:</span> {amt}</div>}
                                                {opt.issuing_bank && <div className="truncate"><span className="font-semibold text-gray-400">Issuing Bank:</span> {opt.issuing_bank}</div>}
                                                {opt.beneficiary && <div className="truncate"><span className="font-semibold text-gray-400">Beneficiary:</span> {opt.beneficiary}</div>}
                                                <div><span className="font-semibold text-gray-400">Pages:</span> {opt.page_reference || '?'}</div>
                                                <div><span className="font-semibold text-gray-400">Amendments:</span> {opt.amendments_count || 0}</div>
                                                {opt.source_file && (
                                                    <div className="col-span-2 truncate text-xs text-gray-400">
                                                        <span className="font-semibold">File:</span> {opt.source_file}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                        <button
                                            onClick={(e) => { e.stopPropagation(); selectLc(opt.dc_number); }}
                                            className="flex-shrink-0 px-5 py-2 text-white font-semibold text-sm rounded-lg cursor-pointer border-0 transition-all shadow-sm hover:shadow-md"
                                            style={{ background: 'linear-gradient(135deg, #f59e0b, #d97706)' }}
                                        >
                                            Select
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </Modal>
        </div>
    );
};

export default CreateNewProject;
