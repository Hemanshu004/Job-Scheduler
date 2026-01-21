import bcrypt from 'bcrypt';
import { pool, testDatabaseConnection, closeDatabaseConnection } from '../config/database';
import { JobType, JobStatus } from '../jobs/job.model';

async function seed(): Promise<void> {
    console.log('🌱 Starting database seed...\n');

    try {
        await testDatabaseConnection();

        // Create demo user
        const email = 'demo@example.com';
        const password = 'demo123';
        const passwordHash = await bcrypt.hash(password, 12);

        const userResult = await pool.query(
            `INSERT INTO users (email, password_hash) 
       VALUES ($1, $2)
       ON CONFLICT (email) DO UPDATE SET email = $1
       RETURNING id, email`,
            [email, passwordHash]
        );

        const user = userResult.rows[0];
        console.log(`✅ Demo user created: ${user.email}`);
        console.log(`   Password: ${password}\n`);

        // Create sample jobs
        const sampleJobs = [
            // Email jobs
            {
                type: 'email' as JobType,
                status: 'completed' as JobStatus,
                payload: { to: 'user1@test.com', subject: 'Welcome!', body: 'Welcome to our platform' },
            },
            {
                type: 'email' as JobType,
                status: 'completed' as JobStatus,
                payload: { to: 'user2@test.com', subject: 'Newsletter', body: 'Monthly newsletter content' },
            },
            {
                type: 'email' as JobType,
                status: 'failed' as JobStatus,
                payload: { to: 'invalid@test.com', subject: 'Test', body: 'This one failed' },
                failure_reason: 'SMTP connection refused',
            },
            // Webhook jobs
            {
                type: 'webhook' as JobType,
                status: 'completed' as JobStatus,
                payload: { url: 'https://httpbin.org/post', body: { event: 'user.created', data: { id: 1 } } },
            },
            {
                type: 'webhook' as JobType,
                status: 'dead_letter' as JobStatus,
                payload: { url: 'https://invalid.endpoint/webhook', body: { event: 'test' } },
                failure_reason: 'Max retries exceeded - Connection timeout',
                attempts: 3,
            },
            // Report jobs
            {
                type: 'report' as JobType,
                status: 'completed' as JobStatus,
                payload: { reportType: 'sales', format: 'pdf' },
                result: { pages: 15, generatedAt: new Date().toISOString() },
            },
            {
                type: 'report' as JobType,
                status: 'running' as JobStatus,
                payload: { reportType: 'analytics', format: 'json' },
            },
            {
                type: 'report' as JobType,
                status: 'queued' as JobStatus,
                payload: { reportType: 'users', format: 'csv' },
            },
        ];

        for (const job of sampleJobs) {
            const result = await pool.query(
                `INSERT INTO jobs (user_id, type, payload, status, failure_reason, attempts, result)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING id, type, status`,
                [
                    user.id,
                    job.type,
                    JSON.stringify(job.payload),
                    job.status,
                    job.failure_reason || null,
                    job.attempts || 1,
                    job.result ? JSON.stringify(job.result) : null,
                ]
            );

            console.log(`✅ Created ${job.type} job: ${result.rows[0].id} (${job.status})`);

            // Add state history
            await pool.query(
                `INSERT INTO job_state_history (job_id, from_status, to_status, reason)
         VALUES ($1, NULL, $2, $3)`,
                [result.rows[0].id, 'created', 'Job created']
            );

            if (job.status !== 'created') {
                await pool.query(
                    `INSERT INTO job_state_history (job_id, from_status, to_status, reason)
           VALUES ($1, 'created', $2, $3)`,
                    [result.rows[0].id, job.status, `Transitioned to ${job.status}`]
                );
            }
        }

        console.log(`\n🎉 Seed completed! Created ${sampleJobs.length} sample jobs.`);
        console.log('\n📝 Login credentials:');
        console.log(`   Email: ${email}`);
        console.log(`   Password: ${password}`);

    } catch (error) {
        console.error('❌ Seed failed:', error);
        process.exit(1);
    } finally {
        await closeDatabaseConnection();
    }
}

seed();
