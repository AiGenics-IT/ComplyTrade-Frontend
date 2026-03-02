import { useState, useEffect } from 'react';
import {
  Segmented,
  ConfigProvider,
  Spin,
  Tooltip,
  Select,
  Upload,
  message,
} from 'antd';
import {
  PlusOutlined,
  SafetyCertificateOutlined,
  CalendarOutlined,
  DeleteOutlined,
  AppstoreOutlined,
  UnorderedListOutlined,
  CloudUploadOutlined,
  InboxOutlined,
  FileTextOutlined,
  LoadingOutlined,
  BookOutlined,
  OrderedListOutlined,
  CloseOutlined,
  UpOutlined,
} from '@ant-design/icons';
import MyButton from '../Components/Button/MyButton';
import RulesetDetail from '../Components/ComplianceRules/RulesetDetail';
import DeleteRulesetModal from '../Components/ComplianceRules/DeleteRulesetModal';
import RulesetsTable from '../Components/ComplianceRules/RulesetsTable';
import { RULESET_OPTIONS } from '../utils';

const { Dragger } = Upload;
const API_BASE = import.meta.env.VITE_APP_API_BASE;

const ComplianceRulesPage = () => {
  const [rulesets, setRulesets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedRuleset, setSelectedRuleset] = useState(null);
  const [activeView, setActiveView] = useState('card');

  // Upload section state
  const [uploadExpanded, setUploadExpanded] = useState(false);
  const [ruleTitle, setRuleTitle] = useState(null);
  const [customTitle, setCustomTitle] = useState('');
  const [fileList, setFileList] = useState([]);
  const [uploading, setUploading] = useState(false);

  // Delete state
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchRulesets = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API_BASE}/api/compliance/rulesets`);
      if (!res.ok) throw new Error('Failed to fetch rulesets');
      const data = await res.json();
      setRulesets(data.rulesets || []);
    } catch {
      setRulesets([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRulesets();
  }, []);

  // ─── Upload handlers ───
  const resolvedTitle = ruleTitle === '__other__' ? customTitle.trim() : ruleTitle;
  const canUpload = resolvedTitle && fileList.length > 0 && !uploading;

  const handleUpload = async () => {
    if (!canUpload) return;
    const formData = new FormData();
    formData.append('title', resolvedTitle);
    formData.append('file', fileList[0]);

    try {
      setUploading(true);
      const res = await fetch(`${API_BASE}/api/compliance/upload`, {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed');
      message.success(`Extracted ${data.total_articles} articles, ${data.total_points} rules from "${resolvedTitle}"`);
      setRuleTitle(null);
      setCustomTitle('');
      setFileList([]);
      setUploadExpanded(false);
      fetchRulesets();
    } catch (err) {
      message.error('Failed to upload: ' + err.message);
    } finally {
      setUploading(false);
    }
  };

  const uploadProps = {
    name: 'file',
    multiple: false,
    accept: '.pdf',
    fileList,
    beforeUpload: (file) => {
      setFileList([file]);
      return false;
    },
    onRemove: () => setFileList([]),
    showUploadList: false,
  };

  // ─── Delete handler ───
  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      const res = await fetch(`${API_BASE}/api/compliance/rulesets/${deleteTarget.id}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error('Failed to delete ruleset');
      message.success('Ruleset deleted successfully');
      setDeleteTarget(null);
      fetchRulesets();
    } catch {
      message.error('Failed to delete ruleset');
    } finally {
      setDeleting(false);
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  };

  // Summary stats
  const totalArticles = rulesets.reduce((s, r) => s + (r.total_articles || 0), 0);
  const totalPoints = rulesets.reduce((s, r) => s + (r.total_points || 0), 0);

  // ─── Detail View ──────────────────────────────────────────────────────
  if (selectedRuleset) {
    return (
      <div className="p-3 bg-gray-50 min-h-screen">
        <RulesetDetail ruleset={selectedRuleset} onBack={() => setSelectedRuleset(null)} />
      </div>
    );
  }

  // ─── List View ────────────────────────────────────────────────────────
  return (
    <div className="p-2 min-h-screen">

      {/* ─── Header ─── */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm mb-5 overflow-hidden">
        <div className="px-6 py-5 flex justify-between items-start">
          <div>
            <h1 className="text-2xl font-bold text-gray-800 m-0 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center flex-shrink-0">
                <SafetyCertificateOutlined className="text-lg !text-textPrimary" />
              </div>
              Compliance Rules
            </h1>
            <p className="text-sm text-gray-400 mb-0 ml-[52px]">
              Upload, manage, and edit trade compliance rulesets for LC verification
            </p>
          </div>
          <div className="flex gap-2 items-center mt-1">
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
                className="bg-gray-100"
                options={[
                  { value: 'card', icon: <AppstoreOutlined /> },
                  { value: 'table', icon: <UnorderedListOutlined /> },
                ]}
              />
            </ConfigProvider>
            <MyButton
              onClick={() => setUploadExpanded(!uploadExpanded)}
              className="!py-2"
            >
              {uploadExpanded ? <UpOutlined /> : <PlusOutlined />}
              <span>{uploadExpanded ? 'Close' : 'Upload Ruleset'}</span>
            </MyButton>
          </div>
        </div>

        {/* ─── Stats Chips ─── */}
        {!loading && rulesets.length > 0 && (
          <div className="px-6 pb-4 flex gap-3">
            {[
              { label: 'Rulesets', value: rulesets.length, icon: <SafetyCertificateOutlined />, bg: 'bg-primary/5', color: 'text-primary' },
              { label: 'Articles', value: totalArticles, icon: <BookOutlined />, bg: 'bg-blue-50', color: 'text-blue-600' },
              { label: 'Rule Points', value: totalPoints, icon: <OrderedListOutlined />, bg: 'bg-green-50', color: 'text-green-600' },
            ].map((s) => (
              <div key={s.label} className={`flex items-center gap-2 px-4 py-2 rounded-xl ${s.bg} border border-gray-100`}>
                <span className={`${s.color} text-sm`}>{s.icon}</span>
                <span className={`font-bold text-lg ${s.color}`}>{s.value}</span>
                <span className="text-xs text-gray-500">{s.label}</span>
              </div>
            ))}
          </div>
        )}

        {/* ─── Inline Upload Section (Collapsible) ─── */}
        {uploadExpanded && (
          <div className="border-t border-gray-200 bg-gray-50/50 px-6 py-5">
            <div className="flex items-start gap-4">

              {/* Title Select */}
              <div className="flex-1 min-w-[200px] max-w-[280px]">
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">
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
                    placeholder="Select ruleset..."
                    value={ruleTitle}
                    onChange={(val) => {
                      setRuleTitle(val);
                      if (val !== '__other__') setCustomTitle('');
                    }}
                    className="w-full"
                    size="large"
                    disabled={uploading}
                    options={RULESET_OPTIONS}
                  />
                </ConfigProvider>
                {ruleTitle === '__other__' && (
                  <input
                    type="text"
                    value={customTitle}
                    onChange={(e) => setCustomTitle(e.target.value)}
                    placeholder="Enter custom title..."
                    disabled={uploading}
                    className="mt-2 w-full px-3 py-2 border-2 border-gray-200 rounded-lg text-sm focus:outline-none focus:border-primary transition-colors"
                  />
                )}
              </div>

              {/* File Upload */}
              <div className="flex-1 min-w-[250px]">
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">
                  PDF Document
                </label>
                {fileList.length === 0 ? (
                  <Dragger {...uploadProps} className="!bg-white !rounded-xl !border-primary/30" disabled={uploading}>
                    <div className="flex items-center justify-center gap-3 py-1">
                      <InboxOutlined className="!text-primary text-2xl" />
                      <div className="text-left">
                        <div className="text-sm font-medium text-gray-600">
                          Drop PDF here or <span className="text-primary font-semibold">browse</span>
                        </div>
                        <div className="text-xs text-gray-400">Supports PDF documents only</div>
                      </div>
                    </div>
                  </Dragger>
                ) : (
                  <div className="flex items-center gap-3 px-4 py-3 bg-white rounded-xl border border-primary/20">
                    <FileTextOutlined className="text-xl text-primary" />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-gray-800 truncate">{fileList[0].name}</div>
                      <div className="text-xs text-gray-400">{(fileList[0].size / 1024).toFixed(1)} KB</div>
                    </div>
                    {!uploading && (
                      <button
                        onClick={() => setFileList([])}
                        className="w-7 h-7 flex items-center justify-center rounded-md bg-red-50 text-red-400 hover:bg-red-100 hover:text-red-500 border-0 cursor-pointer transition-colors"
                      >
                        <CloseOutlined className="text-xs" />
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Upload Button */}
              <div className="flex-shrink-0 pt-6">
                <MyButton
                  onClick={handleUpload}
                  disabled={!canUpload}
                  className="!py-2.5"
                >
                  {uploading ? <LoadingOutlined /> : <CloudUploadOutlined />}
                  <span>{uploading ? 'Extracting...' : 'Upload & Extract'}</span>
                </MyButton>
              </div>
            </div>

            {uploading && (
              <div className="mt-4 flex items-center gap-3 px-4 py-3 bg-primary/5 rounded-xl border border-primary/10">
                <Spin size="small" />
                <span className="text-sm text-primary font-medium">Extracting rules from PDF... This may take a moment.</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ─── Content ─── */}
      {activeView === 'card' ? (
        loading ? (
          <div className="flex justify-center items-center py-32">
            <Spin size="large" />
          </div>
        ) : rulesets.length === 0 ? (
          /* ─── Empty State ─── */
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm">
            <div className="flex flex-col items-center justify-center py-20 px-8">
              <div className="w-20 h-20 bg-primary/10 rounded-2xl flex items-center justify-center mb-5">
                <SafetyCertificateOutlined className="text-4xl text-primary" />
              </div>
              <h3 className="text-xl font-bold text-gray-700 mb-2">No Rulesets Yet</h3>
              <p className="text-gray-400 mb-6 text-center max-w-md leading-relaxed">
                Upload a compliance document (UCP 600, ISBP, URR, etc.) to automatically extract articles and rules for LC verification.
              </p>
              <MyButton onClick={() => setUploadExpanded(true)}>
                <CloudUploadOutlined /> Upload Your First Ruleset
              </MyButton>
            </div>
          </div>
        ) : (
          /* ─── Card Grid ─── */
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {rulesets.map((rs) => (
              <div
                key={rs.id}
                onClick={() => setSelectedRuleset(rs)}
                className="bg-white rounded-xl border border-gray-100 hover:border-primary/30 hover:shadow-lg transition-all duration-200 cursor-pointer group overflow-hidden"
              >
                {/* Accent bar */}
                <div className="h-1 bg-gradient-to-r from-primary to-tertiary opacity-60 group-hover:opacity-100 transition-opacity" />

                <div className="p-5">
                  {/* Title row */}
                  <div className="flex items-start gap-3 mb-3">
                    <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0 group-hover:bg-primary transition-colors">
                      <SafetyCertificateOutlined className="text-base text-primary group-hover:!text-textPrimary transition-colors" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-base font-bold text-gray-800 m-0 truncate group-hover:text-primary transition-colors">
                        {rs.title}
                      </h3>
                      {rs.source_filename && (
                        <p className="text-[11px] text-gray-400 mt-0.5 mb-0 truncate flex items-center gap-1">
                          <FileTextOutlined className="text-[10px]" /> {rs.source_filename}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Description */}
                  {rs.description && (
                    <p className="text-xs text-gray-500 mb-3 line-clamp-2 leading-relaxed">
                      {rs.description}
                    </p>
                  )}

                  {/* Stats */}
                  <div className="flex gap-2 mb-4">
                    <div className="flex-1 bg-primary/5 rounded-lg px-3 py-2 text-center">
                      <div className="text-lg font-bold text-primary leading-tight">{rs.total_articles}</div>
                      <div className="text-[10px] text-gray-400 uppercase tracking-wider font-medium">Articles</div>
                    </div>
                    <div className="flex-1 bg-tertiary/5 rounded-lg px-3 py-2 text-center">
                      <div className="text-lg font-bold text-tertiary leading-tight">{rs.total_points}</div>
                      <div className="text-[10px] text-gray-400 uppercase tracking-wider font-medium">Points</div>
                    </div>
                  </div>

                  {/* Footer */}
                  <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                    <span className="text-[11px] text-gray-400 flex items-center gap-1">
                      <CalendarOutlined /> {formatDate(rs.created_at)}
                    </span>
                    <div className="flex items-center gap-2">
                      <Tooltip title="Delete ruleset">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeleteTarget(rs);
                          }}
                          className="flex items-center justify-center w-7 h-7 rounded-md text-gray-300 hover:bg-red-50 hover:text-red-500 transition-all border-0 cursor-pointer bg-transparent opacity-0 group-hover:opacity-100"
                        >
                          <DeleteOutlined className="text-xs" />
                        </button>
                      </Tooltip>
                      <span className="text-xs font-semibold text-primary opacity-0 group-hover:opacity-100 transition-opacity">
                        View →
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        /* ─── Table View ─── */
        rulesets.length === 0 && !loading ? (
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm">
            <div className="flex flex-col items-center justify-center py-20">
              <div className="w-20 h-20 bg-primary/10 rounded-2xl flex items-center justify-center mb-5">
                <SafetyCertificateOutlined className="text-4xl text-primary" />
              </div>
              <h3 className="text-xl font-bold text-gray-700 mb-2">No Rulesets Yet</h3>
              <p className="text-gray-400 mb-6 text-center max-w-md">
                Upload a compliance document to get started.
              </p>
              <MyButton onClick={() => setUploadExpanded(true)}>
                <CloudUploadOutlined /> Upload Your First Ruleset
              </MyButton>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
            <RulesetsTable
              data={rulesets}
              loading={loading}
              onView={setSelectedRuleset}
              onDelete={setDeleteTarget}
            />
          </div>
        )
      )}

      <DeleteRulesetModal
        open={!!deleteTarget}
        rulesetName={deleteTarget?.title}
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => !deleting && setDeleteTarget(null)}
      />
    </div>
  );
};

export default ComplianceRulesPage;
