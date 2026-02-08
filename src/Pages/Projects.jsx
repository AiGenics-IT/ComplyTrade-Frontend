import React, { useState } from 'react';
import { Table, Card, Button, Row, Col, Tag, Segmented, Space, Badge, ConfigProvider } from 'antd';
import {
    PlusOutlined,
    AppstoreOutlined,
    UnorderedListOutlined,
    EyeOutlined,
    DeleteOutlined,
} from '@ant-design/icons';
import { NEW_PROJECT_PATH } from '../routes/ROUTE_CONSTATNT';
import { useNavigate } from 'react-router-dom';
import MyButton from '../Components/Button/MyButton';
import ProjectCard from '../Components/Projects/ProjectCard';
import { dummyJobs } from '../utils/DUMMY_DATA';


const columns = [
    {
        title: 'Name',
        dataIndex: 'name',
        key: 'name',
        sorter: (a, b) => a.name.localeCompare(b.name),
        render: (text) => <strong className='text-primary'>{text}</strong>,
    },
    {
        title: 'Status',
        dataIndex: 'status',
        key: 'status',
        render: (status) => {
            const isCompleted = status === 'Completed';
            return (
                <Tag 
                    className={`border-0 font-semibold ${isCompleted ? 'bg-tertiary/10 text-tertiary' : 'bg-primary/10 text-primary'}`}
                >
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
        render: (text) => <code className="bg-gray-100 px-1.5 py-0.5 rounded text-sm">{text}</code>,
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
        title: 'Actions',
        key: 'actions',
        fixed: 'right',
        render: (_, record) => (
            <Space>
                <Button type="link" icon={<EyeOutlined />} className="text-primary" />
                <Button type="link" icon={<DeleteOutlined />} danger />
            </Space>
        ),
    },
];

const Projects = () => {
    const navigate = useNavigate();
    const [activeView, setActiveView] = useState('table');

    const handleViewJob = (job) => {
        console.log('View job:', job);
        // Add your view logic here
    };

    const handleDeleteJob = (job) => {
        console.log('Delete job:', job);
        // Add your delete logic here
    };

    return (
        <div className="p-6 bg-gray-50 min-h-screen">
            {/* Header */}
            <div className="flex justify-between items-center mb-6">
                <div>
                    <h1 className="text-2xl text-primary font-bold m-0">LC Job Projects</h1>
                    <p className="text-gray-600 mt-1 mb-0">Manage and track your Letter of Credit jobs</p>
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
                            className='bg-primary/10'
                            size='large'
                            options={[
                                {
                                    value: 'card',
                                    icon: <AppstoreOutlined />,
                                    label: '',
                                },
                                {
                                    value: 'table',
                                    icon: <UnorderedListOutlined />,
                                    label: '',
                                },
                            ]}
                        />  
                    </ConfigProvider>
                    <MyButton
                        size="middle"
                        type="primary"
                        icon={<PlusOutlined />}
                        className="py-1.5"
                        onClick={() => navigate(NEW_PROJECT_PATH)}
                    >
                        New Project
                    </MyButton>
                </div>
            </div>

            {/* Content */}
            {activeView === 'card' ? (
                <Row gutter={[16, 16]}>
                    {dummyJobs.map((job) => (
                        <Col xs={24} sm={12} lg={8} xl={6} key={job.key}>
                            <ProjectCard 
                                job={job} 
                                onView={handleViewJob}
                                onDelete={handleDeleteJob}
                            />
                        </Col>
                    ))}
                </Row>
            ) : (
                <Card
                    className="rounded-xl border border-gray-200 shadow-sm"
                    bodyStyle={{ padding: 0 }}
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
            )}
        </div>
    );
};

export default Projects;






// import React, { useState } from 'react';
// import { Table, Card, Button, Row, Col, Tag, Segmented, Tooltip, Space, Badge, Divider, ConfigProvider } from 'antd';
// import {
//     PlusOutlined,
//     AppstoreOutlined,
//     UnorderedListOutlined,
//     EyeOutlined,
//     DeleteOutlined,
//     FileTextOutlined,
//     SwapOutlined,
//     ShoppingOutlined,
//     CalendarOutlined,
//     UserOutlined,
//     RobotOutlined,
//     NumberOutlined,
//     ExclamationCircleOutlined,
// } from '@ant-design/icons';
// import { NEW_PROJECT_PATH } from '../routes/ROUTE_CONSTATNT';
// import { useNavigate } from 'react-router-dom';
// import MyButton from '../Components/Button/MyButton';

// const config = {
//     'In Progress': 'bg-primary/10 text-primary', // { color: '#009591', bg: '#E6F7F6' },
//     Completed: 'bg-primary/10 text-tertiary', // { color: '#FFF', bg: '#007C7B' },
// };

// const dummyJobs = [
//     {
//         key: '1',
//         name: 'LC Job Alpha',
//         status: 'In Progress',
//         jobId: '3724e19b',
//         lcNum: '#0239ILU012702',
//         lcIssueDate: '2023-01-15',
//         createdBy: 'user1@example.com',
//         totalDocuments: 15,
//         noOfLcUpload: 5,
//         noOfAmendments: 2,
//         noOfShippingDocs: 8,
//         numOfClause: 25,
//         ocrEngine: 'Tesseract',
//     },
//     {
//         key: '2',
//         name: 'LC Job Beta',
//         status: 'In Progress',
//         jobId: 'a8f3b2c1',
//         lcNum: '#0456ILU078903',
//         lcIssueDate: '2023-03-01',
//         createdBy: 'user2@example.com',
//         totalDocuments: 20,
//         noOfLcUpload: 7,
//         noOfAmendments: 1,
//         noOfShippingDocs: 12,
//         numOfClause: 18,
//         ocrEngine: 'EasyOCR',
//     },
//     {
//         key: '3',
//         name: 'LC Job Gamma',
//         status: 'Completed',
//         jobId: 'd9e4f5g6',
//         lcNum: '#0789ILU045612',
//         lcIssueDate: '2022-07-10',
//         createdBy: 'user3@example.com',
//         totalDocuments: 10,
//         noOfLcUpload: 3,
//         noOfAmendments: 0,
//         noOfShippingDocs: 5,
//         numOfClause: 30,
//         ocrEngine: 'Tesseract',
//     },
//     {
//         key: '4',
//         name: 'LC Job Delta',
//         status: 'In Progress',
//         jobId: 'h7i6j5k4',
//         lcNum: '#0123ILU098765',
//         lcIssueDate: '2024-01-01',
//         createdBy: 'user4@example.com',
//         totalDocuments: 18,
//         noOfLcUpload: 6,
//         noOfAmendments: 3,
//         noOfShippingDocs: 9,
//         numOfClause: 22,
//         ocrEngine: 'EasyOCR',
//     },
//     {
//         key: '5',
//         name: 'LC Job Epsilon',
//         status: 'In Progress',
//         jobId: 'l3m2n1o0',
//         lcNum: '#0678ILU034512',
//         lcIssueDate: '2023-05-20',
//         createdBy: 'user5@example.com',
//         totalDocuments: 25,
//         noOfLcUpload: 8,
//         noOfAmendments: 4,
//         noOfShippingDocs: 15,
//         numOfClause: 28,
//         ocrEngine: 'Tesseract',
//     },
// ];

// const columns = [
//     {
//         title: 'Name',
//         dataIndex: 'name',
//         key: 'name',
//         sorter: (a, b) => a.name.localeCompare(b.name),
//         render: (text) => <strong className='text-primary'>{text}</strong>,
//     },
//     {
//         title: 'Status',
//         dataIndex: 'status',
//         key: 'status',
//         render: (status) => {
//             const style = config[status] || { color: '#666', bg: '#f5f5f5' };
//             return (
//                 <Tag 
//                     className={style}
//                     // style={{ background: style.bg, color: style.color, border: 'none', fontWeight: 600 }}
//                 >
//                     {status}
//                 </Tag>
//             );
//         },
//         filters: [
//             { text: 'In Progress', value: 'In Progress' },
//             { text: 'Completed', value: 'Completed' },
//         ],
//         onFilter: (value, record) => record.status === value,
//     },
//     {
//         title: 'LC Number',
//         dataIndex: 'lcNum',
//         key: 'lcNum',
//         render: (text) => <code style={{ background: '#f5f5f5', padding: '2px 6px', borderRadius: 4 }}>{text}</code>,
//     },
//     {
//         title: 'Issue Date',
//         dataIndex: 'lcIssueDate',
//         key: 'lcIssueDate',
//         sorter: (a, b) => new Date(a.lcIssueDate) - new Date(b.lcIssueDate),
//     },
//     {
//         title: 'Documents',
//         dataIndex: 'totalDocuments',
//         key: 'totalDocuments',
//         sorter: (a, b) => a.totalDocuments - b.totalDocuments,
//         render: (num) => <Badge count={num} style={{ background: 'rgb(var(--primary-color))' }} />,
//     },
//     {
//         title: 'Amendments',
//         dataIndex: 'noOfAmendments',
//         key: 'noOfAmendments',
//         sorter: (a, b) => a.noOfAmendments - b.noOfAmendments,
//     },
//     // {
//     //     title: 'OCR Engine',
//     //     dataIndex: 'ocrEngine',
//     //     key: 'ocrEngine',
//     //     render: (text) => (
//     //         <Tag icon={<RobotOutlined />} style={{ background: '#E0F2F1', color: '#007C7B', border: 'none' }}>
//     //             {text}
//     //         </Tag>
//     //     ),
//     // },
//     {
//         title: 'Actions',
//         key: 'actions',
//         fixed: 'right',
//         render: (_, record) => (
//             <Space>
//                 <Button type="link" icon={<EyeOutlined />} style={{ color: 'rgb(var(--primary-color))' }} />
//                 <Button type="link" icon={<DeleteOutlined />} danger />
//             </Space>
//         ),
//     },
// ];

// const Projects = () => {
//     const navigate = useNavigate();
//     const [activeView, setActiveView] = useState('table');

//     const getStatusConfig = (status) => {
//         const configs = {
//             'In Progress': { color: 'rgb(var(--primary-color))', bg: 'rgba(var(--primary-color), 0.3)', borderColor: 'rgb(var(--primary-color))' },
//             Completed: { color: 'rgb(var(--primary-color))', bg: 'rgb(var(--secondary-color))', borderColor: 'rgb(var(--primary-color))' },
//         };
//         return configs[status] || { color: '#666', bg: '#f5f5f5', borderColor: '#d9d9d9' };
//     };

//     return (
//         <div style={{ padding: 24, background: '#f5f5f5', minHeight: '100vh' }}>
//             {/* Header */}
//             <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
//                 <div>
//                     <h1 className={`text-2xl text-primary font-bold m-0`}>LC Job Projects</h1>
//                     <p style={{ color: '#666', margin: '4px 0 0 0' }}>Manage and track your Letter of Credit jobs</p>
//                 </div>
//                 <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
//                     <ConfigProvider
//                         theme={{
//                             components: {
//                                 Segmented: {
//                                     itemSelectedBg: 'rgb(var(--primary-color))',
//                                     itemSelectedColor: 'rgb(var(--background-color))',
//                                     itemHoverBg: 'rgb(var(--primary-color))',
//                                 },
//                             },
//                         }}
//                     >
//                         <Segmented
//                             value={activeView}
//                             onChange={setActiveView}
//                             // style={{ background: '#E6F7F6', padding: 4 }}
//                             className='bg-primary/10'
//                             size='middle'
//                             options={[
//                                 {
//                                     value: 'card',
//                                     icon: <AppstoreOutlined />,
//                                     label: '',
//                                 },
//                                 {
//                                     value: 'table',
//                                     icon: <UnorderedListOutlined />,
//                                     label: '',
//                                 },
//                             ]}
//                         />  
//                     </ConfigProvider>
//                     <MyButton
//                         size="middle"
//                         type="primary"
//                         icon={<PlusOutlined />}
//                         className={`py-[6px]`}
//                         onClick={() => navigate(NEW_PROJECT_PATH)}
//                     >
//                         New Project
//                     </MyButton>
//                 </div>
//             </div>

//             {/* Content */}
//             {activeView === 'card' ? (
//                 <Row gutter={[16, 16]}>
//                     {dummyJobs.map((job) => {
//                         const statusConfig = getStatusConfig(job.status);
//                         return (
//                             <Col xs={24} sm={12} lg={8} xl={6} key={job.key}>
//                                 <Card
//                                     hoverable
//                                     style={{
//                                         borderRadius: 12,
//                                         border: `2px solid ${statusConfig.borderColor}`,
//                                         overflow: 'hidden',
//                                         transition: 'all 0.3s',
//                                         height: '100%',
//                                     }}
//                                     bodyStyle={{ padding: 0 }}
//                                 >
//                                     {/* Header Section */}
//                                     <div
//                                         style={{
//                                             background: statusConfig.bg,
//                                             padding: '16px 20px',
//                                             borderBottom: `1px solid ${statusConfig.borderColor}`,
//                                         }}
//                                     >
//                                         <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
//                                             <div style={{ flex: 1 }}>
//                                                 <h3 style={{ fontSize: 16, fontWeight: 700, color: '#333', margin: '0 0 6px 0' }}>
//                                                     {job.name}
//                                                 </h3>
//                                                 <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
//                                                     <code
//                                                         style={{
//                                                             fontSize: 12,
//                                                             background: 'rgba(0,0,0,0.06)',
//                                                             padding: '2px 8px',
//                                                             borderRadius: 4,
//                                                             color: '#666',
//                                                         }}
//                                                     >
//                                                         {job.jobId}
//                                                     </code>
//                                                 </div>
//                                             </div>
//                                             <Tag
//                                                 style={{
//                                                     background: statusConfig.color,
//                                                     color: '#fff',
//                                                     border: 'none',
//                                                     fontWeight: 600,
//                                                     padding: '4px 12px',
//                                                     borderRadius: 20,
//                                                 }}
//                                             >
//                                                 {job.status}
//                                             </Tag>
//                                         </div>
//                                     </div>

//                                     {/* LC Info Section */}
//                                     <div style={{ padding: '16px 20px', background: '#fafafa' }}>
//                                         <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
//                                             <NumberOutlined style={{ color: '#009591', fontSize: 16 }} />
//                                             <span style={{ fontSize: 13, fontWeight: 700, color: '#333' }}>{job.lcNum}</span>
//                                         </div>
//                                         <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
//                                             <CalendarOutlined style={{ color: '#666', fontSize: 14 }} />
//                                             <span style={{ fontSize: 12, color: '#666' }}>Issued: {job.lcIssueDate}</span>
//                                         </div>
//                                         <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
//                                             <UserOutlined style={{ color: '#666', fontSize: 14 }} />
//                                             <span
//                                                 style={{
//                                                     fontSize: 12,
//                                                     color: '#666',
//                                                     overflow: 'hidden',
//                                                     textOverflow: 'ellipsis',
//                                                     whiteSpace: 'nowrap',
//                                                 }}
//                                             >
//                                                 {job.createdBy}
//                                             </span>
//                                         </div>
//                                     </div>

//                                     <Divider style={{ margin: 0 }} />

//                                     {/* Stats Grid */}
//                                     <div style={{ padding: '16px 20px', background: '#fff' }}>
//                                         <Row gutter={[12, 12]}>
//                                             <Col span={12}>
//                                                 <div
//                                                     style={{
//                                                         textAlign: 'center',
//                                                         padding: '10px 8px',
//                                                         background: '#E6F7F6',
//                                                         borderRadius: 8,
//                                                     }}
//                                                 >
//                                                     <FileTextOutlined style={{ fontSize: 18, color: '#009591', marginBottom: 4 }} />
//                                                     <div style={{ fontSize: 18, fontWeight: 700, color: '#009591' }}>
//                                                         {job.noOfLcUpload}
//                                                     </div>
//                                                     <div style={{ fontSize: 11, color: '#666' }}>LC Uploads</div>
//                                                 </div>
//                                             </Col>
//                                             <Col span={12}>
//                                                 <div
//                                                     style={{
//                                                         textAlign: 'center',
//                                                         padding: '10px 8px',
//                                                         background: '#F0F9F9',
//                                                         borderRadius: 8,
//                                                     }}
//                                                 >
//                                                     <SwapOutlined style={{ fontSize: 18, color: '#007C7B', marginBottom: 4 }} />
//                                                     <div style={{ fontSize: 18, fontWeight: 700, color: '#007C7B' }}>
//                                                         {job.noOfAmendments}
//                                                     </div>
//                                                     <div style={{ fontSize: 11, color: '#666' }}>Amendments</div>
//                                                 </div>
//                                             </Col>
//                                             <Col span={12}>
//                                                 <div
//                                                     style={{
//                                                         textAlign: 'center',
//                                                         padding: '10px 8px',
//                                                         background: '#E0F2F1',
//                                                         borderRadius: 8,
//                                                     }}
//                                                 >
//                                                     <ShoppingOutlined style={{ fontSize: 18, color: '#A6DAD8', marginBottom: 4 }} />
//                                                     <div style={{ fontSize: 18, fontWeight: 700, color: '#007C7B' }}>
//                                                         {job.noOfShippingDocs}
//                                                     </div>
//                                                     <div style={{ fontSize: 11, color: '#666' }}>Shipping</div>
//                                                 </div>
//                                             </Col>
//                                             <Col span={12}>
//                                                 <div
//                                                     style={{
//                                                         textAlign: 'center',
//                                                         padding: '10px 8px',
//                                                         background: '#F5F5F5',
//                                                         borderRadius: 8,
//                                                     }}
//                                                 >
//                                                     <ExclamationCircleOutlined style={{ fontSize: 18, color: '#A6DAD8', marginBottom: 4 }} />
//                                                     <div style={{ fontSize: 18, fontWeight: 700, color: '#333' }}>{job.numOfClause}</div>
//                                                     <div style={{ fontSize: 11, color: '#666' }}>Clauses</div>
//                                                 </div>
//                                             </Col>
//                                         </Row>
//                                     </div>

//                                     <Divider style={{ margin: 0 }} />

//                                     {/* Footer */}
//                                     <div
//                                         style={{
//                                             padding: '12px 20px',
//                                             background: '#fafafa',
//                                             display: 'flex',
//                                             justifyContent: 'space-between',
//                                             alignItems: 'center',
//                                         }}
//                                     >
//                                         <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
//                                             <RobotOutlined style={{ color: '#009591', fontSize: 14 }} />
//                                             <span style={{ fontSize: 11, color: '#666', fontWeight: 500 }}>{job.ocrEngine}</span>
//                                         </div>
//                                         <Space size="small">
//                                             <Button
//                                                 type="primary"
//                                                 size="small"
//                                                 icon={<EyeOutlined />}
//                                                 style={{ background: '#009591', borderColor: '#009591' }}
//                                             />
//                                             <Button type="text" size="small" icon={<DeleteOutlined />} danger />
//                                         </Space>
//                                     </div>
//                                 </Card>
//                             </Col>
//                         );
//                     })}
//                 </Row>
//             ) : (
//                 <Card
//                     style={{
//                         borderRadius: 12,
//                         border: '1px solid #e8e8e8',
//                         boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
//                     }}
//                     bodyStyle={{ padding: 0 }}
//                 >
//                     <Table
//                         columns={columns}
//                         dataSource={dummyJobs}
//                         pagination={{
//                             pageSize: 10,
//                             showSizeChanger: true,
//                             showTotal: (total) => `Total ${total} jobs`,
//                         }}
//                         scroll={{ x: 1200 }}
//                     />
//                 </Card>
//             )}
//         </div>
//     );
// };

// export default Projects;