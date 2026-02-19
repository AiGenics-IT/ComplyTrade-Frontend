import { useState, useEffect } from 'react';
import {
  Segmented,
  ConfigProvider,
  Spin,
  Tooltip,
  message,
} from 'antd';
import {
  PlusOutlined,
  SafetyCertificateOutlined,
  CalendarOutlined,
  DeleteOutlined,
  AppstoreOutlined,
  UnorderedListOutlined,
} from '@ant-design/icons';
import MyButton from '../Components/Button/MyButton';
import RulesetDetail from '../Components/ComplianceRules/RulesetDetail';
import CreateRuleModal from '../Components/ComplianceRules/CreateRuleModal';
import DeleteRulesetModal from '../Components/ComplianceRules/DeleteRulesetModal';
import RulesetsTable from '../Components/ComplianceRules/RulesetsTable';

const API_BASE = import.meta.env.VITE_APP_API_BASE;

const ComplianceRulesPage = () => {
  const [rulesets, setRulesets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedRuleset, setSelectedRuleset] = useState(null);
  const [activeView, setActiveView] = useState('card');

  // Create modal state
  const [createOpen, setCreateOpen] = useState(false);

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

  // ─── Detail View ────────────────────────────────────────────────────
  if (selectedRuleset) {
    return (
      <div className="p-6 bg-gray-50 min-h-screen">
        <RulesetDetail ruleset={selectedRuleset} onBack={() => setSelectedRuleset(null)} />
      </div>
    );
  }

  // ─── List View ──────────────────────────────────────────────────────
  return (
    <div className="p-3 bg-gray-50 min-h-screen">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl text-primary font-bold m-0">Compliance Rules</h1>
          <p className="text-gray-600 mt-1 mb-0">
            Manage compliance rulesets for LC verification
          </p>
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
              className="bg-primary/10"
              size="large"
              options={[
                { value: 'card', icon: <AppstoreOutlined />, label: '' },
                { value: 'table', icon: <UnorderedListOutlined />, label: '' },
              ]}
            />
          </ConfigProvider>
          <MyButton onClick={() => setCreateOpen(true)}>
            <PlusOutlined /> New Rule
          </MyButton>
        </div>
      </div>

      {/* Content */}
      {activeView === 'card' ? (
        // ─── Card View ───
        loading ? (
          <div className="flex justify-center items-center py-32">
            <Spin size="large" />
          </div>
        ) : rulesets.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24">
            <div className="w-24 h-24 bg-primary/10 rounded-full flex items-center justify-center mb-5">
              <SafetyCertificateOutlined className="text-5xl text-primary" />
            </div>
            <h3 className="text-lg font-semibold text-gray-700 mb-1">No Rulesets Yet</h3>
            <p className="text-gray-400 mb-5 text-center max-w-sm">
              Upload a compliance document to automatically extract rules and articles for LC verification.
            </p>
            <MyButton onClick={() => setCreateOpen(true)}>
              <PlusOutlined /> Create Your First Rule
            </MyButton>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {rulesets.map((rs) => (
              <div
                key={rs.id}
                onClick={() => setSelectedRuleset(rs)}
                className="bg-white rounded-xl shadow-sm border border-gray-100 hover:shadow-lg hover:border-primary/30 transition-all duration-300 cursor-pointer group overflow-hidden"
              >
                {/* Card Top Accent */}
                <div className="h-1.5 bg-gradient-to-r from-primary to-tertiary" />

                <div className="p-5">
                  {/* Icon + Title */}
                  <div className="flex items-start gap-3 mb-4">
                    <div className="flex items-center justify-center w-11 h-11 rounded-xl bg-primary/10 group-hover:bg-primary group-hover:text-textPrimary transition-colors flex-shrink-0">
                      <SafetyCertificateOutlined className="text-xl text-primary group-hover:!text-textPrimary transition-colors" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-base font-bold text-gray-800 m-0 truncate group-hover:text-primary transition-colors">
                        {rs.title}
                      </h3>
                      <p className="text-xs text-gray-400 mt-0.5 mb-0 truncate">
                        {rs.source_filename}
                      </p>
                    </div>
                  </div>

                  {/* Description */}
                  <p className="text-xs text-gray-500 mb-4 line-clamp-2 leading-relaxed">
                    {rs.description || 'No description available'}
                  </p>

                  {/* Stats */}
                  <div className="grid grid-cols-2 gap-2 mb-4">
                    <div className="bg-primary/5 rounded-lg px-3 py-2 text-center">
                      <div className="text-lg font-bold text-primary">{rs.total_articles}</div>
                      <div className="text-[10px] text-gray-400 uppercase tracking-wider">Articles</div>
                    </div>
                    <div className="bg-tertiary/5 rounded-lg px-3 py-2 text-center">
                      <div className="text-lg font-bold text-tertiary">{rs.total_points}</div>
                      <div className="text-[10px] text-gray-400 uppercase tracking-wider">Points</div>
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
                          className="flex items-center justify-center w-7 h-7 rounded-md text-gray-300 hover:bg-red-50 hover:text-red-500 transition-colors border-0 cursor-pointer bg-transparent opacity-0 group-hover:opacity-100"
                        >
                          <DeleteOutlined className="text-xs" />
                        </button>
                      </Tooltip>
                      <span className="text-xs font-semibold text-primary opacity-0 group-hover:opacity-100 transition-opacity">
                        View Details →
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        // ─── Table View ───
        rulesets.length === 0 && !loading ? (
          <div className="flex flex-col items-center justify-center py-24">
            <div className="w-24 h-24 bg-primary/10 rounded-full flex items-center justify-center mb-5">
              <SafetyCertificateOutlined className="text-5xl text-primary" />
            </div>
            <h3 className="text-lg font-semibold text-gray-700 mb-1">No Rulesets Yet</h3>
            <p className="text-gray-400 mb-5 text-center max-w-sm">
              Upload a compliance document to automatically extract rules and articles for LC verification.
            </p>
            <MyButton onClick={() => setCreateOpen(true)}>
              <PlusOutlined /> Create Your First Rule
            </MyButton>
          </div>
        ) : (
          <RulesetsTable
            data={rulesets}
            loading={loading}
            onView={setSelectedRuleset}
            onDelete={setDeleteTarget}
          />
        )
      )}

      <CreateRuleModal
        open={createOpen}
        onCancel={() => setCreateOpen(false)}
        onSuccess={() => {
          setCreateOpen(false);
          fetchRulesets();
        }}
      />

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
