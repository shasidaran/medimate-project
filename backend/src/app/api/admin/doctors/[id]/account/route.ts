import { and, eq, isNull, sql } from 'drizzle-orm';
import type { PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import * as schema from '@/db/schema';
import { doctors, users } from '@/db/schema';
import { normalizeEmail } from '@/lib/auth-validation';

type DatabaseTransaction = Parameters<
  Parameters<PostgresJsDatabase<typeof schema>['transaction']>[0]
>[0];

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  if (request.headers.get('x-user-role') !== 'admin') {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
  }

  const { id: rawId } = await params;
  if (!/^[1-9]\d*$/.test(rawId) || !Number.isSafeInteger(Number(rawId))) {
    return NextResponse.json({ message: 'Invalid doctor ID' }, { status: 400 });
  }
  const doctorId = Number(rawId);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: 'Invalid JSON body' }, { status: 400 });
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return NextResponse.json({ message: 'A JSON object is required' }, { status: 400 });
  }

  const email = normalizeEmail((body as Record<string, unknown>).email);
  if (!email) {
    return NextResponse.json({ message: 'A valid account email is required' }, { status: 400 });
  }

  try {
    const [doctor] = await db.select().from(doctors).where(eq(doctors.id, doctorId));
    if (!doctor) {
      return NextResponse.json({ message: 'Doctor listing not found' }, { status: 404 });
    }
    if (doctor.userId) {
      return NextResponse.json({ message: 'A user account is already linked to this doctor listing' }, { status: 409 });
    }

    const [account] = await db.select().from(users).where(sql`lower(${users.email}) = ${email}`);
    if (!account || account.isGuest) {
      return NextResponse.json({ message: 'Registered non-guest account not found' }, { status: 404 });
    }
    if (account.role === 'admin') {
      return NextResponse.json({ message: 'Admin accounts cannot be linked as doctor accounts' }, { status: 409 });
    }

    const [linkedDoctor] = await db.select({ id: doctors.id })
      .from(doctors)
      .where(eq(doctors.userId, account.id));
    if (linkedDoctor) {
      return NextResponse.json({ message: 'This account is already linked to a doctor listing' }, { status: 409 });
    }

    const result = await db.transaction(async (transaction: DatabaseTransaction) => {
      const [updatedDoctor] = await transaction.update(doctors)
        .set({ userId: account.id })
        .where(and(eq(doctors.id, doctorId), isNull(doctors.userId)))
        .returning({ id: doctors.id, name: doctors.name });
      if (!updatedDoctor) {
        return null;
      }

      const [updatedUser] = await transaction.update(users)
        .set({ role: 'doctor', updatedAt: new Date() })
        .where(eq(users.id, account.id))
        .returning({ id: users.id, email: users.email, role: users.role });

      return updatedUser ? { doctor: updatedDoctor, user: updatedUser } : null;
    });

    if (!result) {
      return NextResponse.json({ message: 'Doctor listing or account changed; retry the request' }, { status: 409 });
    }
    return NextResponse.json(result);
  } catch (error) {
    console.error('Doctor account linking error:', error);
    return NextResponse.json({ message: 'Failed to link doctor account' }, { status: 500 });
  }
}
