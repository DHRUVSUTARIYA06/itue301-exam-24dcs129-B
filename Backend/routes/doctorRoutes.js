import { Router } from 'express';
import {
  getDoctorById,
  getDoctors,
  getMyDoctorAppointments,
  getMyDoctorProfile,
  getMyDoctorReviews,
  registerDoctor,
  updateDoctor,
  updateMyDoctorProfile,
} from '../controllers/doctorController.js';
import { authGuard } from '../middleware/authGuard.js';
import { authorize } from '../middleware/authorize.js';
import { doctorProvisionGuard } from '../middleware/doctorProvisionGuard.js';
import { uploadDoctorPhoto } from '../middleware/uploadPhoto.js';

const router = Router();

router.post(
  '/register',
  uploadDoctorPhoto.single('photo'),
  doctorProvisionGuard,
  registerDoctor,
);

router.get('/', getDoctors);

router.get('/profile/me', authGuard, authorize('doctor'), getMyDoctorProfile);
router.patch(
  '/profile/me',
  authGuard,
  authorize('doctor'),
  uploadDoctorPhoto.single('photo'),
  updateMyDoctorProfile,
);
router.get('/my-appointments', authGuard, authorize('doctor'), getMyDoctorAppointments);
router.get('/my-reviews', authGuard, authorize('doctor'), getMyDoctorReviews);

router.get('/:id', getDoctorById);
router.patch('/:id', authGuard, authorize('doctor', 'admin'), updateDoctor);

export default router;
