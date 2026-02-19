import { useEffect, useState } from 'react';
import { Table, Tag, Space, Badge, Button, Spin, Card, Tooltip, message } from 'antd';
import {
    EyeOutlined,
    DeleteOutlined,
    FileTextOutlined,
    CheckCircleOutlined,
    ClockCircleOutlined,
    CloseCircleOutlined,
    WarningOutlined,
    CopyOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { PROJECTS_PATH } from '../../routes/ROUTE_CONSTATNT';

const API_BASE = import.meta.env.VITE_APP_API_BASE;

const statusConfig = {
    completed: { label: 'Completed', icon: CheckCircleOutlined, className: 'bg-primary/10 text-primary border-0 font-semibold' },
    pending: { label: 'Pending', icon: ClockCircleOutlined, className: 'bg-secondary/10 text-secondary border-0 font-semibold' },
    processing: { label: 'Processing', icon: ClockCircleOutlined, className: 'bg-secondary/10 text-tertiary border-0 font-semibold' },
    failed: { label: 'Failed', icon: CloseCircleOutlined, className: 'bg-red-50 text-red-500 border-0 font-semibold' },
};

const columns = (navigate, onDelete) => [
    {
        title: <span className="pl-3">Files</span>,
        dataIndex: 'filenames',
        key: 'filenames',
        render: (filenames) => (
            <div className="flex items-center gap-2 pl-3">
                <FileTextOutlined className="text-primary" />
                <strong className="text-primary truncate max-w-[180px]">
                    {filenames?.[0] || '—'}
                </strong>
                {filenames?.length > 1 && (
                    <span className="text-xs text-gray-400">+{filenames.length - 1}</span>
                )}
            </div>
        ),
    },
    {
        title: 'Job ID',
        dataIndex: 'job_id',
        key: 'job_id',
        render: (id) => (
            <div className="flex items-center gap-1.5">
                <Tooltip title={id}>
                    <code className="bg-gray-100 px-1.5 py-0.5 rounded text-xs">
                        {id?.slice(0, 8)}...
                    </code>
                </Tooltip>
                <CopyOutlined
                    className="text-xs text-gray-400 hover:text-primary cursor-pointer transition-colors"
                    onClick={(e) => {
                        e.stopPropagation();
                        navigator.clipboard.writeText(id);
                        message.success('Job ID copied');
                    }}
                />
            </div>
        ),
    },
    {
        title: 'Status',
        dataIndex: 'status',
        key: 'status',
        render: (status, record) => {
            const cfg = statusConfig[status] || statusConfig.pending;
            const hasErrors = record.errors?.length > 0;
            return (
                <div className="flex items-center gap-1.5">
                    <Tag icon={<cfg.icon />} className={cfg.className}>
                        {cfg.label}
                    </Tag>
                    {hasErrors && <WarningOutlined className="text-orange-400 text-xs" />}
                </div>
            );
        },
        filters: [
            { text: 'Completed', value: 'completed' },
            { text: 'Pending', value: 'pending' },
            { text: 'Processing', value: 'processing' },
            { text: 'Failed', value: 'failed' },
        ],
        onFilter: (value, record) => record.status === value,
    },
    {
        title: 'Pages',
        dataIndex: 'total_pages',
        key: 'total_pages',
        // sorter: (a, b) => a.total_pages - b.total_pages,
        render: (num) => <Badge count={num} showZero style={{ background: 'rgb(var(--primary-color))' }} />,
    },
    {
        title: 'LCs',
        dataIndex: 'lcs_found',
        key: 'lcs_found',
        // sorter: (a, b) => a.lcs_found - b.lcs_found,
    },
    {
        title: 'Amendments',
        dataIndex: 'amendments_found',
        key: 'amendments_found',
        // sorter: (a, b) => a.amendments_found - b.amendments_found,
    },
    {
        title: 'Docs',
        dataIndex: 'supporting_docs',
        key: 'supporting_docs',
        // sorter: (a, b) => a.supporting_docs - b.supporting_docs,
    },
    {
        title: 'Created',
        dataIndex: 'created_at',
        key: 'created_at',
        // sorter: (a, b) => new Date(a.created_at) - new Date(b.created_at),
        // defaultSortOrder: 'descend',
        render: (date) => {
            if (!date) return '—';
            const d = new Date(date);
            return (
                <span className="text-xs text-gray-500">
                    {d.toLocaleDateString()} {d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
            );
        },
    },
    {
        title: 'Actions',
        key: 'actions',
        fixed: 'right',
        width: 100,
        render: (_, record) => (
            <Space>
                <Button
                    type="link"
                    size="small"
                    icon={<EyeOutlined />}
                    className="text-primary"
                    onClick={() => navigate?.(`/${PROJECTS_PATH}/${record.job_id}`)}
                />
                {onDelete && (
                    <Button
                        type="link"
                        size="small"
                        icon={<DeleteOutlined />}
                        className="!text-red-400 hover:!text-red-500"
                        onClick={() => onDelete(record)}
                    />
                )}
            </Space>
        ),
    },
];

const JobsTable = ({ limit, title = 'Recent Jobs', showCard = true, onDelete, data }) => {
    const navigate = useNavigate();
    const [internalJobs, setInternalJobs] = useState([]);
    const [internalLoading, setInternalLoading] = useState(true);

    const useExternalData = data !== undefined && data !== null;

    useEffect(() => {
        if (data !== undefined && data !== null) return;
        const fetchJobs = async () => {
            try {
                setInternalLoading(true);
                const res = await fetch(`${API_BASE}/api/jobs`);
                if (!res.ok) throw new Error('Failed to fetch jobs');
                const json = await res.json();
                const mapped = (json.jobs || []).map((job) => ({ ...job, key: job.job_id }));
                setInternalJobs(limit ? mapped.slice(0, limit) : mapped);
            } catch {
                setInternalJobs([]);
            } finally {
                setInternalLoading(false);
            }
        };
        fetchJobs();
    }, [limit, data]);

    const jobs = useExternalData
        ? data.map((job) => ({ ...job, key: job.job_id }))
        : internalJobs;
    const isLoading = useExternalData ? false : internalLoading;

    const table = (
        <Table
            columns={columns(navigate, onDelete)}
            dataSource={jobs}
            loading={isLoading}
            pagination={limit ? false : {
                pageSize: 10,
                showSizeChanger: true,
                showTotal: (total) => `Total ${total} jobs`,
            }}
            scroll={{ x: 900 }}
            size="middle"
        />
    );

    if (!showCard) return table;

    return (
        <Card
            title={title}
            bordered={false}
            className="rounded-xl shadow-sm"
            bodyStyle={{ padding: 0 }}
        >
            {table}
        </Card>
    );
};

export { statusConfig };
export default JobsTable;
