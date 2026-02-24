import React, { useState } from 'react';
import {
  Card,
  Button,
  Table,
  Tag,
  Space,
  Modal,
  Form,
  Input,
  Select,
  message,
  Badge,
  Divider,
  Avatar,
  Timeline,
  Row,
  Col,
  Empty,
} from 'antd';
import {
  PlusOutlined,
  MessageOutlined,
  DeleteOutlined,
  SendOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { useSelector } from 'react-redux';
import { getUser } from '../slices/userSlice';
import { ADMIN_ROLE } from '../utils/roles';
import MyButton from '../Components/Button/MyButton';

const { TextArea } = Input;
const { Option } = Select;

const SupportAndHelp = () => {
  const user = useSelector(getUser);
  const isAdmin = user?.role === ADMIN_ROLE;

  // State for tickets
  const [tickets, setTickets] = useState([
    {
      id: 1,
      ticketNumber: 'TKT-001',
      subject: 'LC Processing Error',
      description: 'Getting error when uploading LC documents. The system shows timeout error.',
      status: 'Open',
      priority: 'High',
      category: 'Technical',
      createdBy: 'user@example.com',
      createdByName: 'John Doe',
      createdAt: '2024-02-01 10:30 AM',
      replies: [],
    },
    {
      id: 2,
      ticketNumber: 'TKT-002',
      subject: 'Cannot access dashboard',
      description: 'Dashboard page showing blank screen after login.',
      status: 'In Progress',
      priority: 'Medium',
      category: 'Access',
      createdBy: 'jane@example.com',
      createdByName: 'Jane Smith',
      createdAt: '2024-02-02 09:15 AM',
      replies: [
        {
          id: 1,
          message: 'We are investigating this issue. Please clear your browser cache and try again.',
          repliedBy: 'admin@example.com',
          repliedByName: 'Support Admin',
          repliedAt: '2024-02-02 10:00 AM',
          isAdmin: true,
        },
      ],
    },
  ]);

  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [form] = Form.useForm();

  // Filter tickets based on user role
  const getFilteredTickets = () => {
    if (isAdmin) {
      return tickets; // Admin sees all tickets
    }
    return tickets.filter((t) => t.createdBy === user?.email); // User sees only their tickets
  };

  // Create new ticket
  const handleCreateTicket = (values) => {
    const newTicket = {
      id: Date.now(),
      ticketNumber: `TKT-${String(tickets.length + 1).padStart(3, '0')}`,
      subject: values.subject,
      description: values.description,
      status: 'Open',
      priority: values.priority,
      category: values.category,
      createdBy: user?.email,
      createdByName: user?.name,
      createdAt: new Date().toLocaleString('en-US', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      }),
      replies: [],
    };

    setTickets([newTicket, ...tickets]);
    setCreateModalVisible(false);
    form.resetFields();
    message.success('Ticket created successfully!');
  };

  // Update ticket status (admin only)
  const handleStatusChange = (ticketId, newStatus) => {
    const updatedTickets = tickets.map((ticket) => {
      if (ticket.id === ticketId) {
        return {
          ...ticket,
          status: newStatus,
          replies: [
            ...ticket.replies,
            {
              id: ticket.replies.length + 1,
              message: `Status changed to ${newStatus}`,
              repliedBy: user?.email,
              repliedByName: user?.name,
              repliedAt: new Date().toLocaleString('en-US', {
                year: 'numeric',
                month: '2-digit',
                day: '2-digit',
                hour: '2-digit',
                minute: '2-digit',
                hour12: true,
              }),
              isAdmin: true,
            },
          ],
        };
      }
      return ticket;
    });

    setTickets(updatedTickets);

    // Update selected ticket if viewing
    if (selectedTicket?.id === ticketId) {
      setSelectedTicket(updatedTickets.find((t) => t.id === ticketId));
    }

    message.success(`Ticket status updated to ${newStatus}`);
  };

  // Add reply to ticket
  const handleReply = () => {
    if (!replyText.trim()) {
      message.warning('Please enter a reply');
      return;
    }

    const newReply = {
      id: selectedTicket.replies.length + 1,
      message: replyText,
      repliedBy: user?.email,
      repliedByName: user?.name,
      repliedAt: new Date().toLocaleString('en-US', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      }),
      isAdmin: isAdmin,
    };

    const updatedTickets = tickets.map((ticket) => {
      if (ticket.id === selectedTicket.id) {
        return { ...ticket, replies: [...ticket.replies, newReply] };
      }
      return ticket;
    });

    setTickets(updatedTickets);
    setSelectedTicket(updatedTickets.find((t) => t.id === selectedTicket.id));
    setReplyText('');
    message.success('Reply added successfully');
  };

  // Delete ticket (admin only)
  const handleDelete = (ticketId) => {
    Modal.confirm({
      title: 'Delete Ticket',
      content: 'Are you sure you want to delete this ticket? This action cannot be undone.',
      okText: 'Delete',
      okType: 'danger',
      onOk: () => {
        setTickets(tickets.filter((t) => t.id !== ticketId));
        if (selectedTicket?.id === ticketId) {
          setDetailModalVisible(false);
          setSelectedTicket(null);
        }
        message.success('Ticket deleted successfully');
      },
    });
  };

  const getStatusColor = (status) => {
    const colors = {
      Open: '#1890ff',
      'In Progress': '#fa8c16',
      Resolved: '#52c41a',
      Closed: '#999',
    };
    return colors[status] || '#999';
  };

  const getPriorityColor = (priority) => {
    const colors = {
      Low: '#52c41a',
      Medium: '#fa8c16',
      High: '#f5222d',
    };
    return colors[priority] || '#999';
  };

  const getStats = () => {
    const relevantTickets = getFilteredTickets();
    return {
      total: relevantTickets.length,
      open: relevantTickets.filter((t) => t.status === 'Open').length,
      inProgress: relevantTickets.filter((t) => t.status === 'In Progress').length,
      resolved: relevantTickets.filter((t) => t.status === 'Resolved').length,
    };
  };

  const stats = getStats();
  const filteredTickets = getFilteredTickets();

  const columns = [
    {
      title: 'Ticket #',
      dataIndex: 'ticketNumber',
      key: 'ticketNumber',
      width: 120,
      render: (text) => <strong className="text-primary">{text}</strong>,
    },
    {
      title: 'Subject',
      dataIndex: 'subject',
      key: 'subject',
      ellipsis: true,
    },
    ...(isAdmin
      ? [
          {
            title: 'Created By',
            dataIndex: 'createdByName',
            key: 'createdByName',
            width: 150,
          },
        ]
      : []),
    {
      title: 'Category',
      dataIndex: 'category',
      key: 'category',
      width: 120,
    },
    {
      title: 'Priority',
      dataIndex: 'priority',
      key: 'priority',
      width: 100,
      render: (priority) => <Tag color={getPriorityColor(priority)}>{priority}</Tag>,
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      width: 120,
      render: (status) => (
        <Tag color={getStatusColor(status)} className="font-semibold">
          {status}
        </Tag>
      ),
    },
    {
      title: 'Replies',
      dataIndex: 'replies',
      key: 'replies',
      width: 86,
      align: 'center',
      render: (replies) => (
        <Badge count={replies.length} style={{ background: 'rgb(var(--primary-color))', }} showZero />
      ),
    },
    {
      title: 'Actions',
      key: 'actions',
      width: isAdmin ? 150 : 100,
      render: (_, record) => (
        <Space>
          <Button
            type="link"
            icon={<MessageOutlined />}
            onClick={() => {
              setSelectedTicket(record);
              setDetailModalVisible(true);
            }}
            className="text-primary"
          >
            View
          </Button>
          {isAdmin && (
            <Button
              type="link"
              danger
              icon={<DeleteOutlined />}
              onClick={() => handleDelete(record.id)}
            />
          )}
        </Space>
      ),
    },
  ];

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      {/* Header */}
      <div className="mb-8">
        <div className="flex justify-between items-center flex-wrap gap-4">
          <div>
            <h1 className="text-3xl font-bold text-primary m-0">
              🎫 Support & Help
            </h1>
            <p className="text-base text-gray-600 mt-2">
              {isAdmin ? 'Manage all support tickets' : 'Create and track your support tickets'}
            </p>
          </div>
          <MyButton
            type="primary"
            size="large"
            icon={<PlusOutlined />}
            onClick={() => setCreateModalVisible(true)}
            className="bg-primary border-primary hover:bg-primary/90"
          >
            Create Ticket
          </MyButton>
        </div>
      </div>

      {/* Stats */}
      <Row gutter={16} className="mb-6">
        <Col xs={24} sm={12} lg={6}>
          <Card className="bg-white border-0 text-center">
            <div className="text-3xl font-bold text-primary">{stats.total}</div>
            <div className="text-sm text-gray-600">Total Tickets</div>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card className="bg-white border-0 text-center">
            <div className="text-3xl font-bold text-blue-500">{stats.open}</div>
            <div className="text-sm text-gray-600">Open</div>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card className="bg-white border-0 text-center">
            <div className="text-3xl font-bold text-orange-500">
              {stats.inProgress}
            </div>
            <div className="text-sm text-gray-600">In Progress</div>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card className="bg-white border-0 text-center">
            <div className="text-3xl font-bold text-green-500">{stats.resolved}</div>
            <div className="text-sm text-gray-600">Resolved</div>
          </Card>
        </Col>
      </Row>

      {/* Tickets Table */}
      <Card
        title={
          <Space>
            <MessageOutlined className="text-primary" />
            <span>{isAdmin ? 'All Tickets' : 'My Tickets'}</span>
          </Space>
        }
        className="rounded-xl"
      >
        <Table
          columns={columns}
          dataSource={filteredTickets}
          rowKey="id"
          pagination={{ pageSize: 10, showSizeChanger: true }}
          locale={{
            emptyText: (
              <Empty
                description="No tickets found"
                className="my-10"
              />
            ),
          }}
        />
      </Card>

      {/* Create Ticket Modal */}
      <Modal
        title={
          <Space>
            <PlusOutlined className="text-primary" />
            <span>Create New Ticket</span>
          </Space>
        }
        open={createModalVisible}
        onCancel={() => {
          setCreateModalVisible(false);
          form.resetFields();
        }}
        footer={null}
        width={600}
      >
        <Form form={form} layout="vertical" onFinish={handleCreateTicket}>
          <Form.Item
            name="subject"
            label="Subject"
            rules={[{ required: true, message: 'Please enter subject' }]}
          >
            <Input placeholder="Brief description of your issue" size="large" />
          </Form.Item>

          <Form.Item
            name="category"
            label="Category"
            rules={[{ required: true, message: 'Please select category' }]}
          >
            <Select placeholder="Select category" size="large">
              <Option value="Technical">Technical Issue</Option>
              <Option value="Access">Access Problem</Option>
              <Option value="Feature">Feature Request</Option>
              <Option value="Billing">Billing</Option>
              <Option value="Other">Other</Option>
            </Select>
          </Form.Item>

          <Form.Item
            name="priority"
            label="Priority"
            rules={[{ required: true, message: 'Please select priority' }]}
            initialValue="Medium"
          >
            <Select size="large">
              <Option value="Low">🟢 Low</Option>
              <Option value="Medium">🟠 Medium</Option>
              <Option value="High">🔴 High</Option>
            </Select>
          </Form.Item>

          <Form.Item
            name="description"
            label="Description"
            rules={[{ required: true, message: 'Please enter description' }]}
          >
            <TextArea
              rows={5}
              placeholder="Detailed description of your issue..."
              maxLength={500}
              showCount
            />
          </Form.Item>

          <Form.Item className="mb-0">
            <Space className="w-full justify-end">
              <Button onClick={() => {
                setCreateModalVisible(false);
                form.resetFields();
              }}>
                Cancel
              </Button>
              <Button
                type="primary"
                htmlType="submit"
                className="bg-primary border-primary hover:bg-primary/90"
              >
                Create Ticket
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      {/* Ticket Detail Modal */}
      <Modal
        title={
          <Space>
            <MessageOutlined className="text-primary" />
            <span>
              {selectedTicket?.ticketNumber} - {selectedTicket?.subject}
            </span>
          </Space>
        }
        open={detailModalVisible}
        onCancel={() => {
          setDetailModalVisible(false);
          setSelectedTicket(null);
          setReplyText('');
        }}
        footer={null}
        width={700}
      >
        {selectedTicket && (
          <div>
            {/* Ticket Info */}
            <Row gutter={16} className="mb-6">
              <Col span={12}>
                <div className="mb-3">
                  <span className="text-gray-400 text-xs">Status</span>
                  <div>
                    {isAdmin ? (
                      <Select
                        value={selectedTicket.status}
                        onChange={(value) => handleStatusChange(selectedTicket.id, value)}
                        className="w-full mt-1"
                      >
                        <Option value="Open">Open</Option>
                        <Option value="In Progress">In Progress</Option>
                        <Option value="Resolved">Resolved</Option>
                        <Option value="Closed">Closed</Option>
                      </Select>
                    ) : (
                      <Tag
                        color={getStatusColor(selectedTicket.status)}
                        className="mt-1 font-semibold"
                      >
                        {selectedTicket.status}
                      </Tag>
                    )}
                  </div>
                </div>
              </Col>
              <Col span={12}>
                <div className="mb-3">
                  <span className="text-gray-400 text-xs">Priority</span>
                  <div>
                    <Tag
                      color={getPriorityColor(selectedTicket.priority)}
                      className="mt-1 font-semibold"
                    >
                      {selectedTicket.priority}
                    </Tag>
                  </div>
                </div>
              </Col>
              <Col span={12}>
                <div>
                  <span className="text-gray-400 text-xs">Category</span>
                  <div className="font-semibold mt-1">{selectedTicket.category}</div>
                </div>
              </Col>
              <Col span={12}>
                <div>
                  <span className="text-gray-400 text-xs">Created By</span>
                  <div className="font-semibold mt-1">{selectedTicket.createdByName}</div>
                </div>
              </Col>
            </Row>

            {/* Original Message */}
            <div className="bg-gray-100 p-4 rounded-lg mb-6 border border-gray-200">
              <div className="text-xs text-gray-400 mb-2">Original Message</div>
              <div className="whitespace-pre-wrap mb-2">
                {selectedTicket.description}
              </div>
              <div className="text-xs text-gray-400">{selectedTicket.createdAt}</div>
            </div>

            <Divider />

            {/* Replies Timeline */}
            <h4 className="text-primary mb-4">
              <MessageOutlined className="mr-2" />
              Conversation ({selectedTicket.replies.length})
            </h4>
            {selectedTicket.replies.length > 0 ? (
              <Timeline className="mb-6">
                {selectedTicket.replies.map((reply) => (
                  <Timeline.Item
                    key={reply.id}
                    dot={
                      <Avatar
                        size="small"
                        icon={<UserOutlined />}
                        className={reply.isAdmin ? 'bg-primary' : 'bg-blue-500'}
                      />
                    }
                  >
                    <div
                      className={`p-3 rounded-lg border ${
                        reply.isAdmin 
                          ? 'bg-primary/10 border-secondary' 
                          : 'bg-blue-50 border-blue-200'
                      }`}
                    >
                      <div className="font-semibold mb-1">
                        {reply.repliedByName}
                        {reply.isAdmin && (
                          <Tag color="green" className="ml-2">
                            Admin
                          </Tag>
                        )}
                      </div>
                      <div className="whitespace-pre-wrap mb-2">
                        {reply.message}
                      </div>
                      <div className="text-xs text-gray-400">{reply.repliedAt}</div>
                    </div>
                  </Timeline.Item>
                ))}
              </Timeline>
            ) : (
              <Empty description="No replies yet" className="mb-6" />
            )}

            {/* Reply Box */}
            <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
              <h4 className="mb-3">Add Reply</h4>
              <TextArea
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                rows={3}
                placeholder="Type your reply..."
                className="mb-3"
              />
              <div className="flex justify-end">
                <Button
                  type="primary"
                  icon={<SendOutlined />}
                  onClick={handleReply}
                  className="bg-primary border-primary hover:bg-primary/90"
                >
                  Send Reply
                </Button>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default SupportAndHelp;




// import React, { useState } from 'react';
// import {
//   Card,
//   Button,
//   Table,
//   Tag,
//   Space,
//   Modal,
//   Form,
//   Input,
//   Select,
//   message,
//   Badge,
//   Divider,
//   Avatar,
//   Timeline,
//   Row,
//   Col,
//   Empty,
// } from 'antd';
// import {
//   PlusOutlined,
//   MessageOutlined,
//   DeleteOutlined,
//   SendOutlined,
//   UserOutlined,
// } from '@ant-design/icons';
// import { useSelector } from 'react-redux';
// import { getUser } from '../slices/userSlice';
// import { ADMIN_ROLE } from '../utils/roles';

// const { TextArea } = Input;
// const { Option } = Select;

// const SupportAndHelp = () => {
//   const user = useSelector(getUser);
//   const isAdmin = user?.role === ADMIN_ROLE;

//   // State for tickets
//   const [tickets, setTickets] = useState([
//     {
//       id: 1,
//       ticketNumber: 'TKT-001',
//       subject: 'LC Processing Error',
//       description: 'Getting error when uploading LC documents. The system shows timeout error.',
//       status: 'Open',
//       priority: 'High',
//       category: 'Technical',
//       createdBy: 'user@example.com',
//       createdByName: 'John Doe',
//       createdAt: '2024-02-01 10:30 AM',
//       replies: [],
//     },
//     {
//       id: 2,
//       ticketNumber: 'TKT-002',
//       subject: 'Cannot access dashboard',
//       description: 'Dashboard page showing blank screen after login.',
//       status: 'In Progress',
//       priority: 'Medium',
//       category: 'Access',
//       createdBy: 'jane@example.com',
//       createdByName: 'Jane Smith',
//       createdAt: '2024-02-02 09:15 AM',
//       replies: [
//         {
//           id: 1,
//           message: 'We are investigating this issue. Please clear your browser cache and try again.',
//           repliedBy: 'admin@example.com',
//           repliedByName: 'Support Admin',
//           repliedAt: '2024-02-02 10:00 AM',
//           isAdmin: true,
//         },
//       ],
//     },
//   ]);

//   const [createModalVisible, setCreateModalVisible] = useState(false);
//   const [detailModalVisible, setDetailModalVisible] = useState(false);
//   const [selectedTicket, setSelectedTicket] = useState(null);
//   const [replyText, setReplyText] = useState('');
//   const [form] = Form.useForm();

//   // Filter tickets based on user role
//   const getFilteredTickets = () => {
//     if (isAdmin) {
//       return tickets; // Admin sees all tickets
//     }
//     return tickets.filter((t) => t.createdBy === user?.email); // User sees only their tickets
//   };

//   // Create new ticket
//   const handleCreateTicket = (values) => {
//     const newTicket = {
//       id: Date.now(),
//       ticketNumber: `TKT-${String(tickets.length + 1).padStart(3, '0')}`,
//       subject: values.subject,
//       description: values.description,
//       status: 'Open',
//       priority: values.priority,
//       category: values.category,
//       createdBy: user?.email,
//       createdByName: user?.name,
//       createdAt: new Date().toLocaleString('en-US', {
//         year: 'numeric',
//         month: '2-digit',
//         day: '2-digit',
//         hour: '2-digit',
//         minute: '2-digit',
//         hour12: true,
//       }),
//       replies: [],
//     };

//     setTickets([newTicket, ...tickets]);
//     setCreateModalVisible(false);
//     form.resetFields();
//     message.success('Ticket created successfully!');
//   };

//   // Update ticket status (admin only)
//   const handleStatusChange = (ticketId, newStatus) => {
//     const updatedTickets = tickets.map((ticket) => {
//       if (ticket.id === ticketId) {
//         return {
//           ...ticket,
//           status: newStatus,
//           replies: [
//             ...ticket.replies,
//             {
//               id: ticket.replies.length + 1,
//               message: `Status changed to ${newStatus}`,
//               repliedBy: user?.email,
//               repliedByName: user?.name,
//               repliedAt: new Date().toLocaleString('en-US', {
//                 year: 'numeric',
//                 month: '2-digit',
//                 day: '2-digit',
//                 hour: '2-digit',
//                 minute: '2-digit',
//                 hour12: true,
//               }),
//               isAdmin: true,
//             },
//           ],
//         };
//       }
//       return ticket;
//     });

//     setTickets(updatedTickets);

//     // Update selected ticket if viewing
//     if (selectedTicket?.id === ticketId) {
//       setSelectedTicket(updatedTickets.find((t) => t.id === ticketId));
//     }

//     message.success(`Ticket status updated to ${newStatus}`);
//   };

//   // Add reply to ticket
//   const handleReply = () => {
//     if (!replyText.trim()) {
//       message.warning('Please enter a reply');
//       return;
//     }

//     const newReply = {
//       id: selectedTicket.replies.length + 1,
//       message: replyText,
//       repliedBy: user?.email,
//       repliedByName: user?.name,
//       repliedAt: new Date().toLocaleString('en-US', {
//         year: 'numeric',
//         month: '2-digit',
//         day: '2-digit',
//         hour: '2-digit',
//         minute: '2-digit',
//         hour12: true,
//       }),
//       isAdmin: isAdmin,
//     };

//     const updatedTickets = tickets.map((ticket) => {
//       if (ticket.id === selectedTicket.id) {
//         return { ...ticket, replies: [...ticket.replies, newReply] };
//       }
//       return ticket;
//     });

//     setTickets(updatedTickets);
//     setSelectedTicket(updatedTickets.find((t) => t.id === selectedTicket.id));
//     setReplyText('');
//     message.success('Reply added successfully');
//   };

//   // Delete ticket (admin only)
//   const handleDelete = (ticketId) => {
//     Modal.confirm({
//       title: 'Delete Ticket',
//       content: 'Are you sure you want to delete this ticket? This action cannot be undone.',
//       okText: 'Delete',
//       okType: 'danger',
//       onOk: () => {
//         setTickets(tickets.filter((t) => t.id !== ticketId));
//         if (selectedTicket?.id === ticketId) {
//           setDetailModalVisible(false);
//           setSelectedTicket(null);
//         }
//         message.success('Ticket deleted successfully');
//       },
//     });
//   };

//   const getStatusColor = (status) => {
//     const colors = {
//       Open: '#1890ff',
//       'In Progress': '#fa8c16',
//       Resolved: '#52c41a',
//       Closed: '#999',
//     };
//     return colors[status] || '#999';
//   };

//   const getPriorityColor = (priority) => {
//     const colors = {
//       Low: '#52c41a',
//       Medium: '#fa8c16',
//       High: '#f5222d',
//     };
//     return colors[priority] || '#999';
//   };

//   const getStats = () => {
//     const relevantTickets = getFilteredTickets();
//     return {
//       total: relevantTickets.length,
//       open: relevantTickets.filter((t) => t.status === 'Open').length,
//       inProgress: relevantTickets.filter((t) => t.status === 'In Progress').length,
//       resolved: relevantTickets.filter((t) => t.status === 'Resolved').length,
//     };
//   };

//   const stats = getStats();
//   const filteredTickets = getFilteredTickets();

//   const columns = [
//     {
//       title: 'Ticket #',
//       dataIndex: 'ticketNumber',
//       key: 'ticketNumber',
//       width: 120,
//       render: (text) => <strong style={{ color: '#009591' }}>{text}</strong>,
//     },
//     {
//       title: 'Subject',
//       dataIndex: 'subject',
//       key: 'subject',
//       ellipsis: true,
//     },
//     ...(isAdmin
//       ? [
//           {
//             title: 'Created By',
//             dataIndex: 'createdByName',
//             key: 'createdByName',
//             width: 150,
//           },
//         ]
//       : []),
//     {
//       title: 'Category',
//       dataIndex: 'category',
//       key: 'category',
//       width: 120,
//     },
//     {
//       title: 'Priority',
//       dataIndex: 'priority',
//       key: 'priority',
//       width: 100,
//       render: (priority) => <Tag color={getPriorityColor(priority)}>{priority}</Tag>,
//     },
//     {
//       title: 'Status',
//       dataIndex: 'status',
//       key: 'status',
//       width: 120,
//       render: (status) => (
//         <Tag color={getStatusColor(status)} style={{ fontWeight: 600 }}>
//           {status}
//         </Tag>
//       ),
//     },
//     {
//       title: 'Replies',
//       dataIndex: 'replies',
//       key: 'replies',
//       width: 80,
//       align: 'center',
//       render: (replies) => (
//         <Badge count={replies.length} style={{ background: '#009591' }} showZero />
//       ),
//     },
//     {
//       title: 'Actions',
//       key: 'actions',
//       width: isAdmin ? 150 : 100,
//       render: (_, record) => (
//         <Space>
//           <Button
//             type="link"
//             icon={<MessageOutlined />}
//             onClick={() => {
//               setSelectedTicket(record);
//               setDetailModalVisible(true);
//             }}
//             style={{ color: '#009591' }}
//           >
//             View
//           </Button>
//           {isAdmin && (
//             <Button
//               type="link"
//               danger
//               icon={<DeleteOutlined />}
//               onClick={() => handleDelete(record.id)}
//             />
//           )}
//         </Space>
//       ),
//     },
//   ];

//   return (
//     <div style={{ padding: 24, background: '#f5f5f5', minHeight: '100vh' }}>
//       {/* Header */}
//       <div style={{ marginBottom: 32 }}>
//         <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
//           <div>
//             <h1 style={{ fontSize: 32, fontWeight: 700, color: '#009591', margin: 0 }}>
//               🎫 Support & Help
//             </h1>
//             <p style={{ fontSize: 16, color: '#666', marginTop: 8 }}>
//               {isAdmin ? 'Manage all support tickets' : 'Create and track your support tickets'}
//             </p>
//           </div>
//           <Button
//             type="primary"
//             size="large"
//             icon={<PlusOutlined />}
//             onClick={() => setCreateModalVisible(true)}
//             style={{ background: '#009591', borderColor: '#009591' }}
//           >
//             Create Ticket
//           </Button>
//         </div>
//       </div>

//       {/* Stats */}
//       <Row gutter={16} style={{ marginBottom: 24 }}>
//         <Col xs={24} sm={12} lg={6}>
//           <Card style={{ background: '#FFF', border: 'none', textAlign: 'center' }}>
//             <div style={{ fontSize: 32, fontWeight: 700, color: '#009591' }}>{stats.total}</div>
//             <div style={{ fontSize: 14, color: '#666' }}>Total Tickets</div>
//           </Card>
//         </Col>
//         <Col xs={24} sm={12} lg={6}>
//           <Card style={{ background: '#FFF', border: 'none', textAlign: 'center' }}>
//             <div style={{ fontSize: 32, fontWeight: 700, color: '#1890ff' }}>{stats.open}</div>
//             <div style={{ fontSize: 14, color: '#666' }}>Open</div>
//           </Card>
//         </Col>
//         <Col xs={24} sm={12} lg={6}>
//           <Card style={{ background: '#FFF', border: 'none', textAlign: 'center' }}>
//             <div style={{ fontSize: 32, fontWeight: 700, color: '#fa8c16' }}>
//               {stats.inProgress}
//             </div>
//             <div style={{ fontSize: 14, color: '#666' }}>In Progress</div>
//           </Card>
//         </Col>
//         <Col xs={24} sm={12} lg={6}>
//           <Card style={{ background: '#FFF', border: 'none', textAlign: 'center' }}>
//             <div style={{ fontSize: 32, fontWeight: 700, color: '#52c41a' }}>{stats.resolved}</div>
//             <div style={{ fontSize: 14, color: '#666' }}>Resolved</div>
//           </Card>
//         </Col>
//       </Row>

//       {/* Tickets Table */}
//       <Card
//         title={
//           <Space>
//             <MessageOutlined style={{ color: '#009591' }} />
//             <span>{isAdmin ? 'All Tickets' : 'My Tickets'}</span>
//           </Space>
//         }
//         style={{ borderRadius: 12 }}
//       >
//         <Table
//           columns={columns}
//           dataSource={filteredTickets}
//           rowKey="id"
//           pagination={{ pageSize: 10, showSizeChanger: true }}
//           locale={{
//             emptyText: (
//               <Empty
//                 description="No tickets found"
//                 style={{ margin: '40px 0' }}
//               />
//             ),
//           }}
//         />
//       </Card>

//       {/* Create Ticket Modal */}
//       <Modal
//         title={
//           <Space>
//             <PlusOutlined style={{ color: '#009591' }} />
//             <span>Create New Ticket</span>
//           </Space>
//         }
//         open={createModalVisible}
//         onCancel={() => {
//           setCreateModalVisible(false);
//           form.resetFields();
//         }}
//         footer={null}
//         width={600}
//       >
//         <Form form={form} layout="vertical" onFinish={handleCreateTicket}>
//           <Form.Item
//             name="subject"
//             label="Subject"
//             rules={[{ required: true, message: 'Please enter subject' }]}
//           >
//             <Input placeholder="Brief description of your issue" size="large" />
//           </Form.Item>

//           <Form.Item
//             name="category"
//             label="Category"
//             rules={[{ required: true, message: 'Please select category' }]}
//           >
//             <Select placeholder="Select category" size="large">
//               <Option value="Technical">Technical Issue</Option>
//               <Option value="Access">Access Problem</Option>
//               <Option value="Feature">Feature Request</Option>
//               <Option value="Billing">Billing</Option>
//               <Option value="Other">Other</Option>
//             </Select>
//           </Form.Item>

//           <Form.Item
//             name="priority"
//             label="Priority"
//             rules={[{ required: true, message: 'Please select priority' }]}
//             initialValue="Medium"
//           >
//             <Select size="large">
//               <Option value="Low">🟢 Low</Option>
//               <Option value="Medium">🟠 Medium</Option>
//               <Option value="High">🔴 High</Option>
//             </Select>
//           </Form.Item>

//           <Form.Item
//             name="description"
//             label="Description"
//             rules={[{ required: true, message: 'Please enter description' }]}
//           >
//             <TextArea
//               rows={5}
//               placeholder="Detailed description of your issue..."
//               maxLength={500}
//               showCount
//             />
//           </Form.Item>

//           <Form.Item style={{ marginBottom: 0 }}>
//             <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
//               <Button onClick={() => {
//                 setCreateModalVisible(false);
//                 form.resetFields();
//               }}>
//                 Cancel
//               </Button>
//               <Button
//                 type="primary"
//                 htmlType="submit"
//                 style={{ background: '#009591', borderColor: '#009591' }}
//               >
//                 Create Ticket
//               </Button>
//             </Space>
//           </Form.Item>
//         </Form>
//       </Modal>

//       {/* Ticket Detail Modal */}
//       <Modal
//         title={
//           <Space>
//             <MessageOutlined style={{ color: '#009591' }} />
//             <span>
//               {selectedTicket?.ticketNumber} - {selectedTicket?.subject}
//             </span>
//           </Space>
//         }
//         open={detailModalVisible}
//         onCancel={() => {
//           setDetailModalVisible(false);
//           setSelectedTicket(null);
//           setReplyText('');
//         }}
//         footer={null}
//         width={700}
//       >
//         {selectedTicket && (
//           <div>
//             {/* Ticket Info */}
//             <Row gutter={16} style={{ marginBottom: 24 }}>
//               <Col span={12}>
//                 <div style={{ marginBottom: 12 }}>
//                   <span style={{ color: '#999', fontSize: 12 }}>Status</span>
//                   <div>
//                     {isAdmin ? (
//                       <Select
//                         value={selectedTicket.status}
//                         onChange={(value) => handleStatusChange(selectedTicket.id, value)}
//                         style={{ width: '100%', marginTop: 4 }}
//                       >
//                         <Option value="Open">Open</Option>
//                         <Option value="In Progress">In Progress</Option>
//                         <Option value="Resolved">Resolved</Option>
//                         <Option value="Closed">Closed</Option>
//                       </Select>
//                     ) : (
//                       <Tag
//                         color={getStatusColor(selectedTicket.status)}
//                         style={{ marginTop: 4, fontWeight: 600 }}
//                       >
//                         {selectedTicket.status}
//                       </Tag>
//                     )}
//                   </div>
//                 </div>
//               </Col>
//               <Col span={12}>
//                 <div style={{ marginBottom: 12 }}>
//                   <span style={{ color: '#999', fontSize: 12 }}>Priority</span>
//                   <div>
//                     <Tag
//                       color={getPriorityColor(selectedTicket.priority)}
//                       style={{ marginTop: 4, fontWeight: 600 }}
//                     >
//                       {selectedTicket.priority}
//                     </Tag>
//                   </div>
//                 </div>
//               </Col>
//               <Col span={12}>
//                 <div>
//                   <span style={{ color: '#999', fontSize: 12 }}>Category</span>
//                   <div style={{ fontWeight: 600, marginTop: 4 }}>{selectedTicket.category}</div>
//                 </div>
//               </Col>
//               <Col span={12}>
//                 <div>
//                   <span style={{ color: '#999', fontSize: 12 }}>Created By</span>
//                   <div style={{ fontWeight: 600, marginTop: 4 }}>{selectedTicket.createdByName}</div>
//                 </div>
//               </Col>
//             </Row>

//             {/* Original Message */}
//             <div
//               style={{
//                 background: '#f8f9fa',
//                 padding: 16,
//                 borderRadius: 8,
//                 marginBottom: 24,
//                 border: '1px solid #e8e8e8',
//               }}
//             >
//               <div style={{ fontSize: 12, color: '#999', marginBottom: 8 }}>Original Message</div>
//               <div style={{ whiteSpace: 'pre-wrap', marginBottom: 8 }}>
//                 {selectedTicket.description}
//               </div>
//               <div style={{ fontSize: 12, color: '#999' }}>{selectedTicket.createdAt}</div>
//             </div>

//             <Divider />

//             {/* Replies Timeline */}
//             <h4 style={{ color: '#009591', marginBottom: 16 }}>
//               <MessageOutlined style={{ marginRight: 8 }} />
//               Conversation ({selectedTicket.replies.length})
//             </h4>
//             {selectedTicket.replies.length > 0 ? (
//               <Timeline style={{ marginBottom: 24 }}>
//                 {selectedTicket.replies.map((reply) => (
//                   <Timeline.Item
//                     key={reply.id}
//                     dot={
//                       <Avatar
//                         size="small"
//                         icon={<UserOutlined />}
//                         style={{
//                           background: reply.isAdmin ? '#009591' : '#1890ff',
//                         }}
//                       />
//                     }
//                   >
//                     <div
//                       style={{
//                         background: reply.isAdmin ? '#E6F7F6' : '#f0f5ff',
//                         padding: 12,
//                         borderRadius: 8,
//                         border: `1px solid ${reply.isAdmin ? '#A6DAD8' : '#d6e4ff'}`,
//                       }}
//                     >
//                       <div style={{ fontWeight: 600, marginBottom: 4 }}>
//                         {reply.repliedByName}
//                         {reply.isAdmin && (
//                           <Tag color="green" style={{ marginLeft: 8 }}>
//                             Admin
//                           </Tag>
//                         )}
//                       </div>
//                       <div style={{ whiteSpace: 'pre-wrap', marginBottom: 8 }}>
//                         {reply.message}
//                       </div>
//                       <div style={{ fontSize: 12, color: '#999' }}>{reply.repliedAt}</div>
//                     </div>
//                   </Timeline.Item>
//                 ))}
//               </Timeline>
//             ) : (
//               <Empty description="No replies yet" style={{ marginBottom: 24 }} />
//             )}

//             {/* Reply Box */}
//             <div
//               style={{
//                 background: '#fafafa',
//                 padding: 16,
//                 borderRadius: 8,
//                 border: '1px solid #e8e8e8',
//               }}
//             >
//               <h4 style={{ marginBottom: 12 }}>Add Reply</h4>
//               <TextArea
//                 value={replyText}
//                 onChange={(e) => setReplyText(e.target.value)}
//                 rows={3}
//                 placeholder="Type your reply..."
//                 style={{ marginBottom: 12 }}
//               />
//               <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
//                 <Button
//                   type="primary"
//                   icon={<SendOutlined />}
//                   onClick={handleReply}
//                   style={{ background: '#009591', borderColor: '#009591' }}
//                 >
//                   Send Reply
//                 </Button>
//               </div>
//             </div>
//           </div>
//         )}
//       </Modal>
//     </div>
//   );
// };

// export default SupportAndHelp;