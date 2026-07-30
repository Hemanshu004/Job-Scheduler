import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
    LineChart,
    Line,
    PieChart,
    Pie,
    Cell,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    ResponsiveContainer,
} from 'recharts';
import { jobsApi } from '../services/api';

const STATUS_COLORS = {
    completed: '#22c55e',
    failed: '#ef4444',
    running: '#f59e0b',
    queued: '#3b82f6',
    created: '#94a3b8',
    retrying: '#f97316',
    dead_letter: '#7c3aed',
    cancelled: '#6b7280',
};

export default function DashboardPage() {
    const [stats, setStats] = useState({});
    const [timeline, setTimeline] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [statsData, timelineData] = await Promise.all([
                    jobsApi.stats(),
                    jobsApi.timeline(7),
                ]);
                setStats(statsData);
                setTimeline(timelineData);
            } catch (error) {
                console.error('Failed to fetch dashboard data:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
        const interval = setInterval(fetchData, 10000); // Refresh every 10s
        return () => clearInterval(interval);
    }, []);

    if (loading) {
        return (
            <div className="loading">
                <div className="spinner"></div>
            </div>
        );
    }

    // Prepare pie chart data
    const pieData = Object.entries(stats)
        .filter(([key]) => key !== 'total')
        .map(([name, value]) => ({ name, value }))
        .filter((item) => item.value > 0);

    // Prepare line chart data - aggregate by date
    const lineData = timeline.reduce((acc, item) => {
        const existing = acc.find((d) => d.date === item.date);
        if (existing) {
            existing[item.status] = (existing[item.status] || 0) + item.count;
        } else {
            acc.push({ date: item.date, [item.status]: item.count });
        }
        return acc;
    }, []);

    return (
        <>
            <div className="page-header">
                <h1 className="page-title">Dashboard</h1>
                <p className="page-subtitle">Real-time overview of your job scheduling system</p>
            </div>

            {/* Stats Cards */}
            <div className="stats-grid">
                <div className="stat-card">
                    <div className="stat-value">{stats.total || 0}</div>
                    <div className="stat-label">Total Jobs</div>
                </div>
                <div className="stat-card success">
                    <div className="stat-value">{stats.completed || 0}</div>
                    <div className="stat-label">Completed</div>
                </div>
                <div className="stat-card warning">
                    <div className="stat-value">{(stats.queued || 0) + (stats.running || 0)}</div>
                    <div className="stat-label">In Progress</div>
                </div>
                <div className="stat-card danger">
                    <div className="stat-value">
                        {(stats.failed || 0) + (stats.dead_letter || 0)}
                    </div>
                    <div className="stat-label">Failed</div>
                </div>
            </div>

            {/* Charts */}
            <div className="charts-grid">
                <div className="chart-card">
                    <h3 className="chart-title">Jobs Over Time</h3>
                    <ResponsiveContainer width="100%" height={300}>
                        <LineChart data={lineData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                            <XAxis dataKey="date" stroke="#94a3b8" fontSize={12} />
                            <YAxis stroke="#94a3b8" fontSize={12} />
                            <Tooltip
                                contentStyle={{
                                    background: '#1e293b',
                                    border: '1px solid #334155',
                                }}
                                labelStyle={{ color: '#f1f5f9' }}
                            />

                            <Legend />
                            <Line
                                type="monotone"
                                dataKey="completed"
                                stroke="#22c55e"
                                strokeWidth={2}
                                dot={false}
                            />
                            <Line
                                type="monotone"
                                dataKey="failed"
                                stroke="#ef4444"
                                strokeWidth={2}
                                dot={false}
                            />
                            <Line
                                type="monotone"
                                dataKey="running"
                                stroke="#f59e0b"
                                strokeWidth={2}
                                dot={false}
                            />
                        </LineChart>
                    </ResponsiveContainer>
                </div>

                <div className="chart-card">
                    <h3 className="chart-title">Status Distribution</h3>
                    <ResponsiveContainer width="100%" height={300}>
                        <PieChart>
                            <Pie
                                data={pieData}
                                cx="50%"
                                cy="50%"
                                innerRadius={60}
                                outerRadius={100}
                                paddingAngle={2}
                                dataKey="value"
                                label={({ name, percent }) =>
                                    `${name} (${(percent * 100).toFixed(0)}%)`
                                }
                            >
                                {pieData.map((entry, index) => (
                                    <Cell
                                        key={`cell-${index}`}
                                        fill={STATUS_COLORS[entry.name] || '#64748b'}
                                    />
                                ))}
                            </Pie>
                            <Tooltip
                                contentStyle={{
                                    background: '#1e293b',
                                    border: '1px solid #334155',
                                }}
                            />
                        </PieChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* Quick Actions */}
            <div className="card">
                <div className="card-header">
                    <h3 className="card-title">Quick Actions</h3>
                </div>
                <div style={{ display: 'flex', gap: 'var(--spacing-md)' }}>
                    <Link to="/jobs/new" className="btn btn-primary">
                        ➕ Create New Job
                    </Link>
                    <Link to="/jobs" className="btn btn-secondary">
                        📋 View All Jobs
                    </Link>
                    <a
                        href="http://localhost:3002"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-secondary"
                    >
                        📊 Open Grafana
                    </a>
                </div>
            </div>
        </>
    );
}
