import { Router } from 'express';
import {
  createReport,
  listReports,
  updateReportStatus,
  getMyReports,
} from '../controllers/reportController';
import { authenticate, requireIdentity, adminOnly } from '../middleware/auth';

const router = Router();

router.post('/', authenticate, requireIdentity, createReport);
router.get('/mine', authenticate, requireIdentity, getMyReports);
router.get('/', authenticate, requireIdentity, adminOnly, listReports);
router.patch('/:id/status', authenticate, requireIdentity, adminOnly, updateReportStatus);

export default router;
