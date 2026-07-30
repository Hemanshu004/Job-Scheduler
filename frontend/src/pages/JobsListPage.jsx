import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { jobsApi, Job } from '../services/api';

export default function JobsListPage() {
    const [jobs, setJobs] = useState([]);
    const [total, setTotal] = useState(0);
    const [loading, setLoading] = useState(true);
    const [filters, setFilters] = useState({
        status: '',
        type: '',
    });
    const [page, setPage] = useState(0);
    const limit = 20;

    useEffect(() => {
        const fetchJobs = async () => {
            setLoading(true);
            try {
                const result = await jobsApi.list({
                    status: filters.status || undefined,
                    type: filters.type || undefined,
                    limit,
                    offset: page * limit,
                });
                setJobs(result.jobs);
                setTotal(result.total);
            } catch (error) {
                console.error('Failed to fetch jobs:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchJobs();
    }, [filters, page]);

    const formatDate = (dateStr) => {
        if (!dateStr) return '-';
        return new Date(dateStr).toLocaleString();
    };

    const totalPages = Math.ceil(total / limit);

    return (
        <>
            <div className="page-header">
                <h1 className="page-title">Jobs</h1>
                <p className="page-subtitle">View and manage all scheduled jobs</p>
            </div>

            {/* Filters */}
            <div className="card" style={{ marginBottom: 'var(--spacing-lg)' }}>
                <div style={{ display: 'flex', gap: 'var(--spacing-md)', alignItems: 'flex-end' }}>
                    <div className="form-group" style={{ margin: 0 }}>
                        <label className="form-label">Status</label>
                        <select
                            className="form-select"
                            value={filters.status}
                            onChange={(e) => {
                                setFilters({ ...filters, status: e.target.value });
                                setPage(0);
                            }}
                        >
                            <option value="">All Statuses</option>
                            <option value="created">Created</option>
                            <option value="queued">Queued</option>
                            <option value="running">Running</option>
                            <option value="completed">Completed</option>
                            <option value="failed">Failed</option>
                            <option value="retrying">Retrying</option>
                            <option value="dead_letter">Dead Letter</option>
                            <option value="cancelled">Cancelled</option>
                        </select>
                    </div>
                    <div className="form-group" style={{ margin: 0 }}>
                        <label className="form-label">Type</label>
                        <select
                            className="form-select"
                            value={filters.type}
                            onChange={(e) => {
                                setFilters({ ...filters, type: e.target.value });
                                setPage(0);
                            }}
                        >
                            <option value="">All Types</option>
                            <option value="email">Email</option>
                            <option value="webhook">Webhook</option>
                            <option value="report">Report</option>
                        </select>
                    </div>
                    <Link to="/jobs/new" className="btn btn-primary">
                        ➕ Create Job
                    </Link>
                </div>
            </div>

            {/* Jobs Table */}
            <div className="card">
                {loading ? (
                    <div className="loading">
                        <div className="spinner"></div>
                    </div>
                ) : (
                    <>
                        <div className="table-container">
                            <table>
                                <thead>
                                    <tr>
                                        <th>ID</th>
                                        <th>Type</th>
                                        <th>Status</th>
                                        <th>Attempts</th>
                                        <th>Created</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {jobs.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan={6}
                                                style={{
                                                    textAlign: 'center',
                                                    color: 'var(--text-secondary)',
                                                }}
                                            >
                                                No jobs found
                                            </td>
                                        </tr>
                                    ) : (
                                        jobs.map((job) => (
                                            <tr key={job.id}>
                                                <td>
                                                    <code style={{ fontSize: '0.75rem' }}>
                                                        {job.id.substring(0, 8)}...
                                                    </code>
                                                </td>
                                                <td style={{ textTransform: 'capitalize' }}>
                                                    {job.type}
                                                </td>
                                                <td>
                                                    <span
                                                        className={`status-badge status-${job.status}`}
                                                    >
                                                        {job.status.replace('_', ' ')}
                                                    </span>
                                                </td>
                                                <td>
                                                    {job.attempts}/{job.max_attempts}
                                                </td>
                                                <td>{formatDate(job.created_at)}</td>
                                                <td>
                                                    <Link
                                                        to={`/jobs/${job.id}`}
                                                        className="btn btn-sm btn-secondary"
                                                    >
                                                        View
                                                    </Link>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>

                        {/* Pagination */}
                        {totalPages > 1 && (
                            <div
                                style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    marginTop: 'var(--spacing-md)',
                                }}
                            >
                                <div style={{ color: 'var(--text-secondary)' }}>
                                    Showing {page * limit + 1} -{' '}
                                    {Math.min((page + 1) * limit, total)} of {total}
                                </div>
                                <div style={{ display: 'flex', gap: 'var(--spacing-sm)' }}>
                                    <button
                                        className="btn btn-secondary btn-sm"
                                        onClick={() => setPage((p) => Math.max(0, p - 1))}
                                        disabled={page === 0}
                                    >
                                        Previous
                                    </button>
                                    <button
                                        className="btn btn-secondary btn-sm"
                                        onClick={() =>
                                            setPage((p) => Math.min(totalPages - 1, p + 1))
                                        }
                                        disabled={page >= totalPages - 1}
                                    >
                                        Next
                                    </button>
                                </div>
                            </div>
                        )}
                    </>
                )}
            </div>
        </>
    );
}
