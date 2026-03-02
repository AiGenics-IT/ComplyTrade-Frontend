import { useState, useEffect, useRef } from 'react';
import {
  Spin,
  Empty,
  Tag,
  message,
  Modal,
  Tooltip,
} from 'antd';
import {
  ArrowLeftOutlined,
  FileTextOutlined,
  BookOutlined,
  OrderedListOutlined,
  SearchOutlined,
  DeleteOutlined,
  LoadingOutlined,
  EditOutlined,
  ExclamationCircleFilled,
  DownOutlined,
  SafetyCertificateOutlined,
  CloudUploadOutlined,
  CloseOutlined,
} from '@ant-design/icons';
import MyButton from '../Button/MyButton';
import MyInput from '../Input/MyInput';

const API_BASE = import.meta.env.VITE_APP_API_BASE;

// ─── Highlight matching text ─────────────────────────────────────────────────
const HighlightText = ({ text, highlight }) => {
  if (!highlight?.trim() || !text) return text;
  const escaped = highlight.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`(${escaped})`, 'gi');
  const parts = text.split(regex);
  return (
    <>
      {parts.map((part, i) =>
        part.toLowerCase() === highlight.trim().toLowerCase() ? (
          <span key={i} className="bg-yellow-200/80 text-yellow-900 rounded-sm px-0.5 font-semibold">
            {part}
          </span>
        ) : (
          part
        )
      )}
    </>
  );
};

