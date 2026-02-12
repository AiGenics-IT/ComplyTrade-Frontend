import { useMemo } from 'react';
import { Card, Row, Col } from 'antd';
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
import { Bar, Doughnut, Pie } from 'react-chartjs-2';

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

const AnalyticsCharts = ({ data }) => {
    if (!data) return null;

    // Get CSS variable values for charts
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
            primaryLight: getColorWithAlpha('--primary-color', 0.15),
            secondary: getColor('--secondary-color'),
            secondaryLight: getColorWithAlpha('--secondary-color', 0.15),
            tertiary: getColor('--tertiary-color'),
            tertiaryLight: getColorWithAlpha('--tertiary-color', 0.15),
        };
    }, []);

    // ── CHART 1: Job Status Breakdown (Doughnut) ──
    const jobStatusData = {
        labels: ['Completed', 'Pending', 'Failed'],
        datasets: [
            {
                data: [
                    data.jobs_completed || 0,
                    data.jobs_pending || 0,
                    data.jobs_failed || 0,
                ],
                backgroundColor: [
                    themeColors.primary,
                    themeColors.secondary,
                    '#EF5350',
                ],
                borderColor: '#fff',
                borderWidth: 3,
                hoverOffset: 8,
            },
        ],
    };

    // ── CHART 2: Processing Overview (Bar) ──
    const processingData = {
        labels: ['Pages', 'LCs Found', 'Documents', 'Amendments', 'Files'],
        datasets: [
            {
                label: 'Total Count',
                data: [
                    data.total_pages_processed || 0,
                    data.total_lcs_found || 0,
                    data.total_documents_identified || 0,
                    data.total_amendments_found || 0,
                    data.total_files_processed || 0,
                ],
                backgroundColor: [
                    themeColors.primary,
                    themeColors.tertiary,
                    themeColors.secondary,
                    themeColors.primaryLight,
                    themeColors.tertiaryLight,
                ],
                borderColor: [
                    themeColors.primary,
                    themeColors.tertiary,
                    themeColors.secondary,
                    themeColors.primary,
                    themeColors.tertiary,
                ],
                borderWidth: 1,
                borderRadius: 8,
                barPercentage: 0.6,
            },
        ],
    };

    // ── CHART 3: Averages per Job (Bar - horizontal) ──
    const averagesData = data.averages ? {
        labels: ['Pages / Job', 'LCs / Job', 'Amendments / Job', 'Docs / Job'],
        datasets: [
            {
                label: 'Average',
                data: [
                    data.averages.pages_per_job || 0,
                    data.averages.lcs_per_job || 0,
                    data.averages.amendments_per_job || 0,
                    data.averages.supporting_docs_per_job || 0,
                ],
                backgroundColor: [
                    themeColors.primaryLight,
                    themeColors.tertiaryLight,
                    themeColors.secondaryLight,
                    themeColors.primaryLight,
                ],
                borderColor: [
                    themeColors.primary,
                    themeColors.tertiary,
                    themeColors.secondary,
                    themeColors.primary,
                ],
                borderWidth: 2,
                borderRadius: 6,
                barPercentage: 0.5,
            },
        ],
    } : null;

    // ── CHART 4: Document Types Distribution (Pie) ──
    const docTypesData = data.documents_by_type && Object.keys(data.documents_by_type).length > 0 ? (() => {
        const entries = Object.entries(data.documents_by_type);
        const colorPalette = [
            themeColors.primary,
            themeColors.tertiary,
            themeColors.secondary,
            '#4DB6AC',
            '#FF8A65',
            '#BA68C8',
            '#4FC3F7',
            '#FFD54F',
            '#A1887F',
            '#90A4AE',
        ];
        return {
            labels: entries.map(([type]) => type),
            datasets: [
                {
                    data: entries.map(([, count]) => count),
                    backgroundColor: entries.map((_, i) => colorPalette[i % colorPalette.length]),
                    borderColor: '#fff',
                    borderWidth: 2,
                    hoverOffset: 6,
                },
            ],
        };
    })() : null;

    const chartOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                position: 'bottom',
                labels: { padding: 16, usePointStyle: true, pointStyleWidth: 10 },
            },
        },
    };

    const barOptions = {
        ...chartOptions,
        plugins: {
            ...chartOptions.plugins,
            legend: { display: false },
        },
        scales: {
            y: {
                beginAtZero: true,
                grid: { color: 'rgba(0,0,0,0.04)' },
                ticks: { font: { size: 11 } },
            },
            x: {
                grid: { display: false },
                ticks: { font: { size: 11 } },
            },
        },
    };

    const horizontalBarOptions = {
        ...chartOptions,
        indexAxis: 'y',
        plugins: {
            ...chartOptions.plugins,
            legend: { display: false },
        },
        scales: {
            x: {
                beginAtZero: true,
                grid: { color: 'rgba(0,0,0,0.04)' },
                ticks: { font: { size: 11 } },
            },
            y: {
                grid: { display: false },
                ticks: { font: { size: 11 } },
            },
        },
    };

    return (
        <Row gutter={[16, 16]}>
            <Col xs={24} lg={12}>
                <Card
                    title="Job Status Breakdown"
                    bordered={false}
                    className="rounded-xl shadow-sm"
                >
                    <div style={{ height: 300 }}>
                        <Doughnut data={jobStatusData} options={chartOptions} />
                    </div>
                </Card>
            </Col>

            <Col xs={24} lg={12}>
                <Card
                    title="Processing Overview"
                    bordered={false}
                    className="rounded-xl shadow-sm"
                >
                    <div style={{ height: 300 }}>
                        <Bar data={processingData} options={barOptions} />
                    </div>
                </Card>
            </Col>

            <Col xs={24} lg={12}>
                <Card
                    title="Averages per Job"
                    bordered={false}
                    className="rounded-xl shadow-sm"
                >
                    <div style={{ height: 300 }}>
                        {averagesData && <Bar data={averagesData} options={horizontalBarOptions} />}
                    </div>
                </Card>
            </Col>

            {docTypesData && (
                <Col xs={24} lg={12}>
                    <Card
                        title="Document Types Distribution"
                        bordered={false}
                        className="rounded-xl shadow-sm"
                    >
                        <div style={{ height: 300 }}>
                            <Pie data={docTypesData} options={chartOptions} />
                        </div>
                    </Card>
                </Col>
            )}
        </Row>
    );
};

export default AnalyticsCharts;
