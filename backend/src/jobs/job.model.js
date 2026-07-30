/**
 * Job Types and Models
 * Defines the core job interfaces and state machine
 */

/**
 * Job State Machine Transitions
 * Defines valid state transitions
 */
export const VALID_TRANSITIONS = {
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
export function isValidTransition(from, to) {
    return VALID_TRANSITIONS[from].includes(to);
}

/**
 * Email Job Payload
 */

/**
 * Webhook Job Payload
 */

/**
 * Report Job Payload
 */

/**
 * Job Database Model
 */

/**
 * Job State History Entry
 */

/**
 * Create Job Request DTO
 */

/**
 * Job Filters for listing
 */
