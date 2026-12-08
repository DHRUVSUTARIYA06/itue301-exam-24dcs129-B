import 'dotenv/config';
import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import Doctor from './models/Doctor.js';
import User from './models/User.js';
import { DEFAULT_DOCTORS } from './utils/seedDoctors.js';

async function runSeed() {
  try {
    await connectDB();

    const demoPatient = await User.findOneAndUpdate(
      { email: 'patient@medislot.com' },
      {
        $setOnInsert: {
          name: 'Aarav Sharma',
          email: 'patient@medislot.com',
          password: await bcrypt.hash('patient123', 10),
          phone: '9876543210',
          role: 'patient',
        },
      },
      { upsert: true, returnDocument: 'after' },
    );

    const demoDoctorUser = await User.findOneAndUpdate(
      { email: 'doctor@medislot.com' },
      {
        $setOnInsert: {
          name: 'Dr. Meera Nair',
          email: 'doctor@medislot.com',
          password: await bcrypt.hash('doctor123', 10),
          phone: '9876543211',
          role: 'doctor',
        },
      },
      { upsert: true, returnDocument: 'after' },
    );

    const demoAdminUser = await User.findOneAndUpdate(
      { email: 'admin@medislot.com' },
      {
        $setOnInsert: {
          name: 'Clinic Admin',
          email: 'admin@medislot.com',
          password: await bcrypt.hash('admin123', 10),
          phone: '9876543212',
          role: 'admin',
        },
      },
      { upsert: true, returnDocument: 'after' },
    );

    for (const docData of DEFAULT_DOCTORS) {
      const linkUserId =
        docData.name === 'Dr. Meera Nair' ? demoDoctorUser._id : undefined;

      const existingDoc = await Doctor.findOne({ name: docData.name });
      if (!existingDoc) {
        await Doctor.create({
          ...docData,
          ...(linkUserId ? { userId: linkUserId } : {}),
        });
      } else if (linkUserId && !existingDoc.userId) {
        existingDoc.userId = linkUserId;
        await existingDoc.save();
      }
    }

    const totalDoctors = await Doctor.countDocuments();
    console.log(`Seed complete: ${totalDoctors} doctors in 'Doctor', patient (${demoPatient.email}), doctor (${demoDoctorUser.email}), admin (${demoAdminUser.email}) ready.`);
  } catch (err) {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

runSeed();
