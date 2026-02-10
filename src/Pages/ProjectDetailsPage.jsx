import React, { useState, useEffect, useRef } from 'react';
import {
    Card,
    Button,
    Descriptions,
    Empty,
    Spin,
    Alert,
    Space,
    Tag,
    Typography,
    Row,
    Col,
    Divider,
    Popover,
    Badge,
    Tooltip,
} from 'antd';
import {
    FileTextOutlined,
    EditOutlined,
    ShoppingOutlined,
    QuestionCircleOutlined,
    EyeOutlined,
    ArrowLeftOutlined,
    DownOutlined,
    CalendarOutlined,
    UserOutlined,
    GlobalOutlined,
    ExclamationCircleOutlined,
    WarningOutlined,
    MergeCellsOutlined,
    BarChartOutlined,
    FileSearchOutlined,
    ContainerOutlined,
    AuditOutlined,
    PlusOutlined,
    MinusOutlined,
    SafetyCertificateOutlined,
    MailOutlined,
    FileDoneOutlined,
    FileProtectOutlined,
    DollarOutlined,
    CarOutlined,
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
    FileSyncOutlined,
    BookOutlined,
} from '@ant-design/icons';
import { useParams, useNavigate } from 'react-router-dom';
import PDFViewerModal from '../Components/pdf/PDFViewerModal';
import MyButton from '../Components/Button/MyButton';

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

// ─── Helper: get page count from page_reference ───
const getPageCount = (pageRef) => {
    if (!pageRef) return 1;
    const ref = pageRef.toString().replace(/\s*\(.*\)\s*/, ''); // remove "(consolidated)" etc.
    if (ref.includes('-')) {
        const [start, end] = ref.split('-').map(p => parseInt(p.trim()));
        return end - start + 1;
    }
    return 1;
};

