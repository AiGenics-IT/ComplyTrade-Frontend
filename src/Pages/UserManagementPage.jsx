import React, { useState, useMemo } from 'react';
import {
    Table, Tag, Button, Avatar, Modal, Form, Select, ConfigProvider, message, Card, Tooltip, DatePicker,
} from 'antd';
import {
    PlusOutlined,
    UserOutlined,
    EditOutlined,
    DeleteOutlined,
    MailOutlined,
    PhoneOutlined,
    LockOutlined,
    SearchOutlined,
    FilterOutlined,
    ExclamationCircleFilled,
    TeamOutlined,
    CloseOutlined,
} from '@ant-design/icons';
import MyButton from '../Components/Button/MyButton';
import MyInput, { MyPassword } from '../Components/Input/MyInput';
import { ADMIN_ROLE, MANAGER_ROLE, USER_ROLE } from '../utils/roles';

const DUMMY_USERS = [
    { id: 1, name: 'John Doe', email: 'john@example.com', phone: '+1 234 567 890', role: 'admin', created_at: '2025-01-15T10:30:00Z' },
    { id: 2, name: 'Sarah Manager', email: 'sarah@example.com', phone: '+1 555 100 200', role: 'manager', created_at: '2025-01-20T08:00:00Z' },
    { id: 3, name: 'Jane Smith', email: 'jane@example.com', phone: '', role: 'user', manager_id: 2, created_at: '2025-02-01T14:20:00Z' },
    { id: 4, name: 'Bob Wilson', email: 'bob@example.com', phone: '+9 876 543 210', role: 'user', manager_id: 2, created_at: '2025-02-10T09:15:00Z' },
    { id: 5, name: 'Alice Brown', email: 'alice@example.com', phone: '+1 122 334 455', role: 'manager', created_at: '2025-03-05T16:45:00Z' },
    { id: 6, name: 'Charlie Davis', email: 'charlie@example.com', phone: '+4 455 667 788', role: 'user', created_at: '2025-03-12T11:00:00Z' },
];

const ROLE_OPTIONS = [
    { label: 'Admin', value: ADMIN_ROLE },
    { label: 'Manager', value: MANAGER_ROLE },
    { label: 'User', value: USER_ROLE },
];

const selectTheme = {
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
};

const modalTheme = {
    components: {
        Modal: {
            colorPrimary: 'rgb(var(--primary-color))',
        },
    },
};

const datePickerTheme = {
    components: {
        DatePicker: {
            activeBorderColor: 'rgb(var(--primary-color))',
            hoverBorderColor: 'rgb(var(--tertiary-color))',
            activeShadow: '0 0 0 2px rgba(var(--primary-color), 0.15)',
            colorPrimary: 'rgb(var(--primary-color))',
        },
    },
};

