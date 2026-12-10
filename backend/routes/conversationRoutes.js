import express from 'express';
import {
  accessConversation,
  fetchConversations,
  getConversationById
} from '../controllers/conversationController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.post('/', accessConversation);
router.get('/', fetchConversations);
router.get('/:id', getConversationById);

export default router;

