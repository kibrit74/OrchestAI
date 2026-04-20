import logger from '../utils/logger.js';

/**
 * Pre-compiled regex cache — never recompile per request.
 */
const REGEX_CACHE = new Map();

function getCachedRegex(pattern, flags = '') {
  const key = `${pattern}::${flags}`;
  if (!REGEX_CACHE.has(key)) {
    REGEX_CACHE.set(key, new RegExp(pattern, flags));
  }
  return REGEX_CACHE.get(key);
}

/**
 * Validator implementations by type.
 */
const validators = {
  /**
   * Boolean validator — regex match exists (or not).
   */
  boolean(output, validatorConfig) {
    const regex = getCachedRegex(validatorConfig.pattern, 'gm');
    const found = regex.test(output);
    regex.lastIndex = 0; // Reset for reuse
    return validatorConfig.expected ? found : !found;
  },

  /**
   * Keyword validator — string contains a value.
   */
  keyword(output, validatorConfig) {
    const found = output.includes(validatorConfig.value);
    return validatorConfig.expected ? found : !found;
  },

  /**
   * Count validator — pattern appears N times.
   */
  count(output, validatorConfig) {
    if (validatorConfig.check === 'section_count') {
      // Count sections separated by double newlines or numbered headers
      const sections = output.split(/\n\s*\n/).filter(s => s.trim().length > 10);
      return sections.length >= validatorConfig.value;
    }

    if (validatorConfig.check === 'pattern_count') {
      const regex = getCachedRegex(validatorConfig.pattern, 'g');
      const matches = output.match(regex) || [];
      return matches.length >= validatorConfig.value;
    }

    if (validatorConfig.check === 'word_count') {
      const words = output.split(/\s+/).length;
      return words <= validatorConfig.value;
    }

    if (validatorConfig.check === 'sentence_count') {
      const sentences = output.split(/[.!?]+/).filter(s => s.trim().length > 5);
      return sentences.length <= validatorConfig.value;
    }

    return true;
  },

  /**
   * Absence validator — pattern must NOT exist.
   */
  absence(output, validatorConfig) {
    const regex = getCachedRegex(validatorConfig.pattern, 'gm');
    const found = regex.test(output);
    regex.lastIndex = 0;
    return validatorConfig.expected ? !found : found;
  },

  /**
   * Structure validator — required tags/patterns present.
   */
  structure(output, validatorConfig) {
    if (validatorConfig.check === 'tags_present') {
      const tags = validatorConfig.value;
      if (Array.isArray(tags)) {
        return tags.every(tag => output.includes(tag));
      }
    }
    return true;
  },
};

/**
 * Validate a single candidate against all skill validators.
 * Returns detailed results per rule.
 */
function validateCandidate(output, skillValidators, runId = 'unknown') {
  const results = [];

  for (const v of skillValidators) {
    const validatorFn = validators[v.type];

    if (!validatorFn) {
      logger.warn(runId, 'VALIDATE', `Unknown validator type: ${v.type} for rule "${v.name}"`);
      results.push({ name: v.name, passed: false, type: v.type, error: 'unknown type' });
      continue;
    }

    try {
      const passed = validatorFn(output, v);
      results.push({ name: v.name, passed, type: v.type });
    } catch (err) {
      logger.error(runId, 'VALIDATE', `Validator "${v.name}" threw: ${err.message}`);
      results.push({ name: v.name, passed: false, type: v.type, error: err.message });
    }
  }

  return results;
}

/**
 * Validate all candidates in parallel.
 */
async function validateAllCandidates(candidates, skillValidators, runId = 'unknown') {
  logger.info(runId, 'VALIDATE', `Validating ${candidates.length} candidates against ${skillValidators.length} rules`);

  const results = await Promise.all(
    candidates.map((candidate, idx) => {
      const validation = validateCandidate(candidate, skillValidators, runId);
      const passed = validation.filter(r => r.passed).length;
      const total = validation.length;

      logger.debug(runId, 'VALIDATE', `Candidate ${idx + 1}: ${passed}/${total} rules passed`);

      return {
        index: idx,
        candidate,
        validation,
        score: passed,
        maxScore: total,
        rulesPassed: validation.filter(r => r.passed).map(r => r.name),
        rulesFailed: validation.filter(r => !r.passed).map(r => r.name),
      };
    })
  );

  return results;
}

export { validateCandidate, validateAllCandidates };
