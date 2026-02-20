import { useState, useEffect, useRef } from 'react';
import {
    Upload,
    Button,
    Card,
    Progress,
    Tag,
    Row,
    Col,
    Space,
    message,
    List,
    Statistic,
    Alert,
} from 'antd';
import {
    InboxOutlined,
    DeleteOutlined,
    CloudUploadOutlined,
    FileTextOutlined,
    RocketOutlined,
    DownloadOutlined,
    EyeOutlined,
    CheckCircleOutlined,
    ClockCircleOutlined,
    LoadingOutlined,
    CloseCircleOutlined,
    OrderedListOutlined,
    QuestionCircleOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import MyButton from '../Components/Button/MyButton';
import HowItWorksModal from '../Components/NewProject/HowItWorksModal';
import ProcessingLog from '../Components/NewProject/ProcessingLog';

const { Dragger } = Upload;

const API_BASE = import.meta.env.VITE_APP_API_BASE;

// ─── Stage-based progress mapping ───────────────────────────────────────────
const STAGE_PROGRESS = {
    upload: 5,
    extraction: 15,
    ocr: 35,
    classification: 55,
    stamps: 80,
    extraction_fields: 90,
    summary: 95,
};

const CreateNewProject = () => {
    const navigate = useNavigate();
    const [fileList, setFileList] = useState([]);
    const [processing, setProcessing] = useState(false);
    const [jobId, setJobId] = useState(null);
    const [status, setStatus] = useState(null);
    const [results, setResults] = useState(null);
    const [progress, setProgress] = useState(0);
    const [progressLabel, setProgressLabel] = useState('');
    const [showHowItWorks, setShowHowItWorks] = useState(false);
    const [logs, setLogs] = useState([]);
    const [jobFiles, setJobFiles] = useState([]);
    const lastLogCountRef = useRef(0);
    const [elapsedSeconds, setElapsedSeconds] = useState(0);
    const [timerRunning, setTimerRunning] = useState(false);
    const [finalElapsed, setFinalElapsed] = useState(null);

    // Elapsed time timer
    useEffect(() => {
        if (!timerRunning) return;
        const interval = setInterval(() => {
            setElapsedSeconds((prev) => prev + 1);
        }, 1000);
        return () => clearInterval(interval);
    }, [timerRunning]);

    const formatElapsedTime = (totalSeconds) => {
        const mins = Math.floor(totalSeconds / 60);
        const secs = totalSeconds % 60;
        return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    };

    // Status polling
    useEffect(() => {
        if (!jobId || !processing) return;

        const interval = setInterval(async () => {
            try {
                const response = await fetch(`${API_BASE}/api/status/${jobId}`);
                const data = await response.json();
                setStatus(data);

                // Keep job file list updated
                if (data.filenames?.length) {
                    setJobFiles(data.filenames);
                }

                if (data.status === 'processing') {
                    // Stage-based progress
                    const currentStage = data.current_stage || 'upload';
                    const stageProg = STAGE_PROGRESS[currentStage] || 10;
                    setProgress(stageProg);
                    setProgressLabel(currentStage.replace(/_/g, ' '));

                    // Accumulate logs
                    const progressLog = data.progress_log || [];
                    if (progressLog.length > lastLogCountRef.current) {
                        const newEntries = progressLog.slice(lastLogCountRef.current);
                        setLogs((prev) => [...prev, ...newEntries]);
                        lastLogCountRef.current = progressLog.length;
                    }
                }

                if (data.status === 'completed') {
                    setProgress(100);
                    setProgressLabel('Complete');
                    setTimerRunning(false);
                    setFinalElapsed(elapsedSeconds);
                    clearInterval(interval);
                    navigate(`/projects/${jobId}`);
                } else if (data.status === 'failed') {
                    setTimerRunning(false);
                    setFinalElapsed(elapsedSeconds);
                    clearInterval(interval);
                    setProcessing(false);
                    message.error(data.message || 'Processing failed');
                }
            } catch (error) {
                console.error('Status check failed:', error);
            }
        }, 2000);

        return () => clearInterval(interval);
    }, [jobId, processing]);

    const uploadProps = {
        name: 'files',
        multiple: true,
        fileList,
        beforeUpload: (file) => {
            setFileList((prev) => [...prev, file]);
            return false;
        },
        onRemove: (file) => {
            setFileList((prev) => prev.filter((item) => item.uid !== file.uid));
        },
        showUploadList: false,
    };

    const handleProcess = async () => {
        if (fileList.length === 0) {
            message.warning('Please select files to process');
            return;
        }

        const formData = new FormData();
        fileList.forEach((file) => {
            formData.append('files', file);
        });

        setProcessing(true);
        setProgress(0);
        setProgressLabel('');
        setResults(null);
        setLogs([]);
        lastLogCountRef.current = 0;
        setElapsedSeconds(0);
        setTimerRunning(true);
        setFinalElapsed(null);

        try {
            const response = await fetch(`${API_BASE}/api/upload`, {
                method: 'POST',
                body: formData,
            });

            if (!response.ok) throw new Error('Upload failed');

            const data = await response.json();
            setJobId(data.job_id);
            setJobFiles(data.files || []);
            setProgress(5);
            setProgressLabel('upload');
            message.success('Files uploaded successfully!');
        } catch (error) {
            message.error('Upload failed: ' + error.message);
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
        setResults(null);
        setProgress(0);
        setProgressLabel('');
        setLogs([]);
        setJobFiles([]);
        lastLogCountRef.current = 0;
        setElapsedSeconds(0);
        setTimerRunning(false);
        setFinalElapsed(null);
    };

    const formatFileSize = (bytes) => {
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
        return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
    };

    const getStatusIcon = () => {
        if (!status) return null;
        const icons = {
            pending: <ClockCircleOutlined className="text-orange-500" />,
            processing: <LoadingOutlined className="text-blue-500" />,
            completed: <CheckCircleOutlined className="text-primary" />,
            failed: <CloseCircleOutlined className="text-red-500" />,
        };
        return icons[status.status] || null;
    };

    const getStatusColor = () => {
        if (!status) return 'default';
        const colors = {
            pending: 'warning',
            processing: 'processing',
            completed: 'success',
            failed: 'error',
        };
        return colors[status.status] || 'default';
    };

    return (
        <div className="p-6 bg-gray-50 min-h-screen">
            {/* Header */}
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-primary m-0">
                        📄LC Processing System
                    </h1>
                    <p className="text-base text-gray-600 mt-2">
                        Upload Letter of Credit documents and amendments for automatic processing
                    </p>
                </div>
                <div className="flex items-center gap-3">
                    {(timerRunning || finalElapsed !== null) && (
                        <Tag
                            icon={timerRunning ? <LoadingOutlined spin /> : <ClockCircleOutlined />}
                            color={timerRunning ? 'processing' : 'success'}
                            className="text-base px-3 py-1 m-0"
                        >
                            {formatElapsedTime(finalElapsed !== null ? finalElapsed : elapsedSeconds)}
                        </Tag>
                    )}
                    <MyButton
                        icon={<QuestionCircleOutlined />}
                        onClick={() => setShowHowItWorks(true)}
                    >
                        How It Works
                    </MyButton>
                </div>
            </div>

            <Row gutter={24}>
                {/* Left Column - Upload */}
                <Col xs={24} lg={12}>
                    {/* Upload Section */}
                    <Card
                        title={
                            <Space>
                                <CloudUploadOutlined className="text-primary" />
                                <span>Upload Documents</span>
                            </Space>
                        }
                        className="mb-6 rounded-xl"
                    >
                        <Dragger
                            {...uploadProps}
                            className="bg-primary/10 rounded-xl"
                        >
                            <p className="ant-upload-drag-icon">
                                <InboxOutlined className="!text-primary text-6xl" />
                            </p>
                            <p className="text-lg font-semibold text-primary">
                                Drop LC Documents Here
                            </p>
                            <p className="text-gray-600">
                                Click or drag files to upload • PDF, JPG, PNG, TXT
                            </p>
                        </Dragger>

                        {/* File List */}
                        {fileList.length > 0 && (
                            <div className="mt-6">
                                <div className="flex justify-between items-center mb-3">
                                    <h4 className="m-0 text-gray-800">
                                        Selected Files ({fileList.length})
                                    </h4>
                                    <Button
                                        type="text"
                                        size="small"
                                        danger
                                        onClick={handleClearAll}
                                        icon={<DeleteOutlined />}
                                    >
                                        Clear All
                                    </Button>
                                </div>
                                <List
                                    size="small"
                                    dataSource={fileList}
                                    renderItem={(file) => (
                                        <List.Item
                                            className="bg-gray-50 px-4 py-3 rounded-lg mb-2 border border-gray-200"
                                            actions={[
                                                <Button
                                                    key="remove"
                                                    type="text"
                                                    size="small"
                                                    danger
                                                    icon={<DeleteOutlined />}
                                                    onClick={() => uploadProps.onRemove(file)}
                                                />,
                                            ]}
                                        >
                                            <Space>
                                                <FileTextOutlined className="text-primary text-lg" />
                                                <div>
                                                    <div className="font-medium text-gray-800">{file.name}</div>
                                                    <div className="text-xs text-gray-400">
                                                        {formatFileSize(file.size)}
                                                    </div>
                                                </div>
                                            </Space>
                                        </List.Item>
                                    )}
                                />
                            </div>
                        )}
                    </Card>

                    {/* Process Button */}
                    <div className="flex justify-center gap-3">
                        <MyButton
                            size="middle"
                            icon={<RocketOutlined />}
                            onClick={handleProcess}
                            loading={processing}
                            disabled={fileList.length === 0 || processing}
                        >
                            Process Documents
                        </MyButton>
                        <Button size="large" onClick={handleClearAll}>
                            Clear All
                        </Button>
                    </div>
                </Col>

                {/* Right Column - Status & Results */}
                <Col xs={24} lg={12}>
                    {/* Status Card */}
                    {(processing || results) && (
                        <Card
                            title={
                                <Space>
                                    {getStatusIcon()}
                                    <span>Processing Status</span>
                                </Space>
                            }
                            extra={
                                status && (
                                    <Tag
                                        color={getStatusColor()}
                                        className={status.status === 'completed' ? 'bg-primary/10 !text-primary !border-primary' : ''}
                                    >
                                        {status.status?.toUpperCase()}
                                    </Tag>
                                )
                            }
                            className="mb-6 rounded-xl"
                        >
                            {(status || processing) && (
                                <div>
                                    <p className="text-gray-600 mb-4">
                                        {status?.message || 'Uploading files...'}
                                    </p>
                                    <Progress
                                        percent={Math.round(progress)}
                                        status={status?.status === 'completed' ? 'success' : 'active'}
                                        format={() => progressLabel ? progressLabel.replace(/_/g, ' ') : `${Math.round(progress)}%`}
                                        strokeColor={{
                                            '0%': 'rgb(var(--primary-color))',
                                            '100%': 'rgb(var(--tertiary-color))',
                                        }}
                                    />

                                    {/* Processing Log */}
                                    <ProcessingLog logs={logs} />

                                    {/* Files in This Job */}
                                    {jobFiles.length > 0 && (
                                        <div className="mt-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
                                            <h4 className="text-sm font-semibold text-primary mb-2 flex items-center gap-2">
                                                <FileTextOutlined /> Files in This Job
                                            </h4>
                                            <div className="flex flex-wrap gap-2">
                                                {jobFiles.map((name, i) => (
                                                    <span
                                                        key={i}
                                                        className="inline-flex items-center gap-1.5 bg-primary/10 text-primary px-3 py-1 rounded-full text-xs font-medium"
                                                    >
                                                        <FileTextOutlined className="text-[10px]" />
                                                        {name}
                                                    </span>
                                                ))}
                                            </div>
                                            <div className="text-xs text-gray-400 mt-2">
                                                Total: {jobFiles.length} file(s) in this job
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Results */}
                            {results && (
                                <div className="mt-6">
                                    <Alert
                                        message="Processing Complete!"
                                        type="success"
                                        icon={<CheckCircleOutlined />}
                                        className="mb-5 !bg-primary/10 !border-primary"
                                    />

                                    <Row gutter={16} className="mb-6">
                                        <Col span={8}>
                                            <Card className="bg-primary/10 border-0 min-h-[100px] h-full">
                                                <Statistic
                                                    title="Files Processed"
                                                    value={results.files_processed}
                                                    valueStyle={{ color: 'rgb(var(--primary-color))', fontWeight: 700 }}
                                                />
                                            </Card>
                                        </Col>
                                        <Col span={8}>
                                            <Card className="bg-tertiary/10 border-0 min-h-[100px] h-full">
                                                <Statistic
                                                    title="LCs Found"
                                                    value={results.lcs_found}
                                                    valueStyle={{ color: 'rgb(var(--tertiary-color))', fontWeight: 700 }}
                                                />
                                            </Card>
                                        </Col>
                                        <Col span={8}>
                                            <Card className="bg-secondary/20 border-0 min-h-[100px] h-full">
                                                <Statistic
                                                    title="Amendments"
                                                    value={results.amendments_found}
                                                    valueStyle={{ color: 'rgb(var(--secondary-color))', fontWeight: 700 }}
                                                />
                                            </Card>
                                        </Col>
                                    </Row>

                                    {/* Consolidated LCs */}
                                    {results.consolidated_lcs?.length > 0 && (
                                        <div>
                                            <h4 className="mb-4 text-gray-800">Consolidated LCs</h4>
                                            {results.consolidated_lcs.map((lc, index) => (
                                                <Card
                                                    key={index}
                                                    className="mb-4 !border-2 !border-primary rounded-xl"
                                                >
                                                    <h4 className="text-primary mb-4">
                                                        LC: {lc.lc_number}
                                                    </h4>
                                                    <Row gutter={[12, 12]} className="mb-4">
                                                        <Col span={12}>
                                                            <div className="text-xs text-gray-400">Issue Date</div>
                                                            <div className="font-semibold text-gray-800">
                                                                {lc.original_issue_date || 'N/A'}
                                                            </div>
                                                        </Col>
                                                        <Col span={12}>
                                                            <div className="text-xs text-gray-400">Amendments</div>
                                                            <div className="font-semibold text-gray-800">
                                                                {lc.amendments_applied}
                                                            </div>
                                                        </Col>
                                                        <Col span={12}>
                                                            <div className="text-xs text-gray-400">Conditions</div>
                                                            <div className="font-semibold text-gray-800">
                                                                {lc.additional_conditions?.length || 0}
                                                            </div>
                                                        </Col>
                                                        <Col span={12}>
                                                            <div className="text-xs text-gray-400">Documents</div>
                                                            <div className="font-semibold text-gray-800">
                                                                {lc.documents_required?.length || 0}
                                                            </div>
                                                        </Col>
                                                    </Row>
                                                    <Space wrap>
                                                        <Button
                                                            type="primary"
                                                            icon={<DownloadOutlined />}
                                                            href={`${API_BASE}${lc.download_url}`}
                                                            download
                                                            className="bg-primary border-primary hover:bg-primary/90"
                                                        >
                                                            Download JSON
                                                        </Button>
                                                        <Button
                                                            icon={<EyeOutlined />}
                                                            onClick={() =>
                                                                window.open(`${API_BASE}${lc.download_url}`, '_blank')
                                                            }
                                                        >
                                                            View
                                                        </Button>
                                                        <Button
                                                            type="primary"
                                                            icon={<OrderedListOutlined />}
                                                            onClick={() =>
                                                                navigate(`/${jobId}/checklist?lc=${lc.lc_number}&job_id=${jobId}`)
                                                            }
                                                            className="bg-tertiary border-tertiary hover:bg-tertiary/90"
                                                        >
                                                            Go to Checklist
                                                        </Button>
                                                    </Space>
                                                </Card>
                                            ))}
                                        </div>
                                    )}

                                    {/* Errors */}
                                    {results.errors?.length > 0 && (
                                        <Alert
                                            message="Errors"
                                            description={
                                                <ul className="mb-0 pl-5">
                                                    {results.errors.map((error, i) => (
                                                        <li key={i}>{error}</li>
                                                    ))}
                                                </ul>
                                            }
                                            type="error"
                                            className="mt-4"
                                        />
                                    )}
                                </div>
                            )}
                        </Card>
                    )}
                </Col>
            </Row>

            <HowItWorksModal
                open={showHowItWorks}
                onClose={() => setShowHowItWorks(false)}
            />
        </div>
    );
};

export default CreateNewProject;
