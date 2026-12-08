import { Router } from 'express';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    message: 'Backend is connected and running',
    timestamp: new Date().toISOString(),
  });
});

export default router;
