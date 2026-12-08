import fs from 'node:fs/promises';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import Appointment from '../models/Appointment.js';
import Doctor from '../models/Doctor.js';
import User from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { CACHE_KEYS, cache } from '../utils/cache.js';

const UPDATABLE_FIELDS = [
  'name',
  'specialization',
  'consultationFee',
  'isAvailable',
  'experience',
  'availability',
  'location',
];

async function cleanupUploadedFile(file) {
  if (file?.path) {
    await fs.unlink(file.path).catch(() => {});
  }
}

function signDoctorToken(user) {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new AppError('Server authentication configuration error.', 500);
  }
  return jwt.sign(
    { id: user._id.toString(), role: 'doctor' },
    secret,
    { expiresIn: '1h' },
  );
}

export const registerDoctor = asyncHandler(async (req, res, next) => {
  const {
    name,
    email,
    password,
    phone,
    specialization,
    consultationFee,
    availability,
    location,
    experience,
    isAvailable,
  } = req.body || {};

  if (!name || !email || !password || !phone || !specialization || consultationFee === undefined) {
    await cleanupUploadedFile(req.file);
    return next(
      new AppError(
        'name, email, password, phone, specialization and consultationFee are required.',
        400,
      ),
    );
  }

  if (String(password).length < 6) {
    await cleanupUploadedFile(req.file);
    return next(new AppError('Password must be at least 6 characters long.', 400));
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    await cleanupUploadedFile(req.file);
    return next(new AppError('A doctor or user account with this email already exists.', 409));
  }

  const hashedPassword = await bcrypt.hash(String(password), 10);

  let user;
  try {
    user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      password: hashedPassword,
      phone: String(phone).trim(),
      role: 'doctor',
    });

    const photoUrl = req.file ? `/uploads/doctors/${req.file.filename}` : '';
    const availableFlag =
      isAvailable === undefined
        ? true
        : !(isAvailable === false || isAvailable === 'false');

    const doctor = await Doctor.create({
      userId: user._id,
      name: String(name).trim(),
      specialization: String(specialization).trim(),
      consultationFee: Number(consultationFee),
      isAvailable: availableFlag,
      photoUrl,
      ...(availability ? { availability: String(availability).trim() } : {}),
      ...(location ? { location: String(location).trim() } : {}),
      ...(experience !== undefined ? { experience: Number(experience) } : {}),
    });

    cache.del(CACHE_KEYS.DOCTORS_ALL);

    const token = signDoctorToken(user);

    return res.status(201).json({
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
      },
      doctor,
      token,
    });
  } catch (err) {
    if (user?._id) {
      await User.findByIdAndDelete(user._id).catch(() => {});
    }
    await cleanupUploadedFile(req.file);
    return next(err);
  }
});

export const getDoctors = asyncHandler(async (_req, res) => {
  const cached = cache.get(CACHE_KEYS.DOCTORS_ALL);
  if (cached) {
    res.set('X-Cache', 'HIT');
    return res.status(200).json({ doctors: cached });
  }

  const doctors = await Doctor.find().sort({ name: 1 }).lean();
  cache.set(CACHE_KEYS.DOCTORS_ALL, doctors);
  res.set('X-Cache', 'MISS');
  return res.status(200).json({ doctors });
});

export const getDoctorById = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return next(new AppError('Invalid doctor ID format.', 400));
  }

  const doctor = await Doctor.findById(id).lean();
  if (!doctor) {
    return next(new AppError('Doctor not found.', 404));
  }

  return res.status(200).json({ doctor });
});

export const getMyDoctorProfile = asyncHandler(async (req, res, next) => {
  const doctor = await Doctor.findOne({ userId: req.user.id });
  if (!doctor) {
    return next(new AppError('Doctor profile not found for this account.', 404));
  }

  const user = await User.findById(req.user.id).select('name email phone role');
  return res.status(200).json({ doctor, user });
});

export const updateMyDoctorProfile = asyncHandler(async (req, res, next) => {
  const doctor = await Doctor.findOne({ userId: req.user.id });
  if (!doctor) {
    await cleanupUploadedFile(req.file);
    return next(new AppError('Doctor profile not found for this account.', 404));
  }

  for (const field of UPDATABLE_FIELDS) {
    if (req.body?.[field] !== undefined) {
      if (field === 'isAvailable') {
        doctor.isAvailable = !(
          req.body.isAvailable === false || req.body.isAvailable === 'false'
        );
      } else if (field === 'consultationFee' || field === 'experience') {
        doctor[field] = Number(req.body[field]);
      } else {
        doctor[field] = String(req.body[field]).trim();
      }
    }
  }

  if (req.file) {
    doctor.photoUrl = `/uploads/doctors/${req.file.filename}`;
  }

  await doctor.save();

  if (req.body?.name || req.body?.phone) {
    const userUpdates = {};
    if (req.body?.name) userUpdates.name = String(req.body.name).trim();
    if (req.body?.phone) userUpdates.phone = String(req.body.phone).trim();
    await User.findByIdAndUpdate(req.user.id, userUpdates, { runValidators: true });
  }

  cache.del(CACHE_KEYS.DOCTORS_ALL);

  return res.status(200).json({ doctor });
});

export const getMyDoctorAppointments = asyncHandler(async (req, res, next) => {
  const doctor = await Doctor.findOne({ userId: req.user.id });
  if (!doctor) {
    return next(new AppError('Doctor profile not found for this account.', 404));
  }

  const appointments = await Appointment.find({ doctorId: doctor._id })
    .sort({ date: -1, timeSlot: 1 })
    .populate('patientId', 'name phone photoUrl');

  return res.status(200).json({ appointments, doctor });
});

export const getMyDoctorReviews = asyncHandler(async (req, res, next) => {
  const doctor = await Doctor.findOne({ userId: req.user.id });
  if (!doctor) {
    return next(new AppError('Doctor profile not found for this account.', 404));
  }

  const reviews = await Appointment.find({
    doctorId: doctor._id,
    rating: { $ne: null },
  })
    .sort({ ratedAt: -1 })
    .select('appointmentNo date timeSlot visitType rating review ratedAt patientId')
    .populate('patientId', 'name');

  return res.status(200).json({
    averageRating: doctor.averageRating,
    totalRatings: doctor.totalRatings,
    reviews,
  });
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

  cache.del(CACHE_KEYS.DOCTORS_ALL);

  return res.status(200).json({ doctor });
});
