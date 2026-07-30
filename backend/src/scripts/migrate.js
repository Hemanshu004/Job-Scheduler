import fs from 'fs';
import path from 'path';
import { pool, testDatabaseConnection, closeDatabaseConnection } from '../config/database.js';

async function runMigrations() {
    console.log('🚀 Starting database migrations...\n');

    try {
        await testDatabaseConnection();

        const migrationsDir = path.join(import.meta.dirname, '../migrations');
        const migrationFiles = fs
            .readdirSync(migrationsDir)
            .filter((file) => file.endsWith('.sql'))
            .sort();

        for (const file of migrationFiles) {
            console.log(`📦 Running migration: ${file}`);
            const filePath = path.join(migrationsDir, file);
            const sql = fs.readFileSync(filePath, 'utf-8');

            await pool.query(sql);
            console.log(`✅ Completed: ${file}\n`);
        }

        console.log('🎉 All migrations completed successfully!');
    } catch (error) {
        console.error('❌ Migration failed:', error);
        process.exit(1);
    } finally {
        await closeDatabaseConnection();
    }
}

runMigrations();