const ProjectDetailsPage = () => {
    const { jobId } = useParams();
    const navigate = useNavigate();

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [results, setResults] = useState(null);
    const [selectedCategory, setSelectedCategory] = useState(null);
    const [pdfModalVisible, setPdfModalVisible] = useState(false);
    const [selectedDocument, setSelectedDocument] = useState(null);
    const [arrowPosition, setArrowPosition] = useState({ left: 0, width: 0 });

    // State for expandable sections (generic)
    const [expandedSections, setExpandedSections] = useState({});

    // Refs for category cards
    const categoryRefs = useRef({});

    // ─── Fetch results on mount ───
    useEffect(() => {
        if (jobId) fetchResults();
    }, [jobId]);

    // ─── Update arrow position when category changes ───
    useEffect(() => {
        if (selectedCategory && categoryRefs.current[selectedCategory]) {
            const element = categoryRefs.current[selectedCategory];
            const rect = element.getBoundingClientRect();
            const container = element.closest('.max-w-7xl');
            const containerRect = container?.getBoundingClientRect();
            if (containerRect) {
                setArrowPosition({
                    left: rect.left - containerRect.left,
                    width: rect.width,
                });
            }
        }
    }, [selectedCategory]);

    // Reset expanded sections when category changes
    useEffect(() => {
        setExpandedSections({});
    }, [selectedCategory]);

    const fetchResults = async () => {
        try {
            setLoading(true);
            setError(null);
            const response = await fetch(`${import.meta.env.VITE_APP_API_BASE}/api/result/${jobId}`);
            if (!response.ok) throw new Error('Failed to fetch results');
            const data = await response.json();
            console.log(data, 'API Response');
            setResults(data);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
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
            if (categoryKey === 'unclassified') {
                return doc.category === 'unclassified' || doc.category === 'unidentified';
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
        if (!value) return null;
        return (
            <div className="p-3 bg-primary/5 rounded-lg border border-primary/20">
                <div className="flex items-center gap-2 mb-1">
                    {icon && <span className="text-primary">{icon}</span>}
                    <Text className="text-xs text-gray-500">{label}</Text>
                </div>
                <Paragraph className="!mb-0 font-semibold text-primary text-sm" ellipsis={{ rows: 2, expandable: true }}>
                    {String(value)}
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

    // ─── LC Card ───
    const renderLCCard = (doc, index) => {
        const data = doc.data || {};
        const fieldsExpanded = expandedSections[`lc-${index}-fields`];

        // Collect all data fields for display
        const displayFields = Object.entries(data).filter(([key]) =>
            !['document_category', 'document_type', 'classification_confidence', 'has_stamps', 'stamp_details', 'swift_format', 'text_preview', 'classification_method'].includes(key)
        );

        return (
            <Card
                key={index}
                className="mb-4 shadow-md hover:shadow-lg transition-all border-2 border-primary/20 rounded-xl overflow-hidden"
            >
                {/* Header */}
                <div className="bg-gradient-to-r from-primary to-primary/80 -mx-6 -mt-6 px-6 py-4 mb-4">
                    <div className="flex justify-between items-start">
                        <div>
                            <Tag style={{ background: 'rgb(var(--primary-text-color))' }} className="text-primary font-semibold mb-2">
                                {data.document_type || doc.object_type}
                            </Tag>
                            <Title level={4} className="!text-textPrimary !mb-1">
                                LC: {data.DC_Number || 'N/A'}
                            </Title>
                            <Text className="text-textPrimary/80 text-sm">
                                Page: {doc.page_reference} • {doc.page_count} page(s)
                            </Text>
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
                        <Descriptions bordered size="small" column={1}>
                            {displayFields.slice(0, fieldsExpanded ? undefined : 10).map(([key, value]) => (
                                <Descriptions.Item
                                    key={key}
                                    label={<Text strong className="text-xs">{key.replace(/_/g, ' ')}</Text>}
                                >
                                    <Paragraph className="!mb-0 text-xs" ellipsis={{ rows: 2, expandable: true }}>
                                        {typeof value === 'object' ? JSON.stringify(value) : String(value)}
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

                {/* Confidence */}
                <div className="mt-3 flex items-center gap-2">
                    <Text className="text-xs text-gray-400">Confidence:</Text>
                    <Tag color={doc.classification_confidence >= 0.9 ? 'green' : doc.classification_confidence >= 0.7 ? 'orange' : 'red'}>
                        {(doc.classification_confidence * 100).toFixed(0)}%
                    </Tag>
                </div>
            </Card>
        );
    };

    // ─── Amendment Card ───
    const renderAmendmentCard = (doc, index) => {
        const data = doc.data || {};

        return (
            <Card
                key={index}
                className="mb-4 shadow-md hover:shadow-lg transition-all border-2 border-primary/20 rounded-xl overflow-hidden"
            >
                <div className="bg-gradient-to-r from-primary to-primary/80 -mx-6 -mt-6 px-6 py-4 mb-4">
                    <div className="flex justify-between items-start">
                        <div>
                            <Tag style={{ background: 'rgb(var(--primary-text-color))' }} className="text-primary font-semibold mb-2">
                                {data.document_type || doc.object_type}
                            </Tag>
                            <Title level={4} className="!text-textPrimary !mb-1">
                                Amendment #{data.Amendment_Number || 'N/A'}
                            </Title>
                            <Text className="text-textPrimary/80 text-sm">
                                LC: {data.DC_Number || 'N/A'} • Page: {doc.page_reference}
                            </Text>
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
                            <Paragraph className="!mb-0 text-xs text-gray-700" ellipsis={{ rows: 3, expandable: true }}>
                                {data.Additional_Conditions_Amendment}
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
                            <Paragraph className="!mb-0 text-xs text-gray-700" ellipsis={{ rows: 3, expandable: true }}>
                                {data.Documents_Required_Amendment}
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
                            <Paragraph className="!mb-0 text-xs text-gray-700" ellipsis={{ rows: 3, expandable: true }}>
                                {data.Description_of_Goods_Additional}
                            </Paragraph>
                        </div>
                    </div>
                )}

                {data.Decrease_Amount && (
                    <div className="mt-2">
                        <Tag color="red" className="text-xs">Decrease Amount: {data.Decrease_Amount}</Tag>
                    </div>
                )}

                {/* Confidence */}
                <div className="mt-3 flex items-center gap-2">
                    <Text className="text-xs text-gray-400">Confidence:</Text>
                    <Tag color={doc.classification_confidence >= 0.9 ? 'green' : doc.classification_confidence >= 0.7 ? 'orange' : 'red'}>
                        {(doc.classification_confidence * 100).toFixed(0)}%
                    </Tag>
                </div>
            </Card>
        );
    };

    // ─── Supporting Document Card ───
    const renderSupportingCard = (doc, index) => {
        const data = doc.data || {};

        return (
            <Card
                key={index}
                className="mb-4 shadow-sm hover:shadow-md transition-all border border-primary/20 rounded-lg"
            >
                <div className="flex justify-between items-start">
                    <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2 flex-wrap">
                            <Tag style={{ background: 'rgba(var(--primary-color), 0.1)' }} className="text-primary border-primary/30 font-semibold">
                                {doc.object_type}
                            </Tag>
                            <Text className="text-xs text-gray-500">Page: {doc.page_reference}</Text>
                            <Text className="text-xs text-gray-500">• {doc.page_count} page(s)</Text>
                            {doc.has_stamps && (
                                <Tooltip title={doc.stamp_details}>
                                    <Tag color="gold" className="text-xs cursor-pointer">Stamped</Tag>
                                </Tooltip>
                            )}
                        </div>
                        <Text className="text-sm text-gray-600 block mb-2">
                            Source: {doc.source_file}
                        </Text>
                        {data.text_preview && (
                            <Paragraph className="!mb-0 text-xs text-gray-500" ellipsis={{ rows: 2, expandable: true }}>
                                {data.text_preview}
                            </Paragraph>
                        )}
                    </div>
                    <MyButton
                        size="small"
                        className="!py-1 !px-3 ml-3 flex-shrink-0"
                        onClick={() => handleViewPDF(doc)}
                    >
                        <EyeOutlined /> View PDF
                    </MyButton>
                </div>

                <div className="mt-2 flex items-center gap-2">
                    <Text className="text-xs text-gray-400">Confidence:</Text>
                    <Tag color={doc.classification_confidence >= 0.9 ? 'green' : doc.classification_confidence >= 0.7 ? 'orange' : 'red'} className="text-xs">
                        {(doc.classification_confidence * 100).toFixed(0)}%
                    </Tag>
                </div>
            </Card>
        );
    };

    // ─── Unclassified / Alien Doc Card ───
    const renderAlienCard = (doc, index) => {
        const data = doc.data || {};

        return (
            <Card
                key={index}
                className="mb-4 shadow-sm hover:shadow-md transition-all border border-gray-300 rounded-lg bg-gray-50"
            >
                <div className="flex justify-between items-start">
                    <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                            <Tag style={{ background: '#E5E7EB', color: '#4B5563' }} className="border-gray-300">
                                {doc.object_type || 'Unclassified'}
                            </Tag>
                            <Text className="text-xs text-gray-500">Page: {doc.page_reference}</Text>
                        </div>
                        <Text className="text-sm text-gray-600 mb-2 block">
                            Source: {doc.source_file}
                        </Text>
                        {data.text_preview && (
                            <Paragraph className="!mb-0 text-xs text-gray-500" ellipsis={{ rows: 2, expandable: true }}>
                                {data.text_preview}
                            </Paragraph>
                        )}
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

        // Gather simple fields (non-array)
        const simpleFields = Object.entries(fields).filter(
            ([, val]) => !Array.isArray(val) && typeof val === 'object' && val !== null && 'value' in val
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
                <div className="bg-gradient-to-r from-primary to-primary/80 -mx-6 -mt-6 px-6 py-4 mb-4">
                    <div className="flex justify-between items-start">
                        <div>
                            <Tag style={{ background: 'rgb(var(--primary-text-color))' }} className="text-primary font-semibold mb-2">
                                CONSOLIDATED LC (FINAL)
                            </Tag>
                            <Title level={4} className="!text-textPrimary !mb-1">
                                LC: {doc.lc_number}
                            </Title>
                            <Text className="text-textPrimary/80 text-sm">
                                {doc.amendments_applied} Amendment(s) Applied • Issue Date: {doc.original_issue_date}
                            </Text>
                        </div>
                        {doc.download_url && (
                            <a
                                href={`${import.meta.env.VITE_APP_API_BASE}${doc.download_url}`}
                                target="_blank"
                                rel="noopener noreferrer"
                            >
                                <MyButton className="!bg-textPrimary !text-primary hover:!bg-textPrimary/90 !border-0">
                                    📥 Download
                                </MyButton>
                            </a>
                        )}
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
                                            <Paragraph className="!mb-0 text-gray-700 mt-1" ellipsis={{ rows: 2, expandable: true }}>
                                                {String(field.value)}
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
                                        <Paragraph className="!mb-0 flex-1 text-gray-700" ellipsis={{ rows: 3, expandable: true }}>
                                            {item.text}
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
                                        <Paragraph className="!mb-0 flex-1 text-gray-700" ellipsis={{ rows: 2, expandable: true }}>
                                            {condition.text}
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
                                        <Paragraph className="!mb-0 flex-1 text-gray-700" ellipsis={{ rows: 2, expandable: true }}>
                                            {docReq.text}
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
        const documents = getDocumentsForCategory(categoryKey);

        if (documents.length === 0) {
            return (
                <Empty
                    description={`No documents found in this category`}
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
        return (
            <div className="p-8 bg-gray-50 min-h-screen">
                <Alert
                    message="Error Loading Results"
                    description={error}
                    type="error"
                    showIcon
                    action={<Button onClick={fetchResults}>Retry</Button>}
                />
            </div>
        );
    }

    const categories = getCategoryConfig();
    const hasErrors = results?.errors && results.errors.length > 0;

    return (
        <div className="min-h-screen p-2">
            <div className="max-w-7xl mx-auto">
                {/* Header */}
                <div className="mb-8">
                    <div className="flex items-center justify-between flex-wrap gap-4">
                        <div className="flex items-center gap-2">
                            <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/projects')} />
                            <h2 className="font-semibold text-3xl text-primary">Project Analysis</h2>
                        </div>

                        <div className="flex gap-3 flex-wrap">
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
                                <Button
                                    type="default"
                                    icon={<BarChartOutlined />}
                                    className="border-primary text-primary hover:bg-primary/10"
                                >
                                    Summary
                                </Button>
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
                                        <Button
                                            type="default"
                                            icon={<ExclamationCircleOutlined />}
                                            className="border-red-500 text-red-600 hover:bg-red-50"
                                        >
                                            Errors
                                        </Button>
                                    </Badge>
                                </Popover>
                            )}

                            <MyButton className="py-[6px]" onClick={() => navigate(`/${jobId}/checklist?`)}>
                                View Checklist
                            </MyButton>
                        </div>
                    </div>
                </div>

                {/* Category Cards */}
                <div className="mb-2">
                    <Title level={4} className="mb-4 text-gray-700">
                        Document Categories
                    </Title>

                    <div className="flex gap-4 overflow-x-auto pb-2 px-2">
                        {categories.map((category) => (
                            <div
                                key={category.key}
                                ref={(el) => (categoryRefs.current[category.key] = el)}
                                style={{ minWidth: '160px', flex: '1 1 0' }}
                                className="flex"
                            >
                                <Card
                                    hoverable
                                    className={`border-2 cursor-pointer transition-all duration-300 w-full relative overflow-hidden ${
                                        selectedCategory === category.key
                                            ? 'border-primary shadow-2xl scale-105 ring-4 ring-primary/20'
                                            : 'border-gray-200 shadow-sm hover:shadow-lg hover:border-primary/50'
                                    }`}
                                    onClick={() => setSelectedCategory(category.key)}
                                    bodyStyle={{
                                        padding: '16px',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        justifyContent: 'space-between',
                                        height: '100%',
                                    }}
                                >
                                    {selectedCategory === category.key && (
                                        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary via-primary to-primary/80"></div>
                                    )}

                                    <div className="text-center">
                                        <div className="flex justify-center mb-3">
                                            <div
                                                className={`w-12 h-12 rounded-full flex items-center justify-center transition-all duration-300 ${
                                                    selectedCategory === category.key
                                                        ? 'bg-gradient-to-br from-primary to-primary/80 text-textPrimary shadow-lg'
                                                        : 'bg-gray-100 text-gray-500'
                                                }`}
                                            >
                                                <span className="text-2xl">{category.icon}</span>
                                            </div>
                                        </div>

                                        <div
                                            className={`mb-2 font-semibold text-sm transition-colors duration-300 min-h-[40px] flex items-center justify-center ${
                                                selectedCategory === category.key ? 'text-primary' : 'text-gray-700'
                                            }`}
                                        >
                                            {category.title}
                                        </div>

                                        <div className="flex justify-center">
                                            <div
                                                className={`px-4 py-1 rounded-full font-bold text-lg transition-all duration-300 ${
                                                    selectedCategory === category.key
                                                        ? 'bg-gradient-to-r from-primary to-primary/80 text-textPrimary shadow-md'
                                                        : category.count > 0
                                                        ? 'bg-primary/10 text-primary'
                                                        : 'bg-gray-100 text-gray-400'
                                                }`}
                                            >
                                                {category.count}
                                            </div>
                                        </div>
                                    </div>
                                </Card>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Connection Arrow */}
                {selectedCategory && (
                    <div
                        className="relative mb-2"
                        style={{
                            marginLeft: `${arrowPosition.left}px`,
                            width: `${arrowPosition.width}px`,
                        }}
                    >
                        <div className="flex flex-col items-center">
                            <div className="w-1 h-8 bg-gradient-to-b from-primary to-primary/50"></div>
                            <div className="w-12 h-12 bg-primary rounded-full flex items-center justify-center text-textPrimary shadow-lg animate-bounce">
                                <DownOutlined className="text-xl" />
                            </div>
                            <div className="w-1 h-8 bg-gradient-to-b from-primary/50 to-primary/40"></div>
                        </div>
                    </div>
                )}

                {/* Document Details */}
                {selectedCategory ? (
                    <div className="bg-white rounded-xl shadow-lg p-6 border-2 border-primary/20">
                        <div className="mb-6 flex items-center justify-between">
                            <div className="flex items-center gap-4">
                                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center text-textPrimary shadow-md">
                                    {categories.find((c) => c.key === selectedCategory)?.icon}
                                </div>
                                <div>
                                    <Title level={3} className="!mb-0 text-primary">
                                        {categories.find((c) => c.key === selectedCategory)?.title}
                                    </Title>
                                    <Text className="text-gray-500">
                                        {categories.find((c) => c.key === selectedCategory)?.count} document(s)
                                    </Text>
                                </div>
                            </div>
                            <Button onClick={() => setSelectedCategory(null)} type="text" className="text-gray-500 hover:text-primary">
                                Clear Selection
                            </Button>
                        </div>

                        <Divider className="my-4" />

                        {renderCategoryDocuments(selectedCategory)}
                    </div>
                ) : (
                    <div className="text-center py-16">
                        <div className="w-24 h-24 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                            <QuestionCircleOutlined className="text-5xl text-primary" />
                        </div>
                        <Title level={4} className="text-gray-600 mb-2">
                            Select a category to view documents
                        </Title>
                        <Text className="text-gray-500">Click on any category card above to explore the documents</Text>
                    </div>
                )}
            </div>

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




// import React, { useState, useEffect, useRef } from 'react';
// import {
//     Card,
//     Button,
//     Descriptions,
//     Empty,
//     Spin,
//     Alert,
//     Space,
//     Tag,
//     Typography,
//     Row,
//     Col,
//     Divider,
//     Popover,
//     Badge,
//     Collapse,
// } from 'antd';
// import {
//     FileTextOutlined,
//     EditOutlined,
//     ShoppingOutlined,
//     QuestionCircleOutlined,
//     EyeOutlined,
//     ArrowLeftOutlined,
//     DownOutlined,
//     CalendarOutlined,
//     UserOutlined,
//     GlobalOutlined,
//     ExclamationCircleOutlined,
//     WarningOutlined,
//     MergeCellsOutlined,
//     BarChartOutlined,
//     FileSearchOutlined,
//     ContainerOutlined,
//     AuditOutlined,
//     PlusOutlined,
//     MinusOutlined,
// } from '@ant-design/icons';
// import { useParams, useNavigate } from 'react-router-dom';
// import PDFViewerModal from '../Components/pdf/PDFViewerModal';
// import MyButton from '../Components/Button/MyButton';

// const { Title, Text, Paragraph } = Typography;
// const { Panel } = Collapse;

// const ProjectDetailsPage = () => {
//     const { jobId } = useParams();
//     const navigate = useNavigate();

//     const [loading, setLoading] = useState(true);
//     const [error, setError] = useState(null);
//     const [results, setResults] = useState(null);
//     const [selectedCategory, setSelectedCategory] = useState(null);
//     const [pdfModalVisible, setPdfModalVisible] = useState(false);
//     const [selectedDocument, setSelectedDocument] = useState(null);
//     const [arrowPosition, setArrowPosition] = useState({ left: 0, width: 0 });

//     // State for expandable sections
//     const [expandedSections, setExpandedSections] = useState({});

//     // Refs for category cards
//     const categoryRefs = useRef({});

//     // Fetch results on mount
//     useEffect(() => {
//         if (jobId) {
//             fetchResults();
//         }
//     }, [jobId]);

//     // Update arrow position when category changes
//     useEffect(() => {
//         if (selectedCategory && categoryRefs.current[selectedCategory]) {
//             const element = categoryRefs.current[selectedCategory];
//             const rect = element.getBoundingClientRect();
//             const container = element.closest('.max-w-7xl');
//             const containerRect = container?.getBoundingClientRect();
            
//             if (containerRect) {
//                 setArrowPosition({
//                     left: rect.left - containerRect.left,
//                     width: rect.width,
//                 });
//             }
//         }
//     }, [selectedCategory]);

//     // Reset expanded sections when category changes
//     useEffect(() => {
//         setExpandedSections({});
//     }, [selectedCategory]);

//     const fetchResults = async () => {
//         try {
//             setLoading(true);
//             setError(null);
//             const response = await fetch(`${import.meta.env.VITE_APP_API_BASE}/api/result/${jobId}`);
            
//             if (!response.ok) {
//                 throw new Error('Failed to fetch results');
//             }

//             const data = await response.json();
//             console.log(data, 'API Response');
//             setResults(data);
            
//         } catch (err) {
//             setError(err.message);
//         } finally {
//             setLoading(false);
//         }
//     };

//     // Toggle expanded sections
//     const toggleSection = (docIndex, section) => {
//         const key = `${docIndex}-${section}`;
//         setExpandedSections(prev => ({
//             ...prev,
//             [key]: !prev[key]
//         }));
//     };

//     // Get category configuration with counts from API - ALL PRIMARY COLOR
//     const getCategoryConfig = () => [
//         {
//             key: 'lcs',
//             title: 'Letter of Credit',
//             icon: <FileTextOutlined />,
//             count: results?.counts?.lcs || 0,
//             data: results?.lcs || [],
//         },
//         {
//             key: 'amendments',
//             title: 'Amendments',
//             icon: <EditOutlined />,
//             count: results?.counts?.amendments || 0,
//             data: results?.amendments || [],
//         },
//         {
//             key: 'shipping_docs',
//             title: 'Shipping Documents',
//             icon: <ShoppingOutlined />,
//             count: results?.counts?.shipping_docs || 0,
//             data: results?.shipping_docs || [],
//         },
//         {
//             key: 'unidentified',
//             title: 'Alien Documents',
//             icon: <QuestionCircleOutlined />,
//             count: results?.counts?.unidentified || 0,
//             data: results?.unidentified || [],
//         },
//         ...(results?.consolidated_lcs?.length > 0 ? [{
//             key: 'consolidated_lcs',
//             title: 'Consolidated LCs',
//             icon: <MergeCellsOutlined />,
//             count: results?.consolidated_lcs?.length || 0,
//             data: results?.consolidated_lcs || [],
//         }] : []),
//     ];

//     // Handle viewing PDF
//     const handleViewPDF = (document) => {
//         setSelectedDocument(document);
//         setPdfModalVisible(true);
//     };

//     // Render LC document card
//     const renderLCCard = (doc, index) => {
//         return (
//             <Card
//                 key={index}
//                 className="mb-4 shadow-md hover:shadow-lg transition-all border-2 border-primary/20 rounded-xl overflow-hidden"
//             >
//                 {/* Header */}
//                 <div className="bg-gradient-to-r from-primary to-primary/80 -mx-6 -mt-6 px-6 py-4 mb-4">
//                     <div className="flex justify-between items-start">
//                         <div>
//                             <Tag style={{ background: 'rgb(var(--primary-text-color))' }} className="text-primary font-semibold mb-2">
//                                 {doc.document_type}
//                             </Tag>
//                             <Title level={4} className="!text-textPrimary !mb-1">
//                                 LC: {doc.lc_number}
//                             </Title>
//                             <Text className="text-textPrimary/80 text-sm">
//                                 Page: {doc.page_reference}
//                             </Text>
//                         </div>
//                         <MyButton 
//                             className="!bg-textPrimary !text-primary hover:!bg-textPrimary/90 !border-0"
//                             onClick={() => handleViewPDF(doc)}
//                         >
//                             <EyeOutlined /> View PDF
//                         </MyButton>
//                     </div>
//                 </div>

//                 {/* Key Info */}
//                 <Row gutter={[16, 16]} className="mb-4">
//                     {doc.issue_date && (
//                         <Col span={12}>
//                             <div className="p-3 bg-primary/5 rounded-lg border border-primary/20">
//                                 <div className="flex items-center gap-2 mb-1">
//                                     <CalendarOutlined className="text-primary" />
//                                     <Text className="text-xs text-gray-500">Issue Date</Text>
//                                 </div>
//                                 <Text className="font-semibold text-primary">{doc.issue_date}</Text>
//                             </div>
//                         </Col>
//                     )}
//                     {doc.applicant && (
//                         <Col span={12}>
//                             <div className="p-3 bg-primary/5 rounded-lg border border-primary/20">
//                                 <div className="flex items-center gap-2 mb-1">
//                                     <UserOutlined className="text-primary" />
//                                     <Text className="text-xs text-gray-500">Applicant</Text>
//                                 </div>
//                                 <Paragraph 
//                                     className="!mb-0 font-semibold text-primary" 
//                                     ellipsis={{ rows: 1, expandable: true }}
//                                 >
//                                     {doc.applicant}
//                                 </Paragraph>
//                             </div>
//                         </Col>
//                     )}
//                     {doc.beneficiary && (
//                         <Col span={24}>
//                             <div className="p-3 bg-primary/5 rounded-lg border border-primary/20">
//                                 <div className="flex items-center gap-2 mb-1">
//                                     <GlobalOutlined className="text-primary" />
//                                     <Text className="text-xs text-gray-500">Beneficiary</Text>
//                                 </div>
//                                 <Paragraph 
//                                     className="!mb-0 font-semibold text-primary" 
//                                     ellipsis={{ rows: 1, expandable: true }}
//                                 >
//                                     {doc.beneficiary}
//                                 </Paragraph>
//                             </div>
//                         </Col>
//                     )}
//                 </Row>

//                 {/* Download Link */}
//                 {doc.download_url && (
//                     <div className="mt-4 pt-4 border-t border-gray-200">
//                         <a 
//                             href={`${import.meta.env.VITE_APP_API_BASE}${doc.download_url}`}
//                             target="_blank"
//                             rel="noopener noreferrer"
//                             className="text-primary hover:text-primary/80 font-medium text-sm"
//                         >
//                             📥 Download Original Document
//                         </a>
//                     </div>
//                 )}
//             </Card>
//         );
//     };

//     // Render Amendment document card
//     const renderAmendmentCard = (doc, index) => {
//         return (
//             <Card
//                 key={index}
//                 className="mb-4 shadow-md hover:shadow-lg transition-all border-2 border-primary/20 rounded-xl overflow-hidden"
//             >
//                 {/* Header */}
//                 <div className="bg-gradient-to-r from-primary to-primary/80 -mx-6 -mt-6 px-6 py-4 mb-4">
//                     <div className="flex justify-between items-start">
//                         <div>
//                             <Tag style={{ background: 'rgb(var(--primary-text-color))' }} className="text-primary font-semibold mb-2">
//                                 {doc.document_type}
//                             </Tag>
//                             <Title level={4} className="!text-textPrimary !mb-1">
//                                 Amendment #{doc.amendment_number}
//                             </Title>
//                             <Text className="text-textPrimary/80 text-sm">
//                                 LC: {doc.lc_number} • Page: {doc.page_reference}
//                             </Text>
//                         </div>
//                         <MyButton 
//                             className="!bg-textPrimary !text-primary hover:!bg-textPrimary/90 !border-0"
//                             onClick={() => handleViewPDF(doc)}
//                         >
//                             <EyeOutlined /> View PDF
//                         </MyButton>
//                     </div>
//                 </div>

//                 {/* Amendment Info */}
//                 <Row gutter={[16, 16]}>
//                     {doc.amendment_date && (
//                         <Col span={12}>
//                             <div className="p-3 bg-primary/5 rounded-lg border border-primary/20">
//                                 <div className="flex items-center gap-2 mb-1">
//                                     <CalendarOutlined className="text-primary" />
//                                     <Text className="text-xs text-gray-500">Amendment Date</Text>
//                                 </div>
//                                 <Text className="font-semibold text-primary">{doc.amendment_date}</Text>
//                             </div>
//                         </Col>
//                     )}
//                     <Col span={12}>
//                         <div className="p-3 bg-primary/5 rounded-lg border border-primary/20">
//                             <Text className="text-xs text-gray-500 block mb-1">Pages</Text>
//                             <Text className="font-semibold text-primary">{doc.page_count} page(s)</Text>
//                         </div>
//                     </Col>
//                 </Row>

//                 {/* Download Link */}
//                 {doc.download_url && (
//                     <div className="mt-4 pt-4 border-t border-gray-200">
//                         <a 
//                             href={`${import.meta.env.VITE_APP_API_BASE}${doc.download_url}`}
//                             target="_blank"
//                             rel="noopener noreferrer"
//                             className="text-primary hover:text-primary/80 font-medium text-sm"
//                         >
//                             📥 Download Amendment
//                         </a>
//                     </div>
//                 )}
//             </Card>
//         );
//     };

//     // Render Shipping document card
//     const renderShippingCard = (doc, index) => {
//         return (
//             <Card
//                 key={index}
//                 className="mb-4 shadow-sm hover:shadow-md transition-all border border-primary/20 rounded-lg"
//             >
//                 <div className="flex justify-between items-start">
//                     <div className="flex-1">
//                         <div className="flex items-center gap-2 mb-2">
//                             <Tag style={{ background: 'rgba(var(--primary-color), 0.1)' }} className="text-primary border-primary/30 font-semibold">
//                                 {doc.document_type}
//                             </Tag>
//                             <Text className="text-xs text-gray-500">Page: {doc.page_reference}</Text>
//                         </div>
//                         <Text className="text-sm text-gray-600">
//                             Source: {doc.source_file}
//                         </Text>
//                     </div>
//                     <MyButton 
//                         size="small"
//                         className="!py-1 !px-3"
//                         onClick={() => handleViewPDF(doc)}
//                     >
//                         <EyeOutlined /> View PDF
//                     </MyButton>
//                 </div>

//                 {doc.download_url && (
//                     <div className="mt-3 pt-3 border-t border-gray-100">
//                         <a 
//                             href={`${import.meta.env.VITE_APP_API_BASE}${doc.download_url}`}
//                             target="_blank"
//                             rel="noopener noreferrer"
//                             className="text-primary hover:text-primary/80 font-medium text-xs"
//                         >
//                             📥 Download PDF
//                         </a>
//                     </div>
//                 )}
//             </Card>
//         );
//     };

//     // Render Unidentified document card
//     const renderUnidentifiedCard = (doc, index) => {
//         return (
//             <Card
//                 key={index}
//                 className="mb-4 shadow-sm hover:shadow-md transition-all border border-gray-300 rounded-lg bg-gray-50"
//             >
//                 <div className="flex justify-between items-start">
//                     <div className="flex-1">
//                         <div className="flex items-center gap-2 mb-2">
//                             <Tag style={{ background: '#E5E7EB', color: '#4B5563' }} className="border-gray-300">
//                                 {doc.document_type}
//                             </Tag>
//                             <Text className="text-xs text-gray-500">Page: {doc.page_reference}</Text>
//                         </div>
//                         <Text className="text-sm text-gray-600 mb-2 block">
//                             Source: {doc.source_file}
//                         </Text>
//                         {doc.validation_failure && (
//                             <Alert
//                                 message={doc.validation_failure}
//                                 type="warning"
//                                 showIcon
//                                 className="text-xs"
//                             />
//                         )}
//                     </div>
//                     <MyButton 
//                         size="small"
//                         className="!py-1 !px-3"
//                         onClick={() => handleViewPDF(doc)}
//                     >
//                         <EyeOutlined /> View PDF
//                     </MyButton>
//                 </div>

//                 {doc.download_url && (
//                     <div className="mt-3 pt-3 border-t border-gray-200">
//                         <a 
//                             href={`${import.meta.env.VITE_APP_API_BASE}${doc.download_url}`}
//                             target="_blank"
//                             rel="noopener noreferrer"
//                             className="text-gray-600 hover:text-gray-800 font-medium text-xs"
//                         >
//                             📥 Download
//                         </a>
//                     </div>
//                 )}
//             </Card>
//         );
//     };

//     // Render Consolidated LC card - WITH ALL DATA AND EXPANDABLE SECTIONS
//     const renderConsolidatedLCCard = (doc, index) => {
//         const conditionsExpanded = expandedSections[`${index}-conditions`];
//         const fieldsExpanded = expandedSections[`${index}-fields`];

//         return (
//             <Card
//                 key={index}
//                 className="mb-4 shadow-md hover:shadow-lg transition-all border-2 border-primary/20 rounded-xl overflow-hidden"
//             >
//                 {/* Header */}
//                 <div className="bg-gradient-to-r from-primary to-primary/80 -mx-6 -mt-6 px-6 py-4 mb-4">
//                     <div className="flex justify-between items-start">
//                         <div>
//                             <Tag style={{ background: 'rgb(var(--primary-text-color))' }} className="text-primary font-semibold mb-2">
//                                 CONSOLIDATED LC
//                             </Tag>
//                             <Title level={4} className="!text-textPrimary !mb-1">
//                                 LC: {doc.lc_number}
//                             </Title>
//                             <Text className="text-textPrimary/80 text-sm">
//                                 {doc.amendments_applied} Amendment(s) Applied • Page: {doc.original_page_reference}
//                             </Text>
//                         </div>
//                     </div>
//                 </div>

//                 {/* Key Info Grid */}
//                 <Row gutter={[16, 16]} className="mb-4">
//                     {doc.issue_date && (
//                         <Col xs={24} sm={12} md={8}>
//                             <div className="p-3 bg-primary/5 rounded-lg border border-primary/20">
//                                 <Text className="text-xs text-gray-500 block mb-1">Issue Date</Text>
//                                 <Text className="font-semibold text-primary">{doc.issue_date}</Text>
//                             </div>
//                         </Col>
//                     )}
//                     {doc.last_amendment_date && (
//                         <Col xs={24} sm={12} md={8}>
//                             <div className="p-3 bg-primary/5 rounded-lg border border-primary/20">
//                                 <Text className="text-xs text-gray-500 block mb-1">Last Amendment</Text>
//                                 <Text className="font-semibold text-primary">{doc.last_amendment_date}</Text>
//                             </div>
//                         </Col>
//                     )}
//                     {doc.conditions_count !== undefined && (
//                         <Col xs={24} sm={12} md={8}>
//                             <div className="p-3 bg-primary/5 rounded-lg border border-primary/20">
//                                 <Text className="text-xs text-gray-500 block mb-1">Conditions</Text>
//                                 <Text className="font-semibold text-primary">{doc.conditions_count}</Text>
//                             </div>
//                         </Col>
//                     )}
//                     {doc.documents_count !== undefined && (
//                         <Col xs={24} sm={12} md={8}>
//                             <div className="p-3 bg-primary/5 rounded-lg border border-primary/20">
//                                 <Text className="text-xs text-gray-500 block mb-1">Documents Required</Text>
//                                 <Text className="font-semibold text-primary">{doc.documents_count}</Text>
//                             </div>
//                         </Col>
//                     )}
//                     {doc.amendments_applied !== undefined && (
//                         <Col xs={24} sm={12} md={8}>
//                             <div className="p-3 bg-primary/5 rounded-lg border border-primary/20">
//                                 <Text className="text-xs text-gray-500 block mb-1">Amendments Applied</Text>
//                                 <Text className="font-semibold text-primary">{doc.amendments_applied}</Text>
//                             </div>
//                         </Col>
//                     )}
//                 </Row>

//                 {/* Sender & Receiver */}
//                 <Row gutter={[16, 16]} className="mb-4">
//                     {doc.sender && (
//                         <Col xs={24} md={12}>
//                             <div className="p-3 bg-primary/5 rounded-lg border border-primary/20">
//                                 <Text className="text-xs text-gray-500 block mb-1">Sender</Text>
//                                 <Paragraph 
//                                     className="!mb-0 font-semibold text-primary text-sm" 
//                                     ellipsis={{ rows: 2, expandable: true }}
//                                 >
//                                     {doc.sender}
//                                 </Paragraph>
//                             </div>
//                         </Col>
//                     )}
//                     {doc.receiver && (
//                         <Col xs={24} md={12}>
//                             <div className="p-3 bg-primary/5 rounded-lg border border-primary/20">
//                                 <Text className="text-xs text-gray-500 block mb-1">Receiver</Text>
//                                 <Paragraph 
//                                     className="!mb-0 font-semibold text-primary text-sm" 
//                                     ellipsis={{ rows: 2, expandable: true }}
//                                 >
//                                     {doc.receiver}
//                                 </Paragraph>
//                             </div>
//                         </Col>
//                     )}
//                 </Row>

//                 {/* Additional Conditions - EXPANDABLE */}
//                 {doc.additional_conditions && doc.additional_conditions.length > 0 && (
//                     <div className="mb-4">
//                         <Divider orientation="left" className="!border-primary !text-primary font-semibold !mb-3">
//                             Additional Conditions ({doc.additional_conditions.length})
//                         </Divider>
//                         <div className="space-y-2">
//                             {doc.additional_conditions.slice(0, conditionsExpanded ? undefined : 5).map((condition, idx) => (
//                                 <div key={idx} className="p-2 bg-gray-50 rounded border border-gray-200 text-xs">
//                                     <div className="flex items-start gap-2">
//                                         <Tag style={{ background: 'rgb(var(--primary-color))', color: 'rgb(var(--primary-text-color))' }} className="text-xs">
//                                             #{condition.point_number}
//                                         </Tag>
//                                         <Text className="flex-1 text-gray-700">{condition.text}</Text>
//                                     </div>
//                                     {condition.modified_by_amendment && (
//                                         <Tag color="orange" className="mt-1 text-xs">Modified</Tag>
//                                     )}
//                                     {condition.added_by_amendment && (
//                                         <Tag color="green" className="mt-1 text-xs">Added</Tag>
//                                     )}
//                                 </div>
//                             ))}
//                             {doc.additional_conditions.length > 5 && (
//                                 <div className='flex justify-center'>
//                                     <Button
//                                         type="link"
//                                         size="small"
//                                         onClick={() => toggleSection(index, 'conditions')}
//                                         className="text-primary font-semibold p-0"
//                                         icon={conditionsExpanded ? <MinusOutlined /> : <PlusOutlined />}
//                                     >
//                                         {conditionsExpanded 
//                                             ? 'Show Less' 
//                                             : `Show ${doc.additional_conditions.length - 5} More Conditions`
//                                         }
//                                     </Button>
//                                 </div>
//                             )}
//                         </div>
//                     </div>
//                 )}

//                 {/* Documents Required */}
//                 {doc.documents_required && doc.documents_required.length > 0 && (
//                     <div className="mb-4">
//                         <Divider orientation="left" className="!border-primary !text-primary font-semibold !mb-3">
//                             Documents Required ({doc.documents_required.length})
//                         </Divider>
//                         <div className="space-y-2">
//                             {doc.documents_required.map((docReq, idx) => (
//                                 <div key={idx} className="p-2 bg-gray-50 rounded border border-gray-200 text-xs">
//                                     <div className="flex items-start gap-2">
//                                         <Tag style={{ background: 'rgb(var(--primary-color))', color: 'rgb(var(--primary-text-color))' }} className="text-xs">
//                                             #{docReq.point_number}
//                                         </Tag>
//                                         <Paragraph 
//                                             className="!mb-0 flex-1 text-gray-700" 
//                                             ellipsis={{ rows: 2, expandable: true }}
//                                         >
//                                             {docReq.text}
//                                         </Paragraph>
//                                     </div>
//                                     {docReq.modified_by_amendment && (
//                                         <Tag color="orange" className="mt-1 text-xs">Modified</Tag>
//                                     )}
//                                 </div>
//                             ))}
//                         </div>
//                     </div>
//                 )}

//                 {/* Amendment History */}
//                 {doc.amendment_history && doc.amendment_history.length > 0 && (
//                     <div className="mb-4">
//                         <Divider orientation="left" className="!border-primary !text-primary font-semibold !mb-3">
//                             Amendment History ({doc.amendment_history.length})
//                         </Divider>
//                         <div className="space-y-2">
//                             {doc.amendment_history.map((amendment, idx) => (
//                                 <div key={idx} className="p-3 bg-gray-50 rounded-lg border border-gray-200">
//                                     <div className="flex justify-between items-start mb-2">
//                                         <Tag style={{ background: 'rgb(var(--primary-color))', color: 'rgb(var(--primary-text-color))' }} className="font-semibold">
//                                             Amendment #{amendment.amendment_number}
//                                         </Tag>
//                                         <Text className="text-xs text-gray-500">
//                                             {amendment.amendment_date} • Page: {amendment.page_reference}
//                                         </Text>
//                                     </div>
//                                     {amendment.changes && (
//                                         <div className="text-xs space-y-1">
//                                             {amendment.changes.conditions && amendment.changes.conditions.length > 0 && (
//                                                 <div className="flex items-center gap-2">
//                                                     <Badge count={amendment.changes.conditions.length} showZero style={{ backgroundColor: '#3B82F6' }} />
//                                                     <Text className="text-gray-600">Condition changes</Text>
//                                                 </div>
//                                             )}
//                                             {amendment.changes.documents && amendment.changes.documents.length > 0 && (
//                                                 <div className="flex items-center gap-2">
//                                                     <Badge count={amendment.changes.documents.length} showZero style={{ backgroundColor: '#10B981' }} />
//                                                     <Text className="text-gray-600">Document changes</Text>
//                                                 </div>
//                                             )}
//                                             {amendment.changes.description_of_goods && amendment.changes.description_of_goods.length > 0 && (
//                                                 <div className="flex items-center gap-2">
//                                                     <Badge count={amendment.changes.description_of_goods.length} showZero style={{ backgroundColor: '#8B5CF6' }} />
//                                                     <Text className="text-gray-600">Goods description changes</Text>
//                                                 </div>
//                                             )}
//                                         </div>
//                                     )}
//                                 </div>
//                             ))}
//                         </div>
//                     </div>
//                 )}

//                 {/* Fields - EXPANDABLE */}
//                 {doc.fields && Object.keys(doc.fields).length > 0 && (
//                     <div className="mb-4">
//                         <Divider orientation="left" className="!border-primary !text-primary font-semibold !mb-3">
//                             LC Fields ({Object.keys(doc.fields).length})
//                         </Divider>
//                         <Descriptions bordered size="small" column={1}>
//                             {Object.entries(doc.fields).slice(0, fieldsExpanded ? undefined : 10).map(([key, value]) => (
//                                 <Descriptions.Item 
//                                     key={key} 
//                                     label={<Text strong className="text-xs">{key.replace(/_/g, ' ')}</Text>}
//                                 >
//                                     <Paragraph 
//                                         className="!mb-0 text-xs" 
//                                         ellipsis={{ rows: 2, expandable: true }}
//                                     >
//                                         {String(value)}
//                                     </Paragraph>
//                                 </Descriptions.Item>
//                             ))}
//                         </Descriptions>
//                         {Object.keys(doc.fields).length > 10 && (
//                             <div className="text-center mt-2">
//                                 <Button
//                                     type="link"
//                                     size="small"
//                                     onClick={() => toggleSection(index, 'fields')}
//                                     className="text-primary font-semibold"
//                                     icon={fieldsExpanded ? <MinusOutlined /> : <PlusOutlined />}
//                                 >
//                                     {fieldsExpanded 
//                                         ? 'Show Less' 
//                                         : `Show ${Object.keys(doc.fields).length - 10} More Fields`
//                                     }
//                                 </Button>
//                             </div>
//                         )}
//                     </div>
//                 )}

//                 {/* Download Link */}
//                 {doc.download_url && (
//                     <div className="mt-4 pt-4 border-t border-gray-200">
//                         <a 
//                             href={`${import.meta.env.VITE_APP_API_BASE}${doc.download_url}`}
//                             target="_blank"
//                             rel="noopener noreferrer"
//                             className="text-primary hover:text-primary/80 font-medium text-sm"
//                         >
//                             📥 Download Consolidated LC
//                         </a>
//                     </div>
//                 )}
//             </Card>
//         );
//     };

//     // Render category documents
//     const renderCategoryDocuments = (categoryKey) => {
//         const category = getCategoryConfig().find(c => c.key === categoryKey);
//         const documents = category?.data || [];

//         if (documents.length === 0) {
//             return (
//                 <Empty
//                     description={`No ${category?.title} found`}
//                     className="my-8"
//                 />
//             );
//         }

//         return (
//             <div className="space-y-4">
//                 {documents.map((doc, index) => {
//                     if (categoryKey === 'lcs') return renderLCCard(doc, index);
//                     if (categoryKey === 'amendments') return renderAmendmentCard(doc, index);
//                     if (categoryKey === 'shipping_docs') return renderShippingCard(doc, index);
//                     if (categoryKey === 'unidentified') return renderUnidentifiedCard(doc, index);
//                     if (categoryKey === 'consolidated_lcs') return renderConsolidatedLCCard(doc, index);
//                     return null;
//                 })}
//             </div>
//         );
//     };

//     // Validation Issues Popover Content
//     const validationContent = (
//         <div className="max-w-md">
//             <div className="mb-3">
//                 <Text strong className="text-orange-600">
//                     Total Issues: {results?.validation?.total_issues || 0}
//                 </Text>
//             </div>
//             {results?.validation?.validation_log && results.validation.validation_log.length > 0 ? (
//                 <div className="space-y-2 max-h-64 overflow-y-auto">
//                     {results.validation.validation_log.map((log, index) => (
//                         <Alert
//                             key={index}
//                             message={log}
//                             type="warning"
//                             showIcon
//                             className="text-xs"
//                         />
//                     ))}
//                 </div>
//             ) : (
//                 <Text className="text-gray-500">No validation issues found</Text>
//             )}
//             {results?.validation?.valid_lcs && results.validation.valid_lcs.length > 0 && (
//                 <div className="mt-3 pt-3 border-t border-gray-200">
//                     <Text strong className="text-green-600 block mb-2">
//                         Valid LCs ({results.validation.valid_lcs.length}):
//                     </Text>
//                     <div className="flex flex-wrap gap-1">
//                         {results.validation.valid_lcs.map((lc, idx) => (
//                             <Tag key={idx} color="success" className="text-xs">
//                                 {lc}
//                             </Tag>
//                         ))}
//                     </div>
//                 </div>
//             )}
//         </div>
//     );

//     // Summary Popover Content
//     const summaryContent = (
//         <div className="max-w-lg">
//             {results?.summary && (
//                 <div className="space-y-3">
//                     <Row gutter={[12, 12]}>
//                         <Col span={12}>
//                             <div className="p-3 bg-primary/5 rounded-lg border border-primary/20">
//                                 <div className="flex items-center gap-2 mb-1">
//                                     <FileSearchOutlined className="text-primary text-lg" />
//                                     <Text className="text-xs text-gray-500">Files Analyzed</Text>
//                                 </div>
//                                 <div className="text-xl font-bold text-primary">
//                                     {results.summary.files_analyzed}
//                                 </div>
//                             </div>
//                         </Col>
//                         <Col span={12}>
//                             <div className="p-3 rounded-lg border" style={{ backgroundColor: '#F0FDF4', borderColor: '#BBF7D0' }}>
//                                 <div className="flex items-center gap-2 mb-1">
//                                     <FileTextOutlined className="text-lg" style={{ color: '#16A34A' }} />
//                                     <Text className="text-xs text-gray-500">LCs Found</Text>
//                                 </div>
//                                 <div className="text-xl font-bold" style={{ color: '#16A34A' }}>
//                                     {results.summary.lcs_found}
//                                 </div>
//                             </div>
//                         </Col>
//                         <Col span={12}>
//                             <div className="p-3 rounded-lg border" style={{ backgroundColor: '#FFF7ED', borderColor: '#FED7AA' }}>
//                                 <div className="flex items-center gap-2 mb-1">
//                                     <EditOutlined className="text-lg" style={{ color: '#EA580C' }} />
//                                     <Text className="text-xs text-gray-500">Amendments</Text>
//                                 </div>
//                                 <div className="text-xl font-bold" style={{ color: '#EA580C' }}>
//                                     {results.summary.amendments_found}
//                                 </div>
//                             </div>
//                         </Col>
//                         <Col span={12}>
//                             <div className="p-3 rounded-lg border" style={{ backgroundColor: '#EFF6FF', borderColor: '#BFDBFE' }}>
//                                 <div className="flex items-center gap-2 mb-1">
//                                     <ContainerOutlined className="text-lg" style={{ color: '#2563EB' }} />
//                                     <Text className="text-xs text-gray-500">Shipping Docs</Text>
//                                 </div>
//                                 <div className="text-xl font-bold" style={{ color: '#2563EB' }}>
//                                     {results.summary.shipping_docs_found}
//                                 </div>
//                             </div>
//                         </Col>
//                         <Col span={12}>
//                             <div className="p-3 rounded-lg border" style={{ backgroundColor: '#FAF5FF', borderColor: '#E9D5FF' }}>
//                                 <div className="flex items-center gap-2 mb-1">
//                                     <MergeCellsOutlined className="text-lg" style={{ color: '#9333EA' }} />
//                                     <Text className="text-xs text-gray-500">Consolidated</Text>
//                                 </div>
//                                 <div className="text-xl font-bold" style={{ color: '#9333EA' }}>
//                                     {results.summary.consolidated_lcs || 0}
//                                 </div>
//                             </div>
//                         </Col>
//                         <Col span={12}>
//                             <div className="p-3 rounded-lg border" style={{ backgroundColor: '#F9FAFB', borderColor: '#E5E7EB' }}>
//                                 <div className="flex items-center gap-2 mb-1">
//                                     <QuestionCircleOutlined className="text-lg" style={{ color: '#6B7280' }} />
//                                     <Text className="text-xs text-gray-500">Unidentified</Text>
//                                 </div>
//                                 <div className="text-xl font-bold" style={{ color: '#6B7280' }}>
//                                     {results.summary.unidentified_found}
//                                 </div>
//                             </div>
//                         </Col>
//                         {results.summary.validation_issues !== undefined && (
//                             <Col span={24}>
//                                 <div 
//                                     className="p-3 rounded-lg border"
//                                     style={
//                                         results.summary.validation_issues > 0 
//                                             ? { backgroundColor: '#FEF2F2', borderColor: '#FECACA' }
//                                             : { backgroundColor: '#F0FDF4', borderColor: '#BBF7D0' }
//                                     }
//                                 >
//                                     <div className="flex items-center gap-2 mb-1">
//                                         <AuditOutlined 
//                                             className="text-lg" 
//                                             style={{ color: results.summary.validation_issues > 0 ? '#DC2626' : '#16A34A' }}
//                                         />
//                                         <Text className="text-xs text-gray-500">Validation Issues</Text>
//                                     </div>
//                                     <div 
//                                         className="text-xl font-bold"
//                                         style={{ color: results.summary.validation_issues > 0 ? '#DC2626' : '#16A34A' }}
//                                     >
//                                         {results.summary.validation_issues}
//                                     </div>
//                                 </div>
//                             </Col>
//                         )}
//                     </Row>
//                 </div>
//             )}
//         </div>
//     );

//     if (loading) {
//         return (
//             <div className="flex items-center justify-center min-h-screen bg-gray-50">
//                 <Spin size="large" tip="Loading results..." />
//             </div>
//         );
//     }

//     if (error) {
//         return (
//             <div className="p-8 bg-gray-50 min-h-screen">
//                 <Alert
//                     message="Error Loading Results"
//                     description={error}
//                     type="error"
//                     showIcon
//                     action={
//                         <Button onClick={fetchResults}>Retry</Button>
//                     }
//                 />
//             </div>
//         );
//     }

//     const categories = getCategoryConfig();
//     const hasValidationIssues = results?.validation?.total_issues > 0;

//     return (
//         <div className="min-h-screen p-2">
//             <div className="max-w-7xl mx-auto">
//                 {/* Header */}
//                 <div className="mb-8">
//                     <div className="flex items-center justify-between flex-wrap gap-4">
//                         <div className='flex items-center gap-2'>
//                             <Button
//                                 icon={<ArrowLeftOutlined />}
//                                 onClick={() => navigate('/projects')}
//                             />
//                             <h2 className="font-semibold text-3xl text-primary">
//                                 Project Analysis
//                             </h2>
//                         </div>
                        
//                         <div className="flex gap-3">
//                             {/* Summary Popover */}
//                             <Popover
//                                 content={summaryContent}
//                                 title={
//                                     <span className="text-primary font-semibold">
//                                         <BarChartOutlined /> Processing Summary
//                                     </span>
//                                 }
//                                 trigger={["hover", "click"]}
//                                 placement="bottom"
//                             >
//                                 <Button
//                                     type="default"
//                                     icon={<BarChartOutlined />}
//                                     className="border-primary text-primary hover:bg-primary/10"
//                                 >
//                                     Summary
//                                 </Button>
//                             </Popover>

//                             {/* Validation Issues Button */}
//                             {hasValidationIssues && (
//                                 <Popover
//                                     content={validationContent}
//                                     title={
//                                         <span className="text-orange-600 font-semibold">
//                                             <WarningOutlined /> Validation Issues
//                                         </span>
//                                     }
//                                     trigger={["hover", "click"]}
//                                     placement="bottom"
//                                 >
//                                     <Badge count={results.validation.total_issues} offset={[-5, 5]}>
//                                         <Button
//                                             type="default"
//                                             icon={<ExclamationCircleOutlined />}
//                                             className="border-orange-500 text-orange-600 hover:bg-orange-50"
//                                         >
//                                             Validation Issues
//                                         </Button>
//                                     </Badge>
//                                 </Popover>
//                             )}
                            
//                             <MyButton className="py-[6px]" onClick={() => navigate(`/${jobId}/checklist?`)}>
//                                 View Checklist
//                             </MyButton>
//                         </div>
//                     </div>
//                 </div>

//                 {/* Category Cards */}
//                 <div className="mb-2">
//                     <Title level={4} className="mb-4 text-gray-700">
//                         Document Categories
//                     </Title>
                    
//                     <div className="flex gap-4 overflow-x-auto pb-2 px-2">
//                         {categories.map((category) => (
//                             <div
//                                 key={category.key}
//                                 ref={el => categoryRefs.current[category.key] = el}
//                                 style={{ minWidth: '180px', flex: '1 1 0' }}
//                                 className="flex"
//                             >
//                                 <Card
//                                     hoverable
//                                     className={`border-2 cursor-pointer transition-all duration-300 w-full relative overflow-hidden ${
//                                         selectedCategory === category.key
//                                             ? `border-primary shadow-2xl scale-105 ring-4 ring-primary/20`
//                                             : 'border-gray-200 shadow-sm hover:shadow-lg hover:border-primary/50'
//                                     }`}
//                                     onClick={() => setSelectedCategory(category.key)}
//                                     bodyStyle={{ 
//                                         padding: '16px',
//                                         display: 'flex',
//                                         flexDirection: 'column',
//                                         justifyContent: 'space-between',
//                                         height: '100%',
//                                     }}
//                                 >
//                                     {/* Selected Indicator */}
//                                     {selectedCategory === category.key && (
//                                         <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary via-primary to-primary/80"></div>
//                                     )}

//                                     <div className="text-center">
//                                         {/* Icon Circle */}
//                                         <div className="flex justify-center mb-3">
//                                             <div className={`w-12 h-12 rounded-full flex items-center justify-center transition-all duration-300 ${
//                                                 selectedCategory === category.key
//                                                     ? 'bg-gradient-to-br from-primary to-primary/80 text-textPrimary shadow-lg'
//                                                     : 'bg-gray-100 text-gray-500'
//                                             }`}>
//                                                 <span className="text-2xl">
//                                                     {category.icon}
//                                                 </span>
//                                             </div>
//                                         </div>
                                        
//                                         {/* Title */}
//                                         <div 
//                                             className={`mb-2 font-semibold text-sm transition-colors duration-300 min-h-[40px] flex items-center justify-center ${
//                                                 selectedCategory === category.key
//                                                     ? 'text-primary'
//                                                     : 'text-gray-700'
//                                             }`}
//                                         >
//                                             {category.title}
//                                         </div>
                                        
//                                         {/* Count Badge */}
//                                         <div className="flex justify-center">
//                                             <div className={`px-4 py-1 rounded-full font-bold text-lg transition-all duration-300 ${
//                                                 selectedCategory === category.key
//                                                     ? 'bg-gradient-to-r from-primary to-primary/80 text-textPrimary shadow-md'
//                                                     : category.count > 0
//                                                     ? 'bg-primary/10 text-primary'
//                                                     : 'bg-gray-100 text-gray-400'
//                                             }`}>
//                                                 {category.count}
//                                             </div>
//                                         </div>
//                                     </div>
//                                 </Card>
//                             </div>
//                         ))}
//                     </div>
//                 </div>

//                 {/* Connection Arrow - Positioned from selected card */}
//                 {selectedCategory && (
//                     <div 
//                         className="relative mb-2"
//                         style={{ 
//                             marginLeft: `${arrowPosition.left}px`,
//                             width: `${arrowPosition.width}px`,
//                         }}
//                     >
//                         <div className="flex flex-col items-center">
//                             <div className="w-1 h-8 bg-gradient-to-b from-primary to-primary/50"></div>
//                             <div className="w-12 h-12 bg-primary rounded-full flex items-center justify-center text-textPrimary shadow-lg animate-bounce">
//                                 <DownOutlined className="text-xl" />
//                             </div>
//                             <div className="w-1 h-8 bg-gradient-to-b from-primary/50 to-primary/40"></div>
//                         </div>
//                     </div>
//                 )}

//                 {/* Document Details */}
//                 {selectedCategory ? (
//                     <div className="bg-white rounded-xl shadow-lg p-6 border-2 border-primary/20">
//                         <div className="mb-6 flex items-center justify-between">
//                             <div className="flex items-center gap-4">
//                                 <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center text-textPrimary shadow-md">
//                                     {categories.find(c => c.key === selectedCategory)?.icon}
//                                 </div>
//                                 <div>
//                                     <Title level={3} className="!mb-0 text-primary">
//                                         {categories.find(c => c.key === selectedCategory)?.title}
//                                     </Title>
//                                     <Text className="text-gray-500">
//                                         {categories.find(c => c.key === selectedCategory)?.count} document(s)
//                                     </Text>
//                                 </div>
//                             </div>
//                             <Button
//                                 onClick={() => setSelectedCategory(null)}
//                                 type="text"
//                                 className="text-gray-500 hover:text-primary"
//                             >
//                                 Clear Selection
//                             </Button>
//                         </div>

//                         <Divider className="my-4" />

//                         {renderCategoryDocuments(selectedCategory)}
//                     </div>
//                 ) : (
//                     <div className="text-center py-16">
//                         <div className="w-24 h-24 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
//                             <QuestionCircleOutlined className="text-5xl text-primary" />
//                         </div>
//                         <Title level={4} className="text-gray-600 mb-2">
//                             Select a category to view documents
//                         </Title>
//                         <Text className="text-gray-500">
//                             Click on any category card above to explore the documents
//                         </Text>
//                     </div>
//                 )}
//             </div>

//             {/* PDF Viewer Modal */}
//             <PDFViewerModal
//                 visible={pdfModalVisible}
//                 onClose={() => {
//                     setPdfModalVisible(false);
//                     setSelectedDocument(null);
//                 }}
//                 document={selectedDocument}
//                 jobId={jobId}
//             />
//         </div>
//     );
// };

// export default ProjectDetailsPage;