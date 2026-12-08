import Doctor from '../models/Doctor.js';

export const DEFAULT_DOCTORS = [
  {
    name: 'Dr. Aarav Mehta',
    specialization: 'General Physician',
    consultationFee: 500,
    isAvailable: true,
    experience: 10,
    availability: 'Mon – Sat · 9:00 AM – 1:00 PM',
    location: 'Wing A · Room 101',
  },
  {
    name: 'Dr. Arjun Rao',
    specialization: 'Dermatologist',
    consultationFee: 900,
    isAvailable: true,
    experience: 9,
    availability: 'Mon, Wed, Fri · 10:00 AM – 4:00 PM',
    location: 'Wing B · Room 112',
  },
  {
    name: 'Dr. Meera Nair',
    specialization: 'Cardiologist',
    consultationFee: 1200,
    isAvailable: true,
    experience: 14,
    availability: 'Mon – Fri · 9:00 AM – 1:00 PM',
    location: 'Wing A · Room 204',
  },
  {
    name: 'Dr. Rohan Iyer',
    specialization: 'Orthopedic Surgeon',
    consultationFee: 1500,
    isAvailable: false,
    experience: 17,
    availability: 'On leave this week',
    location: 'Wing C · Room 301',
  },
];

export async function seedDoctorsIfEmpty() {
  const count = await Doctor.countDocuments();
  if (count === 0) {
    await Doctor.insertMany(DEFAULT_DOCTORS);
    console.log(`Seeded ${DEFAULT_DOCTORS.length} default doctors.`);
  }
}
