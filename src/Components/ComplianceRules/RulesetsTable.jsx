import { ConfigProvider, Table, Tooltip } from 'antd';
import {
  SafetyCertificateOutlined,
  CalendarOutlined,
  FileTextOutlined,
  EyeOutlined,
  DeleteOutlined,
} from '@ant-design/icons';

const RulesetsTable = ({ data, loading, onView, onDelete }) => {
  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  };

  const columns = [
    {
      title: 'Ruleset',
      dataIndex: 'title',
      key: 'title',
      render: (title, record) => (
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-primary/10 flex-shrink-0">
            <SafetyCertificateOutlined className="text-base text-primary" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-semibold text-gray-800 truncate">{title}</div>
            <div className="text-xs text-gray-400 truncate">{record.description || 'No description'}</div>
          </div>
        </div>
      ),
    },
    {
      title: 'Articles',
      dataIndex: 'total_articles',
      key: 'total_articles',
      width: 100,
      align: 'center',
      render: (val) => (
        <span className="inline-flex items-center justify-center min-w-[32px] px-2 py-0.5 rounded-full bg-primary/10 text-primary text-sm font-semibold">
          {val || 0}
        </span>
      ),
    },
    {
      title: 'Points',
      dataIndex: 'total_points',
      key: 'total_points',
      width: 100,
      align: 'center',
      render: (val) => (
        <span className="inline-flex items-center justify-center min-w-[32px] px-2 py-0.5 rounded-full bg-tertiary/10 text-tertiary text-sm font-semibold">
          {val || 0}
        </span>
      ),
    },
    {
      title: 'Source File',
      dataIndex: 'source_filename',
      key: 'source_filename',
      width: 200,
      render: (val) => (
        <div className="flex items-center gap-1.5 text-gray-500 text-sm">
          <FileTextOutlined className="text-xs" />
          <span className="truncate max-w-[160px]">{val || '—'}</span>
        </div>
      ),
    },
    {
      title: 'Created',
      dataIndex: 'created_at',
      key: 'created_at',
      width: 150,
      render: (val) => (
        <span className="text-gray-500 text-sm flex items-center gap-1.5">
          <CalendarOutlined className="text-xs" />
          {formatDate(val)}
        </span>
      ),
    },
    {
      title: '',
      key: 'actions',
      width: 100,
      align: 'right',
      render: (_, record) => (
        <div className="flex items-center justify-end gap-1.5">
          <Tooltip title="View details">
            <button
              onClick={(e) => { e.stopPropagation(); onView(record); }}
              className="w-8 h-8 flex items-center justify-center rounded-lg bg-primary/10 text-primary hover:bg-primary/20 border-0 cursor-pointer transition-colors"
            >
              <EyeOutlined className="text-sm" />
            </button>
          </Tooltip>
          <Tooltip title="Delete">
            <button
              onClick={(e) => { e.stopPropagation(); onDelete(record); }}
              className="w-8 h-8 flex items-center justify-center rounded-lg bg-transparent text-gray-300 hover:bg-red-50 hover:text-red-500 border-0 cursor-pointer transition-colors"
            >
              <DeleteOutlined className="text-sm" />
            </button>
          </Tooltip>
        </div>
      ),
    },
  ];

  return (
    <ConfigProvider
      theme={{
        components: {
          Table: {
            headerBg: 'rgba(var(--primary-color), 0.05)',
            headerColor: 'rgb(var(--primary-color))',
            headerSplitColor: 'transparent',
            rowHoverBg: 'rgba(var(--primary-color), 0.03)',
            borderColor: '#f3f4f6',
            colorPrimary: 'rgb(var(--primary-color))',
          },
        },
      }}
    >
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <Table
          dataSource={data}
          columns={columns}
          rowKey="id"
          loading={loading}
          pagination={data?.length > 10 ? { pageSize: 10, showSizeChanger: false } : false}
          onRow={(record) => ({
            onClick: () => onView(record),
            className: 'cursor-pointer',
          })}
          locale={{ emptyText: 'No rulesets found' }}
        />
      </div>
    </ConfigProvider>
  );
};

export default RulesetsTable;
