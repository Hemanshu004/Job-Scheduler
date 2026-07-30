import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { jobsApi, Job, JobStateHistory } from '../services/api';

export default function JobDetailsPage() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [job, setJob] = useState(null);
    const [history, setHistory] = useState([]);
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState(false);

    useEffect(() => {
        const fetchJob = async () => {
            if (!id) return;
            try {
                const result = await jobsApi.get(id);
                setJob(result.job);
                setHistory(result.history);
            } catch (error) {
                console.error('Failed to fetch job:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchJob();
        const interval = setInterval(fetchJob, 5000); // Refresh every 5s
        return () => clearInterval(interval);
    }, [id]);

    const handleRetry = async () => {
        if (!id) return;
        setActionLoading(true);
        try {
            await jobsApi.retry(id);
            const result = await jobsApi.get(id);
            setJob(result.job);
            setHistory(result.history);
        } catch (error) {
            console.error('Failed to retry job:', error);
        } finally {
            setActionLoading(false);
        }
    };

    const handleCancel = async () => {
        if (!id) return;
        setActionLoading(true);
        try {
            await jobsApi.cancel(id);
            const result = await jobsApi.get(id);
            setJob(result.job);
            setHistory(result.history);
        } catch (error) {
            console.error('Failed to cancel job:', error);
        } finally {
            setActionLoading(false);
        }
    };

    const formatDate = (dateStr) => {
        if (!dateStr) return '-';
        return new Date(dateStr).toLocaleString();
    };

    if (loading) {
        return (
            <div className="loading">
                <div className="spinner"></div>
            </div>
        );
    }

    if (!job) {
        return (
            <div className="card" style={{ textAlign: 'center' }}>
                <h2>Job not found</h2>
                <Link
                    to="/jobs"
                    className="btn btn-primary"
                    style={{ marginTop: 'var(--spacing-md)' }}
                >
                    Back to Jobs
                </Link>
            </div>
        );
    }

    const canRetry = ['failed', 'dead_letter'].includes(job.status);
    const canCancel = ['created', 'queued'].includes(job.status);

    return (
        <>
            <div className="page-header">
                <div
                    style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                    }}
                >
                    <div>
                        <h1 className="page-title">Job Details</h1>
                        <p className="page-subtitle">
                            <code>{job.id}</code>
                        </p>
                    </div>
                    <div style={{ display: 'flex', gap: 'var(--spacing-sm)' }}>
                        {canRetry && (
                            <button
                                onClick={handleRetry}
                                className="btn btn-success"
                                disabled={actionLoading}
                            >
                                🔄 Retry
                            </button>
                        )}
                        {canCancel && (
                            <button
                                onClick={handleCancel}
                                className="btn btn-danger"
                                disabled={actionLoading}
                            >
                                ❌ Cancel
                            </button>
                        )}
                        <Link to="/jobs" className="btn btn-secondary">
                            ← Back
                        </Link>
                    </div>
                </div>
            </div>

            <div
                style={{
                    display: 'grid',
                    gridTemplateColumns: '2fr 1fr',
                    gap: 'var(--spacing-lg)',
                }}
            >
                {/* Job Info */}
                <div className="card">
                    <h3 className="card-title" style={{ marginBottom: 'var(--spacing-md)' }}>
                        Job Information
                    </h3>

                    <div
                        style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(2, 1fr)',
                            gap: 'var(--spacing-md)',
                        }}
                    >
                        <div>
                            <div className="form-label">Type</div>
                            <div style={{ textTransform: 'capitalize', fontWeight: 500 }}>
                                {job.type}
                            </div>
                        </div>
                        <div>
                            <div className="form-label">Status</div>
                            <span className={`status-badge status-${job.status}`}>
                                {job.status.replace('_', ' ')}
                            </span>
                        </div>
                        <div>
                            <div className="form-label">Attempts</div>
                            <div>
                                {job.attempts} / {job.max_attempts}
                            </div>
                        </div>
                        <div>
                            <div className="form-label">Priority</div>
                            <div>{job.priority}</div>
                        </div>
                        <div>
                            <div className="form-label">Created</div>
                            <div>{formatDate(job.created_at)}</div>
                        </div>
                        <div>
                            <div className="form-label">Started</div>
                            <div>{formatDate(job.started_at)}</div>
                        </div>
                        <div>
                            <div className="form-label">Completed</div>
                            <div>{formatDate(job.completed_at)}</div>
                        </div>
                        <div>
                            <div className="form-label">Failed</div>
                            <div>{formatDate(job.failed_at)}</div>
                        </div>
                    </div>

                    {job.failure_reason && (
                        <div style={{ marginTop: 'var(--spacing-lg)' }}>
                            <div className="form-label">Failure Reason</div>
                            <div className="error-message">{job.failure_reason}</div>
                        </div>
                    )}

                    <div style={{ marginTop: 'var(--spacing-lg)' }}>
                        <div className="form-label">Payload</div>
                        <pre
                            style={{
                                background: 'var(--bg-primary)',
                                padding: 'var(--spacing-md)',
                                borderRadius: 'var(--radius-md)',
                                overflow: 'auto',
                                fontSize: '0.875rem',
                            }}
                        >
                            {JSON.stringify(job.payload, null, 2)}
                        </pre>
                    </div>

                    {job.result && (
                        <div style={{ marginTop: 'var(--spacing-lg)' }}>
                            <div className="form-label">Result</div>
                            <pre
                                style={{
                                    background: 'var(--bg-primary)',
                                    padding: 'var(--spacing-md)',
                                    borderRadius: 'var(--radius-md)',
                                    overflow: 'auto',
                                    fontSize: '0.875rem',
                                }}
                            >
                                {JSON.stringify(job.result, null, 2)}
                            </pre>
                        </div>
                    )}
                </div>

                {/* State History */}
                <div className="card">
                    <h3 className="card-title" style={{ marginBottom: 'var(--spacing-md)' }}>
                        State History
                    </h3>

                    <div className="timeline">
                        {history.map((entry) => (
                            <div key={entry.id} className="timeline-item">
                                <div className="timeline-status">
                                    <span className={`status-badge status-${entry.to_status}`}>
                                        {entry.to_status.replace('_', ' ')}
                                    </span>
                                </div>
                                <div className="timeline-time">{formatDate(entry.created_at)}</div>
                                {entry.reason && (
                                    <div className="timeline-reason">{entry.reason}</div>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </>
    );
}
