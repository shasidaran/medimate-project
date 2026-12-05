import { db } from './index';
import { doctors } from './schema';

const sampleDoctors = [
  { name: 'Dr. Weber Micheal', specialty: 'Neurology', rating: '5.0', experience: '12 years', location: 'Sample profile', availability: 'Availability to be confirmed', consultationFee: 85, languages: ['English'] },
  { name: 'Dr. Elizabeth Blackwell', specialty: 'Neurology', rating: '4.8', experience: '15 years', location: 'Sample profile', availability: 'Availability to be confirmed', consultationFee: 65, languages: ['English'] },
  { name: 'Dr. Luca Thompson', specialty: 'Cardiology', rating: '4.9', experience: '12 years', location: 'Sample profile', availability: 'Availability to be confirmed', consultationFee: 150, languages: ['English'] },
  { name: 'Dr. Sofia Martinez', specialty: 'Dermatology', rating: '4.7', experience: '10 years', location: 'Sample profile', availability: 'Availability to be confirmed', consultationFee: 180, languages: ['English'] },
  { name: 'Dr. Michael Chen', specialty: 'Paediatrics', rating: '4.9', experience: '12 years', location: 'Sample profile', availability: 'Availability to be confirmed', consultationFee: 120, languages: ['English'] },
  { name: 'Dr. Amara Osei', specialty: 'Oncology', rating: '4.9', experience: '14 years', location: 'Sample profile', availability: 'Availability to be confirmed', consultationFee: 190, languages: ['English'] },
  { name: 'Dr. James Park', specialty: 'Urology', rating: '4.6', experience: '9 years', location: 'Sample profile', availability: 'Availability to be confirmed', consultationFee: 110, languages: ['English'] },
  { name: 'Dr. Sarah Johnson', specialty: 'Radiology', rating: '4.8', experience: '15 years', location: 'Sample profile', availability: 'Availability to be confirmed', consultationFee: 150, languages: ['English'] },
];

async function seedDoctors() {
  const existingDoctors = await db.select({ name: doctors.name }).from(doctors);
  const existingNames = new Set(existingDoctors.map((doctor: { name: string }) => doctor.name));
  const missingDoctors = sampleDoctors.filter((doctor) => !existingNames.has(doctor.name));

  if (missingDoctors.length > 0) {
    await db.insert(doctors).values(missingDoctors);
  }

  console.log(`Doctor seed complete: ${missingDoctors.length} sample profiles added.`);
}

seedDoctors().catch((error) => {
  console.error('Doctor seed failed:', error);
  process.exit(1);
});
