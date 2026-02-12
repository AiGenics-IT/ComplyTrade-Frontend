import { Tag, Tooltip } from 'antd';
import {
    EyeOutlined,
    DeleteOutlined,
    CalendarOutlined,
    FileTextOutlined,
    SwapOutlined,
    FileDoneOutlined,
    FileSearchOutlined,
    WarningOutlined,
    CheckCircleOutlined,
    ClockCircleOutlined,
    CloseCircleOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { PROJECTS_PATH } from '../../routes/ROUTE_CONSTATNT';

const statusStyles = {
    completed: { icon: CheckCircleOutlined, className: 'bg-primary text-textPrimary', label: 'Completed' },
    pending: { icon: ClockCircleOutlined, className: 'bg-secondary text-textTertiary', label: 'Pending' },
    processing: { icon: ClockCircleOutlined, className: 'bg-secondary text-textTertiary', label: 'Processing' },
    failed: { icon: CloseCircleOutlined, className: 'bg-red-500 text-white', label: 'Failed' },
};

const ProjectCard = ({ job, onDelete }) => {
    const navigate = useNavigate();
    const status = statusStyles[job.status] || statusStyles.pending;
    const StatusIcon = status.icon;
    const hasErrors = job.errors?.length > 0;

    const formatDate = (date) => {
        if (!date) return '—';
        const d = new Date(date);
        return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    };

    const stats = [
        { icon: FileTextOutlined, value: job.total_pages, label: 'Pages', bg: 'bg-primary/5', text: 'text-primary', iconColor: 'text-primary' },
        { icon: FileSearchOutlined, value: job.lcs_found, label: 'LCs Found', bg: 'bg-tertiary/5', text: 'text-tertiary', iconColor: 'text-tertiary' },
        { icon: SwapOutlined, value: job.amendments_found, label: 'Amendments', bg: 'bg-secondary/10', text: 'text-textTertiary', iconColor: 'text-secondary' },
        { icon: FileDoneOutlined, value: job.supporting_docs, label: 'Documents', bg: 'bg-primary/5', text: 'text-primary', iconColor: 'text-primary' },
    ];

    return (
        <div
            className="bg-white rounded-xl border border-gray-200 overflow-hidden transition-all duration-300 hover:shadow-lg hover:border-primary/30 h-full flex flex-col cursor-pointer group"
            onClick={() => navigate(`/${PROJECTS_PATH}/${job.job_id}`)}
        >
            {/* Top accent bar */}
            <div className={`h-1 ${job.status === 'completed' ? 'bg-primary' : job.status === 'failed' ? 'bg-red-500' : 'bg-secondary'}`} />

            {/* Header */}
            <div className="px-4 pt-4 pb-3">
                <div className="flex items-start justify-between gap-2 mb-3">
                    <div className="flex-1 min-w-0">
                        <Tooltip title={job.filenames?.[0]}>
                            <h3 className="text-sm font-bold text-gray-800 truncate group-hover:text-primary transition-colors">
                                {job.filenames?.[0] || 'Untitled Job'}
                            </h3>
                        </Tooltip>
                        <code className="text-[10px] text-gray-400 font-mono">
                            {job.job_id?.slice(0, 8)}...
                        </code>
                    </div>
                    <Tag
                        icon={<StatusIcon />}
                        className={`border-0 font-semibold text-xs px-2 py-0.5 rounded-full shrink-0 ${status.className}`}
                    >
                        {status.label}
                    </Tag>
                </div>

                {/* Date row */}
                <div className="flex items-center gap-4 text-xs text-gray-400">
                    <span className="flex items-center gap-1">
                        <CalendarOutlined className="text-[10px]" />
                        {formatDate(job.created_at)}
                    </span>
                    {job.files_processed > 0 && (
                        <span className="flex items-center gap-1">
                            <FileTextOutlined className="text-[10px]" />
                            {job.files_processed} file{job.files_processed > 1 ? 's' : ''}
                        </span>
                    )}
                </div>
            </div>

            {/* Stats grid - 2x2 */}
            <div className="px-4 pb-4 flex-1">
                <div className="grid grid-cols-2 gap-2.5">
                    {stats.map(({ icon: Icon, value, label, bg, text, iconColor }) => (
                        <div key={label} className={`flex items-center gap-3 p-3 rounded-lg ${bg} min-h-[60px]`}>
                            <div className={`w-9 h-9 rounded-lg bg-white/80 flex items-center justify-center shrink-0`}>
                                <Icon className={`text-base ${iconColor}`} />
                            </div>
                            <div className="min-w-0">
                                <div className={`text-lg font-bold leading-tight ${text}`}>{value ?? 0}</div>
                                <div className="text-[10px] text-gray-400 leading-tight truncate">{label}</div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Footer */}
            <div className="px-4 py-2.5 bg-gray-50 border-t border-gray-100 flex items-center justify-between">
                {hasErrors ? (
                    <Tooltip title={job.errors[0]}>
                        <span className="flex items-center gap-1 text-xs text-orange-500">
                            <WarningOutlined />
                            {job.errors.length} error{job.errors.length > 1 ? 's' : ''}
                        </span>
                    </Tooltip>
                ) : (
                    <span className="text-[10px] text-gray-400">{job.message?.slice(0, 30)}</span>
                )}
                <div className="flex items-center gap-2">
                    {onDelete && (
                        <button
                            className="flex items-center gap-1 text-xs text-red-400 font-medium hover:text-red-500 transition-colors bg-transparent border-0 cursor-pointer"
                            onClick={(e) => {
                                e.stopPropagation();
                                onDelete(job);
                            }}
                        >
                            <DeleteOutlined /> Delete
                        </button>
                    )}
                    <button
                        className="flex items-center gap-1 text-xs text-primary font-medium hover:text-tertiary transition-colors bg-transparent border-0 cursor-pointer"
                        onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/${PROJECTS_PATH}/${job.job_id}`);
                        }}
                    >
                        <EyeOutlined /> View
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ProjectCard;
