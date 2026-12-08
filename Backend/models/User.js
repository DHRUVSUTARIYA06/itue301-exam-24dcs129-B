import mongoose from 'mongoose';

export const USER_ROLES = ['patient', 'doctor', 'admin'];

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required.'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Email is required.'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, 'Password is required.'],
      minlength: [6, 'Password must be at least 6 characters.'],
      select: false,
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required.'],
      match: [/^\d{10}$/, 'Phone number must be exactly 10 digits.'],
      trim: true,
    },
    role: {
      type: String,
      enum: USER_ROLES,
      default: 'patient',
    },
    photoUrl: {
      type: String,
      default: '',
      trim: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.password;
        delete ret.__v;
        return ret;
      },
    },
  },
);

const User = mongoose.model('User', userSchema, 'User');

export default User;
