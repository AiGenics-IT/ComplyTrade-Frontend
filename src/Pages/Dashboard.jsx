import { useState, useEffect } from 'react';
import AnalyticsStats from '../Components/Dashboard/AnalyticsStats';
import AnalyticsCharts from '../Components/Dashboard/AnalyticsCharts';
import JobsTable from '../Components/Jobs/JobsTable';
import { useSearchParams } from 'react-router-dom';

const API_BASE = import.meta.env.VITE_APP_API_BASE;

const Dashboard = () => {
    const [searchParams] = useSearchParams();
    const show = searchParams.get('show');

    const [analyticsData, setAnalyticsData] = useState(null);
    const [analyticsLoading, setAnalyticsLoading] = useState(true);
    const [analyticsError, setAnalyticsError] = useState(null);

    useEffect(() => {
        const fetchAnalytics = async () => {
            try {
                setAnalyticsLoading(true);
                const res = await fetch(`${API_BASE}/api/analytics`);
                if (!res.ok) throw new Error('Failed to fetch analytics');
                const json = await res.json();
                setAnalyticsData(json);
            } catch (err) {
                setAnalyticsError(err.message);
            } finally {
                setAnalyticsLoading(false);
            }
        };
        fetchAnalytics();
    }, []);

    return (
        <div className="min-h-screen p-3">
            {/* ── ANALYTICS STAT CARDS ── */}
            <AnalyticsStats data={analyticsData} loading={analyticsLoading} error={analyticsError} />

            {/* ── RECENT JOBS TABLE ── */}
            <div className="mb-6">
                <JobsTable limit={5} title="Recent Jobs" />
            </div>

            {/* ── CHARTS ── */}
            {show === 'chart' && <AnalyticsCharts data={analyticsData} />}
        </div>
    );
};

export default Dashboard;
