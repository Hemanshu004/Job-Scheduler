import bcrypt from 'bcrypt';
import jwt, { SignOptions } from 'jsonwebtoken';
import { pool } from '../config/database';
import { config } from '../config';

export interface User {
    id: string;
    email: string;
    password_hash: string;
    created_at: Date;
    updated_at: Date;
}

export interface AuthPayload {
    userId: string;
    email: string;
}

export interface AuthResponse {
    user: Omit<User, 'password_hash'>;
    token: string;
}

const SALT_ROUNDS = 12;

export class AuthService {
    /**
     * Create a new user account
     */
    async signup(email: string, password: string): Promise<AuthResponse> {
        // Check if user already exists
        const existingUser = await this.findUserByEmail(email);
        if (existingUser) {
            throw new Error('User with this email already exists');
        }

        // Hash password
        const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

        // Insert user
        const result = await pool.query<User>(
            `INSERT INTO users (email, password_hash) 
       VALUES ($1, $2) 
       RETURNING id, email, created_at, updated_at`,
            [email, passwordHash]
        );

        const user = result.rows[0];
        const token = this.generateToken(user.id, user.email);

        return {
            user: {
                id: user.id,
                email: user.email,
                created_at: user.created_at,
                updated_at: user.updated_at,
            } as Omit<User, 'password_hash'>,
            token,
        };
    }

    /**
     * Authenticate user and return JWT
     */
    async login(email: string, password: string): Promise<AuthResponse> {
        const user = await this.findUserByEmail(email);
        if (!user) {
            throw new Error('Invalid email or password');
        }

        const isValidPassword = await bcrypt.compare(password, user.password_hash);
        if (!isValidPassword) {
            throw new Error('Invalid email or password');
        }

        const token = this.generateToken(user.id, user.email);

        return {
            user: {
                id: user.id,
                email: user.email,
                created_at: user.created_at,
                updated_at: user.updated_at,
            } as Omit<User, 'password_hash'>,
            token,
        };
    }

    /**
     * Verify JWT and return payload
     */
    verifyToken(token: string): AuthPayload {
        try {
            const decoded = jwt.verify(token, config.jwt.secret) as AuthPayload;
            return decoded;
        } catch (error) {
            throw new Error('Invalid or expired token');
        }
    }

    /**
     * Find user by ID
     */
    async findUserById(id: string): Promise<User | null> {
        const result = await pool.query<User>(
            'SELECT * FROM users WHERE id = $1',
            [id]
        );
        return result.rows[0] || null;
    }

    /**
     * Find user by email
     */
    private async findUserByEmail(email: string): Promise<User | null> {
        const result = await pool.query<User>(
            'SELECT * FROM users WHERE email = $1',
            [email.toLowerCase()]
        );
        return result.rows[0] || null;
    }

    /**
     * Generate JWT token
     */
    private generateToken(userId: string, email: string): string {
        const options: SignOptions = {
            expiresIn: config.jwt.expiresIn as SignOptions['expiresIn'],
        };
        return jwt.sign(
            { userId, email } as AuthPayload,
            config.jwt.secret,
            options
        );
    }
}

export const authService = new AuthService();
