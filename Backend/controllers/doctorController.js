import mongoose from 'mongoose';
import Doctor from '../models/Doctor.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const UPDATABLE_FIELDS = [
  'name',
  'specialization',
  'consultationFee',
  'experience',
  'availability',
  'location',
];

export const getDoctors = asyncHandler(async (_req, res) => {
  const doctors = await Doctor.find().sort({ name: 1 });
  return res.status(200).json({ doctors });
});

export const updateDoctor = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return next(new AppError('Invalid doctor ID format.', 400));
  }

  const updates = {};
  for (const field of UPDATABLE_FIELDS) {
    if (req.body?.[field] !== undefined) {
      updates[field] = req.body[field];
    }
  }

  if (Object.keys(updates).length === 0) {
    return next(new AppError('No valid fields provided for update.', 400));
  }

  const doctor = await Doctor.findByIdAndUpdate(id, updates, {
    returnDocument: 'after',
    runValidators: true,
  });

  if (!doctor) {
    return next(new AppError('Doctor not found.', 404));
  }

  return res.status(200).json({ doctor });
});
