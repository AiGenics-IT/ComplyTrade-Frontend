import React, { useState, useEffect } from 'react';
import { Row, Col, Segmented, ConfigProvider, Spin, Empty, message } from 'antd';
import {
    PlusOutlined,
    AppstoreOutlined,
    UnorderedListOutlined,
} from '@ant-design/icons';
import { NEW_PROJECT_PATH } from '../routes/ROUTE_CONSTATNT';
import { useNavigate } from 'react-router-dom';
import MyButton from '../Components/Button/MyButton';
import ProjectCard from '../Components/Projects/ProjectCard';
import JobsTable from '../Components/Jobs/JobsTable';
import DeleteConfirmModal from '../Components/Projects/DeleteConfirmModal';

const API_BASE = import.meta.env.VITE_APP_API_BASE;

const Projects = () => {
    const navigate = useNavigate();
    const [activeView, setActiveView] = useState('table');
    const [jobs, setJobs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleting, setDeleting] = useState(false);
    const [refreshKey, setRefreshKey] = useState(0);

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
            setRefreshKey((k) => k + 1);
            fetchJobs();
        } catch {
            message.error('Failed to delete project');
        } finally {
            setDeleting(false);
        }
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

            {/* Content */}
            {activeView === 'card' ? (
                loading ? (
                    <div className="flex justify-center items-center py-20">
                        <Spin size="large" />
                    </div>
                ) : jobs.length === 0 ? (
                    <Empty description="No jobs found" className="py-20" />
                ) : (
                    <Row gutter={[16, 16]}>
                        {jobs.map((job) => (
                            <Col xs={24} sm={12} lg={8} xl={6} key={job.job_id}>
                                <ProjectCard job={job} onDelete={setDeleteTarget} />
                            </Col>
                        ))}
                    </Row>
                )
            ) : (
                <JobsTable key={refreshKey} showCard={true} title="All Jobs" onDelete={setDeleteTarget} />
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
