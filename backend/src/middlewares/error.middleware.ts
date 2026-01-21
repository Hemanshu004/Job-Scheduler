import { Request, Response, NextFunction } from 'express';

/**
 * Global error handler middleware
 */
export function errorHandler(
    error: Error,
    req: Request,
    res: Response,
    next: NextFunction
): void {
    console.error('Error:', error);

    // Don't leak error details in production
    const isDev = process.env.NODE_ENV === 'development';

    res.status(500).json({
        error: 'Internal server error',
        message: isDev ? error.message : undefined,
        stack: isDev ? error.stack : undefined,
    });
}
