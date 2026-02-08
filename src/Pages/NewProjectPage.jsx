import React, { useState, useEffect } from 'react';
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
    Modal,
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

const { Dragger } = Upload;

// ─── OCR ENGINE CONFIGURATION ───────────────────────────────────────────────
const OCR_ENGINE = 'tesseract';
// ────────────────────────────────────────────────────────────────────────────

const CreateNewProject = () => {
    const navigate = useNavigate();
    const [fileList, setFileList] = useState([]);
    const [processing, setProcessing] = useState(false);
    const [jobId, setJobId] = useState(null);
    const [status, setStatus] = useState(null);
    const [results, setResults] = useState(null);
    const [progress, setProgress] = useState(0);
    const [showHowItWorks, setShowHowItWorks] = useState(false);
    const API_BASE = import.meta.env.VITE_APP_API_BASE;

    // Status polling
    useEffect(() => {
        if (!jobId || !processing) return;

        const interval = setInterval(async () => {
            try {
                const response = await fetch(`${API_BASE}/api/status/${jobId}`);
                const data = await response.json();
                setStatus(data);

                if (data.status === 'processing') {
                    const prog = Math.min(90, (data.files_processed / fileList.length) * 100);
                    setProgress(prog);
                }

                if (data.status === 'completed') {
                    setProgress(100);
                    clearInterval(interval);
                    // loadResults();
                    navigate(`/projects/${jobId}`)
                } else if (data.status === 'failed') {
                    clearInterval(interval);
                    setProcessing(false);
                    message.error(data.message || 'Processing failed');
                }
            } catch (error) {
                console.error('Status check failed:', error);
            }
        }, 2000);

        return () => clearInterval(interval);
    }, [jobId, processing, fileList.length]);

    const uploadProps = {
        name: 'files',
        multiple: true,
        fileList,
        beforeUpload: (file) => {
            setFileList(prev => [...prev, file]);
            return false;
        },
        onRemove: (file) => {
            const newFileList = fileList.filter((item) => item.uid !== file.uid);
            setFileList(newFileList);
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
        setResults(null);

        try {
            const response = await fetch(
                `${API_BASE}/api/upload?ocr_backend=${OCR_ENGINE}&force_ocr=false`,
                {
                    method: 'POST',
                    body: formData,
                }
            );

            if (!response.ok) throw new Error('Upload failed');

            const data = await response.json();
            setJobId(data.job_id);
            message.success('Files uploaded successfully!');
        } catch (error) {
            message.error('Upload failed: ' + error.message);
            setProcessing(false);
        }
    };

    const handleClearAll = () => {
        setFileList([]);
        setProcessing(false);
        setJobId(null);
        setStatus(null);
        setResults(null);
        setProgress(0);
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
            <div className='flex justify-between items-center mb-8'>
                <div>
                    <h1 className="text-3xl font-bold text-primary m-0">
                        📄LC Processing System
                    </h1>
                    <p className="text-base text-gray-600 mt-2">
                        Upload Letter of Credit documents and amendments for automatic processing
                    </p>
                </div>
                <MyButton
                    icon={<QuestionCircleOutlined />}
                    onClick={() => setShowHowItWorks(true)}
                >
                    How It Works
                </MyButton>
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
                            {status && (
                                <div>
                                    <p className="text-gray-600 mb-4">
                                        {status.message || 'Processing...'}
                                    </p>
                                    <Progress
                                        percent={Math.round(progress)}
                                        status={status.status === 'completed' ? 'success' : 'active'}
                                        strokeColor={{
                                            '0%': 'rgb(var(--primary-color))',
                                            '100%': 'rgb(var(--tertiary-color))',
                                        }}
                                    />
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

            {/* How It Works Modal */}
            <Modal
                title={
                    <Space>
                        <QuestionCircleOutlined className="text-primary" />
                        <span className="text-primary">How It Works</span>
                    </Space>
                }
                open={showHowItWorks}
                onCancel={() => setShowHowItWorks(false)}
                footer={[
                    <Button
                        key="close"
                        type="primary"
                        onClick={() => setShowHowItWorks(false)}
                        className="bg-primary border-primary hover:bg-primary/90"
                    >
                        Got It
                    </Button>,
                ]}
                width={600}
            >
                <div className="py-4">
                    <ul className="pl-5 text-gray-800 leading-8 text-base">
                        <li>
                            <strong>Upload</strong> your original LC documents (MT700 format)
                        </li>
                        <li>
                            <strong>Upload</strong> any amendments (MT707 format)
                        </li>
                        <li>
                            The system <strong>automatically identifies</strong> LCs and amendments
                        </li>
                        <li>
                            All amendments are <strong>consolidated</strong> into the original LC
                        </li>
                        <li>
                            <strong>Download</strong> the final consolidated JSON files
                        </li>
                    </ul>
                    <div className="mt-5 p-4 bg-primary/10 rounded-lg border border-secondary">
                        <p className="m-0 text-tertiary text-sm">
                            <strong>💡 Tip:</strong> You can upload multiple LC documents and their amendments
                            at once. The system will automatically match and consolidate them.
                        </p>
                    </div>
                </div>
            </Modal>
        </div>
    );
};

export default CreateNewProject;



// import React, { useState, useEffect } from 'react';
// import {
//     Upload,
//     Button,
//     Card,
//     Progress,
//     Tag,
//     Row,
//     Col,
//     Space,
//     message,
//     List,
//     Statistic,
//     Alert,
//     Modal,
// } from 'antd';
// import {
//     InboxOutlined,
//     DeleteOutlined,
//     CloudUploadOutlined,
//     FileTextOutlined,
//     RocketOutlined,
//     DownloadOutlined,
//     EyeOutlined,
//     CheckCircleOutlined,
//     ClockCircleOutlined,
//     LoadingOutlined,
//     CloseCircleOutlined,
//     OrderedListOutlined,
//     QuestionCircleOutlined,
// } from '@ant-design/icons';
// import { useNavigate } from 'react-router-dom';
// import MyButton from '../Components/Button/MyButton';

// const { Dragger } = Upload;

// // ─── OCR ENGINE CONFIGURATION ───────────────────────────────────────────────
// const OCR_ENGINE = 'tesseract';
// // ────────────────────────────────────────────────────────────────────────────

// const CreateNewProject = () => {
//     const navigate = useNavigate();
//     const [fileList, setFileList] = useState([]);
//     const [processing, setProcessing] = useState(false);
//     const [jobId, setJobId] = useState(null);
//     const [status, setStatus] = useState(null);
//     const [results, setResults] = useState(null);
//     const [progress, setProgress] = useState(0);
//     const [showHowItWorks, setShowHowItWorks] = useState(false);
//     const API_BASE = import.meta.env.VITE_APP_API_BASE;

//     // Status polling
//     useEffect(() => {
//         if (!jobId || !processing) return;

//         const interval = setInterval(async () => {
//             try {
//                 // const response = await fetch(`${API_BASE}/api/status/${jobId}`);
//                 // const data = await response.json();
//                 // setStatus(data);

//                 // if (data.status === 'processing') {
//                 //     const prog = Math.min(90, (data.files_processed / fileList.length) * 100);
//                 //     setProgress(prog);
//                 // }

//                 // if (data.status === 'completed') {
//                 //     setProgress(100);
//                 //     clearInterval(interval);
//                 //     // loadResults();
//                 //     navigate(`/projects/${jobId}`)
//                 // } else if (data.status === 'failed') {
//                 //     clearInterval(interval);
//                 //     setProcessing(false);
//                 //     message.error(data.message || 'Processing failed');
//                 // }
//                 navigate(`/projects/${jobId}`)
//             } catch (error) {
//                 console.error('Status check failed:', error);
//             }
//         }, 2000);

//         return () => clearInterval(interval);
//     }, [jobId, processing, fileList.length]);

//     // const loadResults = async () => {
//     //     try {
//     //         const response = await fetch(`${API_BASE}/api/result/${jobId}`);
//     //         const data = await response.json();
//     //         setResults(data);
//     //         setProcessing(false);
//     //         message.success('Processing completed successfully!');
//     //     } catch (error) {
//     //         message.error('Failed to load results');
//     //         setProcessing(false);
//     //     }
//     // };

//     const uploadProps = {
//         name: 'files',
//         multiple: true,
//         fileList,
//         beforeUpload: (file) => {
//             setFileList(prev => [...prev, file]);
//             return false;
//         },
//         onRemove: (file) => {
//             const newFileList = fileList.filter((item) => item.uid !== file.uid);
//             setFileList(newFileList);
//         },
//         showUploadList: false,
//     };

//     const handleProcess = async () => {
//         if (fileList.length === 0) {
//             message.warning('Please select files to process');
//             return;
//         }

//         const formData = new FormData();
//         fileList.forEach((file) => {
//             formData.append('files', file);
//         });

//         setProcessing(true);
//         setProgress(0);
//         setResults(null);

//         try {
//             const response = await fetch(
//                 `${API_BASE}/api/upload?ocr_backend=${OCR_ENGINE}&force_ocr=false`,
//                 {
//                     method: 'POST',
//                     body: formData,
//                 }
//             );

//             if (!response.ok) throw new Error('Upload failed');

//             const data = await response.json();
//             setJobId(data.job_id);
//             message.success('Files uploaded successfully!');
//         } catch (error) {
//             message.error('Upload failed: ' + error.message);
//             setProcessing(false);
//         }
//     };

//     const handleClearAll = () => {
//         setFileList([]);
//         setProcessing(false);
//         setJobId(null);
//         setStatus(null);
//         setResults(null);
//         setProgress(0);
//     };

//     const formatFileSize = (bytes) => {
//         if (bytes < 1024) return bytes + ' B';
//         if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
//         return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
//     };

//     const getStatusIcon = () => {
//         if (!status) return null;
//         const icons = {
//             pending: <ClockCircleOutlined style={{ color: '#fa8c16' }} />,
//             processing: <LoadingOutlined style={{ color: '#1890ff' }} />,
//             completed: <CheckCircleOutlined style={{ color: '#009591' }} />,
//             failed: <CloseCircleOutlined style={{ color: '#f5222d' }} />,
//         };
//         return icons[status.status] || null;
//     };

//     const getStatusColor = () => {
//         if (!status) return 'default';
//         const colors = {
//             pending: 'warning',
//             processing: 'processing',
//             completed: '#009591',
//             failed: 'error',
//         };
//         return colors[status.status] || 'default';
//     };

//     return (
//         <div style={{ padding: 24, background: '#f5f5f5', minHeight: '100vh' }}>
//             {/* Header */}
//             <div className='flex justify-between items-center'>
//                 <div style={{ marginBottom: 32 }}>
//                     <h1 style={{ fontSize: 32, fontWeight: 700, color: '#009591', margin: 0 }}>
//                         📄 LC Processing System
//                     </h1>
//                     <p style={{ fontSize: 16, color: '#666', marginTop: 8 }}>
//                         Upload Letter of Credit documents and amendments for automatic processing
//                     </p>
//                 </div>
//                 <Button
//                     type="primary"
//                     icon={<QuestionCircleOutlined />}
//                     onClick={() => setShowHowItWorks(true)}
//                     style={{ background: '#007C7B', borderColor: '#007C7B' }}
//                 >
//                     How It Works
//                 </Button>
//             </div>

//             <Row gutter={24}>
//                 {/* Left Column - Upload */}
//                 <Col xs={24} lg={12}>
//                     {/* Upload Section */}
//                     <Card
//                         title={
//                             <Space>
//                                 <CloudUploadOutlined style={{ color: '#009591' }} />
//                                 <span>Upload Documents</span>
//                             </Space>
//                         }
//                         style={{ marginBottom: 24, borderRadius: 12 }}
//                     >
//                         <Dragger
//                             {...uploadProps}
//                             style={{
//                                 background: '#E6F7F6',
//                                 border: '2px dashed #009591',
//                                 borderRadius: 12,
//                             }}
//                         >
//                             <p className="ant-upload-drag-icon">
//                                 <InboxOutlined style={{ color: '#009591', fontSize: 64 }} />
//                             </p>
//                             <p style={{ fontSize: 18, fontWeight: 600, color: '#009591' }}>
//                                 Drop LC Documents Here
//                             </p>
//                             <p style={{ color: '#666' }}>
//                                 Click or drag files to upload • PDF, JPG, PNG, TXT
//                             </p>
//                         </Dragger>

//                         {/* File List */}
//                         {fileList.length > 0 && (
//                             <div style={{ marginTop: 24 }}>
//                                 <div
//                                     style={{
//                                         display: 'flex',
//                                         justifyContent: 'space-between',
//                                         alignItems: 'center',
//                                         marginBottom: 12,
//                                     }}
//                                 >
//                                     <h4 style={{ margin: 0, color: '#333' }}>
//                                         Selected Files ({fileList.length})
//                                     </h4>
//                                     <Button
//                                         type="text"
//                                         size="small"
//                                         danger
//                                         onClick={handleClearAll}
//                                         icon={<DeleteOutlined />}
//                                     >
//                                         Clear All
//                                     </Button>
//                                 </div>
//                                 <List
//                                     size="small"
//                                     dataSource={fileList}
//                                     renderItem={(file) => (
//                                         <List.Item
//                                             style={{
//                                                 background: '#fafafa',
//                                                 padding: '12px 16px',
//                                                 borderRadius: 8,
//                                                 marginBottom: 8,
//                                                 border: '1px solid #e8e8e8',
//                                             }}
//                                             actions={[
//                                                 <Button
//                                                     type="text"
//                                                     size="small"
//                                                     danger
//                                                     icon={<DeleteOutlined />}
//                                                     onClick={() => uploadProps.onRemove(file)}
//                                                 />,
//                                             ]}
//                                         >
//                                             <Space>
//                                                 <FileTextOutlined style={{ color: '#009591', fontSize: 18 }} />
//                                                 <div>
//                                                     <div style={{ fontWeight: 500, color: '#333' }}>{file.name}</div>
//                                                     <div style={{ fontSize: 12, color: '#999' }}>
//                                                         {formatFileSize(file.size)}
//                                                     </div>
//                                                 </div>
//                                             </Space>
//                                         </List.Item>
//                                     )}
//                                 />
//                             </div>
//                         )}
//                     </Card>

//                     {/* Process Button */}
//                     <div style={{ display: 'flex', justifyContent: 'center', gap: 12 }}>
//                         <MyButton
//                             size="middle"
//                             icon={<RocketOutlined />}
//                             onClick={handleProcess}
//                             loading={processing}
//                             disabled={fileList.length === 0 || processing}
//                         >
//                             Process Documents
//                         </MyButton>
//                         <Button size="large" onClick={handleClearAll}>
//                             Clear All
//                         </Button>
//                     </div>
//                 </Col>

//                 {/* Right Column - Status & Results */}
//                 <Col xs={24} lg={12}>
//                     {/* Status Card */}
//                     {(processing || results) && (
//                         <Card
//                             title={
//                                 <Space>
//                                     {getStatusIcon()}
//                                     <span>Processing Status</span>
//                                 </Space>
//                             }
//                             extra={
//                                 status && (
//                                     <Tag
//                                         color={getStatusColor()}
//                                         style={
//                                             status.status === 'completed'
//                                                 ? { background: '#E6F7F6', color: '#009591', border: '1px solid #009591' }
//                                                 : {}
//                                         }
//                                     >
//                                         {status.status?.toUpperCase()}
//                                     </Tag>
//                                 )
//                             }
//                             style={{ marginBottom: 24, borderRadius: 12 }}
//                         >
//                             {status && (
//                                 <div>
//                                     <p style={{ color: '#666', marginBottom: 16 }}>
//                                         {status.message || 'Processing...'}
//                                     </p>
//                                     <Progress
//                                         percent={Math.round(progress)}
//                                         status={status.status === 'completed' ? 'success' : 'active'}
//                                         strokeColor={{
//                                             '0%': '#009591',
//                                             '100%': '#007C7B',
//                                         }}
//                                     />
//                                 </div>
//                             )}

//                             {/* Results */}
//                             {results && (
//                                 <div style={{ marginTop: 24 }}>
//                                     <Alert
//                                         message="Processing Complete!"
//                                         type="success"
//                                         icon={<CheckCircleOutlined />}
//                                         style={{
//                                             marginBottom: 20,
//                                             background: '#E6F7F6',
//                                             border: '1px solid #009591',
//                                         }}
//                                         className="custom-success-alert"
//                                     />

//                                     <Row gutter={16} style={{ marginBottom: 24 }}>
//                                         <Col span={8}>
//                                             <Card style={{ background: '#E6F7F6', border: 'none', minHeight: 100, height: '100%', }}>
//                                                 <Statistic
//                                                     title="Files Processed"
//                                                     value={results.files_processed}
//                                                     valueStyle={{ color: '#009591', fontWeight: 700 }}
//                                                 />
//                                             </Card>
//                                         </Col>
//                                         <Col span={8}>
//                                             <Card style={{ background: '#F0F9F9', border: 'none', minHeight: 100, height: '100%', }}>
//                                                 <Statistic
//                                                     title="LCs Found"
//                                                     value={results.lcs_found}
//                                                     valueStyle={{ color: '#007C7B', fontWeight: 700 }}
//                                                 />
//                                             </Card>
//                                         </Col>
//                                         <Col span={8}>
//                                             <Card style={{ background: '#E0F2F1', border: 'none', minHeight: 100, height: '100%', }}>
//                                                 <Statistic
//                                                     title="Amendments"
//                                                     value={results.amendments_found}
//                                                     valueStyle={{ color: '#A6DAD8', fontWeight: 700 }}
//                                                 />
//                                             </Card>
//                                         </Col>
//                                     </Row>

//                                     {/* Consolidated LCs */}
//                                     {results.consolidated_lcs?.length > 0 && (
//                                         <div>
//                                             <h4 style={{ marginBottom: 16, color: '#333' }}>Consolidated LCs</h4>
//                                             {results.consolidated_lcs.map((lc, index) => (
//                                                 <Card
//                                                     key={index}
//                                                     style={{
//                                                         marginBottom: 16,
//                                                         border: '2px solid #009591',
//                                                         borderRadius: 12,
//                                                     }}
//                                                 >
//                                                     <h4 style={{ color: '#009591', marginBottom: 16 }}>
//                                                         LC: {lc.lc_number}
//                                                     </h4>
//                                                     <Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
//                                                         <Col span={12}>
//                                                             <div style={{ fontSize: 12, color: '#999' }}>Issue Date</div>
//                                                             <div style={{ fontWeight: 600, color: '#333' }}>
//                                                                 {lc.original_issue_date || 'N/A'}
//                                                             </div>
//                                                         </Col>
//                                                         <Col span={12}>
//                                                             <div style={{ fontSize: 12, color: '#999' }}>Amendments</div>
//                                                             <div style={{ fontWeight: 600, color: '#333' }}>
//                                                                 {lc.amendments_applied}
//                                                             </div>
//                                                         </Col>
//                                                         <Col span={12}>
//                                                             <div style={{ fontSize: 12, color: '#999' }}>Conditions</div>
//                                                             <div style={{ fontWeight: 600, color: '#333' }}>
//                                                                 {lc.additional_conditions?.length || 0}
//                                                             </div>
//                                                         </Col>
//                                                         <Col span={12}>
//                                                             <div style={{ fontSize: 12, color: '#999' }}>Documents</div>
//                                                             <div style={{ fontWeight: 600, color: '#333' }}>
//                                                                 {lc.documents_required?.length || 0}
//                                                             </div>
//                                                         </Col>
//                                                     </Row>
//                                                     <Space wrap>
//                                                         <Button
//                                                             type="primary"
//                                                             icon={<DownloadOutlined />}
//                                                             href={`${API_BASE}${lc.download_url}`}
//                                                             download
//                                                             style={{ background: '#009591', borderColor: '#009591' }}
//                                                         >
//                                                             Download JSON
//                                                         </Button>
//                                                         <Button
//                                                             icon={<EyeOutlined />}
//                                                             onClick={() =>
//                                                                 window.open(`${API_BASE}${lc.download_url}`, '_blank')
//                                                             }
//                                                         >
//                                                             View
//                                                         </Button>
//                                                         <Button
//                                                             type="primary"
//                                                             icon={<OrderedListOutlined />}
//                                                             onClick={() =>
//                                                                 navigate(`/${jobId}/checklist?lc=${lc.lc_number}&job_id=${jobId}`)
//                                                             }
//                                                             style={{ background: '#007C7B', borderColor: '#007C7B' }}
//                                                         >
//                                                             Go to Checklist
//                                                         </Button>
//                                                     </Space>
//                                                 </Card>
//                                             ))}
//                                         </div>
//                                     )}

//                                     {/* Errors */}
//                                     {results.errors?.length > 0 && (
//                                         <Alert
//                                             message="Errors"
//                                             description={
//                                                 <ul style={{ marginBottom: 0, paddingLeft: 20 }}>
//                                                     {results.errors.map((error, i) => (
//                                                         <li key={i}>{error}</li>
//                                                     ))}
//                                                 </ul>
//                                             }
//                                             type="error"
//                                             style={{ marginTop: 16 }}
//                                         />
//                                     )}
//                                 </div>
//                             )}
//                         </Card>
//                     )}
//                 </Col>
//             </Row>

//             {/* How It Works Modal */}
//             <Modal
//                 title={
//                     <Space>
//                         <QuestionCircleOutlined style={{ color: '#009591' }} />
//                         <span style={{ color: '#009591' }}>How It Works</span>
//                     </Space>
//                 }
//                 open={showHowItWorks}
//                 onCancel={() => setShowHowItWorks(false)}
//                 footer={[
//                     <Button
//                         key="close"
//                         type="primary"
//                         onClick={() => setShowHowItWorks(false)}
//                         style={{ background: '#009591', borderColor: '#009591' }}
//                     >
//                         Got It
//                     </Button>,
//                 ]}
//                 width={600}
//             >
//                 <div style={{ padding: '16px 0' }}>
//                     <ul style={{ paddingLeft: 20, color: '#333', lineHeight: 2, fontSize: 15 }}>
//                         <li>
//                             <strong>Upload</strong> your original LC documents (MT700 format)
//                         </li>
//                         <li>
//                             <strong>Upload</strong> any amendments (MT707 format)
//                         </li>
//                         <li>
//                             The system <strong>automatically identifies</strong> LCs and amendments
//                         </li>
//                         <li>
//                             All amendments are <strong>consolidated</strong> into the original LC
//                         </li>
//                         <li>
//                             <strong>Download</strong> the final consolidated JSON files
//                         </li>
//                     </ul>
//                     <div
//                         style={{
//                             marginTop: 20,
//                             padding: 16,
//                             background: '#E6F7F6',
//                             borderRadius: 8,
//                             border: '1px solid #A6DAD8',
//                         }}
//                     >
//                         <p style={{ margin: 0, color: '#007C7B', fontSize: 13 }}>
//                             <strong>💡 Tip:</strong> You can upload multiple LC documents and their amendments
//                             at once. The system will automatically match and consolidate them.
//                         </p>
//                     </div>
//                 </div>
//             </Modal>
//         </div>
//     );
// };

// export default CreateNewProject;