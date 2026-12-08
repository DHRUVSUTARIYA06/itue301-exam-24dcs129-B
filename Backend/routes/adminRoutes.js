import { Router } from 'express';
import { getAdminOverview } from '../controllers/adminController.js';
import { authGuard } from '../middleware/authGuard.js';
import { authorize } from '../middleware/authorize.js';

const router = Router();

router.use(authGuard, authorize('admin'));
router.get('/overview', getAdminOverview);

export default router;
