import { useState } from 'react';
import {
  Upload,
  Select,
  ConfigProvider,
  Tooltip,
  Modal,
  message,
} from 'antd';
import {
  InboxOutlined,
  CloudUploadOutlined,
  FileTextOutlined,
  DeleteOutlined,
  LoadingOutlined,
} from '@ant-design/icons';
import MyButton from '../Button/MyButton';
import MyInput from '../Input/MyInput';
import { RULESET_OPTIONS } from '../../utils';

const { Dragger } = Upload;
const API_BASE = import.meta.env.VITE_APP_API_BASE;

const CreateRuleModal = ({ open, onCancel, onSuccess }) => {
  const [ruleTitle, setRuleTitle] = useState(null);
  const [customTitle, setCustomTitle] = useState('');
  const [fileList, setFileList] = useState([]);
  const [uploading, setUploading] = useState(false);

  const resetState = () => {
    setRuleTitle(null);
    setCustomTitle('');
    setFileList([]);
  };

  const handleCancel = () => {
    if (!uploading) {
      resetState();
      onCancel();
    }
  };

  const handleCreate = async () => {
    const resolvedTitle = ruleTitle === '__other__' ? customTitle.trim() : ruleTitle;
    if (!resolvedTitle) {
      message.warning(ruleTitle === '__other__' ? 'Please enter a custom title' : 'Please select a ruleset title');
      return;
    }
    if (fileList.length === 0) {
      message.warning('Please select a file to upload');
      return;
    }

    const formData = new FormData();
    formData.append('title', resolvedTitle);
    formData.append('file', fileList[0]);

    try {
      setUploading(true);
      const res = await fetch(`${API_BASE}/api/compliance/upload`, {
        method: 'POST',
        body: formData,
      });
      if (!res.ok) throw new Error('Upload failed');
      message.success('Compliance rule created successfully!');
      resetState();
      onSuccess();
    } catch (err) {
      message.error('Failed to create rule: ' + err.message);
    } finally {
      setUploading(false);
    }
  };

  const uploadProps = {
    name: 'file',
    multiple: false,
    fileList,
    beforeUpload: (file) => {
      setFileList([file]);
      return false;
    },
    onRemove: () => {
      setFileList([]);
    },
    showUploadList: false,
  };

  return (
    <Modal
      title={null}
      open={open}
      onCancel={handleCancel}
      footer={null}
      width={520}
      centered
      destroyOnClose
    >
      <div className="pt-2">
        {/* Modal Header */}
        <div className="flex items-center gap-3 mb-6">
          <div className="flex items-center justify-center w-11 h-11 rounded-xl bg-primary">
            <CloudUploadOutlined className="text-xl !text-textPrimary" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-gray-800 m-0">Create Compliance Rule</h3>
            <p className="text-xs text-gray-400 m-0">
              Upload a document to extract compliance rules
            </p>
          </div>
        </div>

        {/* Ruleset Title */}
        <div className="mb-4">
          <label className="block text-sm font-semibold text-gray-700 mb-1.5">
            Ruleset Title
          </label>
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
                },
              },
            }}
          >
            <Select
              placeholder="Select a ruleset..."
              value={ruleTitle}
              onChange={(val) => {
                setRuleTitle(val);
                if (val !== '__other__') setCustomTitle('');
              }}
              size="large"
              className="w-full rounded-lg"
              disabled={uploading}
              options={RULESET_OPTIONS}
            />
          </ConfigProvider>
          {ruleTitle === '__other__' && (
            <MyInput
              placeholder="Enter custom ruleset title..."
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              size="large"
              className="mt-2 rounded-lg"
              disabled={uploading}
            />
          )}
        </div>

        {/* File Upload */}
        <div className="mb-5">
          <label className="block text-sm font-semibold text-gray-700 mb-1.5">
            Upload Document
          </label>
          {fileList.length === 0 ? (
            <Dragger {...uploadProps} className="bg-primary/5 rounded-xl" disabled={uploading}>
              <p className="ant-upload-drag-icon">
                <InboxOutlined className="!text-primary text-5xl" />
              </p>
              <p className="text-sm font-semibold text-primary">
                Drop file here or click to browse
              </p>
              <p className="text-xs text-gray-400">
                Supports PDF documents
              </p>
            </Dragger>
          ) : (
            <div className="flex items-center gap-3 p-3 bg-primary/5 rounded-xl border border-primary/20">
              <FileTextOutlined className="text-2xl text-primary" />
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-gray-800 truncate">
                  {fileList[0].name}
                </div>
                <div className="text-xs text-gray-400">
                  {(fileList[0].size / 1024).toFixed(1)} KB
                </div>
              </div>
              {!uploading && (
                <Tooltip title="Remove file">
                  <button
                    onClick={() => setFileList([])}
                    className="flex items-center justify-center w-7 h-7 rounded-md bg-red-50 text-red-400 hover:bg-red-100 hover:text-red-500 transition-colors border-0 cursor-pointer"
                  >
                    <DeleteOutlined className="text-xs" />
                  </button>
                </Tooltip>
              )}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-2 border-t border-gray-100">
          <button
            onClick={handleCancel}
            disabled={uploading}
            className="px-5 py-2 rounded-lg border border-gray-200 bg-white text-gray-600 text-sm font-medium hover:bg-gray-50 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            Cancel
          </button>
          <MyButton
            onClick={handleCreate}
            disabled={!ruleTitle || (ruleTitle === '__other__' && !customTitle.trim()) || fileList.length === 0 || uploading}
            className="py-[7px]"
          >
            {uploading ? <LoadingOutlined /> : <CloudUploadOutlined />}
            <span>{uploading ? 'Uploading...' : 'Create Rule'}</span>
          </MyButton>
        </div>
      </div>
    </Modal>
  );
};

export default CreateRuleModal;
