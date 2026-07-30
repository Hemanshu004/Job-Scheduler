import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { pool } from '../config/database.js';
import { config } from '../config/index.js';

const SALT_ROUNDS = 12;

export class AuthService {
    /**
     * Create a new user account
     */
    async signup(email, password) {
        // Check if user already exists
        const existingUser = await this.findUserByEmail(email);
        if (existingUser) {
            throw new Error('User with this email already exists');
        }

        // Hash password
        const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

        // Insert user
        const result = await pool.query(
            `INSERT INTO users (email, password_hash) 
       VALUES ($1, $2) 
       RETURNING id, email, created_at, updated_at`,
            [email, passwordHash],
        );

        const user = result.rows[0];
        const token = this.generateToken(user.id, user.email);

        return {
            user: {
                id: user.id,
                email: user.email,
                created_at: user.created_at,
                updated_at: user.updated_at,
            },
            token,
        };
    }

    /**
     * Authenticate user and return JWT
     */
    async login(email, password) {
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
            },
            token,
        };
    }

    /**
     * Verify JWT and return payload
     */
    verifyToken(token) {
        try {
            const decoded = jwt.verify(token, config.jwt.secret);
            return decoded;
        } catch (error) {
            throw new Error('Invalid or expired token');
        }
    }

    /**
     * Find user by ID
     */
    async findUserById(id) {
        const result = await pool.query('SELECT * FROM users WHERE id = $1', [id]);
        return result.rows[0] || null;
    }

    /**
     * Find user by email
     */
    async findUserByEmail(email) {
        const result = await pool.query('SELECT * FROM users WHERE email = $1', [
            email.toLowerCase(),
        ]);
        return result.rows[0] || null;
    }

    /**
     * Generate JWT token
     */
    generateToken(userId, email) {
        const options = {
            expiresIn: config.jwt.expiresIn,
        };
        return jwt.sign({ userId, email }, config.jwt.secret, options);
    }
}

export const authService = new AuthService();
