import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { jobsApi, CreateJobRequest } from '../services/api';

export default function CreateJobPage() {
    const navigate = useNavigate();
    const [type, setType] = useState('email');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    // Email payload
    const [emailTo, setEmailTo] = useState('');
    const [emailSubject, setEmailSubject] = useState('');
    const [emailBody, setEmailBody] = useState('');

    // Webhook payload
    const [webhookUrl, setWebhookUrl] = useState('');
    const [webhookBody, setWebhookBody] = useState('{}');

    // Report payload
    const [reportType, setReportType] = useState('sales');
    const [reportFormat, setReportFormat] = useState('json');

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            let payload;

            switch (type) {
                case 'email':
                    payload = { to: emailTo, subject: emailSubject, body: emailBody };
                    break;
                case 'webhook':
                    payload = { url: webhookUrl, body: JSON.parse(webhookBody) };
                    break;
                case 'report':
                    payload = { reportType, format: reportFormat };
                    break;
            }

            const request = { type, payload };
            const job = await jobsApi.create(request);
            navigate(`/jobs/${job.id}`);
        } catch (err) {
            const message = err instanceof Error ? err.message : 'Failed to create job';
            setError(message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            <div className="page-header">
                <h1 className="page-title">Create Job</h1>
                <p className="page-subtitle">Schedule a new background job</p>
            </div>

            <div className="card" style={{ maxWidth: '600px' }}>
                {error && <div className="error-message">{error}</div>}

                <form onSubmit={handleSubmit}>
                    {/* Job Type */}
                    <div className="form-group">
                        <label className="form-label">Job Type</label>
                        <select
                            className="form-select"
                            value={type}
                            onChange={(e) => setType(e.target.value)}
                        >
                            <option value="email">📧 Email</option>
                            <option value="webhook">🔗 Webhook</option>
                            <option value="report">📊 Report</option>
                        </select>
                    </div>

                    {/* Email Fields */}
                    {type === 'email' && (
                        <>
                            <div className="form-group">
                                <label className="form-label">To</label>
                                <input
                                    type="email"
                                    className="form-input"
                                    value={emailTo}
                                    onChange={(e) => setEmailTo(e.target.value)}
                                    placeholder="recipient@example.com"
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label className="form-label">Subject</label>
                                <input
                                    type="text"
                                    className="form-input"
                                    value={emailSubject}
                                    onChange={(e) => setEmailSubject(e.target.value)}
                                    placeholder="Email subject"
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label className="form-label">Body</label>
                                <textarea
                                    className="form-textarea"
                                    value={emailBody}
                                    onChange={(e) => setEmailBody(e.target.value)}
                                    placeholder="Email body content..."
                                    required
                                />
                            </div>
                        </>
                    )}

                    {/* Webhook Fields */}
                    {type === 'webhook' && (
                        <>
                            <div className="form-group">
                                <label className="form-label">URL</label>
                                <input
                                    type="url"
                                    className="form-input"
                                    value={webhookUrl}
                                    onChange={(e) => setWebhookUrl(e.target.value)}
                                    placeholder="https://api.example.com/webhook"
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label className="form-label">Body (JSON)</label>
                                <textarea
                                    className="form-textarea"
                                    value={webhookBody}
                                    onChange={(e) => setWebhookBody(e.target.value)}
                                    placeholder='{"key": "value"}'
                                    required
                                />
                            </div>
                        </>
                    )}

                    {/* Report Fields */}
                    {type === 'report' && (
                        <>
                            <div className="form-group">
                                <label className="form-label">Report Type</label>
                                <select
                                    className="form-select"
                                    value={reportType}
                                    onChange={(e) => setReportType(e.target.value)}
                                >
                                    <option value="sales">Sales Report</option>
                                    <option value="users">Users Report</option>
                                    <option value="analytics">Analytics Report</option>
                                </select>
                            </div>
                            <div className="form-group">
                                <label className="form-label">Format</label>
                                <select
                                    className="form-select"
                                    value={reportFormat}
                                    onChange={(e) => setReportFormat(e.target.value)}
                                >
                                    <option value="json">JSON</option>
                                    <option value="csv">CSV</option>
                                    <option value="pdf">PDF</option>
                                </select>
                            </div>
                        </>
                    )}

                    <div
                        style={{
                            display: 'flex',
                            gap: 'var(--spacing-md)',
                            marginTop: 'var(--spacing-lg)',
                        }}
                    >
                        <button type="submit" className="btn btn-primary" disabled={loading}>
                            {loading ? 'Creating...' : 'Create Job'}
                        </button>
                        <button
                            type="button"
                            className="btn btn-secondary"
                            onClick={() => navigate('/jobs')}
                        >
                            Cancel
                        </button>
                    </div>
                </form>
            </div>
        </>
    );
}
