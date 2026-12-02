import { Router } from 'express';
import {
  listRooms,
  getRoom,
  getMessages,
  createMessage,
  updateMessage,
  deleteMessage,
} from '../controllers/roomController';
import { authenticate, requireIdentity } from '../middleware/auth';

const router = Router();

router.get('/', authenticate, listRooms);
router.get('/:id', authenticate, getRoom);
router.get('/:roomId/messages', authenticate, getMessages);
router.post('/:roomId/messages', authenticate, requireIdentity, createMessage);
router.patch('/messages/:id', authenticate, requireIdentity, updateMessage);
router.delete('/messages/:id', authenticate, requireIdentity, deleteMessage);

export default router;
