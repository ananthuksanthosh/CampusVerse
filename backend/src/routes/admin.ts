import { Router } from 'express';
import {
  getStats,
  listUsers,
  suspendUser,
  deleteMessageAdmin,
  getModerationLogs,
  createAnnouncement,
  listAnnouncements,
} from '../controllers/adminController';
import { authenticate, requireIdentity, adminOnly } from '../middleware/auth';

const router = Router();

router.get('/stats', authenticate, requireIdentity, adminOnly, getStats);
router.get('/users', authenticate, requireIdentity, adminOnly, listUsers);
router.post('/users/:userId/suspend', authenticate, requireIdentity, adminOnly, suspendUser);
router.delete('/messages/:id', authenticate, requireIdentity, adminOnly, deleteMessageAdmin);
router.get('/moderation-logs', authenticate, requireIdentity, adminOnly, getModerationLogs);
router.post('/announcements', authenticate, requireIdentity, adminOnly, createAnnouncement);
router.get('/announcements', listAnnouncements);

export default router;
