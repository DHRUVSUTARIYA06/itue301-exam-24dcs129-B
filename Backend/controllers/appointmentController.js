import mongoose from 'mongoose';
import { APPOINTMENT_STATUSES, STATUS_TRANSITIONS } from '../config/constants.js';
import { appointmentEvents } from '../events/appointmentEvents.js';
import Appointment from '../models/Appointment.js';
import Doctor from '../models/Doctor.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { CACHE_KEYS, cache } from '../utils/cache.js';

function generateAppointmentNo() {
  const randomDigits = Math.floor(100 + Math.random() * 900);
  return `MS${Date.now()}${randomDigits}`;
}

function toMidnightUTC(dateStr) {
  return new Date(`${String(dateStr).slice(0, 10)}T00:00:00.000Z`);
}

export const createAppointment = asyncHandler(async (req, res, next) => {
  const { doctorId, date, timeSlot, visitType = 'in-person' } = req.body;

  const doctor = await Doctor.findById(doctorId);
  if (!doctor || !doctor.isAvailable) {
    return next(
      new AppError(
        !doctor
          ? 'Doctor not found.'
          : 'Doctor is currently unavailable for booking.',
        400,
      ),
    );
  }

  const utcDate = toMidnightUTC(date);

  const conflict = await Appointment.findOne({
    doctorId: doctor._id,
    date: utcDate,
    timeSlot,
    status: { $ne: 'cancelled' },
  });

  if (conflict) {
    return next(
      new AppError('This time slot is already booked. Please choose another slot.', 409),
    );
  }

  const fee =
    visitType === 'video'
      ? Math.round(doctor.consultationFee * 0.8)
      : doctor.consultationFee;

  const appointment = await Appointment.create({
    appointmentNo: generateAppointmentNo(),
    patientId: req.user.id,
    doctorId: doctor._id,
    date: utcDate,
    timeSlot,
    visitType,
    fee,
    status: 'booked',
  });

  appointmentEvents.emit('appointment-booked', {
    appointmentNo: appointment.appointmentNo,
    doctorName: doctor.name,
    date: appointment.date instanceof Date ? appointment.date.toISOString().slice(0, 10) : String(appointment.date),
    timeSlot: appointment.timeSlot,
  });

  return res.status(201).json({ appointment });
});

export const getMyAppointments = asyncHandler(async (req, res) => {
  const appointments = await Appointment.find({ patientId: req.user.id })
    .sort({ date: -1, createdAt: -1 })
    .populate('doctorId', 'name specialization photoUrl averageRating totalRatings');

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

  if (appointment.patientId.toString() !== req.user.id) {
    return next(
      new AppError('Forbidden: you can only cancel your own appointments.', 403),
    );
  }

  if (appointment.status !== 'booked') {
    return next(
      new AppError(
        `Cannot cancel appointment with status '${appointment.status}'. Only booked appointments can be cancelled.`,
        400,
      ),
    );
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

  const doctor = await Doctor.findOne({ userId: req.user.id });
  if (!doctor) {
    return next(new AppError('Doctor profile not found for this account.', 404));
  }

  const appointment = await Appointment.findById(id);
  if (!appointment) {
    return next(new AppError('Appointment not found.', 404));
  }

  if (appointment.doctorId.toString() !== doctor._id.toString()) {
    return next(
      new AppError('Forbidden: you can only update appointments assigned to you.', 403),
    );
  }

  const expectedNextStatus = STATUS_TRANSITIONS[appointment.status];
  if (!expectedNextStatus || status !== expectedNextStatus) {
    return next(
      new AppError(
        `Invalid status transition from '${appointment.status}' to '${status}'.`,
        400,
      ),
    );
  }

  appointment.status = status;
  await appointment.save();

  return res.status(200).json({ appointment });
});

export const submitAppointmentReview = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  const { rating, review } = req.body || {};

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return next(new AppError('Invalid appointment ID format.', 400));
  }

  const numericRating = Number(rating);
  if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
    return next(new AppError('Rating must be an integer between 1 and 5.', 400));
  }

  const appointment = await Appointment.findById(id);
  if (!appointment) {
    return next(new AppError('Appointment not found.', 404));
  }

  if (appointment.patientId.toString() !== req.user.id) {
    return next(
      new AppError('Forbidden: you can only review your own appointments.', 403),
    );
  }

  if (appointment.status !== 'completed') {
    return next(
      new AppError('Only completed appointments can be rated.', 400),
    );
  }

  if (appointment.rating !== null && appointment.rating !== undefined) {
    return next(
      new AppError('A review has already been submitted for this appointment.', 409),
    );
  }

  appointment.rating = numericRating;
  appointment.review = review ? String(review).trim() : '';
  appointment.ratedAt = new Date();
  await appointment.save();

  const stats = await Appointment.aggregate([
    {
      $match: {
        doctorId: appointment.doctorId,
        rating: { $ne: null },
      },
    },
    {
      $group: {
        _id: '$doctorId',
        averageRating: { $avg: '$rating' },
        totalRatings: { $sum: 1 },
      },
    },
  ]);

  const summary = stats[0] || { averageRating: numericRating, totalRatings: 1 };
  const averageRating = Number(summary.averageRating.toFixed(1));
  const totalRatings = summary.totalRatings;

  await Doctor.findByIdAndUpdate(appointment.doctorId, {
    averageRating,
    totalRatings,
  });

  cache.del(CACHE_KEYS.DOCTORS_ALL);

  return res.status(200).json({
    appointment,
    doctorRating: {
      averageRating,
      totalRatings,
    },
  });
});
