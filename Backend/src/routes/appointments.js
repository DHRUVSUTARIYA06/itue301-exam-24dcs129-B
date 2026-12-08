import { Router } from 'express';
import requireAuth from '../middleware/requireAuth.js';
import {
  cancelAppointmentRecord,
  createAppointmentRecord,
  findAppointment,
  findDoctor,
  hasSlotConflict,
  listAppointments,
} from '../data/clinicStore.js';

const router = Router();

router.use(requireAuth);

router.get('/my', (_req, res) => {
  res.json({ appointments: listAppointments() });
});

router.post('/', (req, res) => {
  const { doctorId, date, timeSlot, visitType } = req.body || {};

  if (!doctorId || !date || !timeSlot || !visitType) {
    return res.status(400).json({
      error: 'doctorId, date, timeSlot and visitType are required.',
    });
  }

  const doctor = findDoctor(doctorId);
  if (!doctor) {
    return res.status(404).json({ error: 'Doctor not found.' });
  }

  if (!['in-person', 'video'].includes(visitType)) {
    return res.status(400).json({ error: 'visitType must be in-person or video.' });
  }

  if (hasSlotConflict({ doctorId, date, timeSlot })) {
    return res.status(409).json({
      error: 'This time slot is already booked. Please choose another slot.',
    });
  }

  const appointment = createAppointmentRecord({
    doctor,
    date,
    timeSlot,
    visitType,
  });

  return res.status(201).json({ appointment });
});

router.patch('/:id/cancel', (req, res) => {
  const existing = findAppointment(req.params.id);
  if (!existing) {
    return res.status(404).json({ error: 'Appointment not found.' });
  }

  const appointment = cancelAppointmentRecord(req.params.id);
  return res.json({ appointment });
});

export default router;
