import { markCopied } from '../services/memoryLogger.js';
import { Router } from 'express';

const router = Router();

/**
 * POST /api/copy
 * Track when user copies output.
 */
router.post('/', async (req, res) => {
  const { runId } = req.body;
  if (!runId) {
    return res.status(400).json({ error: true, message: 'runId required' });
  }
  await markCopied(runId);
  res.json({ error: false, data: { tracked: true } });
});

export default router;
