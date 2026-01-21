import { Request, Response, NextFunction } from 'express';
import { authService, AuthPayload } from './auth.service';

// Extend Express Request type
declare global {
    namespace Express {
        interface Request {
            user?: AuthPayload;
        }
    }
}

export class AuthController {
    /**
     * POST /auth/signup
     * Create a new user account
     */
    async signup(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { email, password } = req.body;

            // Validation
            if (!email || !password) {
                res.status(400).json({ error: 'Email and password are required' });
                return;
            }

            if (password.length < 6) {
                res.status(400).json({ error: 'Password must be at least 6 characters' });
                return;
            }

            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(email)) {
                res.status(400).json({ error: 'Invalid email format' });
                return;
            }

            const result = await authService.signup(email.toLowerCase(), password);
            res.status(201).json(result);
        } catch (error) {
            if (error instanceof Error && error.message.includes('already exists')) {
                res.status(409).json({ error: error.message });
                return;
            }
            next(error);
        }
    }

    /**
     * POST /auth/login
     * Authenticate user and return JWT
     */
    async login(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { email, password } = req.body;

            if (!email || !password) {
                res.status(400).json({ error: 'Email and password are required' });
                return;
            }

            const result = await authService.login(email.toLowerCase(), password);
            res.json(result);
        } catch (error) {
            if (error instanceof Error && error.message.includes('Invalid')) {
                res.status(401).json({ error: error.message });
                return;
            }
            next(error);
        }
    }

    /**
     * GET /auth/me
     * Get current user info (protected)
     */
    async me(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            if (!req.user) {
                res.status(401).json({ error: 'Not authenticated' });
                return;
            }

            const user = await authService.findUserById(req.user.userId);
            if (!user) {
                res.status(404).json({ error: 'User not found' });
                return;
            }

            res.json({
                id: user.id,
                email: user.email,
                created_at: user.created_at,
            });
        } catch (error) {
            next(error);
        }
    }
}

export const authController = new AuthController();
