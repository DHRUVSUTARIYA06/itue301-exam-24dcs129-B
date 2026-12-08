import { Router } from 'express';
import appointmentsRouter from './appointments.js';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    message: 'Backend is connected and running',
    timestamp: new Date().toISOString(),
  });
});

router.use('/v1/appointments', appointmentsRouter);

export default router;
