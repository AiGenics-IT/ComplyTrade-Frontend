import { useState } from 'react';
import { Row, Col, Card, Spin } from 'antd';
import {
    ProjectOutlined,
    FileSearchOutlined,
    FileTextOutlined,
    FileDoneOutlined,
    SwapOutlined,
    CloudUploadOutlined,
    SafetyCertificateOutlined,
    CheckCircleOutlined,
    ClockCircleOutlined,
    CloseCircleOutlined,
    ThunderboltOutlined,
    CalendarOutlined,
    DownOutlined,
} from '@ant-design/icons';

const StatCard = ({ icon: Icon, label, value, accent = 'primary' }) => {
    const bgClass = `bg-${accent}/10`;
    const iconBgClass = `bg-${accent}`;

    return (
        <Card bordered={false} className="rounded-xl shadow-sm hover:shadow-md transition-shadow duration-300">
            <div className="flex items-center gap-4">
                <div className={`flex justify-center items-center w-12 h-12 rounded-lg ${iconBgClass}`}>
                    <Icon className="text-xl !text-textPrimary" />
                </div>
                <div>
                    <div className="text-xs text-gray-500 mb-0.5">{label}</div>
                    <div className="text-2xl font-bold text-textTertiary">{value?.toLocaleString()}</div>
                </div>
            </div>
        </Card>
    );
};

const MiniStat = ({ icon: Icon, label, value, accent = 'primary' }) => {
    const iconColorClass = `text-${accent}`;
    return (
        <div className={`flex items-center gap-3 p-3 rounded-lg bg-${accent}/5`}>
            <Icon className={`text-lg ${iconColorClass}`} />
            <div className="flex-1 min-w-0">
                <div className="text-xs text-textTertiary truncate">{label}</div>
                <div className="text-base font-semibold text-textTertiary">{value}</div>
            </div>
        </div>
    );
};

const DOC_TYPES_KEY = 'analytics_doc_types_open';

