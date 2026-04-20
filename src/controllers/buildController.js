import { buildPrompt } from '../services/promptBuilderService.js';

async function buildController(req, res) {
  try {
    const { input } = req.body || {};

    const result = await buildPrompt(input, { persist: true });

    return res.json({
      success: true,
      skill: result.skill,
      spf: result.spf,
      extractedRules: result.extractedRules,
      confidence: result.confidence,
    });
  } catch (err) {
    return res.status(400).json({
      success: false,
      error: err.message,
    });
  }
}

export default buildController;
