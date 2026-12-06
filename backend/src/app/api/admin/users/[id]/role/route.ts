import { NextRequest, NextResponse } from 'next/server';
import { count, eq } from 'drizzle-orm';
import { db } from '@/db';
import { users, type UserRole } from '@/db/schema';

function isUserRole(value: unknown): value is UserRole {
  return value === 'patient' || value === 'doctor' || value === 'admin';
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  if (request.headers.get('x-user-role') !== 'admin') {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
  }

  const { id } = await params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    return NextResponse.json({ message: 'Invalid user ID' }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: 'Invalid JSON body' }, { status: 400 });
  }

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return NextResponse.json({ message: 'A JSON object is required' }, { status: 400 });
  }

  const role = (body as Record<string, unknown>).role;
  if (!isUserRole(role)) {
    return NextResponse.json(
      { message: 'Role must be patient, doctor, or admin' },
      { status: 400 },
    );
  }

  try {
    if (
      id === request.headers.get('x-user-id') &&
      role !== 'admin'
    ) {
      const [{ totalAdmins }] = await db
        .select({ totalAdmins: count() })
        .from(users)
        .where(eq(users.role, 'admin'));
      if (totalAdmins <= 1) {
        return NextResponse.json(
          { message: 'The last admin cannot remove their own admin role' },
          { status: 409 },
        );
      }
    }

    const [updatedUser] = await db
      .update(users)
      .set({ role, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning({
        id: users.id,
        email: users.email,
        name: users.name,
        role: users.role,
      });

    if (!updatedUser) {
      return NextResponse.json({ message: 'User not found' }, { status: 404 });
    }

    return NextResponse.json({ user: updatedUser });
  } catch (error) {
    console.error('User role update error:', error);
    return NextResponse.json({ message: 'Failed to update user role' }, { status: 500 });
  }
}
