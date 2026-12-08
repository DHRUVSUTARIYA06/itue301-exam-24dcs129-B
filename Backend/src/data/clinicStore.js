import { randomUUID } from 'node:crypto';

const DOCTORS = [
  {
    id: 'doc-1',
    name: 'Dr. Meera Nair',
    specialization: 'Cardiologist',
    consultationFee: 1200,
  },
  {
    id: 'doc-2',
    name: 'Dr. Arjun Rao',
    specialization: 'Dermatologist',
    consultationFee: 900,
  },
  {
    id: 'doc-3',
    name: 'Dr. Kavya Menon',
    specialization: 'Pediatrician',
    consultationFee: 750,
  },
  {
    id: 'doc-4',
    name: 'Dr. Rohan Iyer',
    specialization: 'Orthopedic Surgeon',
    consultationFee: 1500,
  },
  {
    id: 'doc-5',
    name: 'Dr. Ananya Gupta',
    specialization: 'Neurologist',
    consultationFee: 1800,
  },
];

let sequence = 1045;
const appointments = [
  {
    id: 'apt-seed-1042',
    appointmentNo: 'APT-1042',
    doctorId: 'doc-1',
    doctorName: 'Dr. Meera Nair',
    patientName: 'Aarav Sharma',
    date: '2026-12-15',
    timeSlot: '09:30',
    visitType: 'in-person',
    status: 'booked',
    fee: 1200,
  },
  {
    id: 'apt-seed-1039',
    appointmentNo: 'APT-1039',
    doctorId: 'doc-2',
    doctorName: 'Dr. Arjun Rao',
    patientName: 'Priya Verma',
    date: '2026-12-11',
    timeSlot: '11:00',
    visitType: 'video',
    status: 'checked-in',
    fee: 720,
  },
  {
    id: 'apt-seed-1031',
    appointmentNo: 'APT-1031',
    doctorId: 'doc-5',
    doctorName: 'Dr. Ananya Gupta',
    patientName: 'Rahul Desai',
    date: '2026-12-08',
    timeSlot: '12:00',
    visitType: 'in-person',
    status: 'in-consultation',
    fee: 1800,
  },
  {
    id: 'apt-seed-1018',
    appointmentNo: 'APT-1018',
    doctorId: 'doc-3',
    doctorName: 'Dr. Kavya Menon',
    patientName: 'Isha Kapoor',
    date: '2026-11-27',
    timeSlot: '10:00',
    visitType: 'in-person',
    status: 'completed',
    fee: 750,
  },
  {
    id: 'apt-seed-1009',
    appointmentNo: 'APT-1009',
    doctorId: 'doc-4',
    doctorName: 'Dr. Rohan Iyer',
    patientName: 'Vikram Singh',
    date: '2026-11-19',
    timeSlot: '15:00',
    visitType: 'video',
    status: 'cancelled',
    fee: 1200,
  },
  {
    id: 'apt-seed-1044',
    appointmentNo: 'APT-1044',
    doctorId: 'doc-1',
    doctorName: 'Dr. Meera Nair',
    patientName: 'Neha Bhatt',
    date: '2026-12-09',
    timeSlot: '10:30',
    visitType: 'video',
    status: 'checked-in',
    fee: 960,
  },
];

export function listDoctors() {
  return DOCTORS.map((doctor) => ({ ...doctor }));
}

export function findDoctor(doctorId) {
  return DOCTORS.find((doctor) => doctor.id === doctorId) || null;
}

export function listAppointments() {
  return appointments.map((appointment) => ({ ...appointment }));
}

export function findAppointment(id) {
  return appointments.find((appointment) => appointment.id === id) || null;
}

export function hasSlotConflict({ doctorId, date, timeSlot, excludeId }) {
  return appointments.some(
    (appointment) =>
      appointment.id !== excludeId &&
      appointment.doctorId === doctorId &&
      appointment.date === date &&
      appointment.timeSlot === timeSlot &&
      appointment.status !== 'cancelled',
  );
}

export function createAppointmentRecord({ doctor, date, timeSlot, visitType, patientName }) {
  sequence += 1;
  const fee =
    visitType === 'video'
      ? Math.round(doctor.consultationFee * 0.8)
      : doctor.consultationFee;

  const appointment = {
    id: randomUUID(),
    appointmentNo: `APT-${sequence}`,
    doctorId: doctor.id,
    doctorName: doctor.name,
    patientName: patientName || 'Patient',
    date,
    timeSlot,
    visitType,
    status: 'booked',
    fee,
  };

  appointments.unshift(appointment);
  return { ...appointment };
}

export function cancelAppointmentRecord(id) {
  const appointment = appointments.find((item) => item.id === id);
  if (!appointment) return null;
  appointment.status = 'cancelled';
  return { ...appointment };
}
