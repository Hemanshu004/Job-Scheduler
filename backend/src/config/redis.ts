import Redis from 'ioredis';
import { config } from './index';

// Redis connection options for BullMQ
export const redisOptions = {
    host: config.redis.host,
    port: config.redis.port,
    maxRetriesPerRequest: null as null, // Required for BullMQ
    enableReadyCheck: false,
};

export const redisConnection = new Redis(redisOptions);

redisConnection.on('connect', () => {
    console.log('✅ Redis connected successfully');
});

redisConnection.on('error', (error) => {
    console.error('❌ Redis connection error:', error);
});

// For BullMQ, return connection options object instead of Redis instance
export function getRedisOptions() {
    return {
        host: config.redis.host,
        port: config.redis.port,
        maxRetriesPerRequest: null as null,
        enableReadyCheck: false,
    };
}

export async function closeRedisConnection(): Promise<void> {
    await redisConnection.quit();
    console.log('Redis connection closed');
}

