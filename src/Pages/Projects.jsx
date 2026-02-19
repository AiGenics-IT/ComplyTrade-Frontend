import React, { useState, useEffect, useMemo } from 'react';
import { Row, Col, Segmented, ConfigProvider, Spin, Empty, message, DatePicker, Select } from 'antd';
import {
    PlusOutlined,
    AppstoreOutlined,
    UnorderedListOutlined,
    SearchOutlined,
    FilterOutlined,
} from '@ant-design/icons';
import { NEW_PROJECT_PATH } from '../routes/ROUTE_CONSTATNT';
import { useNavigate } from 'react-router-dom';
import MyButton from '../Components/Button/MyButton';
import MyInput from '../Components/Input/MyInput';
import ProjectCard from '../Components/Projects/ProjectCard';
import JobsTable from '../Components/Jobs/JobsTable';
import DeleteConfirmModal from '../Components/Projects/DeleteConfirmModal';

const API_BASE = import.meta.env.VITE_APP_API_BASE;

const STATUS_OPTIONS = [
    { label: 'Completed', value: 'completed' },
    { label: 'Pending', value: 'pending' },
    { label: 'Processing', value: 'processing' },
    { label: 'Failed', value: 'failed' },
];

const Projects = () => {
    const navigate = useNavigate();
    const [activeView, setActiveView] = useState('table');
    const [jobs, setJobs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleting, setDeleting] = useState(false);

    // Filter states
    const [statusFilter, setStatusFilter] = useState([]);
    const [searchText, setSearchText] = useState('');
    const [dateRange, setDateRange] = useState(null);

    const fetchJobs = async () => {
        try {
            setLoading(true);
            const res = await fetch(`${API_BASE}/api/jobs`);
            if (!res.ok) throw new Error('Failed to fetch jobs');
            const json = await res.json();
            setJobs(json.jobs || []);
        } catch {
            setJobs([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchJobs();
    }, []);

    // Frontend filtering
    const filteredJobs = useMemo(() => {
        return jobs.filter((job) => {
            // Status filter
            if (statusFilter.length > 0 && !statusFilter.includes(job.status)) return false;

            // Search filter (filename or job ID)
            if (searchText.trim()) {
                const term = searchText.toLowerCase();
                const matchesFile = job.filenames?.some((f) => f.toLowerCase().includes(term));
                const matchesId = job.job_id?.toLowerCase().includes(term);
                if (!matchesFile && !matchesId) return false;
            }

            // Date range filter
            if (dateRange?.[0] && dateRange?.[1]) {
                const jobTime = new Date(job.created_at).getTime();
                if (
                    jobTime < dateRange[0].startOf('day').valueOf() ||
                    jobTime > dateRange[1].endOf('day').valueOf()
                )
                    return false;
            }

            return true;
        });
    }, [jobs, statusFilter, searchText, dateRange]);

    const hasActiveFilters = statusFilter.length > 0 || searchText || dateRange;

    const handleDelete = async () => {
        if (!deleteTarget) return;
        try {
            setDeleting(true);
            const res = await fetch(`${API_BASE}/api/job/${deleteTarget.job_id}`, {
                method: 'DELETE',
            });
            if (!res.ok) throw new Error('Failed to delete project');
            message.success('Project deleted successfully');
            setDeleteTarget(null);
            fetchJobs();
        } catch {
            message.error('Failed to delete project');
        } finally {
            setDeleting(false);
        }
    };

    const clearFilters = () => {
        setStatusFilter([]);
        setSearchText('');
        setDateRange(null);
    };

    return (
        <div className="p-6 bg-gray-50 min-h-screen">
            {/* Header */}
            <div className="flex justify-between items-center mb-6">
                <div>
                    <h1 className="text-2xl text-primary font-bold m-0">LC Job Projects</h1>
                    <p className="text-gray-600 mt-1 mb-0">Manage and track your Letter of Credit jobs</p>
                </div>
                <div className="flex gap-3 items-center">
                    <ConfigProvider
                        theme={{
                            components: {
                                Segmented: {
                                    itemSelectedBg: 'rgb(var(--primary-color))',
                                    itemSelectedColor: 'rgb(var(--background-color))',
                                    itemHoverBg: 'rgba(var(--primary-color), 0.1)',
                                },
                            },
                        }}
                    >
                        <Segmented
                            value={activeView}
                            onChange={setActiveView}
                            className='bg-primary/10'
                            size='large'
                            options={[
                                {
                                    value: 'card',
                                    icon: <AppstoreOutlined />,
                                    label: '',
                                },
                                {
                                    value: 'table',
                                    icon: <UnorderedListOutlined />,
                                    label: '',
                                },
                            ]}
                        />
                    </ConfigProvider>
                    <MyButton
                        size="middle"
                        type="primary"
                        icon={<PlusOutlined />}
                        className="py-1.5"
                        onClick={() => navigate(NEW_PROJECT_PATH)}
                    >
                        New Project
                    </MyButton>
                </div>
            </div>

            {/* Filter Bar */}
            <div className="bg-white rounded-xl p-4 mb-6 border border-gray-100 shadow-sm">
                <div className="flex flex-wrap gap-3 items-center">
                    {/* Search */}
                    <div className="min-w-[200px] max-w-[300px] flex-1">
                        <MyInput
                            placeholder="Search filename or Job ID..."
                            prefix={<SearchOutlined className="text-gray-400" />}
                            allowClear
                            value={searchText}
                            onChange={(e) => setSearchText(e.target.value)}
                        />
                    </div>

                    {/* Divider */}
                    <div className="w-px h-8 bg-gray-200 hidden sm:block" />

                    {/* Status Multi-Select */}
                    <ConfigProvider
                        theme={{
                            components: {
                                Select: {
                                    activeBorderColor: 'rgb(var(--primary-color))',
                                    hoverBorderColor: 'rgb(var(--tertiary-color))',
                                    activeOutlineColor: 'rgba(var(--primary-color), 0.15)',
                                    optionSelectedBg: 'rgba(var(--primary-color), 0.1)',
                                    optionSelectedColor: 'rgb(var(--primary-color))',
                                    colorPrimary: 'rgb(var(--primary-color))',
                                    multipleItemBg: 'rgba(var(--primary-color), 0.1)',
                                    multipleItemColorDisabled: 'rgb(var(--primary-color))',
                                },
                            },
                        }}
                    >
                        <Select
                            mode="multiple"
                            allowClear
                            placeholder={<span className="flex items-center gap-1.5"><FilterOutlined /> Status</span>}
                            value={statusFilter}
                            onChange={setStatusFilter}
                            options={STATUS_OPTIONS}
                            className="min-w-[160px] rounded-lg"
                            maxTagCount="responsive"
                        />
                    </ConfigProvider>

                    {/* Divider */}
                    <div className="w-px h-8 bg-gray-200 hidden sm:block" />

                    {/* Date Range */}
                    <ConfigProvider
                        theme={{
                            components: {
                                DatePicker: {
                                    activeBorderColor: 'rgb(var(--primary-color))',
                                    hoverBorderColor: 'rgb(var(--tertiary-color))',
                                    activeShadow: '0 0 0 2px rgba(var(--primary-color), 0.15)',
                                    colorPrimary: 'rgb(var(--primary-color))',
                                },
                            },
                        }}
                    >
                        <DatePicker.RangePicker
                            value={dateRange}
                            onChange={setDateRange}
                            className="rounded-lg"
                            placeholder={['From', 'To']}
                        />
                    </ConfigProvider>

                    {/* Results count + Clear */}
                    <div className="flex items-center gap-3 ml-auto">
                        {hasActiveFilters && (
                            <button
                                onClick={clearFilters}
                                className="text-xs text-red-400 font-medium hover:text-red-500 transition-colors bg-transparent border-0 cursor-pointer"
                            >
                                Clear All
                            </button>
                        )}
                        <span className="text-xs text-gray-400">
                            {filteredJobs.length} of {jobs.length} jobs
                        </span>
                    </div>
                </div>
            </div>

            {/* Content */}
            {activeView === 'card' ? (
                loading ? (
                    <div className="flex justify-center items-center py-20">
                        <Spin size="large" />
                    </div>
                ) : filteredJobs.length === 0 ? (
                    <Empty
                        description={hasActiveFilters ? 'No jobs match your filters' : 'No jobs found'}
                        className="py-20"
                    />
                ) : (
                    <Row gutter={[16, 16]}>
                        {filteredJobs.map((job) => (
                            <Col xs={24} sm={12} lg={8} xl={6} key={job.job_id}>
                                <ProjectCard job={job} onDelete={setDeleteTarget} />
                            </Col>
                        ))}
                    </Row>
                )
            ) : (
                <JobsTable
                    showCard={true}
                    title={`All Jobs${hasActiveFilters ? ` (${filteredJobs.length} of ${jobs.length})` : ''}`}
                    onDelete={setDeleteTarget}
                    data={loading ? null : filteredJobs}
                />
            )}

            <DeleteConfirmModal
                open={!!deleteTarget}
                jobName={deleteTarget?.filenames?.[0] || deleteTarget?.job_id}
                loading={deleting}
                onConfirm={handleDelete}
                onCancel={() => !deleting && setDeleteTarget(null)}
            />
        </div>
    );
};

export default Projects;
