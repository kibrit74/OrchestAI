import express from 'express';
import buildController from '../controllers/buildController.js';

const router = express.Router();

router.post('/', buildController);

export default router;
