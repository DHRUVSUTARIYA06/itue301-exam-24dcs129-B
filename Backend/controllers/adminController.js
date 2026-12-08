import Appointment from '../models/Appointment.js';
import Doctor from '../models/Doctor.js';
import User from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';

function getTodayUTCRange() {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  const local = new Date(now.getTime() - offset * 60_000);
  const todayStr = local.toISOString().slice(0, 10);
  const start = new Date(`${todayStr}T00:00:00.000Z`);
  const end = new Date(`${todayStr}T23:59:59.999Z`);
  return { start, end, todayStr };
}

export const getAdminOverview = asyncHandler(async (_req, res) => {
  const { start, end } = getTodayUTCRange();

  const [
    totalAppointments,
    todayAppointmentsCount,
    totalDoctors,
    totalPatients,
    todayAppointments,
    allAppointments,
  ] = await Promise.all([
    Appointment.countDocuments(),
    Appointment.countDocuments({ date: { $gte: start, $lte: end } }),
    Doctor.countDocuments(),
    User.countDocuments({ role: 'patient' }),
    Appointment.find({ date: { $gte: start, $lte: end } })
      .sort({ timeSlot: 1 })
      .populate('patientId', 'name phone')
      .populate('doctorId', 'name specialization'),
    Appointment.find()
      .sort({ date: -1, createdAt: -1 })
      .limit(50)
      .populate('patientId', 'name phone')
      .populate('doctorId', 'name specialization'),
  ]);

  return res.status(200).json({
    stats: {
      totalAppointments,
      todayAppointments: todayAppointmentsCount,
      totalDoctors,
      totalPatients,
    },
    todayAppointments,
    allAppointments,
  });
});
