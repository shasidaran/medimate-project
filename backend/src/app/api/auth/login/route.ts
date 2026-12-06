import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { users, userProfiles } from '@/db/schema';
import { verifyPassword, generateToken } from '@/lib/auth';
import { normalizeEmail } from '@/lib/auth-validation';
import { sql } from 'drizzle-orm';

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: 'Invalid JSON body' }, { status: 400 });
  }

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return NextResponse.json({ message: 'A JSON object is required' }, { status: 400 });
  }

  const { email: rawEmail, password } = body as Record<string, unknown>;
  const email = normalizeEmail(rawEmail);
  if (!email || typeof password !== 'string' || password.length === 0 || Buffer.byteLength(password, 'utf8') > 72) {
    return NextResponse.json({ message: 'Valid email and password are required' }, { status: 400 });
  }

  try {
    const [user] = await db.select().from(users).where(sql`lower(${users.email}) = ${email}`);
    if (!user) {
      return NextResponse.json({ message: 'Invalid email or password' }, { status: 401 });
    }

    const validPassword = await verifyPassword(password, user.passwordHash);
    if (!validPassword) {
      return NextResponse.json({ message: 'Invalid email or password' }, { status: 401 });
    }

    const token = generateToken(user.id, user.isGuest || false);

    return NextResponse.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        isGuest: user.isGuest,
        role: user.role,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json({ message: 'Login failed' }, { status: 500 });
  }
}
