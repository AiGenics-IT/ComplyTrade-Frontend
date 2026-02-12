import { Modal } from 'antd';
import { ExclamationCircleOutlined } from '@ant-design/icons';

const WarningSVG = () => (
    <svg width="80" height="80" viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg">
        <circle cx="40" cy="40" r="36" fill="#FEF2F2" stroke="#FECACA" strokeWidth="2" />
        <path
            d="M40 22L58 54H22L40 22Z"
            fill="#FEE2E2"
            stroke="#EF4444"
            strokeWidth="2"
            strokeLinejoin="round"
        />
        <line x1="40" y1="32" x2="40" y2="44" stroke="#EF4444" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="40" cy="49" r="1.5" fill="#EF4444" />
    </svg>
);

const DeleteConfirmModal = ({ open, jobName, loading, onConfirm, onCancel }) => {
    return (
        <Modal
            open={open}
            onCancel={onCancel}
            footer={null}
            centered
            width={420}
            closable={!loading}
            maskClosable={!loading}
        >
            <div className="text-center pt-4 pb-2">
                {/* Icon */}
                <div className="flex justify-center mb-5">
                    <WarningSVG />
                </div>

                {/* Title */}
                <h3 className="text-lg font-bold text-gray-800 mb-2">Delete Project</h3>

                {/* Description */}
                <p className="text-sm text-gray-500 leading-relaxed mb-1">
                    Are you sure you want to delete this project?
                </p>
                {/* {jobName && (
                    <p className="text-sm font-semibold text-gray-700 bg-gray-50 rounded-lg inline-block px-3 py-1.5 mb-3">
                        {jobName}
                    </p>
                )} */}
                <p className="text-xs text-red-400 mb-6">
                    This action is permanent and cannot be undone. All associated data, documents, and results will be permanently removed.
                </p>

                {/* Actions */}
                <div className="flex items-center gap-3 justify-center">
                    <button
                        onClick={onCancel}
                        disabled={loading}
                        className="px-5 py-2 rounded-lg border border-gray-200 text-sm font-medium text-gray-600 bg-white hover:bg-gray-50 transition-colors cursor-pointer disabled:opacity-50"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={onConfirm}
                        disabled={loading}
                        className="px-5 py-2 rounded-lg border-0 text-sm font-medium text-white bg-red-500 hover:bg-red-600 transition-colors cursor-pointer disabled:opacity-50 flex items-center gap-2"
                    >
                        {loading ? (
                            <>
                                <span className="inline-block w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                Deleting...
                            </>
                        ) : (
                            'Yes, Delete'
                        )}
                    </button>
                </div>
            </div>
        </Modal>
    );
};

export default DeleteConfirmModal;
