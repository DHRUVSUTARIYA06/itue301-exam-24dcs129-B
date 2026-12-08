import Doctor from '../models/Doctor.js';

const DEFAULT_DOCTORS = [
  {
    name: 'Dr. Meera Nair',
    specialization: 'Cardiologist',
    consultationFee: 1200,
    experience: 14,
    availability: 'Mon – Fri · 9:00 AM – 1:00 PM',
    location: 'Wing A · Room 204',
  },
  {
    name: 'Dr. Arjun Rao',
    specialization: 'Dermatologist',
    consultationFee: 900,
    experience: 9,
    availability: 'Mon, Wed, Fri · 10:00 AM – 4:00 PM',
    location: 'Wing B · Room 112',
  },
  {
    name: 'Dr. Kavya Menon',
    specialization: 'Pediatrician',
    consultationFee: 750,
    experience: 11,
    availability: 'Tue – Sat · 9:00 AM – 12:30 PM',
    location: 'Wing A · Room 108',
  },
  {
    name: 'Dr. Rohan Iyer',
    specialization: 'Orthopedic Surgeon',
    consultationFee: 1500,
    experience: 17,
    availability: 'Mon – Thu · 2:00 PM – 6:00 PM',
    location: 'Wing C · Room 301',
  },
  {
    name: 'Dr. Ananya Gupta',
    specialization: 'Neurologist',
    consultationFee: 1800,
    experience: 12,
    availability: 'Mon – Fri · 11:00 AM – 3:00 PM',
    location: 'Wing B · Room 215',
  },
];

export async function seedDoctorsIfEmpty() {
  const count = await Doctor.countDocuments();
  if (count === 0) {
    await Doctor.insertMany(DEFAULT_DOCTORS);
    console.log(`Seeded ${DEFAULT_DOCTORS.length} default doctors.`);
  }
}
