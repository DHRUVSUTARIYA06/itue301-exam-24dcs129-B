import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

function signToken(user) {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new AppError('Server authentication configuration error.', 500);
  }
  return jwt.sign(
    { id: user._id.toString(), role: user.role },
    secret,
    { expiresIn: '1h' },
  );
}

function formatUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
  };
}

export const register = asyncHandler(async (req, res, next) => {
  const { name, email, password, phone } = req.body || {};

  if (!name || !email || !password || !phone) {
    return next(new AppError('name, email, password and phone are required.', 400));
  }

  if (String(password).length < 6) {
    return next(new AppError('Password must be at least 6 characters long.', 400));
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    return next(new AppError('An account with this email already exists.', 409));
  }

  const hashedPassword = await bcrypt.hash(String(password), 10);

  // Always force role to 'patient', ignoring any client-supplied role.
  const user = await User.create({
    name: String(name).trim(),
    email: normalizedEmail,
    password: hashedPassword,
    phone: String(phone).trim(),
    role: 'patient',
  });

  const token = signToken(user);

  return res.status(201).json({
    user: formatUser(user),
    token,
  });
});

export const login = asyncHandler(async (req, res, next) => {
  const { email, password } = req.body || {};

  if (!email || !password) {
    return next(new AppError('email and password are required.', 400));
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail }).select('+password');

  if (!user) {
    return next(new AppError('Invalid email or password.', 401));
  }

  const isMatch = await bcrypt.compare(String(password), user.password);
  if (!isMatch) {
    return next(new AppError('Invalid email or password.', 401));
  }

  const token = signToken(user);

  return res.status(200).json({
    user: formatUser(user),
    token,
  });
});