const AnalyticsStats = ({ data, loading, error }) => {
    const [docTypesOpen, setDocTypesOpen] = useState(() => {
        const stored = localStorage.getItem(DOC_TYPES_KEY);
        return stored === null ? false : stored === 'true';
    });

    if (loading) {
        return (
            <div className="flex justify-center items-center py-12">
                <Spin size="large" />
            </div>
        );
    }

    if (error) {
        return (
            <Card className="rounded-xl shadow-sm mb-6">
                <div className="text-center py-6 text-red-500">Failed to load analytics: {error}</div>
            </Card>
        );
    }

    if (!data) return null;

    const primaryStats = [
        { icon: ProjectOutlined, label: 'Total Jobs', value: data.total_jobs, accent: 'primary' },
        { icon: FileSearchOutlined, label: 'LCs Found', value: data.total_lcs_found, accent: 'primary' },
        { icon: FileTextOutlined, label: 'Pages Processed', value: data.total_pages_processed, accent: 'primary' },
        { icon: FileDoneOutlined, label: 'Documents Identified', value: data.total_documents_identified, accent: 'primary' },
        { icon: SwapOutlined, label: 'Amendments Found', value: data.total_amendments_found, accent: 'primary' },
        { icon: CloudUploadOutlined, label: 'Files Processed', value: data.total_files_processed, accent: 'primary' },
    ];

    return (
        <div className="mb-6 space-y-4">
            {/* Primary stat cards */}
            <Row gutter={[16, 16]}>
                {primaryStats.map((stat, i) => (
                    <Col xs={24} sm={12} lg={8} xl={4} key={i}>
                        <StatCard {...stat} />
                    </Col>
                ))}
            </Row>

            {/* Secondary row: Job status + Verifications + Averages */}
            <Row gutter={[16, 16]}>
                {/* Job Status Breakdown */}
                <Col xs={24} md={8}>
                    <Card bordered={false} className="rounded-xl shadow-sm h-full">
                        <h3 className="text-sm font-semibold text-textTertiary mb-3 flex items-center gap-2">
                            <ThunderboltOutlined className="text-primary" />
                            Job Status
                        </h3>
                        <div className="space-y-2">
                            <MiniStat icon={CheckCircleOutlined} label="Completed" value={data.jobs_completed} accent="primary" />
                            <MiniStat icon={ClockCircleOutlined} label="Pending" value={data.jobs_pending} accent="secondary" />
                            <MiniStat icon={CloseCircleOutlined} label="Failed" value={data.jobs_failed} accent="tertiary" />
                        </div>
                    </Card>
                </Col>

                {/* Verifications + Recent */}
                <Col xs={24} md={8}>
                    <Card bordered={false} className="rounded-xl shadow-sm h-full">
                        <h3 className="text-sm font-semibold text-textTertiary mb-3 flex items-center gap-2">
                            <SafetyCertificateOutlined className="text-primary" />
                            Verifications & Activity
                        </h3>
                        <div className="space-y-2">
                            <MiniStat icon={SafetyCertificateOutlined} label="Total Verifications" value={data.total_verifications} accent="primary" />
                            <MiniStat icon={CheckCircleOutlined} label="Completed Verifications" value={data.completed_verifications} accent="primary" />
                            <MiniStat icon={CalendarOutlined} label="Jobs (Last 7 Days)" value={data.jobs_last_7_days} accent="tertiary" />
                        </div>
                    </Card>
                </Col>

                {/* Averages */}
                <Col xs={24} md={8}>
                    <Card bordered={false} className="rounded-xl shadow-sm h-full">
                        <h3 className="text-sm font-semibold text-textTertiary mb-3 flex items-center gap-2">
                            <FileDoneOutlined className="text-primary" />
                            Averages per Job
                        </h3>
                        <div className="space-y-2">
                            <MiniStat icon={FileTextOutlined} label="Pages / Job" value={data.averages.pages_per_job} accent="primary" />
                            <MiniStat icon={FileSearchOutlined} label="LCs / Job" value={data.averages.lcs_per_job} accent="tertiary" />
                            <MiniStat icon={SwapOutlined} label="Amendments / Job" value={data.averages.amendments_per_job} accent="secondary" />
                            <MiniStat icon={FileDoneOutlined} label="Docs / Job" value={data.averages.supporting_docs_per_job} accent="primary" />
                        </div>
                    </Card>
                </Col>
            </Row>

            {/* Documents by Type - Collapsible */}
            {data.documents_by_type && Object.keys(data.documents_by_type).length > 0 && (
                <Card bordered={false} className="rounded-xl shadow-sm" bodyStyle={{ padding: 0 }}>
                    <div
                        className="flex items-center justify-between px-6 py-4 cursor-pointer select-none hover:bg-gray-50 transition-colors duration-200 rounded-xl"
                        onClick={() => {
                            const next = !docTypesOpen;
                            setDocTypesOpen(next);
                            localStorage.setItem(DOC_TYPES_KEY, String(next));
                        }}
                    >
                        <h3 className="text-sm font-semibold text-textTertiary m-0 flex items-center gap-2">
                            <FileTextOutlined className="text-primary" />
                            Identified Document Types
                        </h3>
                        <div className="flex items-center gap-2">
                            <span className="text-xs bg-primary/10 text-primary font-semibold px-2.5 py-1 rounded-full">
                                {Object.keys(data.documents_by_type).length} types detected
                            </span>
                            <DownOutlined
                                className={`text-xs text-gray-400 transition-transform duration-300 ${docTypesOpen ? 'rotate-180' : ''}`}
                            />
                        </div>
                    </div>
                    <div
                        className={`overflow-hidden transition-all duration-300 ease-in-out ${docTypesOpen ? 'max-h-[2000px] opacity-100' : 'max-h-0 opacity-0'}`}
                    >
                        <div className="px-6 pb-5">
                            <Row gutter={[12, 12]}>
                                {Object.entries(data.documents_by_type).map(([type, count], i) => {
                                    const styles = [
                                        'bg-primary/5 border-primary/15 text-primary hover:bg-primary/10',
                                        'bg-tertiary/5 border-tertiary/15 text-tertiary hover:bg-tertiary/10',
                                        'bg-secondary/5 border-secondary/15 text-secondary hover:bg-secondary/10',
                                    ];
                                    const style = styles[i % styles.length];
                                    return (
                                        <Col xs={12} sm={8} md={6} lg={4} key={type}>
                                            <div className={`border rounded-lg p-3 text-center transition-colors duration-200 h-full flex flex-col justify-center ${style}`}>
                                                <div className="text-xl font-bold mb-1">{count}</div>
                                                <div className="text-[11px] text-gray-500 leading-tight">{type}</div>
                                            </div>
                                        </Col>
                                    );
                                })}
                            </Row>
                        </div>
                    </div>
                </Card>
            )}
        </div>
    );
};

export default AnalyticsStats;
