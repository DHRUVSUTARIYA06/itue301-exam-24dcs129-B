import { Router } from 'express';
import {
  cancelAppointment,
  createAppointment,
  getMyAppointments,
  submitAppointmentReview,
  updateAppointmentStatus,
} from '../controllers/appointmentController.js';
import { authGuard } from '../middleware/authGuard.js';
import { authorize } from '../middleware/authorize.js';
import { validateAppointment } from '../middleware/validateAppointment.js';

const router = Router();

router.use(authGuard);

router.post('/', authorize('patient'), validateAppointment, createAppointment);
router.get('/my', authorize('patient'), getMyAppointments);
router.patch('/:id/cancel', authorize('patient'), cancelAppointment);
router.patch('/:id/status', authorize('doctor'), updateAppointmentStatus);
router.post('/:id/review', authorize('patient'), submitAppointmentReview);

export default router;
