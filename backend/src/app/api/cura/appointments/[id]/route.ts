import { and, eq, inArray } from 'drizzle-orm';
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { appointments, doctors } from '@/db/schema';

function parseAppointmentId(value: string): number | null {
  if (!/^[1-9]\d*$/.test(value)) return null;
  const id = Number(value);
  return Number.isSafeInteger(id) ? id : null;
}

function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const userId = request.headers.get('x-user-id');
  const role = request.headers.get('x-user-role');
  if (!userId || !role) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  const { id: rawId } = await params;
  const id = parseAppointmentId(rawId);
  if (id === null) {
    return NextResponse.json({ message: 'Invalid appointment ID' }, { status: 400 });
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

  const payload = body as Record<string, unknown>;
  if (role === 'doctor') {
    const status = payload.status;
    if (status !== 'accepted' && status !== 'rejected') {
      return NextResponse.json({ message: 'Doctors may accept or reject an appointment' }, { status: 400 });
    }

    try {
      const [doctor] = await db.select({ id: doctors.id })
        .from(doctors)
        .where(eq(doctors.userId, userId));
      if (!doctor) {
        return NextResponse.json({ message: 'No doctor profile is linked to this account' }, { status: 403 });
      }

      const [updated] = await db.update(appointments)
        .set({ status })
        .where(and(
          eq(appointments.id, id),
          eq(appointments.doctorId, doctor.id),
          eq(appointments.status, 'pending'),
        ))
        .returning();
      if (!updated) {
        return NextResponse.json({ message: 'Pending appointment not found for this doctor' }, { status: 404 });
      }
      return NextResponse.json({ data: updated });
    } catch (error) {
      console.error('Doctor appointment response error:', error);
      return NextResponse.json({ message: 'Failed to update appointment status' }, { status: 500 });
    }
  }

  if (role !== 'patient') {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
  }
  const update: { date?: string; time?: string; notes?: string | null } = {};
  if (payload.date !== undefined) {
    if (typeof payload.date !== 'string' || !isValidDate(payload.date)) {
      return NextResponse.json({ message: 'Date must use YYYY-MM-DD format' }, { status: 400 });
    }
    update.date = payload.date;
  }
  if (payload.time !== undefined) {
    if (typeof payload.time !== 'string' || !payload.time.trim() || payload.time.length > 20) {
      return NextResponse.json({ message: 'Time must be a non-empty string of at most 20 characters' }, { status: 400 });
    }
    update.time = payload.time.trim();
  }
  if (payload.notes !== undefined) {
    if (payload.notes !== null && (typeof payload.notes !== 'string' || payload.notes.length > 5000)) {
      return NextResponse.json({ message: 'Notes must be a string of at most 5000 characters' }, { status: 400 });
    }
    update.notes = typeof payload.notes === 'string' ? payload.notes.trim() || null : null;
  }
  if (Object.keys(update).length === 0) {
    return NextResponse.json({ message: 'No appointment changes provided' }, { status: 400 });
  }

  try {
    const [updated] = await db.update(appointments)
      .set(update)
      .where(and(
        eq(appointments.id, id),
        eq(appointments.userId, userId),
        eq(appointments.status, 'pending'),
      ))
      .returning();
    if (!updated) {
      return NextResponse.json({ message: 'Pending appointment not found for this patient' }, { status: 404 });
    }
    return NextResponse.json({ data: updated });
  } catch (error) {
    console.error('Appointment update error:', error);
    return NextResponse.json({ message: 'Failed to update appointment' }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const userId = request.headers.get('x-user-id');
  const role = request.headers.get('x-user-role');
  if (!userId || role !== 'patient') {
    return NextResponse.json({ message: 'Only authenticated patients can cancel appointments' }, { status: 403 });
  }

  const { id: rawId } = await params;
  const id = parseAppointmentId(rawId);
  if (id === null) {
    return NextResponse.json({ message: 'Invalid appointment ID' }, { status: 400 });
  }

  try {
    const [updated] = await db.update(appointments)
      .set({ status: 'cancelled' })
      .where(and(
        eq(appointments.id, id),
        eq(appointments.userId, userId),
        inArray(appointments.status, ['pending', 'accepted', 'upcoming']),
      ))
      .returning({ id: appointments.id });
    if (!updated) {
      return NextResponse.json({ message: 'Cancellable appointment not found for this patient' }, { status: 404 });
    }
    return NextResponse.json({ message: 'Appointment cancelled' });
  } catch (error) {
    console.error('Appointment cancellation error:', error);
    return NextResponse.json({ message: 'Failed to cancel appointment' }, { status: 500 });
  }
}
