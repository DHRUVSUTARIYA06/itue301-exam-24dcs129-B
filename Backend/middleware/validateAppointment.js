import mongoose from 'mongoose';
import { TIME_SLOTS, VISIT_TYPES } from '../config/constants.js';
import { AppError } from '../utils/AppError.js';

function isValidCalendarDate(dateStr) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const [year, month, day] = dateStr.split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

function getTodayISO() {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  const local = new Date(now.getTime() - offset * 60_000);
  return local.toISOString().slice(0, 10);
}

export function validateAppointment(req, _res, next) {
  const { doctorId, date, timeSlot, visitType } = req.body || {};

  if (!doctorId || !mongoose.Types.ObjectId.isValid(doctorId)) {
    return next(new AppError('Invalid doctorId. Must be a valid ObjectId.', 400));
  }

  if (!date || typeof date !== 'string' || !isValidCalendarDate(date)) {
    return next(new AppError('Invalid date. Expected YYYY-MM-DD format.', 400));
  }

  if (date < getTodayISO()) {
    return next(new AppError('Appointment date cannot be in the past.', 400));
  }

  if (!timeSlot || !TIME_SLOTS.includes(timeSlot)) {
    return next(
      new AppError(`Invalid timeSlot. Allowed slots: ${TIME_SLOTS.join(', ')}.`, 400),
    );
  }

  if (!visitType || !VISIT_TYPES.includes(visitType)) {
    return next(
      new AppError(`Invalid visitType. Allowed types: ${VISIT_TYPES.join(', ')}.`, 400),
    );
  }

  return next();
}
