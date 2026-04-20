import { v4 as uuidv4 } from 'uuid';
import { forceSkill } from '../services/intentDetector.js';
import { runGenerationPipeline } from '../services/pipelineOrchestrator.js';
import config from '../config/index.js';
import logger from '../utils/logger.js';

/**
 * POST /api/generate
 *
 * Expected request payload:
 * {
 *   "input": "<plain user text>",
 *   "skill": "auto",
 *   "maxIterations": 3
 * }
 *
 * The backend owns skill detection, rule extraction, SPF generation, execution,
 * validation, and scoring. If a client accidentally submits builder/SPF payloads,
 * they are normalized back to raw user text here.
 */
async function generate(req, res, next) {
  const runId = uuidv4();
  const startTime = Date.now();

  try {
    const { input, skill: requestedSkill = 'auto', maxIterations = 3, additionalRules = [] } = req.body;

    if (!input || typeof input !== 'string' || input.trim().length === 0) {
      return res.status(400).json({
        error: true,
        code: 'INVALID_INPUT',
        message: 'Input text is required.',
      });
    }

    const normalizedInput = normalizeGenerateInput(input);
    const sanitizedInput = sanitizeInput(normalizedInput);

    logger.info(runId, 'PIPELINE', `Started - input: "${sanitizedInput.slice(0, 80)}..."`);

    let pipelineResult;
    try {
      pipelineResult = await runGenerationPipeline({
        input: sanitizedInput,
        requestedSkill,
        maxIterations,
        additionalRules,
        runId,
        forceSkill,
      });
    } catch (err) {
      if (err.message?.includes('not found')) {
        return res.status(404).json({
          error: true,
          code: 'SKILL_NOT_FOUND',
          message: err.message,
        });
      }
      throw err;
    }

    const { intentResult, skill, bestResult, allAlternatives, iterationCount } = pipelineResult;

    const elapsed = Date.now() - startTime;
    logger.info(runId, 'PIPELINE', `Completed in ${elapsed}ms`);

    return res.status(200).json({
      error: false,
      data: {
        runId,
        output: bestResult.candidate,
        skill: skill.id,
        score: bestResult.score,
        maxScore: bestResult.maxScore,
        iterations: iterationCount,
        rulesPassed: bestResult.rulesPassed,
        rulesFailed: bestResult.rulesFailed,
        alternatives: allAlternatives.map((candidate) => ({
          output: candidate.candidate,
          score: candidate.score,
          rulesPassed: candidate.rulesPassed,
          rulesFailed: candidate.rulesFailed,
        })),
        confidence: intentResult.confidence,
        elapsed: `${elapsed}ms`,
      },
    });
  } catch (err) {
    logger.error(runId, 'PIPELINE', `Fatal error: ${err.message}`, err);
    next(err);
  }
}

function normalizeGenerateInput(input) {
  const trimmed = input.trim();

  const builderMatch = trimmed.match(/^SKILL:\s*[\s\S]*?\nUSER INPUT:\s*([\s\S]*)$/i);
  if (builderMatch) {
    return builderMatch[1].trim();
  }

  const spfUserRequestMatch = trimmed.match(
    /@context[\s\S]*?User request:\s*([\s\S]*?)(?:\n@rules\b|\n@validator\b|\n@output\b|$)/i
  );
  if (spfUserRequestMatch) {
    return spfUserRequestMatch[1].trim();
  }

  return trimmed;
}

function sanitizeInput(input) {
  return input
    .replace(/@(model|rules|validator|output|context|feedback)\b/gi, '')
    .replace(/<script[^>]*>.*?<\/script>/gi, '')
    .trim();
}

export { generate, normalizeGenerateInput, sanitizeInput };
