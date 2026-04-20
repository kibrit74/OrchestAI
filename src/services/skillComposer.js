import { extractVariables, detectIntent } from './intentDetector.js';
import { getSkill, getAllSkills, loadAllSkills } from '../utils/skillParser.js';

const BUILDER_FALLBACK_CONFIDENCE = 0.25;

function normalizeRule(rule) {
  return String(rule || '').trim();
}

function mergeRuleLists(...ruleLists) {
  const merged = [];
  const seen = new Set();

  for (const list of ruleLists) {
    if (!Array.isArray(list)) continue;

    for (const rule of list) {
      const normalized = normalizeRule(rule);
      if (!normalized) continue;

      const key = normalized.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      merged.push(normalized);
    }
  }

  return merged;
}

function mergeSkillRules(skill, additionalRules = []) {
  return {
    ...skill,
    rules: mergeRuleLists(skill.rules, additionalRules),
  };
}

function selectSkillForBuilder(input, runId = 'unknown') {
  if (getAllSkills().length === 0) {
    loadAllSkills();
  }

  const intentResult = detectIntent(input, runId);

  if (intentResult.matched) {
    return intentResult;
  }

  const topCandidate = intentResult.candidates?.[0];
  if (!topCandidate || topCandidate.confidence < BUILDER_FALLBACK_CONFIDENCE) {
    return intentResult;
  }

  const fallbackSkill = getSkill(topCandidate.id);
  if (!fallbackSkill) {
    return intentResult;
  }

  return {
    matched: true,
    skill: fallbackSkill,
    confidence: topCandidate.confidence,
    variables: extractVariables(input, fallbackSkill.id),
    clarification: null,
    builderFallback: true,
  };
}

export { mergeRuleLists, mergeSkillRules, selectSkillForBuilder };
