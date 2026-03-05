import { useState, useEffect, useRef } from 'react';
import {
    Card,
    Button,
    Descriptions,
    Empty,
    Spin,
    Alert,
    Tag,
    Typography,
    Row,
    Col,
    Divider,
    Popover,
    Badge,
    Tooltip,
    Progress,
    Modal,
    message,
} from 'antd';
import {
    FileTextOutlined,
    EditOutlined,
    ShoppingOutlined,
    QuestionCircleOutlined,
    EyeOutlined,
    ArrowLeftOutlined,
    CalendarOutlined,
    UserOutlined,
    GlobalOutlined,
    ExclamationCircleOutlined,
    WarningOutlined,
    MergeCellsOutlined,
    BarChartOutlined,
    FileSearchOutlined,
    ContainerOutlined,
    PlusOutlined,
    MinusOutlined,
    SafetyCertificateOutlined,
    MailOutlined,
    FileDoneOutlined,
    FileProtectOutlined,
    DollarOutlined,
    ClockCircleOutlined,
    EnvironmentOutlined,
    BankOutlined,
    SolutionOutlined,
    TeamOutlined,
    ToolOutlined,
    ExperimentOutlined,
    DatabaseOutlined,
    ProfileOutlined,
    FundOutlined,
    InboxOutlined,
    ReconciliationOutlined,
    CopyOutlined,
    SearchOutlined,
    CloudUploadOutlined,
    InboxOutlined as InboxUploadOutlined,
    LoadingOutlined,
    DeleteOutlined,
} from '@ant-design/icons';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import PDFViewerModal from '../Components/pdf/PDFViewerModal';
import MyButton from '../Components/Button/MyButton';
import MyInput from '../Components/Input/MyInput';
import ProjectErrorCard from '../Components/Projects/ProjectErrorCard';

const { Title, Text, Paragraph } = Typography;

// ─── Color + Icon palette for type_summary (20 items) ───
const TYPE_PALETTE = [
    { bg: 'rgba(var(--primary-color), 0.10)', color: 'rgb(var(--primary-color))', icon: <FileTextOutlined /> },
    { bg: '#FFF7ED', color: '#EA580C', icon: <EditOutlined /> },
    { bg: '#EFF6FF', color: '#2563EB', icon: <MailOutlined /> },
    { bg: '#F0FDF4', color: '#16A34A', icon: <SafetyCertificateOutlined /> },
    { bg: '#FAF5FF', color: '#9333EA', icon: <SolutionOutlined /> },
    { bg: '#FEF2F2', color: '#DC2626', icon: <ShoppingOutlined /> },
    { bg: '#FFFBEB', color: '#D97706', icon: <DollarOutlined /> },
    { bg: '#F0F9FF', color: '#0284C7', icon: <FileProtectOutlined /> },
    { bg: '#FDF4FF', color: '#C026D3', icon: <EnvironmentOutlined /> },
    { bg: '#F7FEE7', color: '#65A30D', icon: <ClockCircleOutlined /> },
    { bg: '#FFF1F2', color: '#E11D48', icon: <FileDoneOutlined /> },
    { bg: '#ECFDF5', color: '#059669', icon: <BankOutlined /> },
    { bg: '#EEF2FF', color: '#4F46E5', icon: <TeamOutlined /> },
    { bg: '#FEF9C3', color: '#A16207', icon: <ToolOutlined /> },
    { bg: '#F5F3FF', color: '#7C3AED', icon: <ExperimentOutlined /> },
    { bg: '#E0F2FE', color: '#0369A1', icon: <DatabaseOutlined /> },
    { bg: '#FCE7F3', color: '#DB2777', icon: <ProfileOutlined /> },
    { bg: '#DBEAFE', color: '#2563EB', icon: <FundOutlined /> },
    { bg: '#D1FAE5', color: '#047857', icon: <InboxOutlined /> },
    { bg: '#FDE68A', color: '#92400E', icon: <ReconciliationOutlined /> },
];