const UserManagementPage = () => {
    const [users, setUsers] = useState(DUMMY_USERS);
    const [searchText, setSearchText] = useState('');
    const [roleFilter, setRoleFilter] = useState(null);
    const [dateRange, setDateRange] = useState(null);
    const [managerFilter, setManagerFilter] = useState(null);
    const [modalOpen, setModalOpen] = useState(false);
    const [editingUser, setEditingUser] = useState(null);
    const [form] = Form.useForm();

    const filteredUsers = useMemo(() => {
        return users.filter((u) => {
            // Manager team filter — show only users assigned to this manager
            if (managerFilter) {
                if (u.role !== USER_ROLE || u.manager_id !== managerFilter) return false;
            }
            // Name & email search
            if (searchText.trim()) {
                const term = searchText.toLowerCase();
                if (!u.name.toLowerCase().includes(term) && !u.email.toLowerCase().includes(term)) return false;
            }
            // Role filter
            if (roleFilter && u.role !== roleFilter) return false;
            // Date range filter
            if (dateRange?.[0] && dateRange?.[1]) {
                const userTime = new Date(u.created_at).getTime();
                if (userTime < dateRange[0].startOf('day').valueOf() || userTime > dateRange[1].endOf('day').valueOf()) return false;
            }
            return true;
        });
    }, [users, searchText, roleFilter, dateRange, managerFilter]);

    const hasActiveFilters = searchText || roleFilter || dateRange || managerFilter;
    const activeManager = managerFilter ? users.find((u) => u.id === managerFilter) : null;

    const clearFilters = () => {
        setSearchText('');
        setRoleFilter(null);
        setDateRange(null);
        setManagerFilter(null);
    };

    const openCreateModal = () => {
        setEditingUser(null);
        form.resetFields();
        setModalOpen(true);
    };

    const openEditModal = (user) => {
        setEditingUser(user);
        form.setFieldsValue({
            name: user.name,
            email: user.email,
            phone: user.phone || '',
            role: user.role,
            manager_id: user.manager_id || null,
        });
        setModalOpen(true);
    };

    // Derive managers list for the "Assign to Manager" dropdown
    const managerOptions = useMemo(() => {
        return users
            .filter((u) => u.role === MANAGER_ROLE)
            .map((m) => ({ label: m.name, value: m.id }));
    }, [users]);

    const handleSubmit = async () => {
        try {
            const values = await form.validateFields();
            // Strip manager_id if role is not user
            if (values.role !== USER_ROLE) {
                values.manager_id = null;
            }
            if (editingUser) {
                setUsers((prev) =>
                    prev.map((u) =>
                        u.id === editingUser.id ? { ...u, ...values } : u
                    )
                );
                message.success('User updated successfully');
            } else {
                const newUser = {
                    id: Date.now(),
                    ...values,
                    phone: values.phone || '',
                    manager_id: values.manager_id || null,
                    created_at: new Date().toISOString(),
                };
                setUsers((prev) => [...prev, newUser]);
                message.success('User created successfully');
            }
            setModalOpen(false);
            form.resetFields();
            setEditingUser(null);
        } catch {
            // validation failed
        }
    };

    const handleDelete = (user) => {
        Modal.confirm({
            title: 'Delete User',
            icon: <ExclamationCircleFilled className="!text-red-500" />,
            content: (
                <span>
                    Are you sure you want to delete <strong>{user.name}</strong>?
                </span>
            ),
            okText: 'Delete',
            okButtonProps: { danger: true },
            cancelText: 'Cancel',
            onOk: () => {
                setUsers((prev) => prev.filter((u) => u.id !== user.id));
                message.success('User deleted');
            },
        });
    };

    const columns = [
        {
            title: <span className="pl-3">User</span>,
            key: 'user',
            render: (_, record) => (
                <div className="flex items-center gap-3 pl-3">
                    <Avatar
                        size={36}
                        className="bg-primary/20 text-primary flex-shrink-0"
                        icon={<UserOutlined />}
                    >
                        {record.name?.charAt(0).toUpperCase()}
                    </Avatar>
                    <div>
                        <div className="font-semibold text-gray-800">{record.name}</div>
                        <div className="text-xs text-gray-400">{record.email}</div>
                    </div>
                </div>
            ),
        },
        {
            title: 'Phone',
            dataIndex: 'phone',
            key: 'phone',
            render: (phone) => phone || <span className="text-gray-300">—</span>,
        },
        {
            title: 'Role',
            dataIndex: 'role',
            key: 'role',
            render: (role) => {
                const cfg = role === ADMIN_ROLE
                    ? { label: 'Admin', cls: 'bg-primary/10 text-primary' }
                    : role === MANAGER_ROLE
                    ? { label: 'Manager', cls: 'bg-tertiary/10 text-tertiary' }
                    : { label: 'User', cls: 'bg-secondary/10 text-secondary' };
                return <Tag className={`${cfg.cls} border-0 font-semibold`}>{cfg.label}</Tag>;
            },
        },
        {
            title: 'Assigned Manager',
            key: 'manager',
            render: (_, record) => {
                if (record.role === MANAGER_ROLE) {
                    const teamCount = users.filter((u) => u.manager_id === record.id).length;
                    return (
                        <button
                            onClick={() => setManagerFilter(record.id)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-tertiary/10 text-tertiary text-xs font-semibold border-0 cursor-pointer hover:bg-tertiary/20 transition-colors"
                        >
                            <TeamOutlined className="text-[10px]" />
                            {teamCount} user{teamCount !== 1 ? 's' : ''}
                        </button>
                    );
                }
                if (record.role !== USER_ROLE) return <span className="text-gray-300">—</span>;
                const mgr = users.find((u) => u.id === record.manager_id);
                return mgr ? (
                    <div className="flex items-center gap-2">
                        <Avatar size={22} className="bg-tertiary/20 text-tertiary flex-shrink-0" style={{ fontSize: 10 }}>
                            {mgr.name?.charAt(0).toUpperCase()}
                        </Avatar>
                        <span className="text-sm text-gray-700">{mgr.name}</span>
                    </div>
                ) : (
                    <span className="text-xs text-gray-300 italic">Not assigned</span>
                );
            },
        },
        {
            title: 'Created',
            dataIndex: 'created_at',
            key: 'created_at',
            render: (date) => {
                if (!date) return '—';
                const d = new Date(date);
                return (
                    <span className="text-xs text-gray-500">
                        {d.toLocaleDateString()} {d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                );
            },
        },
        {
            title: 'Actions',
            key: 'actions',
            fixed: 'right',
            width: 120,
            render: (_, record) => (
                <div className="flex items-center gap-1">
                    <div className="w-8 flex justify-center">
                        {record.role === MANAGER_ROLE ? (
                            <Tooltip title="View team">
                                <Button
                                    type="link"
                                    size="small"
                                    icon={<TeamOutlined />}
                                    className="text-tertiary"
                                    onClick={() => setManagerFilter(record.id)}
                                />
                            </Tooltip>
                        ) : null}
                    </div>
                    <Tooltip title="Edit">
                        <Button
                            type="link"
                            size="small"
                            icon={<EditOutlined />}
                            className="text-primary"
                            onClick={() => openEditModal(record)}
                        />
                    </Tooltip>
                    <Tooltip title="Delete">
                        <Button
                            type="link"
                            size="small"
                            icon={<DeleteOutlined />}
                            className="!text-red-400 hover:!text-red-500"
                            onClick={() => handleDelete(record)}
                        />
                    </Tooltip>
                </div>
            ),
        },
    ];

    return (
        <div className="p-3 bg-gray-50 min-h-screen">
            {/* Header */}
            <div className="flex justify-between items-center mb-6">
                <div>
                    <h1 className="text-2xl text-primary font-bold m-0">User Management</h1>
                    <p className="text-gray-600 mt-1 mb-0">Manage system users and their roles</p>
                </div>
                <MyButton
                    size="middle"
                    type="primary"
                    icon={<PlusOutlined />}
                    className="py-1.5"
                    onClick={openCreateModal}
                >
                    Add User
                </MyButton>
            </div>

            {/* Filter Bar */}
            <div className="bg-white rounded-xl p-4 mb-6 border border-gray-100 shadow-sm">
                <div className="flex flex-wrap gap-3 items-center">
                    {/* Name & Email Search */}
                    <div className="min-w-[200px] max-w-[300px] flex-1">
                        <MyInput
                            placeholder="Search name or email..."
                            prefix={<SearchOutlined className="text-gray-400" />}
                            allowClear
                            value={searchText}
                            onChange={(e) => setSearchText(e.target.value)}
                        />
                    </div>

                    <div className="w-px h-8 bg-gray-200 hidden sm:block" />

                    {/* Role Filter */}
                    <ConfigProvider theme={selectTheme}>
                        <Select
                            allowClear
                            placeholder={<span className="flex items-center gap-1.5"><FilterOutlined /> Role</span>}
                            value={roleFilter}
                            onChange={setRoleFilter}
                            options={ROLE_OPTIONS}
                            className="min-w-[140px] rounded-lg"
                        />
                    </ConfigProvider>

                    <div className="w-px h-8 bg-gray-200 hidden sm:block" />

                    {/* Date Range */}
                    <ConfigProvider theme={datePickerTheme}>
                        <DatePicker.RangePicker
                            value={dateRange}
                            onChange={setDateRange}
                            className="rounded-lg"
                            placeholder={['From', 'To']}
                        />
                    </ConfigProvider>

                    {/* Results count + Clear */}
                    <div className="flex items-center gap-3 ml-auto">
                        {hasActiveFilters && (
                            <button
                                onClick={clearFilters}
                                className="text-xs text-red-400 font-medium hover:text-red-500 transition-colors bg-transparent border-0 cursor-pointer"
                            >
                                Clear All
                            </button>
                        )}
                        <span className="text-xs text-gray-400">
                            {filteredUsers.length} of {users.length} users
                        </span>
                    </div>
                </div>
            </div>

            {/* Manager Team Banner */}
            {activeManager && (
                <div className="flex items-center gap-3 mb-4 px-4 py-3 bg-tertiary/5 border border-tertiary/20 rounded-xl">
                    <TeamOutlined className="text-tertiary text-lg" />
                    <div className="flex-1">
                        <span className="text-sm font-semibold text-gray-700">
                            Showing users assigned to{' '}
                            <span className="text-tertiary">{activeManager.name}</span>
                        </span>
                        <span className="text-xs text-gray-400 ml-2">
                            ({filteredUsers.length} user{filteredUsers.length !== 1 ? 's' : ''})
                        </span>
                    </div>
                    <button
                        onClick={() => setManagerFilter(null)}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-gray-500 bg-white border border-gray-200 hover:border-gray-300 hover:text-gray-700 cursor-pointer transition-colors"
                    >
                        <CloseOutlined className="text-[10px]" /> Clear
                    </button>
                </div>
            )}

            {/* Users Table */}
            <Card bordered={false} className="rounded-xl shadow-sm" bodyStyle={{ padding: 0 }}>
                <Table
                    columns={columns}
                    dataSource={filteredUsers}
                    rowKey="id"
                    pagination={{
                        pageSize: 10,
                        showSizeChanger: true,
                        showTotal: (total) => `Total ${total} users`,
                    }}
                    scroll={{ x: 700 }}
                    size="middle"
                />
            </Card>

            {/* Create / Edit Modal */}
            <ConfigProvider theme={modalTheme}>
                <Modal
                    title={editingUser ? 'Edit User' : 'Create New User'}
                    open={modalOpen}
                    onCancel={() => {
                        setModalOpen(false);
                        setEditingUser(null);
                        form.resetFields();
                    }}
                    footer={null}
                    destroyOnClose
                    width={480}
                    className='top-6'
                >
                    <Form
                        form={form}
                        layout="vertical"
                        className="mt-4"
                        onFinish={handleSubmit}
                    >
                        <Form.Item
                            name="name"
                            label={<span className="font-medium text-gray-700">Full Name</span>}
                            rules={[{ required: true, message: 'Please enter user name' }]}
                        >
                            <MyInput
                                prefix={<UserOutlined className="text-gray-400" />}
                                placeholder="Enter full name"
                                size="large"
                            />
                        </Form.Item>

                        <Form.Item
                            name="email"
                            label={<span className="font-medium text-gray-700">Email</span>}
                            rules={[
                                { required: true, message: 'Please enter email' },
                                { type: 'email', message: 'Please enter a valid email' },
                            ]}
                        >
                            <MyInput
                                prefix={<MailOutlined className="text-gray-400" />}
                                placeholder="Enter email address"
                                size="large"
                            />
                        </Form.Item>

                        <Form.Item
                            name="phone"
                            label={
                                <span className="font-medium text-gray-700">
                                    Phone <span className="text-gray-400 font-normal">(optional)</span>
                                </span>
                            }
                        >
                            <MyInput
                                prefix={<PhoneOutlined className="text-gray-400" />}
                                placeholder="Enter phone number"
                                size="large"
                            />
                        </Form.Item>

                        {!editingUser && (
                            <Form.Item
                                name="password"
                                label={<span className="font-medium text-gray-700">Password</span>}
                                rules={[
                                    { required: true, message: 'Please enter password' },
                                    { min: 6, message: 'Password must be at least 6 characters' },
                                ]}
                            >
                                <MyPassword
                                    prefix={<LockOutlined className="text-gray-400" />}
                                    placeholder="Enter password"
                                    size="large"
                                />
                            </Form.Item>
                        )}

                        <Form.Item
                            name="role"
                            label={<span className="font-medium text-gray-700">Role</span>}
                            rules={[{ required: true, message: 'Please select a role' }]}
                        >
                            <ConfigProvider theme={selectTheme}>
                                <Select
                                    placeholder="Select role"
                                    options={ROLE_OPTIONS}
                                    size="large"
                                    className="rounded-lg"
                                    onChange={() => form.setFieldValue('manager_id', null)}
                                />
                            </ConfigProvider>
                        </Form.Item>

                        <Form.Item noStyle dependencies={['role']}>
                            {() =>
                                form.getFieldValue('role') === USER_ROLE && (
                                    <Form.Item
                                        name="manager_id"
                                        label={
                                            <span className="font-medium text-gray-700">
                                                Assign to Manager <span className="text-gray-400 font-normal">(optional)</span>
                                            </span>
                                        }
                                    >
                                        <ConfigProvider theme={selectTheme}>
                                            <Select
                                                placeholder="Select a manager..."
                                                options={managerOptions}
                                                size="large"
                                                className="rounded-lg"
                                                allowClear
                                                notFoundContent={
                                                    <div className="text-center py-3 text-gray-400 text-xs">
                                                        No managers available. Create a manager first.
                                                    </div>
                                                }
                                            />
                                        </ConfigProvider>
                                    </Form.Item>
                                )
                            }
                        </Form.Item>

                        <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-100">
                            <Button
                                onClick={() => {
                                    setModalOpen(false);
                                    setEditingUser(null);
                                    form.resetFields();
                                }}
                            >
                                Cancel
                            </Button>
                            <MyButton type="primary" htmlType="submit">
                                {editingUser ? 'Update User' : 'Create User'}
                            </MyButton>
                        </div>
                    </Form>
                </Modal>
            </ConfigProvider>
        </div>
    );
};

export default UserManagementPage;
