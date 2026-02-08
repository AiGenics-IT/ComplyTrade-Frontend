import React, { useState, useEffect } from 'react';
import {
  Card,
  Checkbox,
  Button,
  Row,
  Col,
  Space,
  message,
  Empty,
  Modal,
  Input,
  Select,
  Badge,
  Spin,
  Alert,
  Tag,
  Divider,
  Typography,
  Tooltip,
} from 'antd';
import {
  ArrowLeftOutlined,
  EditOutlined,
  PlusOutlined,
  SaveOutlined,
  DeleteOutlined,
  CheckCircleOutlined,
  FileTextOutlined,
  WarningOutlined,
  InfoCircleOutlined,
  DownloadOutlined,
} from '@ant-design/icons';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import MyButton from '../Components/Button/MyButton';

const { TextArea } = Input;
const { Option } = Select;
const { Title, Text, Paragraph } = Typography;

const ChecklistPage = () => {
  const navigate = useNavigate();
  const API_BASE = import.meta.env.VITE_APP_API_BASE;
  const [searchParams] = useSearchParams();
  const lcNumber = searchParams.get('lc');
  const { jobId } = useParams();

  const [loading, setLoading] = useState(true);
  const [lcData, setLcData] = useState(null);
  const [points, setPoints] = useState([]);
  const [selectedIndex, setSelectedIndex] = useState(null);
  const [auditNote, setAuditNote] = useState('');
  const [error, setError] = useState(null);
  
  // Edit Modal
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editingIndex, setEditingIndex] = useState(null);
  const [editForm, setEditForm] = useState({
    type: '46A',
    text: '',
    docs: '',
  });

  useEffect(() => {
    if (jobId) {
      loadLCData();
    }
  }, [jobId]);

  const loadLCData = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch(`${API_BASE}/api/result/${jobId}`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch results');
      }

      const data = await response.json();
      console.log('API Response:', data);

      // Get consolidated LC or first LC
      let lc = null;
      if (lcNumber) {
        lc = data.consolidated_lcs?.find((item) => item.lc_number === lcNumber);
      } else if (data.consolidated_lcs && data.consolidated_lcs.length > 0) {
        lc = data.consolidated_lcs[0];
      } else if (data.lcs && data.lcs.length > 0) {
        lc = data.lcs[0];
      }

      if (lc) {
        setLcData(lc);
        
        // Combine documents and conditions
        const docs = (lc.documents_required || []).map((doc, idx) => ({
          id: idx + 1,
          type: '46A',
          text: typeof doc === 'string' ? doc : (doc.text || ''),
          pointNumber: typeof doc === 'object' ? doc.point_number : null,
          fieldCode: typeof doc === 'object' ? doc.field_code : '46A',
          docs: ['Original Document Required'],
          checked: false,
          modified: typeof doc === 'object' ? doc.modified_by_amendment : false,
          metadata: typeof doc === 'object' ? doc : null,
        }));
        
        const conds = (lc.additional_conditions || []).map((cond, idx) => ({
          id: docs.length + idx + 1,
          type: '47A',
          text: typeof cond === 'string' ? cond : (cond.text || ''),
          pointNumber: typeof cond === 'object' ? cond.point_number : null,
          fieldCode: typeof cond === 'object' ? cond.field_code : '47A',
          docs: ['Verification Required'],
          checked: false,
          modified: typeof cond === 'object' ? cond.modified_by_amendment : false,
          added: typeof cond === 'object' ? cond.added_by_amendment : false,
          metadata: typeof cond === 'object' ? cond : null,
        }));
        
        setPoints([...docs, ...conds]);
      } else {
        setError('No LC data found for this job');
      }
      
      setLoading(false);
    } catch (error) {
      console.error('Error loading LC data:', error);
      setError(error.message || 'Failed to load LC data');
      setLoading(false);
    }
  };

  const toggleCheck = (index) => {
    const newPoints = [...points];
    newPoints[index].checked = !newPoints[index].checked;
    setPoints(newPoints);
  };

  const selectPoint = (index) => {
    setSelectedIndex(index);
    setAuditNote('');
  };

  const openEditModal = (index = null) => {
    if (index !== null) {
      const point = points[index];
      setEditForm({
        type: point.type,
        text: point.text,
        docs: point.docs.join('\n'),
      });
      setEditingIndex(index);
    } else {
      setEditForm({ type: '46A', text: '', docs: '' });
      setEditingIndex(null);
    }
    setEditModalVisible(true);
  };

  const saveEdit = () => {
    const docs = editForm.docs.split('\n').filter(d => d.trim() !== '');
    
    if (editingIndex !== null) {
      // Update existing
      const newPoints = [...points];
      newPoints[editingIndex] = {
        ...newPoints[editingIndex],
        type: editForm.type,
        text: editForm.text,
        docs: docs.length ? docs : ['Manual Verification'],
      };
      setPoints(newPoints);
    } else {
      // Add new
      const newPoint = {
        id: points.length + 1,
        type: editForm.type,
        text: editForm.text,
        docs: docs.length ? docs : ['Manual Verification'],
        checked: false,
      };
      setPoints([...points, newPoint]);
    }
    
    setEditModalVisible(false);
    message.success('Clause saved successfully');
  };

  const deleteClause = () => {
    if (editingIndex !== null) {
      Modal.confirm({
        title: 'Delete this clause?',
        content: 'This action cannot be undone.',
        okText: 'Delete',
        okType: 'danger',
        onOk: () => {
          const newPoints = points.filter((_, idx) => idx !== editingIndex);
          // Re-index IDs
          newPoints.forEach((p, i) => p.id = i + 1);
          setPoints(newPoints);
          setEditModalVisible(false);
          if (selectedIndex === editingIndex) {
            setSelectedIndex(null);
          }
          message.success('Clause deleted');
        },
      });
    }
  };

  const saveVerification = () => {
    message.success('Progress saved locally');
    console.log('Audit Note:', auditNote);
  };

  // const exportChecklist = () => {
  //   const checklistData = {
  //     lcNumber: lcData?.lc_number,
  //     jobId,
  //     timestamp: new Date().toISOString(),
  //     progress: {
  //       total: stats.total,
  //       completed: stats.checked,
  //       percentage: Math.round((stats.checked / stats.total) * 100),
  //     },
  //     items: points.map(p => ({
  //       id: p.id,
  //       type: p.type,
  //       text: p.text,
  //       checked: p.checked,
  //       auditNote: p.auditNote || '',
  //     })),
  //   };

  //   const dataStr = JSON.stringify(checklistData, null, 2);
  //   const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    
  //   const exportFileDefaultName = `checklist_${lcData?.lc_number}_${new Date().toISOString().split('T')[0]}.json`;
    
  //   const linkElement = document.createElement('a');
  //   linkElement.setAttribute('href', dataUri);
  //   linkElement.setAttribute('download', exportFileDefaultName);
  //   linkElement.click();
    
  //   message.success('Checklist exported successfully');
  // };

  const getStats = () => {
    const total = points.length;
    const checked = points.filter(p => p.checked).length;
    const docs = points.filter(p => p.type === '46A').length;
    const conds = points.filter(p => p.type === '47A').length;
    const progress = total > 0 ? Math.round((checked / total) * 100) : 0;
    return { total, checked, docs, conds, progress };
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <Spin size="large" tip="Loading checklist..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8 min-h-screen">
        <Alert
          message="Error Loading Checklist"
          description={error}
          type="error"
          showIcon
          action={
            <Button onClick={() => navigate(`/projects`)}>Back to Projects</Button>
          }
        />
      </div>
    );
  }

  if (!lcData) {
    return (
      <div className="p-8 min-h-screen">
        <Empty 
          description="LC data not found" 
          image={Empty.PRESENTED_IMAGE_SIMPLE}
        />
        <div className="text-center mt-4">
          <Button 
            type="primary" 
            className="bg-primary border-primary"
            onClick={() => navigate(`/projects`)}
          >
            Back to Projects
          </Button>
        </div>
      </div>
    );
  }

  const stats = getStats();
  const selectedPoint = selectedIndex !== null ? points[selectedIndex] : null;

  return (
    <div className="min-h-screen p-3">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-3">
              <Button
                icon={<ArrowLeftOutlined />}
                onClick={() => navigate(`/${jobId}/details`)}
              />
              <div>
                <Title level={2} className="!mb-0 text-primary">
                  Compliance Checklist
                </Title>
                <Text className="text-gray-500">
                  <Text code className="text-primary">LC: {lcData.lc_number}</Text>
                  {lcData.amendments_applied > 0 && (
                    <Tag className="ml-2" color="orange">
                      {lcData.amendments_applied} Amendment(s)
                    </Tag>
                  )}
                </Text>
              </div>
            </div>
            
            {/* <Button
              icon={<DownloadOutlined />}
              onClick={exportChecklist}
              className="border-primary text-primary hover:bg-primary/10"
            >
              Export Checklist
            </Button> */}
          </div>
        </div>

        {/* Stats Cards */}
        <Row gutter={[16, 16]} className="mb-6">
          <Col xs={24} sm={12} lg={6}>
            <Card className="border-0 shadow-sm text-center bg-white hover:shadow-md transition-shadow">
              <div className="flex items-center justify-center gap-3">
                <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                  <FileTextOutlined className="text-2xl text-primary" />
                </div>
                <div className="text-left">
                  <div className="text-3xl font-bold text-primary">{stats.total}</div>
                  <div className="text-sm text-gray-600">Total Items</div>
                </div>
              </div>
            </Card>
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <Card className="border-0 shadow-sm text-center bg-white hover:shadow-md transition-shadow">
              <div className="flex items-center justify-center gap-3">
                <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center">
                  <CheckCircleOutlined className="text-2xl text-green-600" />
                </div>
                <div className="text-left">
                  <div className="text-3xl font-bold text-green-600">{stats.checked}</div>
                  <div className="text-sm text-gray-600">Verified</div>
                </div>
              </div>
            </Card>
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <Card className="border-0 shadow-sm text-center bg-white hover:shadow-md transition-shadow">
              <div className="flex items-center justify-center gap-3">
                <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center">
                  <FileTextOutlined className="text-2xl text-blue-600" />
                </div>
                <div className="text-left">
                  <div className="text-3xl font-bold text-blue-600">{stats.docs}</div>
                  <div className="text-sm text-gray-600">Documents (46A)</div>
                </div>
              </div>
            </Card>
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <Card className="border-0 shadow-sm text-center bg-white hover:shadow-md transition-shadow">
              <div className="flex items-center justify-center gap-3">
                <div className="w-12 h-12 rounded-full bg-orange-100 flex items-center justify-center">
                  <WarningOutlined className="text-2xl text-orange-600" />
                </div>
                <div className="text-left">
                  <div className="text-3xl font-bold text-orange-600">{stats.conds}</div>
                  <div className="text-sm text-gray-600">Conditions (47A)</div>
                </div>
              </div>
            </Card>
          </Col>
        </Row>

        {/* Progress Bar */}
        {/* <Card className="mb-6 border-0 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <Text strong>Overall Progress</Text>
            <Text strong className="text-primary">{stats.progress}%</Text>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-3">
            <div 
              className="bg-gradient-to-r from-primary to-primary/80 h-3 rounded-full transition-all duration-500"
              style={{ width: `${stats.progress}%` }}
            />
          </div>
          <div className="flex justify-between mt-2 text-xs text-gray-500">
            <span>{stats.checked} completed</span>
            <span>{stats.total - stats.checked} remaining</span>
          </div>
        </Card> */}

        {/* Main Content */}
        <Row gutter={24}>
          {/* Left Pane - Checklist */}
          <Col xs={24} lg={10}>
            <Card
              title={
                <div className="flex items-center gap-4">
                  <span className="text-primary font-semibold">Clause Checklist</span>
                  <Badge 
                    count={`${stats.checked}/${stats.total}`} 
                    style={{ backgroundColor: 'rgb(var(--primary-color))' }}
                  />
                </div>
              }
              extra={
                <MyButton
                  className={`w-fit h-5 px-[6px]`}
                  onClick={() => openEditModal()}
                >
                  <PlusOutlined />
                  <span>Add Clause</span>
                </MyButton>
              }
              className="border-0 shadow-lg rounded-xl"
              bodyStyle={{ 
                padding: 16, 
                maxHeight: '630px', 
                overflowY: 'auto',
                overflowX: 'hidden'
              }}
            >
              <div className="space-y-3">
                {points.length === 0 ? (
                  <Empty 
                    description="No clauses found"
                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                  />
                ) : (
                  points.map((point, index) => (
                    <div
                      key={point.id}
                      onClick={() => selectPoint(index)}
                      className={`
                        flex items-start gap-3 p-4 rounded-lg cursor-pointer transition-all
                        ${selectedIndex === index 
                          ? 'bg-primary/5 border-2 border-primary shadow-md' 
                          : 'bg-white border border-gray-200 hover:border-primary/50 hover:shadow-sm'
                        }
                      `}
                      style={{
                        borderLeft: selectedIndex === index ? '4px solid rgb(var(--primary-color))' : '1px solid #e8e8e8',
                      }}
                    >
                      <Checkbox
                        checked={point.checked}
                        onChange={(e) => {
                          e.stopPropagation();
                          toggleCheck(index);
                        }}
                      />
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                          <Tag 
                            style={{ 
                              backgroundColor: 'rgba(var(--primary-color), 0.1)',
                              color: 'rgb(var(--primary-color))',
                              border: '1px solid rgba(var(--primary-color), 0.3)'
                            }}
                            className="text-xs font-semibold"
                          >
                            {point.type}
                          </Tag>
                          {point.pointNumber && (
                            <Tag color="blue" className="text-xs">
                              #{point.pointNumber}
                            </Tag>
                          )}
                          <Text strong className="text-sm">Item {point.id}</Text>
                          {point.modified && (
                            <Tag color="orange" className="text-xs">Modified</Tag>
                          )}
                          {point.added && (
                            <Tag color="green" className="text-xs">Added</Tag>
                          )}
                        </div>
                        <Paragraph 
                          className="text-sm text-gray-600 !mb-0" 
                          ellipsis={{ rows: 2 }}
                        >
                          {point.text}
                        </Paragraph>
                      </div>
                      
                      <Tooltip title="Edit Clause">
                        <Button
                          type="text"
                          icon={<EditOutlined />}
                          size="small"
                          onClick={(e) => {
                            e.stopPropagation();
                            openEditModal(index);
                          }}
                          className="text-primary hover:bg-primary/10"
                        />
                      </Tooltip>
                    </div>
                  ))
                )}
              </div>
            </Card>
          </Col>

          {/* Right Pane - Workspace */}
          <Col xs={24} lg={14}>
            <Card
              title={
                <span className="text-primary font-semibold">Verification Workspace</span>
              }
              className="border-0 shadow-lg rounded-xl"
              bodyStyle={{ minHeight: 500 }}
            >
              {selectedPoint ? (
                <div>
                  {/* Field Badge */}
                  <div className="mb-4 flex items-center gap-2 flex-wrap">
                    <Badge
                      count={`Field ${selectedPoint.type}`}
                      style={{ backgroundColor: 'rgb(var(--primary-color))' }}
                    />
                    <Badge
                      count={`Requirement #${selectedPoint.id}`}
                      style={{ backgroundColor: 'rgb(var(--tertiary-color))' }}
                    />
                    {selectedPoint.pointNumber && (
                      <Badge
                        count={`Point #${selectedPoint.pointNumber}`}
                        style={{ backgroundColor: '#3B82F6' }}
                      />
                    )}
                  </div>

                  {/* Full Clause Text */}
                  <div className="bg-primary/5 border-2 border-dashed border-primary p-5 rounded-lg mb-6">
                    <div className="flex items-center gap-2 mb-3">
                      <InfoCircleOutlined className="text-primary text-lg" />
                      <Text strong className="text-primary">Full Clause Text:</Text>
                    </div>
                    <Paragraph className="text-gray-700 whitespace-pre-wrap !mb-0">
                      {selectedPoint.text}
                    </Paragraph>
                  </div>

                  {/* Supporting Documents */}
                  <div className="mb-6">
                    <Title level={5} className="text-primary mb-3">
                      📄 Supporting Documents Needed:
                    </Title>
                    <div className="space-y-2">
                      {selectedPoint.docs.map((doc, i) => (
                        <div
                          key={i}
                          className="p-3 bg-gray-50 rounded-lg border border-gray-200 flex items-center gap-2"
                        >
                          <FileTextOutlined className="text-primary" />
                          <Text className="flex-1">{doc}</Text>
                        </div>
                      ))}
                    </div>
                  </div>

                  <Divider />

                  {/* Auditor Notes */}
                  <div>
                    <label className="block font-semibold mb-3 text-gray-700">
                      ✍️ Auditor Discrepancy Notes:
                    </label>
                    <TextArea
                      value={auditNote}
                      onChange={(e) => setAuditNote(e.target.value)}
                      rows={5}
                      placeholder="Note any inconsistencies, missing documents, or compliance issues..."
                      className="rounded-lg"
                    />
                    <div className="mt-4">
                      <Button
                        type="primary"
                        icon={<SaveOutlined />}
                        onClick={saveVerification}
                        className="bg-primary border-primary hover:bg-primary/90"
                        size="large"
                      >
                        Save Verification
                      </Button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-20">
                  <div className="w-24 h-24 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                    <FileTextOutlined className="text-5xl text-primary" />
                  </div>
                  <Title level={3} className="text-gray-600 mb-2">
                    Select a clause to verify
                  </Title>
                  <Text className="text-gray-500">
                    Click on any clause from the checklist to view details and add verification notes
                  </Text>
                </div>
              )}
            </Card>
          </Col>
        </Row>
      </div>

      {/* Edit Modal */}
      <Modal
        title={
          <div className="flex items-center gap-2">
            <EditOutlined className="text-primary" />
            <span>{editingIndex !== null ? 'Edit Clause' : 'Add New Clause'}</span>
          </div>
        }
        open={editModalVisible}
        onCancel={() => setEditModalVisible(false)}
        footer={[
          editingIndex !== null && (
            <Button
              key="delete"
              danger
              icon={<DeleteOutlined />}
              onClick={deleteClause}
            >
              Delete
            </Button>
          ),
          <Button key="cancel" onClick={() => setEditModalVisible(false)}>
            Cancel
          </Button>,
          <Button
            key="save"
            type="primary"
            icon={<SaveOutlined />}
            onClick={saveEdit}
            className="bg-primary border-primary hover:bg-primary/90"
          >
            Save Clause
          </Button>,
        ]}
        width={700}
      >
        <div className="py-4 space-y-4">
          <div>
            <label className="block font-semibold mb-2 text-gray-700">
              Field Type
            </label>
            <Select
              value={editForm.type}
              onChange={(value) => setEditForm({ ...editForm, type: value })}
              className="w-full"
              size="large"
            >
              <Option value="46A">
                <div className="flex items-center gap-2">
                  <FileTextOutlined className="text-blue-600" />
                  <span>46A - Documents Required</span>
                </div>
              </Option>
              <Option value="47A">
                <div className="flex items-center gap-2">
                  <WarningOutlined className="text-orange-600" />
                  <span>47A - Additional Conditions</span>
                </div>
              </Option>
              <Option value="MANUAL">
                <div className="flex items-center gap-2">
                  <EditOutlined className="text-purple-600" />
                  <span>MANUAL - Custom Field</span>
                </div>
              </Option>
            </Select>
          </div>

          <div>
            <label className="block font-semibold mb-2 text-gray-700">
              Clause Description
            </label>
            <TextArea
              value={editForm.text}
              onChange={(e) => setEditForm({ ...editForm, text: e.target.value })}
              rows={6}
              placeholder="Enter the full clause text..."
              className="rounded-lg"
            />
          </div>

          <div>
            <label className="block font-semibold mb-2 text-gray-700">
              Supporting Documents <Text type="secondary">(One per line)</Text>
            </label>
            <TextArea
              value={editForm.docs}
              onChange={(e) => setEditForm({ ...editForm, docs: e.target.value })}
              rows={4}
              placeholder="Original Bill of Lading&#10;Commercial Invoice&#10;Certificate of Origin"
              className="rounded-lg"
            />
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default ChecklistPage;




// import React, { useState, useEffect } from 'react';
// import {
//   Card,
//   Checkbox,
//   Button,
//   Row,
//   Col,
//   Space,
//   message,
//   Empty,
//   Modal,
//   Input,
//   Select,
//   Badge,
// } from 'antd';
// import {
//   ArrowLeftOutlined,
//   EditOutlined,
//   PlusOutlined,
//   SaveOutlined,
//   DeleteOutlined,
// } from '@ant-design/icons';
// import { useNavigate, useParams, useSearchParams } from 'react-router-dom';

// const { TextArea } = Input;
// const { Option } = Select;


// const ChecklistPage = () => {
//   const navigate = useNavigate();
//   const API_BASE = import.meta.env.VITE_APP_API_BASE;
//   const [searchParams] = useSearchParams();
//   const lcNumber = searchParams.get('lc');
//   // const jobId = searchParams.get('job_id');
//   const { jobId } = useParams();

//   const [loading, setLoading] = useState(true);
//   const [lcData, setLcData] = useState(null);
//   const [points, setPoints] = useState([]);
//   const [selectedIndex, setSelectedIndex] = useState(null);
//   const [auditNote, setAuditNote] = useState('');
  
//   // Edit Modal
//   const [editModalVisible, setEditModalVisible] = useState(false);
//   const [editingIndex, setEditingIndex] = useState(null);
//   const [editForm, setEditForm] = useState({
//     type: '46A',
//     text: '',
//     docs: '',
//   });

//   useEffect(() => {
//     if (jobId) {
//       loadLCData();
//     }
//   }, [jobId]);

//   const loadLCData = async () => {
//     try {
//       const response = await fetch(`${API_BASE}/api/result/${jobId}`);
//       const data = await response.json();
//       const lc = lcNumber ? data.consolidated_lcs?.find((item) => item.lc_number === lcNumber): '-';

//       if (lc) {
//         setLcData(lc);
        
//         // Combine documents and conditions
//         const docs = (lc.documents_required || []).map((doc, idx) => ({
//           id: idx + 1,
//           type: '46A',
//           text: typeof doc === 'string' ? doc : (doc.text || ''),
//           docs: ['Original Document Required'],
//           checked: false,
//           metadata: typeof doc === 'object' ? doc : null,
//         }));
        
//         const conds = (lc.additional_conditions || []).map((cond, idx) => ({
//           id: docs.length + idx + 1,
//           type: '47A',
//           text: typeof cond === 'string' ? cond : (cond.text || ''),
//           docs: ['Verification Required'],
//           checked: false,
//           metadata: typeof cond === 'object' ? cond : null,
//         }));
        
//         setPoints([...docs, ...conds]);
//       }
//       setLoading(false);
//     } catch (error) {
//       message.error('Failed to load LC data');
//       setLoading(false);
//     }
//   };

//   const toggleCheck = (index) => {
//     const newPoints = [...points];
//     newPoints[index].checked = !newPoints[index].checked;
//     setPoints(newPoints);
//   };

//   const selectPoint = (index) => {
//     setSelectedIndex(index);
//     setAuditNote('');
//   };

//   const openEditModal = (index = null) => {
//     if (index !== null) {
//       const point = points[index];
//       setEditForm({
//         type: point.type,
//         text: point.text,
//         docs: point.docs.join('\n'),
//       });
//       setEditingIndex(index);
//     } else {
//       setEditForm({ type: '46A', text: '', docs: '' });
//       setEditingIndex(null);
//     }
//     setEditModalVisible(true);
//   };

//   const saveEdit = () => {
//     const docs = editForm.docs.split('\n').filter(d => d.trim() !== '');
    
//     if (editingIndex !== null) {
//       // Update existing
//       const newPoints = [...points];
//       newPoints[editingIndex] = {
//         ...newPoints[editingIndex],
//         type: editForm.type,
//         text: editForm.text,
//         docs: docs.length ? docs : ['Manual Verification'],
//       };
//       setPoints(newPoints);
//     } else {
//       // Add new
//       const newPoint = {
//         id: points.length + 1,
//         type: editForm.type,
//         text: editForm.text,
//         docs: docs.length ? docs : ['Manual Verification'],
//         checked: false,
//       };
//       setPoints([...points, newPoint]);
//     }
    
//     setEditModalVisible(false);
//     message.success('Clause saved successfully');
//   };

//   const deleteClause = () => {
//     if (editingIndex !== null) {
//       Modal.confirm({
//         title: 'Delete this clause?',
//         content: 'This action cannot be undone.',
//         okText: 'Delete',
//         okType: 'danger',
//         onOk: () => {
//           const newPoints = points.filter((_, idx) => idx !== editingIndex);
//           // Re-index IDs
//           newPoints.forEach((p, i) => p.id = i + 1);
//           setPoints(newPoints);
//           setEditModalVisible(false);
//           if (selectedIndex === editingIndex) {
//             setSelectedIndex(null);
//           }
//           message.success('Clause deleted');
//         },
//       });
//     }
//   };

//   const saveVerification = () => {
//     message.success('Progress saved locally');
//     console.log('Audit Note:', auditNote);
//   };

//   const getStats = () => {
//     const total = points.length;
//     const checked = points.filter(p => p.checked).length;
//     const docs = points.filter(p => p.type === '46A').length;
//     const conds = points.filter(p => p.type === '47A').length;
//     return { total, checked, docs, conds };
//   };

//   if (loading) {
//     return (
//       <div style={{ padding: 24, textAlign: 'center' }}>
//         <p>Loading checklist...</p>
//       </div>
//     );
//   }

//   if (!lcData) {
//     return (
//       <div style={{ padding: 24 }}>
//         <Empty description="LC data not found" />
//         <Button type="primary" onClick={() => navigate('/new-project')} style={{ marginTop: 16 }}>
//           Back to Upload
//         </Button>
//       </div>
//     );
//   }

//   const stats = getStats();
//   const selectedPoint = selectedIndex !== null ? points[selectedIndex] : null;

//   return (
//     <div style={{ padding: 24, background: '#f5f5f5', minHeight: '100vh' }}>
//       {/* Stats Boxes */}
//       <Row gutter={16} style={{ marginBottom: 24 }}>
//         <Col xs={24} sm={12} lg={6}>
//           <Card style={{ background: '#FFF', border: 'none', textAlign: 'center' }}>
//             <div style={{ fontSize: 32, fontWeight: 700, color: '#009591' }}>{stats.total}</div>
//             <div style={{ fontSize: 14, color: '#666' }}>LC</div>
//           </Card>
//         </Col>
//         <Col xs={24} sm={12} lg={6}>
//           <Card style={{ background: '#FFF', border: 'none', textAlign: 'center' }}>
//             <div style={{ fontSize: 32, fontWeight: 700, color: '#007C7B' }}>{stats.checked}</div>
//             <div style={{ fontSize: 14, color: '#666' }}>Amendments</div>
//           </Card>
//         </Col>
//         <Col xs={24} sm={12} lg={6}>
//           <Card style={{ background: '#FFF', border: 'none', textAlign: 'center' }}>
//             <div style={{ fontSize: 32, fontWeight: 700, color: '#009591' }}>{stats.docs}</div>
//             <div style={{ fontSize: 14, color: '#666' }}>Shipping Document</div>
//           </Card>
//         </Col>
//         <Col xs={24} sm={12} lg={6}>
//           <Card style={{ background: '#FFF', border: 'none', textAlign: 'center' }}>
//             <div style={{ fontSize: 32, fontWeight: 700, color: '#007C7B' }}>{stats.conds}</div>
//             <div style={{ fontSize: 14, color: '#666' }}>Unidentified (Alien) Documents</div>
//           </Card>
//         </Col>
//       </Row>

//       {/* Main Content */}
//       <Row gutter={24}>
//         {/* Left Pane - Checklist */}
//         <Col xs={24} lg={10} >
//           <Card
//             title={
//               <Space style={{ width: '100%', justifyContent: 'space-between' }}>
//                 <span>Clause Checklist</span>
//                 <Badge count={`${stats.checked}/${stats.total}`} style={{ background: '#009591' }} />
//               </Space>
//             }
//             extra={
//               <Button
//                 type="primary"
//                 icon={<PlusOutlined />}
//                 size="small"
//                 onClick={() => openEditModal()}
//                 style={{ background: '#009591', borderColor: '#009591' }}
//               >
//                 Add Clause
//               </Button>
//             }
//             style={{ borderRadius: 12, minHeight: '500px', maxHeight: '630px', overflow: 'hidden' }}
//             bodyStyle={{ padding: 0, minHeight: '500px', maxHeight: '630px', overflowY: 'auto' }}
//           >
//             <div style={{ padding: 16 }}>
//               {points.map((point, index) => (
//                 <div
//                   key={point.id}
//                   onClick={() => selectPoint(index)}
//                   style={{
//                     display: 'flex',
//                     alignItems: 'flex-start',
//                     gap: 12,
//                     padding: 15,
//                     background: selectedIndex === index ? '#f0f4ff' : '#fff',
//                     border: selectedIndex === index ? '2px solid #009591' : '1px solid #e8e8e8',
//                     borderLeft: selectedIndex === index ? '5px solid #009591' : '1px solid #e8e8e8',
//                     borderRadius: 8,
//                     marginBottom: 10,
//                     cursor: 'pointer',
//                     transition: 'all 0.2s',
//                     position: 'relative',
//                   }}
//                 >
//                   <Checkbox
//                     checked={point.checked}
//                     onChange={(e) => {
//                       e.stopPropagation();
//                       toggleCheck(index);
//                     }}
//                   />
//                   <div style={{ flex: 1 }}>
//                     <div>
//                       <Badge
//                         count={point.type}
//                         style={{
//                           background: '#e1e7ff',
//                           color: '#009591',
//                           fontSize: 11,
//                           marginRight: 8,
//                         }}
//                       />
//                       <strong>Item {point.id}</strong>
//                     </div>
//                     <div style={{ fontSize: 13, color: '#666', marginTop: 4 }}>
//                       {point.text.substring(0, 80)}
//                       {point.text.length > 80 ? '...' : ''}
//                     </div>
//                   </div>
//                   <Button
//                     type="text"
//                     icon={<EditOutlined />}
//                     size="small"
//                     onClick={(e) => {
//                       e.stopPropagation();
//                       openEditModal(index);
//                     }}
//                     style={{ position: 'absolute', right: 8, top: 8 }}
//                   />
//                 </div>
//               ))}
//             </div>
//           </Card>
//         </Col>

//         {/* Right Pane - Workspace */}
//         <Col xs={24} lg={14}>
//           <Card
//             title="Verification Workspace"
//             style={{ borderRadius: 12, minHeight: 500 }}
//           >
//             {selectedPoint ? (
//               <div>
//                 {/* Field Badge */}
//                 <div style={{ marginBottom: 16 }}>
//                   <Badge
//                     count={`Field ${selectedPoint.type} | Requirement #${selectedPoint.id}`}
//                     style={{
//                       background: '#009591',
//                       color: '#fff',
//                     }}
//                   />
//                 </div>

//                 {/* Full Clause Text */}
//                 <div
//                   style={{
//                     background: '#fdfdfd',
//                     border: '2px dashed #009591',
//                     padding: 20,
//                     borderRadius: 8,
//                     marginBottom: 24,
//                     fontSize: 15,
//                     lineHeight: 1.6,
//                     whiteSpace: 'pre-wrap',
//                   }}
//                 >
//                   <strong>Full Clause Text:</strong>
//                   <br />
//                   <br />
//                   {selectedPoint.text}
//                 </div>

//                 {/* Supporting Documents */}
//                 <h3 style={{ color: '#009591', marginBottom: 12 }}>
//                   Supporting Documents Needed:
//                 </h3>
//                 <ul
//                   style={{
//                     listStyle: 'none',
//                     padding: 0,
//                     marginBottom: 24,
//                   }}
//                 >
//                   {selectedPoint.docs.map((doc, i) => (
//                     <li
//                       key={i}
//                       style={{
//                         padding: 10,
//                         background: '#f8f9fa',
//                         borderBottom: '1px solid #eee',
//                       }}
//                     >
//                       📄 {doc}
//                     </li>
//                   ))}
//                 </ul>

//                 {/* Auditor Notes */}
//                 <div
//                   style={{
//                     borderTop: '1px solid #eee',
//                     paddingTop: 20,
//                   }}
//                 >
//                   <label
//                     style={{
//                       fontWeight: 'bold',
//                       display: 'block',
//                       marginBottom: 10,
//                       color: '#333',
//                     }}
//                   >
//                     Auditor Discrepancy Notes:
//                   </label>
//                   <TextArea
//                     value={auditNote}
//                     onChange={(e) => setAuditNote(e.target.value)}
//                     rows={4}
//                     placeholder="Note any inconsistencies..."
//                     style={{
//                       borderRadius: 8,
//                       border: '1px solid #cbd5e0',
//                     }}
//                   />
//                   <div style={{ marginTop: 15 }}>
//                     <Button
//                       type="primary"
//                       icon={<SaveOutlined />}
//                       onClick={saveVerification}
//                       style={{
//                         background: '#009591',
//                         borderColor: '#009591',
//                       }}
//                     >
//                       Save Verification
//                     </Button>
//                   </div>
//                 </div>
//               </div>
//             ) : (
//               <div style={{ textAlign: 'center', marginTop: 100, color: '#a0aec0' }}>
//                 <h2 style={{ fontSize: '3em' }}>📋</h2>
//                 <h3>Select a clause to verify</h3>
//                 <p>Details from the consolidated JSON will appear here.</p>
//               </div>
//             )}
//           </Card>
//         </Col>
//       </Row>

//       {/* Edit Modal */}
//       <Modal
//         title={
//           <Space>
//             <EditOutlined style={{ color: '#009591' }} />
//             <span>{editingIndex !== null ? 'Edit Clause' : 'Add New Clause'}</span>
//           </Space>
//         }
//         open={editModalVisible}
//         onCancel={() => setEditModalVisible(false)}
//         footer={[
//           editingIndex !== null && (
//             <Button
//               key="delete"
//               danger
//               icon={<DeleteOutlined />}
//               onClick={deleteClause}
//             >
//               Delete
//             </Button>
//           ),
//           <Button key="cancel" onClick={() => setEditModalVisible(false)}>
//             Cancel
//           </Button>,
//           <Button
//             key="save"
//             type="primary"
//             icon={<SaveOutlined />}
//             onClick={saveEdit}
//             style={{ background: '#009591', borderColor: '#009591' }}
//           >
//             Save Point
//           </Button>,
//         ]}
//         width={600}
//       >
//         <div style={{ padding: '16px 0' }}>
//           <div style={{ marginBottom: 16 }}>
//             <label style={{ display: 'block', fontWeight: 'bold', marginBottom: 8 }}>
//               Field Type (e.g., 46A, 47A)
//             </label>
//             <Select
//               value={editForm.type}
//               onChange={(value) => setEditForm({ ...editForm, type: value })}
//               style={{ width: '100%' }}
//             >
//               <Option value="46A">46A - Documents Required</Option>
//               <Option value="47A">47A - Additional Conditions</Option>
//               <Option value="MANUAL">MANUAL - Custom Field</Option>
//             </Select>
//           </div>

//           <div style={{ marginBottom: 16 }}>
//             <label style={{ display: 'block', fontWeight: 'bold', marginBottom: 8 }}>
//               Clause Description
//             </label>
//             <TextArea
//               value={editForm.text}
//               onChange={(e) => setEditForm({ ...editForm, text: e.target.value })}
//               rows={5}
//               placeholder="Enter clause text..."
//             />
//           </div>

//           <div>
//             <label style={{ display: 'block', fontWeight: 'bold', marginBottom: 8 }}>
//               Supporting Documents (One per line)
//             </label>
//             <TextArea
//               value={editForm.docs}
//               onChange={(e) => setEditForm({ ...editForm, docs: e.target.value })}
//               rows={3}
//               placeholder="Enter requirements..."
//             />
//           </div>
//         </div>
//       </Modal>
//     </div>
//   );
// };

// export default ChecklistPage;