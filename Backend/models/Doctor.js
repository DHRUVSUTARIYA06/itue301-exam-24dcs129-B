import mongoose from 'mongoose';

const doctorSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Doctor name is required.'],
      trim: true,
    },
    specialization: {
      type: String,
      required: [true, 'Specialization is required.'],
      trim: true,
    },
    consultationFee: {
      type: Number,
      required: [true, 'Consultation fee is required.'],
      min: [100, 'Consultation fee must be at least 100.'],
      max: [5000, 'Consultation fee cannot exceed 5000.'],
    },
    isAvailable: {
      type: Boolean,
      default: true,
    },
    experience: {
      type: Number,
      default: 5,
      min: 0,
    },
    availability: {
      type: String,
      default: 'Mon – Fri · 9:00 AM – 1:00 PM',
      trim: true,
    },
    location: {
      type: String,
      default: 'Main Clinic',
      trim: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  },
);

const Doctor = mongoose.model('Doctor', doctorSchema, 'Doctor');

export default Doctor;