// ─── Highlight matching search text ───
const HighlightText = ({ text, search }) => {
    if (!search?.trim() || !text) return typeof text === 'string' ? text : null;
    const str = String(text);
    const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(${escaped})`, 'gi');
    const parts = str.split(regex);
    return (
        <>
            {parts.map((part, i) =>
                part.toLowerCase() === search.trim().toLowerCase() ? (
                    <span key={i} className="bg-primary/20 text-primary rounded-sm px-0.5 font-semibold">{part}</span>
                ) : (
                    part
                )
            )}
        </>
    );
};

// ─── Helper: check if document matches search (only visible text) ───
const docMatchesSearch = (doc, term) => {
    if (!term.trim()) return true;
    const t = term.trim().toLowerCase();
    const SKIP = new Set(['stamps', 'seals', 'signatures', 'copy_indicators', 'logos', 'stamps_per_page', 'copy_reason', 'copy_confidence', 'classification_method', 'classification_confidence']);

    const check = (val, key) => {
        if (key && SKIP.has(key)) return false;
        if (typeof val === 'string') return val.toLowerCase().includes(t);
        if (typeof val === 'number') return String(val).includes(t);
        if (Array.isArray(val)) return val.some(item => check(item));
        if (val && typeof val === 'object') return Object.entries(val).some(([k, v]) => check(v, k));
        return false;
    };
    return check(doc);
};

// ─── Helper: detect stringified Python/JSON arrays/objects ───
const looksLikeSerialized = (val) => {
    if (typeof val !== 'string') return false;
    const t = val.trim();
    return (t.startsWith('[{') || t.startsWith("['") || t.startsWith('[\"')
        || (t.startsWith('{') && t.endsWith('}')));
};

const ProjectDetailsPage = () => {
    const { jobId } = useParams();
    const navigate = useNavigate();
    const location = useLocation();

    // Warnings passed from NewProjectPage via navigate state (shown once, dismissed by user)
    const [navWarnings, setNavWarnings] = useState(location.state?.warnings || []);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [results, setResults] = useState(null);
    const [selectedCategory, setSelectedCategory] = useState(null);
    const [pdfModalVisible, setPdfModalVisible] = useState(false);
    const [selectedDocument, setSelectedDocument] = useState(null);
    // State for expandable sections (generic)
    const [expandedSections, setExpandedSections] = useState({});
    const [categorySearch, setCategorySearch] = useState('');

    // Add more documents state
    const [addFiles, setAddFiles] = useState([]);
    const [addUploading, setAddUploading] = useState(false);
    const [addProgress, setAddProgress] = useState(0);
    const [addProgressLabel, setAddProgressLabel] = useState('');

    // Stamp detail modal state
    const [stampModalVisible, setStampModalVisible] = useState(false);
    const [stampModalData, setStampModalData] = useState(null);
    const [warnModalVisible, setWarnModalVisible] = useState(false);

    // Refs for category cards
    const categoryRefs = useRef({});

    // ─── Fetch results on mount ───
    useEffect(() => {
        if (jobId) fetchResults();
    }, [jobId]);

    // Default-select "Final LC" if it exists, otherwise first category
    useEffect(() => {
        if (!results) return;
        if (results.consolidated_lcs?.length > 0) {
            setSelectedCategory('final_lc');
        } else {
            const cats = getCategoryConfig();
            const firstWithDocs = cats.find(c => c.count > 0);
            setSelectedCategory(firstWithDocs?.key || cats[0]?.key || null);
        }
    }, [results]);

    // Reset expanded sections and search when category changes
    useEffect(() => {
        setExpandedSections({});
        setCategorySearch('');
    }, [selectedCategory]);

    const fetchResults = async () => {
        try {
            setLoading(true);
            setError(null);
            const response = await fetch(`${import.meta.env.VITE_APP_API_BASE}/api/result/${jobId}`);
            if (!response.ok){
                // throw new Error('Failed to fetch results');
                const errorData = await response.json();
                // console.log(errorData, 'API Response');
                setError(errorData.error || 'Failed to fetch results');
            }
            else {
                const data = await response.json();
                setResults(data);
            }
        } catch (err) {
            console.log(err);
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    // ─── Add more documents handler ───
    const STAGE_PROGRESS = { upload: 5, extraction: 15, ocr: 35, classification: 55, stamps: 80, extraction_fields: 90, summary: 95 };

    const addDocumentsToJob = async () => {
        if (!addFiles.length || !jobId) return;
        const formData = new FormData();
        addFiles.forEach((f) => formData.append('files', f));

        setAddUploading(true);
        setAddProgress(5);
        setAddProgressLabel('uploading');

        try {
            const resp = await fetch(`${import.meta.env.VITE_APP_API_BASE}/api/upload/${jobId}`, {
                method: 'POST',
                body: formData,
            });
            if (!resp.ok) {
                const err = await resp.json();
                throw new Error(err.error || 'Upload failed');
            }
            message.success('Documents added — reprocessing all files...');
            setAddFiles([]);

            // Poll for reprocessing completion
            const pollInterval = setInterval(async () => {
                try {
                    const statusResp = await fetch(`${import.meta.env.VITE_APP_API_BASE}/api/status/${jobId}`);
                    const statusData = await statusResp.json();

                    if (statusData.status === 'processing') {
                        const stage = statusData.current_stage || 'upload';
                        setAddProgress(STAGE_PROGRESS[stage] || 10);
                        setAddProgressLabel(stage.replace(/_/g, ' '));
                    } else if (statusData.status === 'completed') {
                        clearInterval(pollInterval);
                        setAddProgress(100);
                        setAddProgressLabel('complete');
                        setAddUploading(false);
                        message.success('Reprocessing complete!');
                        fetchResults();
                    } else if (statusData.status === 'failed') {
                        clearInterval(pollInterval);
                        setAddUploading(false);
                        message.error(statusData.message || 'Reprocessing failed');
                    }
                } catch {
                    // keep polling
                }
            }, 2500);
        } catch (err) {
            message.error('Add documents failed: ' + err.message);
            setAddUploading(false);
        }
    };

    const removeAddFile = (index) => {
        setAddFiles((prev) => prev.filter((_, i) => i !== index));
    };

    // ─── Open stamp detail modal ───
    const openStampDetail = (doc) => {
        const data = doc.data || {};
        setStampModalData({
            title: doc.document_title || data.document_title || doc.object_type || 'Document',
            pages: doc.page_reference || '?',
            stamps: data.stamps || doc.stamps || [],
            seals: data.seals || doc.seals || [],
            signatures: data.signatures || doc.signatures || [],
            copy_indicators: data.copy_indicators || doc.copy_indicators || [],
            logos: data.logos || doc.logos || [],
        });
        setStampModalVisible(true);
    };

    // ─── Toggle expandable section ───
    const toggleSection = (key) => {
        setExpandedSections(prev => ({ ...prev, [key]: !prev[key] }));
    };

    // ─── Build category boxes from API data ───
    const getCategoryConfig = () => {
        if (!results) return [];

        const cats = [
            {
                key: 'lc',
                title: 'Letter of Credit',
                icon: <FileTextOutlined />,
                count: results.lcs_found || 0,
            },
            {
                key: 'amendment',
                title: 'Amendments',
                icon: <EditOutlined />,
                count: results.amendments_found || 0,
            },
            {
                key: 'final_lc',
                title: 'Final LC',
                icon: <MergeCellsOutlined />,
                count: results.consolidated_lcs?.length || 0,
            },
            {
                key: 'supporting',
                title: 'Supporting Docs',
                icon: <ContainerOutlined />,
                count: results.supporting_docs_found || 0,
            },
            {
                key: 'unclassified',
                title: 'Alien Docs',
                icon: <QuestionCircleOutlined />,
                count: results.unclassified_docs || 0,
            },
        ];

        return cats;
    };

    // ─── Get documents for a category ───
    const getDocumentsForCategory = (categoryKey) => {
        if (!results) return [];
        if (categoryKey === 'final_lc') {
            return results.consolidated_lcs || [];
        }
        // Filter documents array by category
        return (results.documents || []).filter(doc => {
            if (categoryKey === 'unclassified' || categoryKey === 'alien_doc') {
                return doc.category === 'unclassified' || doc.category === 'unidentified' || doc.category === 'alien_doc'
            }
            return doc.category === categoryKey;
        });
    };

    // ─── Handle viewing PDF ───
    const handleViewPDF = (document) => {
        setSelectedDocument(document);
        setPdfModalVisible(true);
    };

    // ─── Render a key-value info box ───
    const renderInfoBox = (label, value, icon) => {
        if (value === null || value === undefined || value === '') return null;
        // Skip objects/arrays and stringified Python lists/dicts
        if (typeof value === 'object' || looksLikeSerialized(value)) return null;
        return (
            <div className="p-3 bg-primary/5 rounded-lg border border-primary/20">
                <div className="flex items-center gap-2 mb-1">
                    {icon && <span className="text-primary">{icon}</span>}
                    <Text className="text-xs text-gray-500">{label}</Text>
                </div>
                <Paragraph className="!mb-0 font-semibold text-primary text-sm" ellipsis={categorySearch ? false : { rows: 2, expandable: true }}>
                    <HighlightText text={String(value)} search={categorySearch} />
                </Paragraph>
            </div>
        );
    };

    // ─── Generic expandable list ───
    const renderExpandableList = (items, renderItem, sectionKey, limit = 8) => {
        if (!items || items.length === 0) return null;
        const expanded = expandedSections[sectionKey];
        const visible = expanded ? items : items.slice(0, limit);
        const hasMore = items.length > limit;

        return (
            <div>
                <div className="space-y-2">
                    {visible.map((item, idx) => renderItem(item, idx))}
                </div>
                {hasMore && (
                    <div className="flex justify-center mt-3">
                        <Button
                            type="link"
                            size="small"
                            onClick={() => toggleSection(sectionKey)}
                            className="text-primary font-semibold p-0"
                            icon={expanded ? <MinusOutlined /> : <PlusOutlined />}
                        >
                            {expanded ? 'View Less' : `View More +${items.length - limit}`}
                        </Button>
                    </div>
                )}
            </div>
        );
    };

    // ════════════════════════════════════════════════════
    // CARD RENDERERS
    // ════════════════════════════════════════════════════

    // ─── Shared: mismatch / duplicate / not-selected status block ───
    const renderDocStatusTag = (doc) => {
        if (doc.amendment_duplicate_skipped) {
            return (
                <div className="mt-2">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold uppercase bg-red-600 text-white">
                        🚫 Duplicate — Skipped
                    </span>
                    {doc.amendment_duplicate_notice && (
                        <div className="mt-1 text-[11px] text-red-500 pl-2 border-l-2 border-red-300">
                            {doc.amendment_duplicate_notice}
                        </div>
                    )}
                </div>
            );
        }
        if (doc.lc_not_selected) {
            const ref = doc.lc_not_selected_notice || (doc.not_selected_lc ? `LC: ${doc.not_selected_lc}` : '');
            return (
                <div className="mt-2">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold uppercase bg-amber-100 text-amber-800 border border-amber-300">
                        📋 Not Selected
                    </span>
                    {ref && <div className="mt-1 text-[11px] text-amber-700 pl-2 border-l-2 border-amber-300">{ref}</div>}
                </div>
            );
        }
        if (doc.lc_mismatch || doc.amendment_lc_mismatch) {
            const notice = doc.amendment_lc_mismatch_notice;
            const ref = notice
                || (doc.referenced_lc && doc.expected_lc ? `References LC: ${doc.referenced_lc} — Expected: ${doc.expected_lc}`
                : doc.referenced_lc ? `References LC: ${doc.referenced_lc}` : '');
            return (
                <div className="mt-2">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold uppercase bg-red-50 text-red-700 border border-red-300">
                        ⚠ Not Related
                    </span>
                    {ref && <div className="mt-1 text-[11px] text-red-600 pl-2 border-l-2 border-red-300">{ref}</div>}
                </div>
            );
        }
        return null;
    };

    // ─── Shared: copy status tag (all 3 variants) ───
    const renderCopyTag = (doc) => {
        const cs = doc.copy_status || doc.data?.copy_status || '';
        const cl = doc.copy_label || doc.data?.copy_label || '';
        if (!cs || cs === 'unknown') return null;
        const color = cs === 'original' ? 'green' : cs === 'non_negotiable_copy' ? 'gold' : cs === 'copy' ? 'blue' : '';
        const label = cl || cs.replace(/_/g, ' ');
        return <Tag color={color} className="text-xs font-semibold uppercase">{label}</Tag>;
    };

    // ─── LC Card ───
    const renderLCCard = (doc, index) => {
        const data = doc.data || {};
        const fieldsExpanded = expandedSections[`lc-${index}-fields`];

        // Collect all data fields for display (exclude meta keys + arrays/objects)
        const EXCLUDED_KEYS = new Set([
            'document_category', 'document_type', 'classification_confidence',
            'has_stamps', 'stamp_details', 'swift_format', 'text_preview',
            'classification_method', 'stamps', 'seals', 'signatures',
            'copy_indicators', 'logos', 'stamps_per_page', 'amendment_changes',
            'copy_status', 'copy_label', 'copy_confidence', 'copy_reason',
            'document_title', 'has_signatures', 'marking_status',
        ]);
        const displayFields = Object.entries(data).filter(([key, value]) =>
            !EXCLUDED_KEYS.has(key) && value !== null && value !== undefined
            && typeof value !== 'object' && !looksLikeSerialized(value)
        );

        const lcFlagged = doc.lc_mismatch || doc.amendment_lc_mismatch || doc.amendment_duplicate_skipped || doc.lc_not_selected;
        return (
            <Card
                key={index}
                className="mb-4 shadow-md hover:shadow-lg transition-all border-2 border-primary/20 rounded-xl overflow-hidden"
                style={lcFlagged ? { opacity: 0.8, borderLeftColor: doc.amendment_duplicate_skipped ? '#dc2626' : doc.lc_not_selected ? '#f59e0b' : '#ef4444', borderLeftWidth: 4 } : undefined}
            >
                {/* Header */}
                <div className="bg-gradient-to-r from-primary to-primary/80 -mx-6 -mt-6 px-6 py-4 mb-4">
                    <div className="flex justify-between items-start">
                        <div>
                            <div className="flex items-center gap-2 mb-2 flex-wrap">
                                <Tag style={{ background: 'rgb(var(--primary-text-color))' }} className="text-primary font-semibold">
                                    {data.document_type || doc.object_type}
                                </Tag>
                                {renderCopyTag(doc)}
                            </div>
                            <Title level={4} className="!text-textPrimary !mb-1">
                                LC: <HighlightText text={data.DC_Number || 'N/A'} search={categorySearch} />
                            </Title>
                            <Text className="text-textPrimary/80 text-sm">
                                Page: {doc.page_reference} • {doc.page_count} page(s)
                            </Text>
                            {renderDocStatusTag(doc)}
                        </div>
                        <MyButton
                            className="!bg-textPrimary !text-primary hover:!bg-textPrimary/90 !border-0"
                            onClick={() => handleViewPDF(doc)}
                        >
                            <EyeOutlined /> View PDF
                        </MyButton>
                    </div>
                </div>

                {/* Key Info */}
                <Row gutter={[16, 16]} className="mb-4">
                    {data.Date_of_Issue && (
                        <Col xs={24} sm={12}>
                            {renderInfoBox('Date of Issue', data.Date_of_Issue, <CalendarOutlined />)}
                        </Col>
                    )}
                    {data.Applicant && (
                        <Col xs={24} sm={12}>
                            {renderInfoBox('Applicant', data.Applicant, <UserOutlined />)}
                        </Col>
                    )}
                    {data.Beneficiary && (
                        <Col xs={24}>
                            {renderInfoBox('Beneficiary', data.Beneficiary, <GlobalOutlined />)}
                        </Col>
                    )}
                    {data.Amount && (
                        <Col xs={24} sm={12}>
                            {renderInfoBox('Amount', data.Amount, <DollarOutlined />)}
                        </Col>
                    )}
                    {data.Form_of_Credit && (
                        <Col xs={24} sm={12}>
                            {renderInfoBox('Form of Credit', data.Form_of_Credit, <FileProtectOutlined />)}
                        </Col>
                    )}
                </Row>

                {/* All Fields - Expandable */}
                {displayFields.length > 0 && (
                    <div className="mb-4">
                        <Divider orientation="left" className="!border-primary !text-primary font-semibold !mb-3">
                            LC Fields ({displayFields.length})
                        </Divider>
                        <Descriptions bordered size="small" column={1} labelStyle={{ minWidth: 250 }}>
                            {displayFields.slice(0, fieldsExpanded ? undefined : 10).map(([key, value]) => (
                                <Descriptions.Item
                                    key={key}
                                    label={<Text strong className="text-xs">{key.replace(/_/g, ' ')}</Text>}
                                >
                                    <Paragraph className="!mb-0 text-xs" ellipsis={categorySearch ? false : { rows: 2, expandable: true }}>
                                        <HighlightText text={String(value)} search={categorySearch} />
                                    </Paragraph>
                                </Descriptions.Item>
                            ))}
                        </Descriptions>
                        {displayFields.length > 10 && (
                            <div className="text-center mt-2">
                                <Button
                                    type="link"
                                    size="small"
                                    onClick={() => toggleSection(`lc-${index}-fields`)}
                                    className="text-primary font-semibold"
                                    icon={fieldsExpanded ? <MinusOutlined /> : <PlusOutlined />}
                                >
                                    {fieldsExpanded ? 'View Less' : `View More +${displayFields.length - 10}`}
                                </Button>
                            </div>
                        )}
                    </div>
                )}

                {/* Stamps */}
                {doc.has_stamps && doc.stamp_details && (
                    <div className="mt-3 p-3 bg-yellow-50 rounded-lg border border-yellow-200">
                        <Text className="text-xs text-yellow-700 font-semibold">Stamps Detected:</Text>
                        <Text className="text-xs text-yellow-600 block mt-1">{doc.stamp_details}</Text>
                    </div>
                )}

                {/* Confidence bar */}
                <div className="mt-3 flex items-center gap-3">
                    <Text className="text-xs text-gray-400 flex-shrink-0">Confidence</Text>
                    <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                        <div
                            className={`h-full rounded-full transition-all ${
                                doc.classification_confidence >= 0.9 ? 'bg-green-500' :
                                doc.classification_confidence >= 0.7 ? 'bg-orange-400' : 'bg-red-400'
                            }`}
                            style={{ width: `${(doc.classification_confidence * 100).toFixed(0)}%` }}
                        />
                    </div>
                    <span className={`text-xs font-bold ${
                        doc.classification_confidence >= 0.9 ? 'text-green-600' :
                        doc.classification_confidence >= 0.7 ? 'text-orange-500' : 'text-red-500'
                    }`}>
                        {(doc.classification_confidence * 100).toFixed(0)}%
                    </span>
                </div>
            </Card>
        );
    };

    // ─── Amendment Card ───
    const renderAmendmentCard = (doc, index) => {
        const data = doc.data || {};
        const amendFlagged = doc.lc_mismatch || doc.amendment_lc_mismatch || doc.amendment_duplicate_skipped || doc.lc_not_selected;

        return (
            <Card
                key={index}
                className="mb-4 shadow-md hover:shadow-lg transition-all border-2 border-primary/20 rounded-xl overflow-hidden"
                style={amendFlagged ? { opacity: 0.8, borderLeftColor: doc.amendment_duplicate_skipped ? '#dc2626' : doc.lc_not_selected ? '#f59e0b' : '#ef4444', borderLeftWidth: 4 } : undefined}
            >
                <div className="bg-gradient-to-r from-primary to-primary/80 -mx-6 -mt-6 px-6 py-4 mb-4">
                    <div className="flex justify-between items-start">
                        <div>
                            <div className="flex items-center gap-2 mb-2 flex-wrap">
                                <Tag style={{ background: 'rgb(var(--primary-text-color))' }} className="text-primary font-semibold">
                                    {data.document_type || doc.object_type}
                                </Tag>
                                {renderCopyTag(doc)}
                            </div>
                            <Title level={4} className="!text-textPrimary !mb-1">
                                Amendment #<HighlightText text={data.Amendment_Number || 'N/A'} search={categorySearch} />
                            </Title>
                            <Text className="text-textPrimary/80 text-sm">
                                LC: <HighlightText text={data.DC_Number || 'N/A'} search={categorySearch} /> • Page: {doc.page_reference}
                            </Text>
                            {renderDocStatusTag(doc)}
                        </div>
                        <MyButton
                            className="!bg-textPrimary !text-primary hover:!bg-textPrimary/90 !border-0"
                            onClick={() => handleViewPDF(doc)}
                        >
                            <EyeOutlined /> View PDF
                        </MyButton>
                    </div>
                </div>

                <Row gutter={[16, 16]} className="mb-4">
                    {data.Amendment_Date && (
                        <Col xs={24} sm={12}>
                            {renderInfoBox('Amendment Date', data.Amendment_Date, <CalendarOutlined />)}
                        </Col>
                    )}
                    <Col xs={24} sm={12}>
                        {renderInfoBox('Pages', `${doc.page_count} page(s)`, <FileTextOutlined />)}
                    </Col>
                    {data.Reference && (
                        <Col xs={24} sm={12}>
                            {renderInfoBox('Reference', data.Reference, <CopyOutlined />)}
                        </Col>
                    )}
                    {data.Purpose_of_Message && (
                        <Col xs={24} sm={12}>
                            {renderInfoBox('Purpose', data.Purpose_of_Message, <ProfileOutlined />)}
                        </Col>
                    )}
                </Row>

                {/* Amendment Details */}
                {data.Additional_Conditions_Amendment && (
                    <div className="mb-3">
                        <Divider orientation="left" className="!border-primary !text-primary font-semibold !mb-2 text-xs">
                            Conditions Amendment
                        </Divider>
                        <div className="p-3 bg-primary/5 rounded-lg border border-primary/20">
                            <Paragraph className="!mb-0 text-xs text-gray-700" ellipsis={categorySearch ? false : { rows: 3, expandable: true }}>
                                <HighlightText text={data.Additional_Conditions_Amendment} search={categorySearch} />
                            </Paragraph>
                        </div>
                    </div>
                )}

                {data.Documents_Required_Amendment && (
                    <div className="mb-3">
                        <Divider orientation="left" className="!border-primary !text-primary font-semibold !mb-2 text-xs">
                            Documents Required Amendment
                        </Divider>
                        <div className="p-3 bg-primary/5 rounded-lg border border-primary/20">
                            <Paragraph className="!mb-0 text-xs text-gray-700" ellipsis={categorySearch ? false : { rows: 3, expandable: true }}>
                                <HighlightText text={data.Documents_Required_Amendment} search={categorySearch} />
                            </Paragraph>
                        </div>
                    </div>
                )}

                {data.Description_of_Goods_Additional && (
                    <div className="mb-3">
                        <Divider orientation="left" className="!border-primary !text-primary font-semibold !mb-2 text-xs">
                            Description of Goods Changes
                        </Divider>
                        <div className="p-3 bg-primary/5 rounded-lg border border-primary/20">
                            <Paragraph className="!mb-0 text-xs text-gray-700" ellipsis={categorySearch ? false : { rows: 3, expandable: true }}>
                                <HighlightText text={data.Description_of_Goods_Additional} search={categorySearch} />
                            </Paragraph>
                        </div>
                    </div>
                )}

                {data.Decrease_Amount && (
                    <div className="mt-2">
                        <Tag color="red" className="text-xs">Decrease Amount: {data.Decrease_Amount}</Tag>
                    </div>
                )}

                {/* Amendment Changes */}
                {data.amendment_changes?.length > 0 && (
                    <div className="mb-3">
                        <Divider orientation="left" className="!border-primary !text-primary font-semibold !mb-2 text-xs">
                            Changes ({data.amendment_changes.length})
                        </Divider>
                        <div className="space-y-2">
                            {data.amendment_changes.map((ch, ci) => {
                                const typeColors = {
                                    delete_replace: '#dc3545', replace: '#0d6efd', amount_change: '#198754',
                                    period_change: '#6f42c1', delete: '#dc3545', modify: '#fd7e14',
                                };
                                const color = typeColors[ch.change_type] || '#6c757d';
                                return (
                                    <div
                                        key={ci}
                                        className="p-3 bg-gray-50 rounded-lg border-l-[3px] border-gray-200 text-xs"
                                        style={{ borderLeftColor: color }}
                                    >
                                        <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                                            <span
                                                className="px-2 py-0.5 rounded text-[10px] font-bold text-white uppercase"
                                                style={{ background: color }}
                                            >
                                                {(ch.change_type || 'modify').replace(/_/g, ' ')}
                                            </span>
                                            <span className="font-semibold text-gray-700">
                                                <HighlightText text={ch.field} search={categorySearch} /> ({ch.swift_tag})
                                            </span>
                                            {ch.clause_number && (
                                                <Tag className="text-[10px] bg-gray-200 border-0">Clause {ch.clause_number}</Tag>
                                            )}
                                        </div>
                                        <Paragraph className="!mb-0 text-gray-600 leading-relaxed" ellipsis={categorySearch ? false : { rows: 3, expandable: true }}>
                                            <HighlightText text={ch.instruction} search={categorySearch} />
                                        </Paragraph>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}

                {/* Confidence bar */}
                <div className="mt-3 flex items-center gap-3">
                    <Text className="text-xs text-gray-400 flex-shrink-0">Confidence</Text>
                    <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                        <div
                            className={`h-full rounded-full transition-all ${
                                doc.classification_confidence >= 0.9 ? 'bg-green-500' :
                                doc.classification_confidence >= 0.7 ? 'bg-orange-400' : 'bg-red-400'
                            }`}
                            style={{ width: `${(doc.classification_confidence * 100).toFixed(0)}%` }}
                        />
                    </div>
                    <span className={`text-xs font-bold ${
                        doc.classification_confidence >= 0.9 ? 'text-green-600' :
                        doc.classification_confidence >= 0.7 ? 'text-orange-500' : 'text-red-500'
                    }`}>
                        {(doc.classification_confidence * 100).toFixed(0)}%
                    </span>
                </div>
            </Card>
        );
    };

    // ─── Supporting Document Card ───
    const renderSupportingCard = (doc, index) => {
        const data = doc.data || {};
        const docTitle = doc.document_title || data.document_title || '';
        const copyStatus = doc.copy_status || data.copy_status || '';
        const copyLabel = doc.copy_label || data.copy_label || '';
        const markingStatus = data.marking_status || doc.marking_status || '';
        const copyReason = doc.copy_reason || data.copy_reason || '';
        const suppFlagged = doc.lc_mismatch || doc.amendment_lc_mismatch || doc.amendment_duplicate_skipped || doc.lc_not_selected;

        // Categorized marks
        const docStamps = data.stamps || doc.stamps || [];
        const docSeals = data.seals || doc.seals || [];
        const docSignatures = data.signatures || doc.signatures || [];
        const docCopyIndicators = data.copy_indicators || doc.copy_indicators || [];
        const docLogos = data.logos || doc.logos || [];
        const totalMarks = docStamps.length + docSeals.length + docSignatures.length + docCopyIndicators.length + docLogos.length;

        // Copy status tag color
        const copyTagColor = copyStatus === 'original' ? 'green'
            : copyStatus === 'non_negotiable_copy' ? 'gold'
            : copyStatus === 'copy' ? 'blue' : '';

        // Marking status display
        const markingPill = markingStatus === 'stamped_and_signed'
            ? { label: 'Stamped & Signed', cls: 'bg-red-50 text-red-600 border-red-200' }
            : markingStatus === 'stamped_only'
            ? { label: 'Stamped', cls: 'bg-red-50 text-red-600 border-red-200' }
            : markingStatus === 'signed_only'
            ? { label: 'Signed', cls: 'bg-blue-50 text-blue-600 border-blue-200' }
            : null;

        return (
            <Card
                key={index}
                className="mb-4 shadow-sm hover:shadow-md transition-all border border-primary/20 rounded-lg"
                style={suppFlagged ? { opacity: 0.8, borderLeftColor: doc.amendment_duplicate_skipped ? '#dc2626' : doc.lc_not_selected ? '#f59e0b' : '#ef4444', borderLeftWidth: 4 } : undefined}
            >
                <div className="flex justify-between items-start">
                    <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2 flex-wrap">
                            <Tag style={{ background: 'rgba(var(--primary-color), 0.1)' }} className="text-primary border-primary/30 font-semibold">
                                {doc.object_type}
                            </Tag>
                            <Text className="text-xs text-gray-500">Page: {doc.page_reference}</Text>
                            <Text className="text-xs text-gray-500">• {doc.page_count} page(s)</Text>
                            {copyStatus && copyStatus !== 'unknown' && (
                                <Tag color={copyTagColor} className="text-xs font-semibold uppercase">
                                    {copyLabel || copyStatus.replace(/_/g, ' ')}
                                </Tag>
                            )}
                            {markingPill && (
                                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${markingPill.cls}`}>
                                    {markingPill.label}
                                </span>
                            )}
                        </div>
                        {docTitle && (
                            <Text className="text-sm font-semibold text-gray-800 block mb-1">
                                <HighlightText text={docTitle} search={categorySearch} />
                            </Text>
                        )}
                        <Text className="text-sm text-gray-600 block mb-2">
                            Source: <HighlightText text={doc.source_file} search={categorySearch} />
                        </Text>
                        {data.text_preview && (
                            <Paragraph className="!mb-0 text-sm text-gray-500" ellipsis={categorySearch ? false : { rows: 2, expandable: true }}>
                                <HighlightText text={data.text_preview} search={categorySearch} />
                            </Paragraph>
                        )}
                        {renderDocStatusTag(doc)}
                    </div>
                    <MyButton
                        size="small"
                        className="!py-1 !px-3 ml-3 flex-shrink-0"
                        onClick={() => handleViewPDF(doc)}
                    >
                        <EyeOutlined /> View PDF
                    </MyButton>
                </div>

                {/* Categorized marks row */}
                {totalMarks > 0 && (
                    <div className="mt-3 flex items-center gap-2 flex-wrap">
                        <Text className="text-xs text-gray-500 font-medium">Marks:</Text>
                        {docStamps.length > 0 && (
                            <span className="inline-block px-2 py-0.5 rounded text-[10px] font-semibold bg-red-50 text-red-600 border border-red-200">
                                {docStamps.length} Stamp{docStamps.length > 1 ? 's' : ''}
                            </span>
                        )}
                        {docSeals.length > 0 && (
                            <span className="inline-block px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                                {docSeals.length} Seal{docSeals.length > 1 ? 's' : ''}
                            </span>
                        )}
                        {docSignatures.length > 0 && (
                            <span className="inline-block px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-50 text-blue-600 border border-blue-200">
                                {docSignatures.length} Signature{docSignatures.length > 1 ? 's' : ''}
                            </span>
                        )}
                        {docCopyIndicators.length > 0 && (
                            <span className="inline-block px-2 py-0.5 rounded text-[10px] font-semibold bg-green-50 text-green-600 border border-green-200">
                                {docCopyIndicators.length} Copy Mark{docCopyIndicators.length > 1 ? 's' : ''}
                            </span>
                        )}
                        {docLogos.length > 0 && (
                            <span className="inline-block px-2 py-0.5 rounded text-[10px] font-semibold bg-gray-100 text-gray-500 border border-gray-200">
                                {docLogos.length} Logo{docLogos.length > 1 ? 's' : ''}
                            </span>
                        )}
                        <button
                            onClick={() => openStampDetail(doc)}
                            className="text-[11px] text-primary font-semibold underline bg-transparent border-0 cursor-pointer hover:text-primary/80"
                        >
                            View Details
                        </button>
                    </div>
                )}

                {/* Copy reason */}
                {copyReason && typeof copyReason === 'string' && (
                    <div className="mt-2">
                        <Text className="text-[11px] text-gray-400">Copy detection: </Text>
                        <Text className="text-[11px] text-gray-500">{copyReason.substring(0, 150)}</Text>
                    </div>
                )}

                {/* Confidence bar */}
                <div className="mt-2 flex items-center gap-3">
                    <Text className="text-xs text-gray-400 flex-shrink-0">Confidence</Text>
                    <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                        <div
                            className={`h-full rounded-full transition-all ${
                                doc.classification_confidence >= 0.9 ? 'bg-green-500' :
                                doc.classification_confidence >= 0.7 ? 'bg-orange-400' : 'bg-red-400'
                            }`}
                            style={{ width: `${(doc.classification_confidence * 100).toFixed(0)}%` }}
                        />
                    </div>
                    <span className={`text-xs font-bold ${
                        doc.classification_confidence >= 0.9 ? 'text-green-600' :
                        doc.classification_confidence >= 0.7 ? 'text-orange-500' : 'text-red-500'
                    }`}>
                        {(doc.classification_confidence * 100).toFixed(0)}%
                    </span>
                </div>
            </Card>
        );
    };

    // ─── Unclassified / Alien Doc Card ───
    const renderAlienCard = (doc, index) => {
        const data = doc.data || {};
        const alienFlagged = doc.lc_mismatch || doc.amendment_lc_mismatch || doc.amendment_duplicate_skipped || doc.lc_not_selected;

        return (
            <Card
                key={index}
                className="mb-4 shadow-sm hover:shadow-md transition-all border border-gray-300 rounded-lg bg-gray-50"
                style={alienFlagged ? { opacity: 0.8, borderLeftColor: doc.amendment_duplicate_skipped ? '#dc2626' : doc.lc_not_selected ? '#f59e0b' : '#ef4444', borderLeftWidth: 4 } : undefined}
            >
                <div className="flex justify-between items-start">
                    <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2 flex-wrap">
                            <Tag style={{ background: '#E5E7EB', color: '#4B5563' }} className="border-gray-300">
                                {doc.object_type || 'Unclassified'}
                            </Tag>
                            <Text className="text-xs text-gray-500">Page: {doc.page_reference}</Text>
                            {renderCopyTag(doc)}
                        </div>
                        <Text className="text-sm text-gray-600 mb-2 block">
                            Source: <HighlightText text={doc.source_file} search={categorySearch} />
                        </Text>
                        {data.text_preview && (
                            <Paragraph className="!mb-0 text-xs text-gray-500" ellipsis={categorySearch ? false : { rows: 2, expandable: true }}>
                                <HighlightText text={data.text_preview} search={categorySearch} />
                            </Paragraph>
                        )}
                        {renderDocStatusTag(doc)}
                    </div>
                    <MyButton
                        size="small"
                        className="!py-1 !px-3 ml-3 flex-shrink-0"
                        onClick={() => handleViewPDF(doc)}
                    >
                        <EyeOutlined /> View PDF
                    </MyButton>
                </div>
            </Card>
        );
    };

    // ─── Consolidated / Final LC Card ───
    const renderConsolidatedLCCard = (doc, index) => {
        const fields = doc.consolidated_fields || {};

        // Gather simple fields (non-array, with primitive value, no serialized data)
        const CONSOLIDATED_SKIP = new Set([
            'amendment_changes', 'stamps', 'seals', 'signatures',
            'copy_indicators', 'logos', 'stamps_per_page', 'Description_of_Goods',
        ]);
        const simpleFields = Object.entries(fields).filter(
            ([key, val]) => !CONSOLIDATED_SKIP.has(key)
                && !Array.isArray(val) && typeof val === 'object' && val !== null
                && 'value' in val && typeof val.value !== 'object'
                && !looksLikeSerialized(val.value)
        );
        // Array fields
        const descriptionOfGoods = fields.Description_of_Goods || [];
        const additionalConditions = doc.additional_conditions || [];
        const documentsRequired = doc.documents_required || [];
        const amendmentsSummary = doc.amendments_summary || [];

        return (
            <Card
                key={index}
                className="mb-4 shadow-md hover:shadow-lg transition-all border-2 border-primary/20 rounded-xl overflow-hidden"
            >
                {/* Header */}
                <div className="bg-gradient-to-r from-primary to-primary/80 -mx-6 -mt-6 px-6 py-4">
                    <Tag style={{ background: 'rgb(var(--primary-text-color))' }} className="text-primary font-semibold mb-2">
                        CONSOLIDATED LC (FINAL)
                    </Tag>
                    <Title level={4} className="!text-textPrimary !m-0">
                        LC: <HighlightText text={doc.lc_number} search={categorySearch} />
                    </Title>
                </div>

                {/* Stat Strip */}
                <div className="grid grid-cols-4 -mx-6 mb-4 border-b border-gray-100">
                    <div className="flex flex-col items-center justify-center py-3 px-2 gap-0.5 border-r border-gray-100">
                        <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center mb-1">
                            <CalendarOutlined className="text-primary text-sm" />
                        </div>
                        <span className="text-[13px] font-bold text-gray-800 leading-tight text-center">
                            {doc.original_issue_date || '—'}
                        </span>
                        <span className="text-[10px] text-gray-400 uppercase tracking-wide">Issue Date</span>
                    </div>
                    <div className="flex flex-col items-center justify-center py-3 px-2 gap-0.5 border-r border-gray-100">
                        <div className="w-7 h-7 rounded-lg bg-orange-50 flex items-center justify-center mb-1">
                            <EditOutlined className="text-orange-500 text-sm" />
                        </div>
                        <span className="text-[20px] font-bold text-orange-500 leading-tight">
                            {doc.amendments_applied ?? 0}
                        </span>
                        <span className="text-[10px] text-gray-400 uppercase tracking-wide">Amendments</span>
                    </div>
                    <div className="flex flex-col items-center justify-center py-3 px-2 gap-0.5 border-r border-gray-100">
                        <div className="w-7 h-7 rounded-lg bg-blue-50 flex items-center justify-center mb-1">
                            <FileTextOutlined className="text-blue-500 text-sm" />
                        </div>
                        <span className="text-[20px] font-bold text-blue-500 leading-tight">
                            {additionalConditions.length}
                        </span>
                        <span className="text-[10px] text-gray-400 uppercase tracking-wide">Conditions</span>
                    </div>
                    <div className="flex flex-col items-center justify-center py-3 px-2 gap-0.5">
                        <div className="w-7 h-7 rounded-lg bg-purple-50 flex items-center justify-center mb-1">
                            <FileDoneOutlined className="text-purple-500 text-sm" />
                        </div>
                        <span className="text-[20px] font-bold text-purple-500 leading-tight">
                            {documentsRequired.length}
                        </span>
                        <span className="text-[10px] text-gray-400 uppercase tracking-wide">Docs Required</span>
                    </div>
                </div>

                {/* Key Info Grid */}
                <Row gutter={[16, 16]} className="mb-4">
                    {fields.Applicant?.value && (
                        <Col xs={24} md={12}>
                            {renderInfoBox('Applicant', fields.Applicant.value, <UserOutlined />)}
                        </Col>
                    )}
                    {fields.Beneficiary?.value && (
                        <Col xs={24} md={12}>
                            {renderInfoBox('Beneficiary', fields.Beneficiary.value, <GlobalOutlined />)}
                        </Col>
                    )}
                    {fields.Amount?.value && (
                        <Col xs={24} sm={12} md={8}>
                            <div className="p-3 bg-primary/5 rounded-lg border border-primary/20">
                                <Text className="text-xs text-gray-500 block mb-1">Amount</Text>
                                <Text className="font-semibold text-primary">{fields.Amount.value}</Text>
                                {fields.Amount.amended && <Tag color="orange" className="ml-2 text-xs">Amended</Tag>}
                            </div>
                        </Col>
                    )}
                    {fields.Date_of_Issue?.value && (
                        <Col xs={24} sm={12} md={8}>
                            {renderInfoBox('Date of Issue', fields.Date_of_Issue.value, <CalendarOutlined />)}
                        </Col>
                    )}
                    {fields.Date_Place_Expiry?.value && (
                        <Col xs={24} sm={12} md={8}>
                            {renderInfoBox('Expiry', fields.Date_Place_Expiry.value, <ClockCircleOutlined />)}
                        </Col>
                    )}
                </Row>

                {/* Simple Fields - Expandable */}
                {simpleFields.length > 0 && (
                    <div className="mb-4">
                        <Divider orientation="left" className="!border-primary !text-primary font-semibold !mb-3">
                            LC Fields ({simpleFields.length})
                        </Divider>
                        {renderExpandableList(
                            simpleFields,
                            ([key, field], idx) => (
                                <div key={idx} className="p-2 bg-gray-50 rounded border border-gray-200 text-xs">
                                    <div className="flex items-start gap-2 justify-between">
                                        <div className="flex-1">
                                            <Text strong className="text-gray-600">{key.replace(/_/g, ' ')}</Text>
                                            {field.swift_field && (
                                                <Tag className="ml-2 text-xs" style={{ fontSize: '10px' }}>
                                                    {field.swift_field}
                                                </Tag>
                                            )}
                                            <Paragraph className="!mb-0 text-gray-700 mt-1" ellipsis={categorySearch ? false : { rows: 2, expandable: true }}>
                                                <HighlightText text={String(field.value)} search={categorySearch} />
                                            </Paragraph>
                                        </div>
                                        {field.amended && <Tag color="orange" className="text-xs flex-shrink-0">Amended</Tag>}
                                    </div>
                                </div>
                            ),
                            `consolidated-${index}-fields`,
                            10
                        )}
                    </div>
                )}

                {/* Description of Goods */}
                {descriptionOfGoods.length > 0 && (
                    <div className="mb-4">
                        <Divider orientation="left" className="!border-primary !text-primary font-semibold !mb-3">
                            Description of Goods ({descriptionOfGoods.length})
                        </Divider>
                        {renderExpandableList(
                            descriptionOfGoods,
                            (item, idx) => (
                                <div key={idx} className="p-2 bg-gray-50 rounded border border-gray-200 text-xs">
                                    <div className="flex items-start gap-2">
                                        {item.clause_number && (
                                            <Tag style={{ background: 'rgb(var(--primary-color))', color: 'rgb(var(--primary-text-color))' }} className="text-xs flex-shrink-0">
                                                #{item.clause_number}
                                            </Tag>
                                        )}
                                        <Paragraph className="!mb-0 flex-1 text-gray-700" ellipsis={categorySearch ? false : { rows: 3, expandable: true }}>
                                            <HighlightText text={item.text} search={categorySearch} />
                                        </Paragraph>
                                    </div>
                                    {item.amended && <Tag color="orange" className="mt-1 text-xs">Amended</Tag>}
                                </div>
                            ),
                            `consolidated-${index}-goods`,
                            8
                        )}
                    </div>
                )}

                {/* Additional Conditions */}
                {additionalConditions.length > 0 && (
                    <div className="mb-4">
                        <Divider orientation="left" className="!border-primary !text-primary font-semibold !mb-3">
                            Additional Conditions ({additionalConditions.length})
                        </Divider>
                        {renderExpandableList(
                            additionalConditions,
                            (condition, idx) => (
                                <div key={idx} className="p-2 bg-gray-50 rounded border border-gray-200 text-xs">
                                    <div className="flex items-start gap-2">
                                        <Tag style={{ background: 'rgb(var(--primary-color))', color: 'rgb(var(--primary-text-color))' }} className="text-xs flex-shrink-0">
                                            #{condition.clause_number}
                                        </Tag>
                                        <Paragraph className="!mb-0 flex-1 text-gray-700" ellipsis={categorySearch ? false : { rows: 2, expandable: true }}>
                                            <HighlightText text={condition.text} search={categorySearch} />
                                        </Paragraph>
                                    </div>
                                    <div className="flex gap-1 mt-1">
                                        {condition.amended && <Tag color="orange" className="text-xs">Amended</Tag>}
                                        {condition.amended_by?.map((a, ai) => (
                                            <Tooltip key={ai} title={a.change_description}>
                                                <Tag color="blue" className="text-xs cursor-pointer">Amend #{a.amendment_number}</Tag>
                                            </Tooltip>
                                        ))}
                                    </div>
                                </div>
                            ),
                            `consolidated-${index}-conditions`,
                            8
                        )}
                    </div>
                )}

                {/* Documents Required */}
                {documentsRequired.length > 0 && (
                    <div className="mb-4">
                        <Divider orientation="left" className="!border-primary !text-primary font-semibold !mb-3">
                            Documents Required ({documentsRequired.length})
                        </Divider>
                        {renderExpandableList(
                            documentsRequired,
                            (docReq, idx) => (
                                <div key={idx} className="p-2 bg-gray-50 rounded border border-gray-200 text-xs">
                                    <div className="flex items-start gap-2">
                                        <Tag style={{ background: 'rgb(var(--primary-color))', color: 'rgb(var(--primary-text-color))' }} className="text-xs flex-shrink-0">
                                            #{docReq.clause_number}
                                        </Tag>
                                        <Paragraph className="!mb-0 flex-1 text-gray-700" ellipsis={categorySearch ? false : { rows: 2, expandable: true }}>
                                            <HighlightText text={docReq.text} search={categorySearch} />
                                        </Paragraph>
                                    </div>
                                    <div className="flex gap-1 mt-1">
                                        {docReq.amended && <Tag color="orange" className="text-xs">Amended</Tag>}
                                        {docReq.amended_by?.map((a, ai) => (
                                            <Tooltip key={ai} title={a.change_description}>
                                                <Tag color="blue" className="text-xs cursor-pointer">Amend #{a.amendment_number}</Tag>
                                            </Tooltip>
                                        ))}
                                    </div>
                                </div>
                            ),
                            `consolidated-${index}-docsreq`,
                            8
                        )}
                    </div>
                )}

                {/* Amendment History */}
                {amendmentsSummary.length > 0 && (
                    <div className="mb-4">
                        <Divider orientation="left" className="!border-primary !text-primary font-semibold !mb-3">
                            Amendment History ({amendmentsSummary.length})
                        </Divider>
                        <div className="space-y-2">
                            {amendmentsSummary.map((amendment, idx) => (
                                <div key={idx} className="p-3 bg-gray-50 rounded-lg border border-gray-200">
                                    <div className="flex justify-between items-start mb-2">
                                        <Tag style={{ background: 'rgb(var(--primary-color))', color: 'rgb(var(--primary-text-color))' }} className="font-semibold">
                                            Amendment #{amendment.amendment_number}
                                        </Tag>
                                        <Text className="text-xs text-gray-500">
                                            {amendment.amendment_date} • Page: {amendment.page_reference}
                                        </Text>
                                    </div>
                                    {amendment.fields_changed && (
                                        <div className="flex flex-wrap gap-1">
                                            {amendment.fields_changed.map((field, fi) => (
                                                <Tag key={fi} color="blue" className="text-xs">{field}</Tag>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </Card>
        );
    };

    // ─── Render category documents ───
    const renderCategoryDocuments = (categoryKey) => {
        const allDocuments = getDocumentsForCategory(categoryKey);
        const documents = allDocuments.filter(doc => docMatchesSearch(doc, categorySearch));

        if (allDocuments.length === 0) {
            return (
                <Empty
                    description={`No documents found in this category`}
                    className="my-8"
                />
            );
        }

        if (documents.length === 0) {
            return (
                <Empty
                    description={`No documents match "${categorySearch}"`}
                    className="my-8"
                />
            );
        }

        return (
            <div className="space-y-4">
                {documents.map((doc, index) => {
                    if (categoryKey === 'lc') return renderLCCard(doc, index);
                    if (categoryKey === 'amendment') return renderAmendmentCard(doc, index);
                    if (categoryKey === 'supporting') return renderSupportingCard(doc, index);
                    if (categoryKey === 'unclassified') return renderAlienCard(doc, index);
                    if (categoryKey === 'final_lc') return renderConsolidatedLCCard(doc, index);
                    return null;
                })}
            </div>
        );
    };

    // ═══════════════════════════════════════════════════
    // SUMMARY POPOVER — dynamic type_summary
    // ═══════════════════════════════════════════════════
    const summaryContent = (
        <div className="max-w-lg">
            {results && (
                <div className="space-y-3">
                    {/* Top stats */}
                    <Row gutter={[12, 12]}>
                        <Col span={12}>
                            <div className="p-3 bg-primary/5 rounded-lg border border-primary/20">
                                <div className="flex items-center gap-2 mb-1">
                                    <FileSearchOutlined className="text-primary text-lg" />
                                    <Text className="text-xs text-gray-500">Total Pages</Text>
                                </div>
                                <div className="text-xl font-bold text-primary">
                                    {results.total_pages}
                                </div>
                            </div>
                        </Col>
                        <Col span={12}>
                            <div className="p-3 rounded-lg border" style={{ backgroundColor: '#F0FDF4', borderColor: '#BBF7D0' }}>
                                <div className="flex items-center gap-2 mb-1">
                                    <FileTextOutlined className="text-lg" style={{ color: '#16A34A' }} />
                                    <Text className="text-xs text-gray-500">LCs Found</Text>
                                </div>
                                <div className="text-xl font-bold" style={{ color: '#16A34A' }}>
                                    {results.lcs_found}
                                </div>
                            </div>
                        </Col>
                        <Col span={12}>
                            <div className="p-3 rounded-lg border" style={{ backgroundColor: '#FFF7ED', borderColor: '#FED7AA' }}>
                                <div className="flex items-center gap-2 mb-1">
                                    <EditOutlined className="text-lg" style={{ color: '#EA580C' }} />
                                    <Text className="text-xs text-gray-500">Amendments</Text>
                                </div>
                                <div className="text-xl font-bold" style={{ color: '#EA580C' }}>
                                    {results.amendments_found}
                                </div>
                            </div>
                        </Col>
                        <Col span={12}>
                            <div className="p-3 rounded-lg border" style={{ backgroundColor: '#EFF6FF', borderColor: '#BFDBFE' }}>
                                <div className="flex items-center gap-2 mb-1">
                                    <ContainerOutlined className="text-lg" style={{ color: '#2563EB' }} />
                                    <Text className="text-xs text-gray-500">Supporting Docs</Text>
                                </div>
                                <div className="text-xl font-bold" style={{ color: '#2563EB' }}>
                                    {results.supporting_docs_found}
                                </div>
                            </div>
                        </Col>
                        <Col span={12}>
                            <div className="p-3 rounded-lg border" style={{ backgroundColor: '#FAF5FF', borderColor: '#E9D5FF' }}>
                                <div className="flex items-center gap-2 mb-1">
                                    <MergeCellsOutlined className="text-lg" style={{ color: '#9333EA' }} />
                                    <Text className="text-xs text-gray-500">Consolidated</Text>
                                </div>
                                <div className="text-xl font-bold" style={{ color: '#9333EA' }}>
                                    {results.consolidated_lcs?.length || 0}
                                </div>
                            </div>
                        </Col>
                        <Col span={12}>
                            <div className="p-3 rounded-lg border" style={{ backgroundColor: '#F9FAFB', borderColor: '#E5E7EB' }}>
                                <div className="flex items-center gap-2 mb-1">
                                    <QuestionCircleOutlined className="text-lg" style={{ color: '#6B7280' }} />
                                    <Text className="text-xs text-gray-500">Alien Docs</Text>
                                </div>
                                <div className="text-xl font-bold" style={{ color: '#6B7280' }}>
                                    {results.unclassified_docs}
                                </div>
                            </div>
                        </Col>
                    </Row>

                    {/* Dynamic type_summary */}
                    {results.type_summary && Object.keys(results.type_summary).length > 0 && (
                        <div className="mt-3 pt-3 border-t border-gray-200">
                            <Text strong className="text-gray-700 block mb-2">Document Type Breakdown</Text>
                            <div className="grid grid-cols-2 gap-2 max-h-64 overflow-y-auto">
                                {Object.entries(results.type_summary).map(([type, count], idx) => {
                                    const palette = TYPE_PALETTE[idx % TYPE_PALETTE.length];
                                    return (
                                        <div
                                            key={type}
                                            className="p-2 rounded-lg border flex items-center gap-2"
                                            style={{ backgroundColor: palette.bg, borderColor: palette.color + '33' }}
                                        >
                                            <span style={{ color: palette.color, fontSize: '16px' }}>{palette.icon}</span>
                                            <div className="flex-1 min-w-0">
                                                <Text className="text-xs block truncate" style={{ color: palette.color }} title={type}>
                                                    {type}
                                                </Text>
                                            </div>
                                            <span className="font-bold text-sm" style={{ color: palette.color }}>{count}</span>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );

    // ═══════════════════════════════════════════════════
    // ERRORS POPOVER
    // ═══════════════════════════════════════════════════
    const errorsContent = (
        <div className="max-w-md">
            {results?.errors && results.errors.length > 0 ? (
                <div className="space-y-2 max-h-64 overflow-y-auto">
                    {results.errors.map((err, index) => (
                        <Alert key={index} message={typeof err === 'string' ? err : JSON.stringify(err)} type="error" showIcon className="text-xs" />
                    ))}
                </div>
            ) : (
                <Text className="text-green-600">No errors found</Text>
            )}
        </div>
    );

    // ═══════════════════════════════════════════════════
    // RENDER
    // ═══════════════════════════════════════════════════

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-gray-50">
                <Spin size="large" tip="Loading results..." />
            </div>
        );
    }

    if (error) {
        return <ProjectErrorCard error={error} onRetry={fetchResults} />;
    }

    const categories = getCategoryConfig();
    const hasErrors = results?.errors && results.errors.length > 0;
    const hasWarnings = results?.warnings && results.warnings.length > 0;

    // Read creation time from localStorage (saved by NewProjectPage on completion)
    const createTimeSec = (() => {
        try {
            const stored = JSON.parse(localStorage.getItem('create_timer') || '{}');
            return stored[jobId] ?? null;
        } catch { return null; }
    })();
    const fmtTime = (s) => s != null
        ? (s >= 60 ? `${Math.floor(s / 60)}m ${s % 60}s` : `${s}s`)
        : null;

    return (
        <div className="min-h-screen p-4">
            <div className="max-w-7xl mx-auto">
                {/* Header */}
                <div className="mb-6">
                    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5">
                        <div className="flex items-center justify-between flex-wrap gap-4">
                            <div className="flex items-center gap-4">
                                <button
                                    onClick={() => navigate('/projects')}
                                    className="w-10 h-10 rounded-xl bg-gray-50 border border-gray-200 flex items-center justify-center text-gray-500 hover:bg-primary/5 hover:text-primary hover:border-primary/30 transition-colors cursor-pointer"
                                >
                                    <ArrowLeftOutlined />
                                </button>
                                <div className="flex items-center justify-center w-11 h-11 rounded-xl bg-primary">
                                    <FileSearchOutlined className="text-xl !text-textPrimary" />
                                </div>
                                <div>
                                    <div className="flex items-center gap-2">
                                        <h2 className="font-bold text-xl text-gray-800 m-0">Project Analysis</h2>
                                        {fmtTime(createTimeSec) && (
                                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary/10 border border-primary/20 text-[11px] font-semibold text-primary">
                                                <ClockCircleOutlined className="text-[10px]" />
                                                {fmtTime(createTimeSec)}
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-xs text-gray-400 m-0 mt-0.5">
                                        {results?.total_pages || 0} pages processed
                                        {results?.filenames?.length ? ` from ${results.filenames.length} file(s)` : ''}
                                    </p>
                                </div>
                            </div>

                            <div className="flex gap-2 flex-wrap">
                                {/* Warnings / Errors Modal Button */}
                                {(hasWarnings || hasErrors || navWarnings.length > 0) && (
                                    <button
                                        onClick={() => setWarnModalVisible(true)}
                                        className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                                            hasErrors
                                                ? 'border-red-200 bg-red-50 text-red-600 hover:bg-red-100'
                                                : 'border-amber-200 bg-amber-50 text-amber-600 hover:bg-amber-100'
                                        }`}
                                    >
                                        <WarningOutlined />
                                        {hasErrors && `${results.errors.length} Error${results.errors.length > 1 ? 's' : ''}`}
                                        {hasErrors && (hasWarnings || navWarnings.length > 0) && ' · '}
                                        {(hasWarnings || navWarnings.length > 0) && `${(results?.warnings?.length || navWarnings.length)} Warning${(results?.warnings?.length || navWarnings.length) > 1 ? 's' : ''}`}
                                    </button>
                                )}

                                {/* Summary Popover */}
                                <Popover
                                    content={summaryContent}
                                    title={
                                        <span className="text-primary font-semibold">
                                            <BarChartOutlined /> Processing Summary
                                        </span>
                                    }
                                    trigger={['hover', 'click']}
                                    placement="bottom"
                                >
                                    <button className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-primary/30 bg-primary/5 text-primary text-xs font-semibold hover:bg-primary/10 transition-colors cursor-pointer">
                                        <BarChartOutlined /> Summary
                                    </button>
                                </Popover>

                                {/* Errors Button */}
                                {hasErrors && (
                                    <Popover
                                        content={errorsContent}
                                        title={
                                            <span className="text-red-600 font-semibold">
                                                <WarningOutlined /> Processing Errors
                                            </span>
                                        }
                                        trigger={['hover', 'click']}
                                        placement="bottom"
                                    >
                                        <Badge count={results.errors.length} offset={[-5, 5]}>
                                            <button className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-red-200 bg-red-50 text-red-500 text-xs font-semibold hover:bg-red-100 transition-colors cursor-pointer">
                                                <ExclamationCircleOutlined /> Errors
                                            </button>
                                        </Badge>
                                    </Popover>
                                )}

                                <MyButton className="!py-[7px]" onClick={() => navigate(`/${jobId}/checklist?`)}>
                                    View Checklist
                                </MyButton>
                            </div>
                        </div>

                        {/* Quick stats row */}
                        {results && (
                            <div className="flex gap-2 mt-4 pt-4 border-t border-gray-100 flex-wrap">
                                {[
                                    { label: 'LCs', value: results.lcs_found, cls: 'bg-primary/10 text-primary' },
                                    { label: 'Amendments', value: results.amendments_found, cls: 'bg-orange-50 text-orange-600' },
                                    { label: 'Supporting', value: results.supporting_docs_found, cls: 'bg-blue-50 text-blue-600' },
                                    { label: 'Final LC', value: results.consolidated_lcs?.length || 0, cls: 'bg-purple-50 text-purple-600' },
                                    ...(results.unclassified_docs > 0 ? [{ label: 'Unclassified', value: results.unclassified_docs, cls: 'bg-gray-100 text-gray-500' }] : []),
                                ].map((stat) => (
                                    <span
                                        key={stat.label}
                                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold ${stat.cls}`}
                                    >
                                        {stat.label}
                                        <span className="font-bold">{stat.value}</span>
                                    </span>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                {/* ─── Nav Warnings Banner (from processing, shown once) ─── */}
                {navWarnings.length > 0 && !hasWarnings && (
                    <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 overflow-hidden">
                        <div className="flex items-center justify-between px-4 py-2.5 border-b border-amber-200 bg-amber-100/60">
                            <span className="flex items-center gap-2 text-sm font-semibold text-amber-700">
                                <WarningOutlined />
                                {navWarnings.length} Processing Warning{navWarnings.length > 1 ? 's' : ''} Detected
                            </span>
                            <button
                                onClick={() => setNavWarnings([])}
                                className="text-amber-500 hover:text-amber-700 text-xs font-semibold bg-transparent border-0 cursor-pointer px-2 py-0.5 rounded hover:bg-amber-200 transition-colors"
                            >
                                Dismiss
                            </button>
                        </div>
                        <div className="p-3 space-y-2">
                            {navWarnings.map((warn, i) => (
                                <div key={i} className="flex items-start gap-2.5 p-2.5 bg-white rounded-lg border border-amber-100">
                                    <ExclamationCircleOutlined className="text-amber-500 mt-0.5 flex-shrink-0" />
                                    <div className="flex-1 min-w-0">
                                        <div className="text-xs font-semibold text-amber-700 mb-0.5">
                                            {warn.code?.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()) || 'Warning'}
                                        </div>
                                        <div className="text-xs text-gray-600">{warn.message || JSON.stringify(warn)}</div>
                                        {warn.details?.length > 0 && (
                                            <div className="mt-1 space-y-0.5">
                                                {warn.details.map((d, di) => (
                                                    <div key={di} className="text-[11px] text-gray-500 pl-2 border-l-2 border-amber-200">
                                                        {d.message || JSON.stringify(d)}
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Category Cards */}
                <div className="mb-4">
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                        {categories.map((category) => {
                            const isSelected = selectedCategory === category.key;
                            return (
                                <button
                                    key={category.key}
                                    ref={(el) => (categoryRefs.current[category.key] = el)}
                                    onClick={() => setSelectedCategory(category.key)}
                                    className={`relative bg-white rounded-xl border-2 p-4 text-center transition-all duration-200 cursor-pointer overflow-hidden ${
                                        isSelected
                                            ? 'border-primary shadow-lg ring-2 ring-primary/20'
                                            : 'border-gray-200 shadow-sm hover:shadow-md hover:border-primary/40'
                                    }`}
                                >
                                    {isSelected && (
                                        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary to-tertiary" />
                                    )}
                                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center mx-auto mb-2 transition-all ${
                                        isSelected
                                            ? 'bg-primary text-textPrimary'
                                            : 'bg-gray-50 text-gray-400'
                                    }`}>
                                        <span className="text-lg">{category.icon}</span>
                                    </div>
                                    <div className={`text-xs font-semibold mb-1.5 transition-colors ${
                                        isSelected ? 'text-primary' : 'text-gray-600'
                                    }`}>
                                        {category.title}
                                    </div>
                                    <div className={`inline-flex items-center justify-center min-w-[28px] h-7 px-2 rounded-full text-sm font-bold transition-all ${
                                        isSelected
                                            ? 'bg-primary text-textPrimary'
                                            : category.count > 0
                                            ? 'bg-primary/10 text-primary'
                                            : 'bg-gray-100 text-gray-400'
                                    }`}>
                                        {category.count}
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Document Details */}
                {selectedCategory ? (
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
                        {/* Panel header */}
                        <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center text-textPrimary">
                                    {categories.find((c) => c.key === selectedCategory)?.icon}
                                </div>
                                <div>
                                    <h3 className="text-base font-bold text-gray-800 m-0">
                                        {categories.find((c) => c.key === selectedCategory)?.title}
                                    </h3>
                                    <span className="text-xs text-gray-400">
                                        {categories.find((c) => c.key === selectedCategory)?.count} document(s)
                                    </span>
                                </div>
                            </div>
                            <button
                                onClick={() => setSelectedCategory(null)}
                                className="text-xs text-gray-400 hover:text-primary font-medium bg-transparent border-0 cursor-pointer"
                            >
                                Clear
                            </button>
                        </div>

                        {/* Search Box */}
                        <div className="px-5 pt-4 pb-2">
                            <MyInput
                                placeholder="Search within this category..."
                                prefix={<SearchOutlined className="text-gray-400" />}
                                allowClear
                                value={categorySearch}
                                onChange={(e) => setCategorySearch(e.target.value)}
                            />
                        </div>

                        <div className="p-5 pt-3">
                            {renderCategoryDocuments(selectedCategory)}
                        </div>
                    </div>
                ) : (
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 py-14 text-center">
                        <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                            <FileSearchOutlined className="text-2xl text-primary" />
                        </div>
                        <h3 className="text-base font-bold text-gray-600 mb-1">Select a category</h3>
                        <p className="text-sm text-gray-400 m-0">Click on any category card above to explore the documents</p>
                    </div>
                )}
            </div>

            {/* ─── Add More Documents Section ─── */}
            <div className="max-w-7xl mx-auto mt-6 bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
                <div className="flex items-center gap-3 px-5 py-4 border-b border-gray-100">
                    <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center">
                        <CloudUploadOutlined className="text-lg text-primary" />
                    </div>
                    <div>
                        <h3 className="text-sm font-bold text-gray-800 m-0">Add More Documents</h3>
                        <p className="text-[11px] text-gray-400 m-0">Upload amendments or shipping docs. All files will be reprocessed together.</p>
                    </div>
                </div>

                <div className="p-5">
                    {/* Drop zone */}
                    <div
                        className="border-2 border-dashed border-primary/20 rounded-xl p-5 text-center bg-primary/5 hover:bg-primary/10 hover:border-primary/40 cursor-pointer transition-colors mb-4"
                        onDragOver={(e) => { e.preventDefault(); e.currentTarget.classList.add('!border-primary', '!bg-primary/10'); }}
                        onDragLeave={(e) => { e.currentTarget.classList.remove('!border-primary', '!bg-primary/10'); }}
                        onDrop={(e) => {
                            e.preventDefault();
                            e.currentTarget.classList.remove('!border-primary', '!bg-primary/10');
                            if (!addUploading) setAddFiles((prev) => [...prev, ...Array.from(e.dataTransfer.files)]);
                        }}
                        onClick={() => {
                            if (!addUploading) {
                                const inp = document.createElement('input');
                                inp.type = 'file';
                                inp.multiple = true;
                                inp.accept = '.pdf,.jpg,.jpeg,.png';
                                inp.onchange = (ev) => setAddFiles((prev) => [...prev, ...Array.from(ev.target.files)]);
                                inp.click();
                            }
                        }}
                    >
                        <InboxUploadOutlined className="text-2xl text-primary mb-1" />
                        <p className="text-sm text-gray-500 m-0">Drop files here or <span className="text-primary font-semibold">browse</span></p>
                    </div>

                    {/* Selected files */}
                    {addFiles.length > 0 && (
                        <div className="space-y-1.5 mb-4">
                            {addFiles.map((f, i) => (
                                <div key={i} className="flex items-center justify-between p-2.5 bg-gray-50 rounded-lg border border-gray-100">
                                    <div className="flex items-center gap-2.5 min-w-0">
                                        <FileTextOutlined className="text-primary flex-shrink-0" />
                                        <span className="text-sm font-medium text-gray-700 truncate">{f.name}</span>
                                        <span className="text-[11px] text-gray-400 flex-shrink-0">({(f.size / 1024 / 1024).toFixed(2)} MB)</span>
                                    </div>
                                    {!addUploading && (
                                        <button
                                            onClick={() => removeAddFile(i)}
                                            className="w-7 h-7 flex items-center justify-center rounded-md bg-red-50 text-red-400 hover:bg-red-100 hover:text-red-500 transition-colors border-0 cursor-pointer flex-shrink-0"
                                        >
                                            <DeleteOutlined className="text-xs" />
                                        </button>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Reprocessing progress */}
                    {addUploading && (
                        <div className="mb-4">
                            <Progress
                                percent={Math.round(addProgress)}
                                status="active"
                                format={() => addProgressLabel || `${Math.round(addProgress)}%`}
                                strokeColor={{
                                    '0%': 'rgb(var(--primary-color))',
                                    '100%': 'rgb(var(--tertiary-color))',
                                }}
                            />
                            <p className="text-xs text-gray-400 mt-1 text-center">Reprocessing all documents with new additions...</p>
                        </div>
                    )}

                    <MyButton
                        onClick={addDocumentsToJob}
                        disabled={addFiles.length === 0 || addUploading}
                        className="w-full"
                    >
                        {addUploading ? <><LoadingOutlined /> Reprocessing...</> : <><CloudUploadOutlined /> Add Documents & Reprocess</>}
                    </MyButton>
                </div>
            </div>

            {/* ─── Warnings / Errors Modal ─── */}
            <Modal
                open={warnModalVisible}
                onCancel={() => setWarnModalVisible(false)}
                footer={null}
                centered
                width={560}
                title={null}
                closeIcon={null}
                destroyOnClose
                bodyStyle={{ padding: 0 }}
                style={{ padding: 0 }}
            >
                {/* Header */}
                <div className={`px-5 py-4 flex items-center justify-between rounded-t-lg ${hasErrors ? 'bg-gradient-to-r from-red-500 to-red-600' : 'bg-gradient-to-r from-amber-400 to-amber-500'}`}>
                    <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-white/20 flex items-center justify-center text-white text-base">
                            <WarningOutlined />
                        </div>
                        <div>
                            <h3 className="m-0 text-sm font-bold text-white">Issues Found</h3>
                            <p className="m-0 text-[11px] text-white/70">
                                {[
                                    hasErrors && `${results.errors.length} error${results.errors.length > 1 ? 's' : ''}`,
                                    (hasWarnings || navWarnings.length > 0) && `${results?.warnings?.length || navWarnings.length} warning${(results?.warnings?.length || navWarnings.length) > 1 ? 's' : ''}`,
                                ].filter(Boolean).join(' · ')}
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={() => setWarnModalVisible(false)}
                        className="w-7 h-7 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white border-0 cursor-pointer transition-colors text-xs"
                    >
                        <ExclamationCircleOutlined style={{ display: 'none' }} />✕
                    </button>
                </div>

                {/* Body */}
                <div className="p-5 space-y-4 max-h-[60vh] overflow-y-auto">
                    {/* Errors */}
                    {hasErrors && (
                        <div>
                            <h4 className="text-xs font-bold text-red-600 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                                <span className="w-2 h-2 rounded-full bg-red-500 inline-block" />
                                Errors ({results.errors.length})
                            </h4>
                            <div className="space-y-2">
                                {results.errors.map((err, i) => (
                                    <div key={i} className="p-3 bg-red-50 border-l-4 border-red-500 rounded-r-lg">
                                        <p className="text-xs text-red-700 m-0 font-medium">
                                            {typeof err === 'string' ? err : err?.message || JSON.stringify(err)}
                                        </p>
                                        {err?.type && <span className="text-[10px] text-red-400 font-mono mt-1 block">{err.type}</span>}
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Warnings — from API or from navigation state */}
                    {(() => {
                        const warnList = hasWarnings ? results.warnings : navWarnings;
                        if (!warnList.length) return null;
                        return (
                            <div>
                                <h4 className="text-xs font-bold text-amber-600 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                                    <span className="w-2 h-2 rounded-full bg-amber-500 inline-block" />
                                    Warnings ({warnList.length})
                                    {!hasWarnings && <span className="text-[10px] font-normal text-amber-400 normal-case">(from processing)</span>}
                                </h4>
                                <div className="space-y-2">
                                    {warnList.map((warn, i) => (
                                        <div key={i} className="p-3 bg-amber-50 border-l-4 border-amber-400 rounded-r-lg">
                                            <div className="flex items-start justify-between gap-2">
                                                <p className="text-xs text-amber-800 m-0 font-medium flex-1">
                                                    {typeof warn === 'string' ? warn : warn?.message || JSON.stringify(warn)}
                                                </p>
                                                {warn?.severity && (
                                                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full flex-shrink-0 ${
                                                        warn.severity === 'critical'
                                                            ? 'bg-red-100 text-red-600'
                                                            : 'bg-amber-100 text-amber-600'
                                                    }`}>
                                                        {warn.severity}
                                                    </span>
                                                )}
                                            </div>
                                            {warn?.code && <span className="text-[10px] text-amber-500 font-mono mt-1 block">{warn.code}</span>}
                                            {warn?.details?.length > 0 && warn.details.map((d, di) => (
                                                <p key={di} className="text-[11px] text-amber-700 mt-1 m-0">{d.message || JSON.stringify(d)}</p>
                                            ))}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        );
                    })()}
                </div>
            </Modal>

            {/* ─── Stamp Detail Modal ─── */}
            <Modal
                title={
                    <span className="font-semibold">
                        Stamps & Marks — {stampModalData?.title || 'Document'} (Pages {stampModalData?.pages || '?'})
                    </span>
                }
                open={stampModalVisible}
                onCancel={() => setStampModalVisible(false)}
                footer={null}
                width={700}
                destroyOnClose
            >
                {stampModalData && (
                    <div className="py-2 space-y-5">
                        {/* Stamps */}
                        {stampModalData.stamps?.length > 0 && (
                            <div>
                                <h4 className="text-sm font-bold text-gray-600 mb-2 flex items-center gap-2">
                                    <span className="w-2.5 h-2.5 rounded-full bg-red-500" /> Stamps ({stampModalData.stamps.length})
                                </h4>
                                <div className="space-y-2">
                                    {stampModalData.stamps.map((s, i) => (
                                        <div key={i} className="p-3 bg-red-50 border-l-[3px] border-red-500 rounded-r-lg">
                                            <div className="text-[11px] font-bold uppercase text-red-600">{(s.type || 'stamp').replace(/_/g, ' ')}{s.color ? ` · ${s.color}` : ''}</div>
                                            {(s.text || s.description) && <div className="text-sm font-semibold text-gray-700 mt-1">"{s.text || s.description}"</div>}
                                            <div className="text-xs text-gray-500 mt-0.5">{s.position ? `Position: ${s.position.replace(/-/g, ' ')}` : ''}{s.page ? ` · Page ${s.page}` : ''}</div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Seals */}
                        {stampModalData.seals?.length > 0 && (
                            <div>
                                <h4 className="text-sm font-bold text-gray-600 mb-2 flex items-center gap-2">
                                    <span className="w-2.5 h-2.5 rounded-full bg-amber-600" /> Seals ({stampModalData.seals.length})
                                </h4>
                                <div className="space-y-2">
                                    {stampModalData.seals.map((s, i) => (
                                        <div key={i} className="p-3 bg-amber-50 border-l-[3px] border-amber-600 rounded-r-lg">
                                            <div className="text-[11px] font-bold uppercase text-amber-700">{(s.type || 'seal').replace(/_/g, ' ')}{s.color ? ` · ${s.color}` : ''}</div>
                                            {(s.text || s.description) && <div className="text-sm font-semibold text-gray-700 mt-1">"{s.text || s.description}"</div>}
                                            <div className="text-xs text-gray-500 mt-0.5">{s.position ? `Position: ${s.position.replace(/-/g, ' ')}` : ''}{s.page ? ` · Page ${s.page}` : ''}</div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Signatures */}
                        {stampModalData.signatures?.length > 0 && (
                            <div>
                                <h4 className="text-sm font-bold text-gray-600 mb-2 flex items-center gap-2">
                                    <span className="w-2.5 h-2.5 rounded-full bg-blue-600" /> Signatures ({stampModalData.signatures.length})
                                </h4>
                                <div className="space-y-2">
                                    {stampModalData.signatures.map((s, i) => (
                                        <div key={i} className="p-3 bg-blue-50 border-l-[3px] border-blue-600 rounded-r-lg">
                                            <div className="text-[11px] font-bold uppercase text-blue-700">{(s.type || 'handwritten').replace(/_/g, ' ')}</div>
                                            {s.description && <div className="text-sm font-semibold text-gray-700 mt-1">{s.description}</div>}
                                            <div className="text-xs text-gray-500 mt-0.5">{s.position ? `Position: ${s.position.replace(/-/g, ' ')}` : ''}{s.page ? ` · Page ${s.page}` : ''}</div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Copy Indicators */}
                        {stampModalData.copy_indicators?.length > 0 && (
                            <div>
                                <h4 className="text-sm font-bold text-gray-600 mb-2 flex items-center gap-2">
                                    <span className="w-2.5 h-2.5 rounded-full bg-green-600" /> Copy/Original Marks ({stampModalData.copy_indicators.length})
                                </h4>
                                <div className="space-y-2">
                                    {stampModalData.copy_indicators.map((c, i) => (
                                        <div key={i} className="p-3 bg-green-50 border-l-[3px] border-green-600 rounded-r-lg">
                                            <div className="text-[11px] font-bold uppercase text-green-700">{c.format || 'mark'}</div>
                                            {c.text && <div className="text-sm font-semibold text-gray-700 mt-1">"{c.text}"</div>}
                                            <div className="text-xs text-gray-500 mt-0.5">{c.position ? `Position: ${c.position.replace(/-/g, ' ')}` : ''}{c.page ? ` · Page ${c.page}` : ''}</div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Logos */}
                        {stampModalData.logos?.length > 0 && (
                            <div>
                                <h4 className="text-sm font-bold text-gray-600 mb-2 flex items-center gap-2">
                                    <span className="w-2.5 h-2.5 rounded-full bg-gray-400" /> Logos ({stampModalData.logos.length})
                                </h4>
                                <div className="space-y-2">
                                    {stampModalData.logos.map((s, i) => (
                                        <div key={i} className="p-3 bg-gray-50 border-l-[3px] border-gray-400 rounded-r-lg">
                                            <div className="text-sm font-semibold text-gray-700">{s.description || 'logo'}</div>
                                            <div className="text-xs text-gray-500 mt-0.5">{s.position ? `Position: ${s.position.replace(/-/g, ' ')}` : ''}{s.page ? ` · Page ${s.page}` : ''}</div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </Modal>

            {/* PDF Viewer Modal */}
            <PDFViewerModal
                visible={pdfModalVisible}
                onClose={() => {
                    setPdfModalVisible(false);
                    setSelectedDocument(null);
                }}
                document={selectedDocument}
                jobId={jobId}
            />
        </div>
    );
};

export default ProjectDetailsPage;