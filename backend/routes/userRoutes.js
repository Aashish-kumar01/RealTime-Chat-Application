import express from 'express';
import {
  getAllUsers,
  searchUsers,
  getUserById
} from '../controllers/userController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/', getAllUsers);
router.get('/search', searchUsers);
router.get('/:id', getUserById);

export default router;

