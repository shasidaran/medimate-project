import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const DEVELOPMENT_JWT_SECRET = 'dev-secret-change-in-production-min-32-chars';
const SALT_ROUNDS = 10;

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (process.env.NODE_ENV === 'production' && (!secret || secret.length < 32)) {
    throw new Error('JWT_SECRET must be configured with at least 32 characters in production');
  }
  return secret || DEVELOPMENT_JWT_SECRET;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function generateToken(userId: string, isGuest: boolean): string {
  return jwt.sign({ userId, isGuest }, getJwtSecret(), { expiresIn: '7d' });
}

export function verifyToken(token: string): { userId: string; isGuest: boolean } | null {
  try {
    return jwt.verify(token, getJwtSecret()) as { userId: string; isGuest: boolean };
  } catch (error) {
    console.error('JWT verify error:', error instanceof Error ? error.message : error);
    return null;
  }
}
