import express from 'express';
import {
  createGroup,
  renameGroup,
  addToGroup,
  removeFromGroup,
  getGroupById
} from '../controllers/groupController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.post('/', createGroup);
router.get('/:id', getGroupById);
router.put('/:id/rename', renameGroup);
router.put('/:id/add', addToGroup);
router.put('/:id/remove', removeFromGroup);

export default router;

