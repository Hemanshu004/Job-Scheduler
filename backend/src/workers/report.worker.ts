import { Job } from 'bullmq';
import { BaseWorker } from './worker.base';
import { JobData } from '../queues/job.producer';
import { QUEUE_NAMES } from '../queues/queue.manager';
import { ReportJobPayload } from '../jobs/job.model';

export class ReportWorker extends BaseWorker {
    constructor() {
        // Lower concurrency for heavy reports
        super(QUEUE_NAMES.report, 'report', 2);
        console.log('📊 Report worker started');
    }

    protected async process(job: Job<JobData>): Promise<unknown> {
        const payload = job.data.payload as ReportJobPayload;

        console.log(`📊 Generating report: ${payload.reportType}`);
        console.log(`   Format: ${payload.format || 'json'}`);

        // Simulate heavy computation (5-10 seconds)
        const processingTime = 5000 + Math.random() * 5000;
        console.log(`📊 Estimated processing time: ${(processingTime / 1000).toFixed(1)}s`);

        await this.simulateHeavyComputation(processingTime, job);

        // Generate mock report data
        const report = this.generateMockReport(payload);

        return {
            reportType: payload.reportType,
            format: payload.format || 'json',
            processingTimeMs: processingTime,
            generatedAt: new Date().toISOString(),
            data: report,
        };
    }

    private async simulateHeavyComputation(durationMs: number, job: Job<JobData>): Promise<void> {
        const steps = 10;
        const stepDuration = durationMs / steps;

        for (let i = 1; i <= steps; i++) {
            await new Promise(resolve => setTimeout(resolve, stepDuration));

            // Update job progress
            await job.updateProgress(i * 10);
            console.log(`📊 Report progress: ${i * 10}%`);
        }
    }

    private generateMockReport(payload: ReportJobPayload): Record<string, unknown> {
        switch (payload.reportType) {
            case 'sales':
                return this.generateSalesReport(payload.parameters);
            case 'users':
                return this.generateUsersReport(payload.parameters);
            case 'analytics':
                return this.generateAnalyticsReport(payload.parameters);
            default:
                return this.generateGenericReport(payload);
        }
    }

    private generateSalesReport(params?: Record<string, unknown>): Record<string, unknown> {
        return {
            type: 'sales',
            period: params?.period || 'monthly',
            totalSales: Math.floor(Math.random() * 1000000),
            transactions: Math.floor(Math.random() * 10000),
            averageOrderValue: Math.floor(Math.random() * 500),
            topProducts: [
                { name: 'Product A', sales: 1500 },
                { name: 'Product B', sales: 1200 },
                { name: 'Product C', sales: 900 },
            ],
            byRegion: {
                north: Math.floor(Math.random() * 250000),
                south: Math.floor(Math.random() * 250000),
                east: Math.floor(Math.random() * 250000),
                west: Math.floor(Math.random() * 250000),
            },
        };
    }

    private generateUsersReport(params?: Record<string, unknown>): Record<string, unknown> {
        return {
            type: 'users',
            totalUsers: Math.floor(Math.random() * 100000),
            activeUsers: Math.floor(Math.random() * 50000),
            newUsersThisMonth: Math.floor(Math.random() * 5000),
            churnRate: (Math.random() * 10).toFixed(2) + '%',
            byPlan: {
                free: Math.floor(Math.random() * 50000),
                basic: Math.floor(Math.random() * 30000),
                premium: Math.floor(Math.random() * 15000),
                enterprise: Math.floor(Math.random() * 5000),
            },
        };
    }

    private generateAnalyticsReport(params?: Record<string, unknown>): Record<string, unknown> {
        return {
            type: 'analytics',
            pageViews: Math.floor(Math.random() * 10000000),
            uniqueVisitors: Math.floor(Math.random() * 1000000),
            bounceRate: (30 + Math.random() * 40).toFixed(2) + '%',
            avgSessionDuration: Math.floor(120 + Math.random() * 300) + 's',
            topPages: [
                { path: '/', views: 500000 },
                { path: '/products', views: 250000 },
                { path: '/about', views: 100000 },
            ],
        };
    }

    private generateGenericReport(payload: ReportJobPayload): Record<string, unknown> {
        return {
            type: payload.reportType,
            parameters: payload.parameters,
            recordCount: Math.floor(Math.random() * 10000),
            summary: 'Generic report generated successfully',
            metadata: {
                version: '1.0',
                format: payload.format || 'json',
            },
        };
    }
}

export const reportWorker = new ReportWorker();
