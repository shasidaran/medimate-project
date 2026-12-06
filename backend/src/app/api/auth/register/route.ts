import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { users, userProfiles } from '@/db/schema';
import { hashPassword, generateToken } from '@/lib/auth';
import { isRegistrationPasswordValid, normalizeEmail } from '@/lib/auth-validation';
import { eq } from 'drizzle-orm';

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

  const { email: rawEmail, password, name } = body as Record<string, unknown>;
  const email = normalizeEmail(rawEmail);
  if (!email) {
    return NextResponse.json({ message: 'A valid email address is required' }, { status: 400 });
  }
  if (!isRegistrationPasswordValid(password)) {
    return NextResponse.json(
      { message: 'Password must be at least 8 characters, include an uppercase letter, a number, and a special symbol, and be no more than 72 UTF-8 bytes' },
      { status: 400 },
    );
  }
  if (name !== undefined && typeof name !== 'string') {
    return NextResponse.json({ message: 'Name must be a string' }, { status: 400 });
  }

  try {
    const existingUser = await db.select().from(users).where(eq(users.email, email));
    if (existingUser.length > 0) {
      return NextResponse.json({ message: 'Email already registered' }, { status: 409 });
    }

    const passwordHash = await hashPassword(password);

    const [newUser] = await db.insert(users).values({
      email,
      passwordHash,
      name: typeof name === 'string' && name.trim() ? name.trim() : null,
    }).returning();

    await db.insert(userProfiles).values({ userId: newUser.id });

    const token = generateToken(newUser.id, false);

    return NextResponse.json({
      token,
      user: {
        id: newUser.id,
        email: newUser.email,
        name: newUser.name,
        isGuest: newUser.isGuest,
        role: newUser.role,
        onboardingCompleted: false,
      },
    }, { status: 201 });
  } catch (error) {
    console.error('Registration error:', error);
    return NextResponse.json({ message: 'Registration failed' }, { status: 500 });
  }
}
