import { Request, Response, NextFunction } from 'express';
import { authService } from '../auth/auth.service';

/**
 * JWT Authentication Middleware
 * Validates Bearer token and attaches user to request
 */
export async function authMiddleware(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader) {
            res.status(401).json({ error: 'No authorization header provided' });
            return;
        }

        const parts = authHeader.split(' ');
        if (parts.length !== 2 || parts[0] !== 'Bearer') {
            res.status(401).json({ error: 'Invalid authorization format. Use: Bearer <token>' });
            return;
        }

        const token = parts[1];
        const payload = authService.verifyToken(token);

        // Attach user to request
        req.user = payload;
        next();
    } catch (error) {
        res.status(401).json({ error: 'Invalid or expired token' });
    }
}
