import { and, eq } from 'drizzle-orm';
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { appointments, doctors, users } from '@/db/schema';

function isPositiveInteger(value: unknown): value is number | string {
  return (
    (typeof value === 'number' && Number.isSafeInteger(value) && value > 0) ||
    (typeof value === 'string' && /^[1-9]\d*$/.test(value) && Number.isSafeInteger(Number(value)))
  );
}

function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export async function GET(request: NextRequest) {
  const userId = request.headers.get('x-user-id');
  const role = request.headers.get('x-user-role');
  if (!userId || !role) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  try {
    if (role === 'doctor') {
      const rows = await db
        .select({
          id: appointments.id,
          doctorId: appointments.doctorId,
          patientName: users.name,
          doctorName: appointments.doctorName,
          specialty: appointments.specialty,
          date: appointments.date,
          time: appointments.time,
          type: appointments.type,
          status: appointments.status,
          location: appointments.location,
          notes: appointments.notes,
          createdAt: appointments.createdAt,
        })
        .from(appointments)
        .innerJoin(doctors, eq(appointments.doctorId, doctors.id))
        .innerJoin(users, eq(appointments.userId, users.id))
        .where(eq(doctors.userId, userId))
        .orderBy(appointments.date);
      return NextResponse.json({ data: rows });
    }

    const data = role === 'admin'
      ? await db.select().from(appointments).orderBy(appointments.date)
      : await db.select().from(appointments)
        .where(eq(appointments.userId, userId))
        .orderBy(appointments.date);
    return NextResponse.json({ data });
  } catch (error) {
    console.error('Appointment list error:', error);
    return NextResponse.json({ message: 'Failed to fetch appointments' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const userId = request.headers.get('x-user-id');
  const role = request.headers.get('x-user-role');
  if (!userId || !role) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }
  if (role !== 'patient') {
    return NextResponse.json({ message: 'Only patients can book appointments' }, { status: 403 });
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
  if (
    !isPositiveInteger(payload.doctorId) ||
    typeof payload.date !== 'string' ||
    !isValidDate(payload.date) ||
    typeof payload.time !== 'string' ||
    !payload.time.trim() ||
    payload.time.length > 20 ||
    typeof payload.type !== 'string' ||
    !payload.type.trim() ||
    payload.type.length > 50 ||
    (payload.notes !== undefined &&
      payload.notes !== null &&
      (typeof payload.notes !== 'string' || payload.notes.length > 5000))
  ) {
    return NextResponse.json({ message: 'Valid doctor, date, time, type, and notes are required' }, { status: 400 });
  }

  try {
    const doctorId = Number(payload.doctorId);
    const [doctor] = await db.select().from(doctors).where(eq(doctors.id, doctorId));
    if (!doctor) {
      return NextResponse.json({ message: 'Doctor not found' }, { status: 404 });
    }

    const [created] = await db.insert(appointments).values({
      userId,
      doctorId,
      doctorName: doctor.name,
      specialty: doctor.specialty,
      date: payload.date,
      time: payload.time.trim(),
      type: payload.type.trim(),
      status: 'pending',
      location: doctor.location,
      notes: typeof payload.notes === 'string' ? payload.notes.trim() || null : null,
    }).returning();

    return NextResponse.json({ data: created }, { status: 201 });
  } catch (error) {
    console.error('Appointment booking error:', error);
    return NextResponse.json({ message: 'Failed to book appointment' }, { status: 500 });
  }
}