const RulesetDetail = ({ ruleset, onBack }) => {
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [openPanels, setOpenPanels] = useState({});

  // Re-upload state
  const [reuploadFile, setReuploadFile] = useState(null);
  const [reuploadLoading, setReuploadLoading] = useState(false);
  const reuploadInputRef = useRef(null);

  // Edit rule state
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState(null);
  const [editSubPoint, setEditSubPoint] = useState('');
  const [editContent, setEditContent] = useState('');
  const [editSaving, setEditSaving] = useState(false);

  const reloadDetail = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/compliance/rulesets/${ruleset.id}`);
      if (res.ok) setDetail(await res.json());
    } catch {
      // silently fail
    }
  };

  useEffect(() => {
    const fetchDetail = async () => {
      try {
        setLoading(true);
        const res = await fetch(`${API_BASE}/api/compliance/rulesets/${ruleset.id}`);
        if (!res.ok) throw new Error('Failed to fetch ruleset details');
        const data = await res.json();
        setDetail(data);
        // Auto-expand first 3 articles
        const auto = {};
        (data.articles || []).slice(0, 3).forEach((a) => { auto[a.article_number] = true; });
        setOpenPanels(auto);
      } catch {
        message.error('Failed to load ruleset details');
      } finally {
        setLoading(false);
      }
    };
    fetchDetail();
  }, [ruleset.id]);

  // ─── Re-upload handler ───
  const handleReupload = async () => {
    if (!reuploadFile) return;
    setReuploadLoading(true);
    const fd = new FormData();
    fd.append('file', reuploadFile);
    try {
      const res = await fetch(`${API_BASE}/api/compliance/rulesets/${ruleset.id}/upload`, {
        method: 'PUT',
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Re-upload failed');
      message.success(`Replaced with ${data.total_articles} articles, ${data.total_points} rules`);
      setReuploadFile(null);
      if (reuploadInputRef.current) reuploadInputRef.current.value = '';
      await reloadDetail();
    } catch (e) {
      message.error(e.message);
    } finally {
      setReuploadLoading(false);
    }
  };

  // ─── Edit rule handlers ───
  const openEditRuleModal = (rule, article) => {
    setEditingRule({ ...rule, articleNumber: article.article_number, articleTitle: article.article_title });
    setEditSubPoint(rule.sub_point || '');
    setEditContent(rule.content || '');
    setEditModalOpen(true);
  };

  const saveRuleEdit = async () => {
    if (!editingRule || !editContent.trim()) {
      message.warning('Content cannot be empty');
      return;
    }
    setEditSaving(true);
    try {
      const res = await fetch(`${API_BASE}/api/compliance/rules/${editingRule.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: editContent.trim(), sub_point: editSubPoint.trim() || null }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Update failed');
      message.success('Rule updated successfully');
      setEditModalOpen(false);
      await reloadDetail();
    } catch (e) {
      message.error(e.message);
    } finally {
      setEditSaving(false);
    }
  };

  // ─── Delete rule handler ───
  const confirmDeleteRule = (rule, article) => {
    const label = rule.sub_point
      ? `Article ${article.article_number}, point ${rule.sub_point}`
      : `Article ${article.article_number} rule`;
    Modal.confirm({
      title: 'Delete Rule',
      icon: <ExclamationCircleFilled className="!text-red-500" />,
      content: `Are you sure you want to delete "${label}"? This action cannot be undone.`,
      okText: 'Delete',
      okButtonProps: { danger: true },
      onOk: async () => {
        try {
          const res = await fetch(`${API_BASE}/api/compliance/rules/${rule.id}`, { method: 'DELETE' });
          if (!res.ok) throw new Error('Delete failed');
          message.success('Rule deleted');
          await reloadDetail();
        } catch (e) {
          message.error(e.message);
        }
      },
    });
  };

  const togglePanel = (articleNum) => {
    setOpenPanels((prev) => ({ ...prev, [articleNum]: !prev[articleNum] }));
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-32">
        <Spin size="large" />
      </div>
    );
  }

  if (!detail) {
    return (
      <div className="text-center py-20">
        <Empty description="Failed to load ruleset details" />
        <MyButton onClick={onBack} className="mt-4 mx-auto">
          <ArrowLeftOutlined /> Go Back
        </MyButton>
      </div>
    );
  }

  const articles = detail.articles || [];
  const term = search.trim().toLowerCase();

  const filtered = term
    ? articles.map((a) => {
        const titleMatch = a.article_title?.toLowerCase().includes(term);
        const filteredPoints = (a.points || []).filter(
          (p) =>
            p.content?.toLowerCase().includes(term) ||
            p.sub_point?.toLowerCase().includes(term)
        );
        if (titleMatch || filteredPoints.length) {
          return { ...a, points: titleMatch ? a.points : filteredPoints };
        }
        return null;
      }).filter(Boolean)
    : articles;

  // When searching, all are expanded
  const isSearching = !!term;

  const stats = [
    { label: 'Articles', value: detail.total_articles || articles.length, icon: <BookOutlined />, bg: 'bg-primary/5', color: 'text-primary' },
    { label: 'Total Points', value: detail.total_points || 0, icon: <OrderedListOutlined />, bg: 'bg-blue-50', color: 'text-blue-600' },
    { label: 'Source', value: detail.source_filename || '—', icon: <FileTextOutlined />, bg: 'bg-gray-50', color: 'text-gray-600', isText: true },
  ];

  return (
    <div>
      {/* ─── Header Card ─── */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm mb-5 overflow-hidden">
        <div className="px-6 py-5">
          {/* Back + Title */}
          <div className="flex items-start gap-4">
            <button
              onClick={onBack}
              className="flex items-center justify-center w-9 h-9 rounded-lg bg-gray-100 text-gray-500 hover:bg-primary/10 hover:text-primary transition-colors border-0 cursor-pointer mt-0.5"
            >
              <ArrowLeftOutlined />
            </button>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-3 mb-1">
                <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center flex-shrink-0">
                  <SafetyCertificateOutlined className="text-sm !text-textPrimary" />
                </div>
                <h1 className="text-xl font-bold text-gray-800 m-0 truncate">{detail.title}</h1>
                <Tag className="bg-primary/10 text-primary border-0 font-semibold text-xs px-2.5 py-0.5 flex-shrink-0">
                  {detail.total_articles} Articles
                </Tag>
              </div>
              {detail.description && (
                <p className="text-sm text-gray-400 mt-1 mb-0 ml-12">{detail.description}</p>
              )}
            </div>
          </div>

          {/* Stats */}
          <div className="flex gap-3 mt-5 ml-[52px]">
            {stats.map((s, i) => (
              <div key={i} className={`flex items-center gap-2 px-4 py-2 rounded-xl ${s.bg} border border-gray-100`}>
                <span className={`text-sm ${s.color}`}>{s.icon}</span>
                {s.isText ? (
                  <span className="text-sm font-medium text-gray-700 truncate max-w-[180px]">{s.value}</span>
                ) : (
                  <span className={`font-bold text-lg ${s.color}`}>{s.value}</span>
                )}
                <span className="text-xs text-gray-400">{s.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Re-upload Section */}
        <div className="border-t border-gray-100 px-6 py-3 bg-orange-50/50 flex items-center gap-3">
          <div className="flex-1 text-sm text-orange-700">
            <strong>Replace rules:</strong> Upload a new PDF to overwrite all rules in this ruleset.
          </div>
          <input
            ref={reuploadInputRef}
            type="file"
            accept=".pdf"
            className="hidden"
            onChange={(e) => setReuploadFile(e.target.files[0] || null)}
          />
          <button
            onClick={() => reuploadInputRef.current?.click()}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-orange-300 bg-white text-xs font-medium text-orange-700 hover:bg-orange-50 cursor-pointer transition-colors"
          >
            <FileTextOutlined />
            <span className="max-w-[140px] truncate">{reuploadFile ? reuploadFile.name : 'Choose PDF...'}</span>
          </button>
          <MyButton
            onClick={handleReupload}
            disabled={!reuploadFile || reuploadLoading}
            className="!py-[7px] !text-xs !px-4"
          >
            {reuploadLoading ? <><LoadingOutlined /> Replacing...</> : <><CloudUploadOutlined /> Replace</>}
          </MyButton>
        </div>
      </div>

      {/* ─── Search ─── */}
      <div className="mb-4">
        <MyInput
          placeholder="Search articles & rules..."
          prefix={<SearchOutlined className="text-gray-400" />}
          allowClear
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="rounded-xl"
          size="large"
        />
      </div>

      {/* ─── Articles Accordion ─── */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm">
          <Empty description="No articles match your search" className="py-16" />
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((article) => {
            const isOpen = isSearching || openPanels[article.article_number];
            const points = article.points || [];

            return (
              <div
                key={article.article_number}
                className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden"
              >
                {/* Article Header */}
                <div
                  onClick={() => !isSearching && togglePanel(article.article_number)}
                  className={`flex items-center gap-3 px-5 py-3.5 cursor-pointer transition-colors select-none ${
                    isOpen ? 'bg-primary/5 border-b border-gray-100' : 'hover:bg-gray-50'
                  }`}
                >
                  <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-primary text-textPrimary text-xs font-bold flex-shrink-0">
                    {article.article_number}
                  </span>
                  <span className="flex-1 font-semibold text-gray-800 text-sm">
                    <HighlightText text={article.article_title} highlight={search} />
                  </span>
                  <Tag className="bg-primary/10 text-primary border-0 text-xs font-semibold">
                    {points.length} point{points.length !== 1 ? 's' : ''}
                  </Tag>
                  <DownOutlined
                    className={`text-gray-400 text-xs transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
                  />
                </div>

                {/* Article Body */}
                {isOpen && (
                  <div className="divide-y divide-gray-50">
                    {points.map((point, pi) => (
                      <div
                        key={point.id || pi}
                        className="flex gap-3 px-5 py-3 hover:bg-primary/[0.02] transition-colors group/rule"
                      >
                        <div className="flex-shrink-0 mt-0.5">
                          {point.sub_point ? (
                            <span className="inline-flex items-center justify-center min-w-[28px] h-6 px-1.5 rounded-md bg-primary/10 text-primary text-xs font-bold">
                              {point.sub_point}
                            </span>
                          ) : (
                            <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-gray-100 text-gray-400 text-xs font-medium">
                              {pi + 1}
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-gray-700 leading-relaxed m-0 whitespace-pre-line flex-1">
                          <HighlightText text={point.content} highlight={search} />
                        </p>
                        <div className="flex gap-1.5 flex-shrink-0 opacity-0 group-hover/rule:opacity-100 transition-opacity">
                          <Tooltip title="Edit">
                            <button
                              onClick={() => openEditRuleModal(point, article)}
                              className="w-7 h-7 flex items-center justify-center rounded-md bg-blue-50 text-blue-500 hover:bg-blue-100 border-0 cursor-pointer transition-colors"
                            >
                              <EditOutlined className="text-xs" />
                            </button>
                          </Tooltip>
                          <Tooltip title="Delete">
                            <button
                              onClick={() => confirmDeleteRule(point, article)}
                              className="w-7 h-7 flex items-center justify-center rounded-md bg-red-50 text-red-400 hover:bg-red-100 hover:text-red-500 border-0 cursor-pointer transition-colors"
                            >
                              <DeleteOutlined className="text-xs" />
                            </button>
                          </Tooltip>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* ─── Edit Rule Modal ─── */}
      <Modal
        title={
          <div className="flex items-center gap-2">
            <EditOutlined className="text-primary" />
            <span>Edit Rule — Article {editingRule?.articleNumber}</span>
          </div>
        }
        open={editModalOpen}
        onCancel={() => !editSaving && setEditModalOpen(false)}
        footer={null}
        width={560}
        destroyOnClose
      >
        <div className="py-4 space-y-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">Article</label>
            <MyInput
              disabled
              value={`Article ${editingRule?.articleNumber}: ${editingRule?.articleTitle || ''}`}
              className="rounded-lg !bg-gray-50"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">Sub-point</label>
            <MyInput
              value={editSubPoint}
              onChange={(e) => setEditSubPoint(e.target.value)}
              placeholder="e.g. a, b.ii"
              className="rounded-lg"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">Content</label>
            <MyInput.TextArea
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              rows={5}
              placeholder="Rule content..."
              className="rounded-lg"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2 border-t border-gray-100">
            <button
              onClick={() => setEditModalOpen(false)}
              disabled={editSaving}
              className="px-5 py-2 rounded-lg border border-gray-200 bg-white text-gray-600 text-sm font-medium hover:bg-gray-50 cursor-pointer disabled:opacity-50 transition-colors"
            >
              Cancel
            </button>
            <MyButton onClick={saveRuleEdit} disabled={editSaving} className="!py-[7px]">
              {editSaving ? <><LoadingOutlined /> Saving...</> : 'Save Changes'}
            </MyButton>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default RulesetDetail;
