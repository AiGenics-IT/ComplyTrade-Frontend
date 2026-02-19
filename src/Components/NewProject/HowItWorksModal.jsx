import { Modal, Space } from 'antd';
import { QuestionCircleOutlined } from '@ant-design/icons';
import MyButton from '../Button/MyButton';

const HowItWorksModal = ({ open, onClose }) => {
    return (
        <Modal
            title={
                <Space>
                    <QuestionCircleOutlined className="text-primary" />
                    <span className="text-primary">How It Works</span>
                </Space>
            }
            open={open}
            onCancel={onClose}
            footer={[
                <div key="footer" className="flex justify-end">
                    <MyButton onClick={onClose}>
                        Got It
                    </MyButton>
                </div>,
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
    );
};

export default HowItWorksModal;
