import { Button } from 'antd';
import { ArrowLeftOutlined, ReloadOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';

const NotFoundSVG = () => (
    <svg width="200" height="200" viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg">
        {/* Folder body */}
        <rect x="30" y="60" width="140" height="100" rx="8" fill="rgb(var(--primary-color))" fillOpacity="0.08" stroke="rgb(var(--primary-color))" strokeWidth="2" strokeOpacity="0.3" />
        {/* Folder tab */}
        <path d="M30 68C30 63.5817 33.5817 60 38 60H75L85 48H38C33.5817 48 30 51.5817 30 56V68Z" fill="rgb(var(--primary-color))" fillOpacity="0.15" stroke="rgb(var(--primary-color))" strokeWidth="2" strokeOpacity="0.3" />
        {/* Magnifying glass circle */}
        <circle cx="110" cy="110" r="28" fill="white" stroke="rgb(var(--tertiary-color))" strokeWidth="3" />
        {/* Magnifying glass handle */}
        <line x1="130" y1="130" x2="148" y2="148" stroke="rgb(var(--tertiary-color))" strokeWidth="4" strokeLinecap="round" />
        {/* Question mark */}
        <path d="M104 100C104 96 107 93 111 93C115 93 118 96 118 100C118 103 116 105 113 106V110" stroke="rgb(var(--primary-color))" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="113" cy="116" r="1.5" fill="rgb(var(--primary-color))" />
        {/* Decorative dots */}
        <circle cx="55" cy="85" r="3" fill="rgb(var(--secondary-color))" fillOpacity="0.4" />
        <circle cx="65" cy="85" r="3" fill="rgb(var(--primary-color))" fillOpacity="0.4" />
        <circle cx="75" cy="85" r="3" fill="rgb(var(--tertiary-color))" fillOpacity="0.4" />
    </svg>
);

const GenericErrorSVG = () => (
    <svg width="200" height="200" viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg">
        {/* Cloud shape */}
        <ellipse cx="100" cy="95" rx="55" ry="35" fill="rgb(var(--primary-color))" fillOpacity="0.06" />
        <ellipse cx="72" cy="100" rx="30" ry="25" fill="rgb(var(--primary-color))" fillOpacity="0.06" />
        <ellipse cx="128" cy="100" rx="30" ry="25" fill="rgb(var(--primary-color))" fillOpacity="0.06" />
        {/* Warning triangle */}
        <path d="M100 70L130 120H70L100 70Z" fill="rgb(var(--tertiary-color))" fillOpacity="0.12" stroke="rgb(var(--tertiary-color))" strokeWidth="2.5" strokeLinejoin="round" />
        {/* Exclamation mark */}
        <line x1="100" y1="84" x2="100" y2="104" stroke="rgb(var(--tertiary-color))" strokeWidth="3" strokeLinecap="round" />
        <circle cx="100" cy="112" r="2" fill="rgb(var(--tertiary-color))" />
        {/* Lightning bolts */}
        <path d="M52 75L48 85H54L50 95" stroke="rgb(var(--secondary-color))" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" strokeOpacity="0.5" />
        <path d="M148 75L152 85H146L150 95" stroke="rgb(var(--secondary-color))" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" strokeOpacity="0.5" />
        {/* Bottom line */}
        <line x1="60" y1="140" x2="140" y2="140" stroke="rgb(var(--primary-color))" strokeWidth="2" strokeOpacity="0.15" strokeLinecap="round" />
        <line x1="75" y1="148" x2="125" y2="148" stroke="rgb(var(--primary-color))" strokeWidth="2" strokeOpacity="0.1" strokeLinecap="round" />
    </svg>
);

const ProjectErrorCard = ({ error, onRetry }) => {
    const navigate = useNavigate();
    const isNotFound = error?.toLowerCase().includes('not found');

    return (
        <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 max-w-md w-full text-center px-8 py-10">
                {/* SVG Illustration */}
                <div className="flex justify-center mb-6">
                    {isNotFound ? <NotFoundSVG /> : <GenericErrorSVG />}
                </div>

                {/* Title */}
                <h2 className="text-xl font-bold text-textTertiary mb-2">
                    {isNotFound ? 'Project Not Found' : 'Something Went Wrong'}
                </h2>

                {/* Description */}
                <p className="text-sm text-gray-400 mb-8 leading-relaxed max-w-xs mx-auto">
                    {isNotFound
                        ? "The project you're looking for doesn't exist or may have been removed. Please check the ID and try again."
                        : error || 'An unexpected error occurred while loading the project. Please try again.'}
                </p>

                {/* Actions */}
                <div className="flex items-center justify-center gap-3">
                    <Button
                        icon={<ArrowLeftOutlined />}
                        onClick={() => navigate('/projects')}
                        className="!rounded-lg !h-10 !px-5 !border-gray-200 !text-textTertiary hover:!border-primary hover:!text-primary"
                    >
                        Back to Projects
                    </Button>
                    {onRetry && (
                        <Button
                            type="primary"
                            icon={<ReloadOutlined />}
                            onClick={onRetry}
                            className="!rounded-lg !h-10 !px-5 !bg-primary !border-primary hover:!bg-primary/90"
                        >
                            Try Again
                        </Button>
                    )}
                </div>

                {/* Error code pill */}
                {isNotFound && (
                    <div className="mt-6">
                        <span className="inline-block text-[11px] text-gray-300 bg-gray-50 rounded-full px-3 py-1 font-mono">
                            ERROR 404
                        </span>
                    </div>
                )}
            </div>
        </div>
    );
};

export default ProjectErrorCard;
