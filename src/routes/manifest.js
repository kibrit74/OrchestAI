import express from 'express';
import { compileManifestController } from '../controllers/manifestController.js';

const router = express.Router();

router.post('/compile', compileManifestController);

export default router;
