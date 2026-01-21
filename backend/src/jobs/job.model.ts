/**
 * Job Types and Models
 * Defines the core job interfaces and state machine
 */

export type JobType = 'email' | 'webhook' | 'report';

export type JobStatus =
    | 'created'
    | 'queued'
    | 'running'
    | 'completed'
    | 'failed'
    | 'retrying'
    | 'dead_letter'
    | 'cancelled';

/**
 * Job State Machine Transitions
 * Defines valid state transitions
 */
export const VALID_TRANSITIONS: Record<JobStatus, JobStatus[]> = {
    created: ['queued', 'cancelled'],
    queued: ['running', 'cancelled'],
    running: ['completed', 'failed'],
    completed: [], // Terminal state
    failed: ['retrying', 'dead_letter'],
    retrying: ['queued'],
    dead_letter: ['queued'], // Manual retry allowed
    cancelled: [], // Terminal state
};

/**
 * Validate if a state transition is allowed
 */
export function isValidTransition(from: JobStatus, to: JobStatus): boolean {
    return VALID_TRANSITIONS[from].includes(to);
}

/**
 * Email Job Payload
 */
export interface EmailJobPayload {
    to: string;
    subject: string;
    body: string;
    html?: string;
}

/**
 * Webhook Job Payload
 */
export interface WebhookJobPayload {
    url: string;
    method?: 'POST' | 'PUT' | 'PATCH';
    headers?: Record<string, string>;
    body: Record<string, unknown>;
    timeout?: number;
}

/**
 * Report Job Payload
 */
export interface ReportJobPayload {
    reportType: string;
    parameters?: Record<string, unknown>;
    format?: 'json' | 'csv' | 'pdf';
}

export type JobPayload = EmailJobPayload | WebhookJobPayload | ReportJobPayload;

/**
 * Job Database Model
 */
export interface Job {
    id: string;
    user_id: string;
    type: JobType;
    payload: JobPayload;
    status: JobStatus;
    priority: number;
    attempts: number;
    max_attempts: number;
    scheduled_at: Date | null;
    started_at: Date | null;
    completed_at: Date | null;
    failed_at: Date | null;
    failure_reason: string | null;
    result: Record<string, unknown> | null;
    idempotency_key: string | null;
    created_at: Date;
    updated_at: Date;
}

/**
 * Job State History Entry
 */
export interface JobStateHistory {
    id: string;
    job_id: string;
    from_status: JobStatus | null;
    to_status: JobStatus;
    reason: string | null;
    metadata: Record<string, unknown> | null;
    created_at: Date;
}

/**
 * Create Job Request DTO
 */
export interface CreateJobRequest {
    type: JobType;
    payload: JobPayload;
    scheduled_at?: string;
    max_attempts?: number;
    priority?: number;
    idempotency_key?: string;
}

/**
 * Job Filters for listing
 */
export interface JobFilters {
    status?: JobStatus;
    type?: JobType;
    limit?: number;
    offset?: number;
}
