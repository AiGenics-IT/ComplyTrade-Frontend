import React from 'react';
import { Button, Tag, Row, Col, Divider, Space } from 'antd';
import {
    EyeOutlined,
    DeleteOutlined,
    NumberOutlined,
    CalendarOutlined,
    UserOutlined,
    RobotOutlined,
    FileTextOutlined,
    SwapOutlined,
    ShoppingOutlined,
    ExclamationCircleOutlined,
} from '@ant-design/icons';

const ProjectCard = ({ job, onView, onDelete }) => {
    const isCompleted = job.status === 'Completed';

    return (
        <div
            className={`
                rounded-xl overflow-hidden transition-all duration-300 h-full
                border-2 hover:shadow-lg
                ${isCompleted ? 'border-tertiary' : 'border-primary'}
            `}
            style={{ cursor: 'pointer' }}
        >
            {/* Header Section */}
            <div
                className={`
                    px-5 py-4 border-b-2
                    ${isCompleted ? 'bg-tertiary/10 border-tertiary' : 'bg-primary/10 border-primary'}
                `}
            >
                <div className="flex justify-between items-start">
                    <div className="flex-1">
                        <h3 className="text-base font-bold text-gray-800 mb-1.5">
                            {job.name}
                        </h3>
                        <div className="flex items-center gap-2">
                            <code className="text-xs bg-black/5 px-2 py-0.5 rounded text-gray-600">
                                {job.jobId}
                            </code>
                        </div>
                    </div>
                    <Tag
                        className={`
                            border-0 font-semibold px-3 py-1 rounded-full
                            ${isCompleted ? 'bg-tertiary text-textPrimary' : 'bg-primary text-textPrimary'}
                        `}
                    >
                        {job.status}
                    </Tag>
                </div>
            </div>

            {/* LC Info Section */}
            <div className="px-5 py-4 bg-gray-50">
                <div className="flex items-center gap-2 mb-2">
                    <NumberOutlined className="text-primary text-base" />
                    <span className="text-sm font-bold text-gray-800">{job.lcNum}</span>
                </div>
                <div className="flex items-center gap-2 mb-2">
                    <CalendarOutlined className="text-gray-600 text-sm" />
                    <span className="text-xs text-gray-600">Issued: {job.lcIssueDate}</span>
                </div>
                <div className="flex items-center gap-2">
                    <UserOutlined className="text-gray-600 text-sm" />
                    <span className="text-xs text-gray-600 truncate">
                        {job.createdBy}
                    </span>
                </div>
            </div>

            <Divider className="m-0" />

            {/* Stats Grid */}
            <div className="px-5 py-4 bg-white">
                <Row gutter={[12, 12]}>
                    <Col span={12}>
                        <div className="text-center p-2.5 bg-primary/10 rounded-lg">
                            <FileTextOutlined className="text-lg text-primary mb-1" />
                            <div className="text-lg font-bold text-primary">
                                {job.noOfLcUpload}
                            </div>
                            <div className="text-xs text-gray-600">LC Uploads</div>
                        </div>
                    </Col>
                    <Col span={12}>
                        <div className="text-center p-2.5 bg-tertiary/10 rounded-lg">
                            <SwapOutlined className="text-lg text-tertiary mb-1" />
                            <div className="text-lg font-bold text-tertiary">
                                {job.noOfAmendments}
                            </div>
                            <div className="text-xs text-gray-600">Amendments</div>
                        </div>
                    </Col>
                    <Col span={12}>
                        <div className="text-center p-2.5 bg-secondary/20 rounded-lg">
                            <ShoppingOutlined className="text-lg text-secondary mb-1" />
                            <div className="text-lg font-bold text-tertiary">
                                {job.noOfShippingDocs}
                            </div>
                            <div className="text-xs text-gray-600">Shipping</div>
                        </div>
                    </Col>
                    <Col span={12}>
                        <div className="text-center p-2.5 bg-gray-100 rounded-lg">
                            <ExclamationCircleOutlined className="text-lg text-secondary mb-1" />
                            <div className="text-lg font-bold text-gray-800">{job.numOfClause}</div>
                            <div className="text-xs text-gray-600">Clauses</div>
                        </div>
                    </Col>
                </Row>
            </div>

            <Divider className="m-0" />

            {/* Footer */}
            <div className="px-5 py-3 bg-gray-50 flex justify-between items-center">
                <div className="flex items-center gap-1.5">
                    <RobotOutlined className="text-primary text-sm" />
                    <span className="text-xs text-gray-600 font-medium">{job.ocrEngine}</span>
                </div>
                <Space size="small">
                    <Button
                        type="primary"
                        size="small"
                        icon={<EyeOutlined />}
                        className="bg-primary hover:bg-primary/90 border-primary"
                        onClick={() => onView?.(job)}
                    />
                    <Button
                        type="text"
                        size="small"
                        icon={<DeleteOutlined />}
                        danger
                        onClick={() => onDelete?.(job)}
                    />
                </Space>
            </div>
        </div>
    );
};

export default ProjectCard;