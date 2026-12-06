import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { doctors } from '@/db/schema';

export async function GET() {
  try {
    const data = await db.select({
      id: doctors.id,
      name: doctors.name,
      specialty: doctors.specialty,
      rating: doctors.rating,
      experience: doctors.experience,
      location: doctors.location,
      availability: doctors.availability,
      consultationFee: doctors.consultationFee,
      languages: doctors.languages,
    }).from(doctors).orderBy(doctors.name);
    return NextResponse.json({ data });
  } catch (error) {
    console.error('Doctor list error:', error);
    return NextResponse.json({ message: 'Failed to fetch doctors' }, { status: 500 });
  }
}
