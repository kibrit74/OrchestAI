import { injectFeedback } from './spfGenerator.js';
import { generateCandidates, removeDuplicates } from './candidateGenerator.js';
import { validateAllCandidates } from './validatorEngine.js';
import { selectBestCandidate } from './scoringEngine.js';
import { buildFeedback } from './feedbackEngine.js';
import { logRun } from './memoryLogger.js';
import { mergeSkillRules } from './skillComposer.js';
import { buildPromptFromResolvedSkill, extractRules } from './promptBuilderService.js';
import { resolveSkillForInput } from './skillGeneratorService.js';
import logger from '../utils/logger.js';
import config from '../config/index.js';

async function runGenerationPipeline({ input, requestedSkill = 'auto', maxIterations = 3, additionalRules = [], runId, forceSkill }) {
  let intentResult;

  if (requestedSkill !== 'auto') {
    intentResult = forceSkill(requestedSkill, input, runId);
  } else {
    intentResult = await resolveSkillForInput(input, runId, { persist: true });
  }

  const extractedRules = await extractRules(input);
  const dynamicRules = Array.from(
    new Set([...(Array.isArray(additionalRules) ? additionalRules : []), ...extractedRules])
  );

  const buildResult = await buildPromptFromResolvedSkill(
    input,
    intentResult.skill,
    intentResult.variables,
    dynamicRules,
    runId
  );

  const skill = mergeSkillRules(intentResult.skill, dynamicRules);
  const variables = intentResult.variables;
  let spf = buildResult.spf;

  const iterationLimit = Math.min(maxIterations, config.pipeline.maxIterations);
  let bestResult = null;
  let allAlternatives = [];
  let iterationCount = 0;
  const initialCandidateCount = 1;

  for (let iteration = 1; iteration <= iterationLimit; iteration++) {
    iterationCount = iteration;
    logger.info(runId, 'PIPELINE', `Iteration ${iteration}/${iterationLimit}`);

    let candidates = await generateCandidates(spf, skill, variables, runId, {
      count: initialCandidateCount,
    });

    candidates = removeDuplicates(candidates);
    logger.info(runId, 'PIPELINE', `${candidates.length} unique candidates after dedup`);

    let validated = await validateAllCandidates(candidates, skill.validators, runId);
    let { best, alternatives, thresholdMet } = selectBestCandidate(validated, skill, runId);

    const shouldExpandCandidateSearch =
      config.pipeline.maxCandidates > initialCandidateCount &&
      best.score < best.maxScore &&
      !thresholdMet;

    if (shouldExpandCandidateSearch) {
      const remainingCount = config.pipeline.maxCandidates - initialCandidateCount;
      logger.info(runId, 'PIPELINE', `Best candidate not sufficient - generating ${remainingCount} additional candidate(s)`);

      const extraCandidates = await generateCandidates(spf, skill, variables, runId, {
        count: remainingCount,
      });

      candidates = removeDuplicates([...candidates, ...extraCandidates]);
      logger.info(runId, 'PIPELINE', `${candidates.length} unique candidates after adaptive expansion`);

      validated = await validateAllCandidates(candidates, skill.validators, runId);
      ({ best, alternatives, thresholdMet } = selectBestCandidate(validated, skill, runId));
    }

    bestResult = best;
    allAlternatives = alternatives;

    if (best.score === best.maxScore || thresholdMet) {
      break;
    }

    if (iteration < iterationLimit) {
      const feedback = buildFeedback(best.rulesFailed);
      spf = injectFeedback(spf, feedback);
      logger.info(runId, 'PIPELINE', `Retrying with feedback for: ${best.rulesFailed.join(', ')}`);
    }
  }

  await logRun({
    runId,
    skill: skill.id,
    spfVersion: skill.spfTemplate,
    model: skill.model,
    input,
    candidateCount: config.pipeline.maxCandidates,
    iterations: iterationCount,
    finalScore: bestResult.score,
    maxScore: bestResult.maxScore,
    rulesPassed: bestResult.rulesPassed,
    rulesFailed: bestResult.rulesFailed,
  });

  return {
    intentResult,
    skill,
    bestResult,
    allAlternatives,
    iterationCount,
  };
}

export { runGenerationPipeline };
