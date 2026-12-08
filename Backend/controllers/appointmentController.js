import mongoose from 'mongoose';
import { APPOINTMENT_STATUSES } from '../config/constants.js';
import Appointment from '../models/Appointment.js';
import Doctor from '../models/Doctor.js';
import User from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

function generateAppointmentNo() {
  const randomDigits = Math.floor(1000 + Math.random() * 9000);
  const timeSuffix = Date.now().toString().slice(-3);
  return `APT-${timeSuffix}${randomDigits}`;
}

export const createAppointment = asyncHandler(async (req, res, next) => {
  const { doctorId, date, timeSlot, visitType } = req.body;

  const doctor = await Doctor.findById(doctorId);
  if (!doctor) {
    return next(new AppError('Doctor not found.', 404));
  }

  const conflict = await Appointment.findOne({
    doctor: doctor._id,
    date,
    timeSlot,
    status: { $ne: 'cancelled' },
  });

  if (conflict) {
    return next(
      new AppError('This time slot is already booked. Please choose another slot.', 409),
    );
  }

  const patient = await User.findById(req.user.id);
  const patientName = patient?.name || 'Patient';
  const fee =
    visitType === 'video'
      ? Math.round(doctor.consultationFee * 0.8)
      : doctor.consultationFee;

  const appointment = await Appointment.create({
    appointmentNo: generateAppointmentNo(),
    patient: req.user.id,
    doctor: doctor._id,
    doctorName: doctor.name,
    patientName,
    date,
    timeSlot,
    visitType,
    status: 'booked',
    fee,
  });

  return res.status(201).json({ appointment });
});

export const getMyAppointments = asyncHandler(async (req, res) => {
  const appointments = await Appointment.find({ patient: req.user.id }).sort({
    createdAt: -1,
  });
  return res.status(200).json({ appointments });
});

export const cancelAppointment = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return next(new AppError('Invalid appointment ID format.', 400));
  }

  const appointment = await Appointment.findById(id);
  if (!appointment) {
    return next(new AppError('Appointment not found.', 404));
  }

  if (appointment.patient.toString() !== req.user.id) {
    return next(
      new AppError('Forbidden: you can only cancel your own appointments.', 403),
    );
  }

  if (appointment.status === 'cancelled') {
    return next(new AppError('Appointment is already cancelled.', 400));
  }

  appointment.status = 'cancelled';
  await appointment.save();

  return res.status(200).json({ appointment });
});

export const updateAppointmentStatus = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  const { status } = req.body || {};

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return next(new AppError('Invalid appointment ID format.', 400));
  }

  if (!status || !APPOINTMENT_STATUSES.includes(status)) {
    return next(
      new AppError(
        `Invalid status. Allowed statuses: ${APPOINTMENT_STATUSES.join(', ')}.`,
        400,
      ),
    );
  }

  const appointment = await Appointment.findById(id);
  if (!appointment) {
    return next(new AppError('Appointment not found.', 404));
  }

  appointment.status = status;
  await appointment.save();

  return res.status(200).json({ appointment });
});
