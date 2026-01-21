import { Pool } from 'pg';
import { config } from './index';

export const pool = new Pool({
    host: config.database.host,
    port: config.database.port,
    database: config.database.name,
    user: config.database.user,
    password: config.database.password,
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 2000,
});

// Test connection on startup
export async function testDatabaseConnection(): Promise<void> {
    try {
        const client = await pool.connect();
        console.log('✅ Database connected successfully');
        client.release();
    } catch (error) {
        console.error('❌ Database connection failed:', error);
        throw error;
    }
}

// Graceful shutdown
export async function closeDatabaseConnection(): Promise<void> {
    await pool.end();
    console.log('Database connection pool closed');
}
