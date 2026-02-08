import React, { useMemo } from 'react';
import { Card, Row, Col, Table, Tag, Space, Badge } from 'antd';
import {
    UserOutlined,
    ProjectOutlined,
    CustomerServiceOutlined,
    FileTextOutlined,
    FileProtectOutlined,
    EyeOutlined,
    DeleteOutlined,
    RobotOutlined,
} from '@ant-design/icons';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    BarElement,
    ArcElement,
    Title,
    Tooltip,
    Legend,
    Filler,
} from 'chart.js';
import { Line, Bar, Doughnut, Pie } from 'react-chartjs-2';
import { useSearchParams } from 'react-router-dom';

// Register Chart.js components
ChartJS.register(
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    BarElement,
    ArcElement,
    Title,
    Tooltip,
    Legend,
    Filler
);

const Dashboard = () => {
    const [searchParams] = useSearchParams();
    const show = searchParams.get('show');

    // Get CSS variable values
    const themeColors = useMemo(() => {
        const getColor = (varName) => {
            const rgb = getComputedStyle(document.documentElement)
                .getPropertyValue(varName)
                .trim();
            return `rgb(${rgb})`;
        };

        const getColorWithAlpha = (varName, alpha) => {
            const rgb = getComputedStyle(document.documentElement)
                .getPropertyValue(varName)
                .trim();
            return `rgba(${rgb}, ${alpha})`;
        };

        return {
            primary: getColor('--primary-color'),
            primaryLight: getColorWithAlpha('--primary-color', 0.1),
            primaryMedium: getColorWithAlpha('--primary-color', 0.5),
            secondary: getColor('--secondary-color'),
            secondaryLight: getColorWithAlpha('--secondary-color', 0.1),
            tertiary: getColor('--tertiary-color'),
            tertiaryLight: getColorWithAlpha('--tertiary-color', 0.1),
        };
    }, []);

    const statsData = [
        {
            title: 'Total Users',
            value: '1,247',
            Icon: UserOutlined,
        },
        {
            title: 'Total Projects',
            value: '89',
            Icon: ProjectOutlined,
        },
        {
            title: 'Support & Help Ticket',
            value: '23',
            Icon: CustomerServiceOutlined,
        },
        {
            title: 'No of LC',
            value: '456',
            Icon: FileTextOutlined,
        },
        {
            title: 'Shipping Documents',
            value: '892',
            Icon: FileProtectOutlined,
        },
    ];

    const dummyJobs = [
        {
            key: '1',
            name: 'LC Job Alpha',
            status: 'In Progress',
            jobId: '3724e19b',
            lcNum: '#0239ILU012702',
            lcIssueDate: '2023-01-15',
            createdBy: 'user1@example.com',
            totalDocuments: 15,
            noOfLcUpload: 5,
            noOfAmendments: 2,
            noOfShippingDocs: 8,
            numOfClause: 25,
            ocrEngine: 'Tesseract',
        },
        {
            key: '2',
            name: 'LC Job Beta',
            status: 'In Progress',
            jobId: 'a8f3b2c1',
            lcNum: '#0456ILU078903',
            lcIssueDate: '2023-03-01',
            createdBy: 'user2@example.com',
            totalDocuments: 20,
            noOfLcUpload: 7,
            noOfAmendments: 1,
            noOfShippingDocs: 12,
            numOfClause: 18,
            ocrEngine: 'EasyOCR',
        },
        {
            key: '3',
            name: 'LC Job Gamma',
            status: 'Completed',
            jobId: 'd9e4f5g6',
            lcNum: '#0789ILU045612',
            lcIssueDate: '2022-07-10',
            createdBy: 'user3@example.com',
            totalDocuments: 10,
            noOfLcUpload: 3,
            noOfAmendments: 0,
            noOfShippingDocs: 5,
            numOfClause: 30,
            ocrEngine: 'Tesseract',
        },
        {
            key: '4',
            name: 'LC Job Delta',
            status: 'In Progress',
            jobId: 'h7i6j5k4',
            lcNum: '#0123ILU098765',
            lcIssueDate: '2024-01-01',
            createdBy: 'user4@example.com',
            totalDocuments: 18,
            noOfLcUpload: 6,
            noOfAmendments: 3,
            noOfShippingDocs: 9,
            numOfClause: 22,
            ocrEngine: 'EasyOCR',
        },
        {
            key: '5',
            name: 'LC Job Epsilon',
            status: 'In Progress',
            jobId: 'l3m2n1o0',
            lcNum: '#0678ILU034512',
            lcIssueDate: '2023-05-20',
            createdBy: 'user5@example.com',
            totalDocuments: 25,
            noOfLcUpload: 8,
            noOfAmendments: 4,
            noOfShippingDocs: 15,
            numOfClause: 28,
            ocrEngine: 'Tesseract',
        },
    ];

    const columns = [
        {
            title: 'Name',
            dataIndex: 'name',
            key: 'name',
            sorter: (a, b) => a.name.localeCompare(b.name),
            render: (text) => <strong style={{ color: 'rgb(var(--primary-color))' }}>{text}</strong>,
        },
        {
            title: 'Status',
            dataIndex: 'status',
            key: 'status',
            render: (status) => {
                const config = {
                    'In Progress': { color: 'rgb(var(--primary-text-color))', bg: 'rgb(var(--primary-color))' },
                    Completed: { color: '#FFF', bg: 'rgb(var(--tertiary-color))' },
                };
                const style = config[status] || { color: '#666', bg: '#f5f5f5' };
                return (
                    <Tag style={{ background: style.bg, color: style.color, border: 'none', fontWeight: 600 }}>
                        {status}
                    </Tag>
                );
            },
            filters: [
                { text: 'In Progress', value: 'In Progress' },
                { text: 'Completed', value: 'Completed' },
            ],
            onFilter: (value, record) => record.status === value,
        },
        {
            title: 'LC Number',
            dataIndex: 'lcNum',
            key: 'lcNum',
            render: (text) => <code style={{ background: '#f5f5f5', padding: '2px 6px', borderRadius: 4 }}>{text}</code>,
        },
        {
            title: 'Issue Date',
            dataIndex: 'lcIssueDate',
            key: 'lcIssueDate',
            sorter: (a, b) => new Date(a.lcIssueDate) - new Date(b.lcIssueDate),
        },
        {
            title: 'Documents',
            dataIndex: 'totalDocuments',
            key: 'totalDocuments',
            sorter: (a, b) => a.totalDocuments - b.totalDocuments,
            render: (num) => <Badge count={num} style={{ background: 'rgb(var(--primary-color))' }} />,
        },
        {
            title: 'Amendments',
            dataIndex: 'noOfAmendments',
            key: 'noOfAmendments',
            sorter: (a, b) => a.noOfAmendments - b.noOfAmendments,
        },
        {
            title: 'OCR Engine',
            dataIndex: 'ocrEngine',
            key: 'ocrEngine',
            render: (text) => (
                <Tag icon={<RobotOutlined />} style={{ background: 'rgb(var(--tertiary-color))', color: 'rgb(var(--primary-text-color))', border: 'none' }}>
                    {text}
                </Tag>
            ),
        },
        {
            title: 'Actions',
            key: 'actions',
            fixed: 'right',
            render: (_, record) => (
                <Space>
                    <EyeOutlined style={{ color: 'rgb(var(--primary-color))', cursor: 'pointer' }} />
                    <DeleteOutlined style={{ color: '#ff4d4f', cursor: 'pointer' }} />
                </Space>
            ),
        },
    ];

    // ── CHART 1: LC Processing Status (Doughnut) ──
    const lcStatusData = {
        labels: ['Processed', 'In Progress', 'Pending', 'Rejected'],
        datasets: [
            {
                data: [245, 89, 78, 44],
                backgroundColor: [
                    themeColors.primary,
                    themeColors.secondary,
                    '#FFA726',
                    '#EF5350'
                ],
                borderColor: '#fff',
                borderWidth: 2,
            },
        ],
    };

    // ── CHART 2: Document Submissions Over Time (Line) ──
    const submissionsData = {
        labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul'],
        datasets: [
            {
                label: 'LC Documents',
                data: [45, 52, 48, 65, 72, 68, 89],
                borderColor: themeColors.secondary,
                backgroundColor: themeColors.secondary,
                fill: true,
                tension: 0.4,
            },
            {
                label: 'Shipping Docs',
                data: [35, 42, 55, 58, 65, 78, 92],
                borderColor: themeColors.tertiary,
                backgroundColor: themeColors.primary,
                fill: true,
                tension: 0.4,
            },
        ],
    };

    // ── CHART 3: Amendment Counts per LC (Bar) ──
    const amendmentsData = {
        labels: ['LC-001', 'LC-002', 'LC-003', 'LC-004', 'LC-005', 'LC-006'],
        datasets: [
            {
                label: 'Amendments',
                data: [3, 5, 2, 8, 4, 6],
                backgroundColor: themeColors.primary,
                borderRadius: 6,
            },
        ],
    };

    // ── CHART 4: Document Types Distribution (Pie) ──
    const docTypesData = {
        labels: ['Bill of Lading', 'Commercial Invoice', 'Packing List', 'Certificate of Origin', 'Others'],
        datasets: [
            {
                data: [180, 145, 120, 98, 65],
                backgroundColor: [
                    themeColors.primary,
                    themeColors.tertiary,
                    themeColors.secondary,
                    '#4DB6AC',
                    '#80CBC4'
                ],
                borderColor: '#fff',
                borderWidth: 2,
            },
        ],
    };

    const chartOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                position: 'bottom',
            },
        },
    };

    return (
        <div className="min-h-screen p-3">
            {/* ── STAT CARDS ── */}
            <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
                {statsData.map((stat, index) => (
                    <Col xs={24} sm={12} lg={8} xl={4.8} key={index}>
                        <Card
                            bordered={false}
                            style={{
                                borderRadius: 12,
                                boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
                            }}
                        >
                            <div className='flex items-center gap-4'>
                                <div
                                    className={`flex justify-center items-center w-14 h-14 rounded-md bg-primary text-textPrimary`}
                                >
                                    <stat.Icon className={`text-2xl !text-textPrimary`} />
                                </div>
                                <div>
                                    <div style={{ fontSize: 14, color: '#666', marginBottom: 4 }}>
                                        {stat.title}
                                    </div>
                                    <div style={{ fontSize: 24, fontWeight: 700, color: '#333' }}>
                                        {stat.value}
                                    </div>
                                </div>
                            </div>
                        </Card>
                    </Col>
                ))}
            </Row>

            {/* ── PROJECTS TABLE ── */}
            <Card
                title="Recent Projects"
                bordered={false}
                style={{
                    borderRadius: 12,
                    boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
                    marginBottom: 24,
                }}
            >
                <Table
                    columns={columns}
                    dataSource={dummyJobs}
                    pagination={{
                        pageSize: 10,
                        showSizeChanger: true,
                        showTotal: (total) => `Total ${total} jobs`,
                    }}
                    scroll={{ x: 1200 }}
                />
            </Card>

            {/* ── CHARTS ── */}
            {show === 'chart' && (
                <Row gutter={[16, 16]}>
                    <Col xs={24} lg={12}>
                        <Card
                            title="LC Processing Status"
                            bordered={false}
                            style={{ borderRadius: 12, boxShadow: '0 2px 8px rgba(0,0,0,0.08)' }}
                        >
                            <div style={{ height: 300 }}>
                                <Doughnut data={lcStatusData} options={chartOptions} />
                            </div>
                        </Card>
                    </Col>

                    <Col xs={24} lg={12}>
                        <Card
                            title="Document Submissions (Monthly)"
                            bordered={false}
                            style={{ borderRadius: 12, boxShadow: '0 2px 8px rgba(0,0,0,0.08)' }}
                        >
                            <div style={{ height: 300 }}>
                                <Line data={submissionsData} options={chartOptions} />
                            </div>
                        </Card>
                    </Col>

                    <Col xs={24} lg={12}>
                        <Card
                            title="LC Amendments Count"
                            bordered={false}
                            style={{ borderRadius: 12, boxShadow: '0 2px 8px rgba(0,0,0,0.08)' }}
                        >
                            <div style={{ height: 300 }}>
                                <Bar data={amendmentsData} options={chartOptions} />
                            </div>
                        </Card>
                    </Col>

                    <Col xs={24} lg={12}>
                        <Card
                            title="Document Types Distribution"
                            bordered={false}
                            style={{ borderRadius: 12, boxShadow: '0 2px 8px rgba(0,0,0,0.08)' }}
                        >
                            <div style={{ height: 300 }}>
                                <Pie data={docTypesData} options={chartOptions} />
                            </div>
                        </Card>
                    </Col>
                </Row>
            )}
        </div>
    );
};

export default Dashboard;