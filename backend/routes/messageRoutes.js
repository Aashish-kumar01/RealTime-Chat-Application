import express from 'express';
import {
  sendMessage,
  allMessages,
  uploadAttachment,
  deleteMessage
} from '../controllers/messageController.js';
import { protect } from '../middleware/authMiddleware.js';
import { upload } from '../middleware/uploadMiddleware.js';

const router = express.Router();

router.use(protect);

router.post('/', upload.single('file'), sendMessage);
router.get('/:conversationId', allMessages);
router.post('/upload', upload.single('file'), uploadAttachment);
router.delete('/:id', deleteMessage);

export default router;

