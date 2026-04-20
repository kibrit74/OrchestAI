import logger from '../utils/logger.js';
import { buildFeedback } from './feedbackEngine.js';

/**
 * Score and select the best candidate.
 *
 * Scoring rules:
 * - 1 point per passing validator rule
 * - Tiebreak: shortest output wins
 * - Returns best candidate + whether threshold is met
 */
function selectBestCandidate(validatedCandidates, skill, runId = 'unknown') {
  if (!validatedCandidates || validatedCandidates.length === 0) {
    throw new Error('No candidates to score');
  }

  const sorted = [...validatedCandidates].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.candidate.length - b.candidate.length;
  });

  const best = sorted[0];
  const threshold = skill.threshold || 0.7;
  const scoreRatio = best.maxScore > 0 ? best.score / best.maxScore : 0;
  const thresholdMet = scoreRatio >= threshold;

  logger.info(
    runId,
    'SCORE',
    `Best candidate: ${best.score}/${best.maxScore} (${(scoreRatio * 100).toFixed(0)}%) - threshold: ${(threshold * 100).toFixed(0)}% -> ${thresholdMet ? 'PASS' : 'RETRY'}`
  );

  if (best.rulesFailed.length > 0) {
    logger.debug(runId, 'SCORE', `Failed rules: ${best.rulesFailed.join(', ')}`);
  }

  return {
    best,
    alternatives: sorted.slice(1),
    thresholdMet,
    scoreRatio,
  };
}

export { selectBestCandidate, buildFeedback };
