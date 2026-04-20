import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import logger from '../utils/logger.js';
import config from '../config/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const TEMPLATES_DIR = join(__dirname, '..', 'spf-templates');

// Template cache — loaded once, reused forever
const TEMPLATE_CACHE = new Map();

/**
 * Load a template file (with caching).
 */
function loadTemplate(templateId) {
  if (TEMPLATE_CACHE.has(templateId)) {
    return TEMPLATE_CACHE.get(templateId);
  }

  const filePath = join(TEMPLATES_DIR, `${templateId}.md`);
  try {
    const content = readFileSync(filePath, 'utf-8');
    TEMPLATE_CACHE.set(templateId, content);
    return content;
  } catch (err) {
    throw new Error(`SPF template "${templateId}" not found at ${filePath}`);
  }
}

/**
 * Inject user variables into template placeholders.
 * Replaces {{variable}} with actual values.
 */
function injectVariables(template, variables) {
  let result = template;
  for (const [key, value] of Object.entries(variables)) {
    const placeholder = `{{${key}}}`;
    result = result.replaceAll(placeholder, value || '');
  }
  return result;
}

/**
 * Strip @validator section from SPF before sending to model.
 * The model must NOT see validation rules.
 */
function stripValidatorSection(spf) {
  const lines = spf.split('\n');
  const filtered = [];
  let inValidator = false;

  for (const line of lines) {
    if (line.trim().startsWith('@validator')) {
      inValidator = true;
      continue;
    }
    if (inValidator && line.trim().startsWith('@')) {
      inValidator = false;
    }
    if (!inValidator) {
      filtered.push(line);
    }
  }

  return filtered.join('\n');
}

/**
 * Extract @model section as system instruction.
 */
function extractSystemInstruction(spf) {
  const lines = spf.split('\n');
  const systemLines = [];
  let inModel = false;

  for (const line of lines) {
    if (line.trim() === '@model') {
      inModel = true;
      continue;
    }
    if (inModel && line.trim().startsWith('@')) {
      break;
    }
    if (inModel) {
      systemLines.push(line);
    }
  }

  return systemLines.join('\n').trim();
}

/**
 * Extract everything except @model as the user prompt.
 */
function extractUserPrompt(spf) {
  const lines = spf.split('\n');
  const promptLines = [];
  let inModel = false;
  let passedModel = false;

  for (const line of lines) {
    if (line.trim() === '@model') {
      inModel = true;
      continue;
    }
    if (inModel && line.trim().startsWith('@')) {
      inModel = false;
      passedModel = true;
    }
    if (!inModel && (passedModel || !line.trim().startsWith('@model'))) {
      promptLines.push(line);
    }
  }

  return promptLines.join('\n').trim();
}

/**
 * Inject feedback into SPF for retry iterations.
 * Adds @feedback section before @output.
 */
function injectFeedback(spf, failedRules) {
  if (!failedRules || failedRules.length === 0) return spf;

  const feedbackBlock = `\n@feedback\nPrevious output failed the following rules. Fix them strictly:\n${failedRules.map(r => `- ${r}`).join('\n')}\nDo NOT change parts that already pass.\n`;

  // Insert before @output
  const outputIdx = spf.indexOf('@output');
  if (outputIdx > -1) {
    return spf.slice(0, outputIdx) + feedbackBlock + '\n' + spf.slice(outputIdx);
  }

  return spf + feedbackBlock;
}

/**
 * Inject all Skill rules into the SPF @rules section.
 * This ensures the model ALWAYS receives the full rule set.
 * Rules from the Skill file are appended to any rules already in the template.
 */
function injectSkillRules(spf, skill) {
  if (!skill.rules || skill.rules.length === 0) return spf;

  const injectedRules = skill.rules.map(r => `- ${r}`).join('\n');

  // Find @rules section and append after it
  const rulesIdx = spf.indexOf('@rules');
  if (rulesIdx === -1) {
    // No @rules section in template — inject one before @validator
    const validatorIdx = spf.indexOf('@validator');
    const insertAt = validatorIdx !== -1 ? validatorIdx : spf.length;
    const block = `@rules\n${injectedRules}\n\n`;
    return spf.slice(0, insertAt) + block + spf.slice(insertAt);
  }

  // Find end of @rules section (next @ tag)
  const afterRulesIdx = spf.indexOf('\n@', rulesIdx + 1);
  const insertPoint = afterRulesIdx !== -1 ? afterRulesIdx : spf.length;

  // Append skill rules to existing @rules block
  return spf.slice(0, insertPoint) + '\n' + injectedRules + spf.slice(insertPoint);
}

/**
 * Rule Injection Integrity check.
 * HARD FAILURE if @rules section is missing or empty after full SPF generation.
 * Prevents silent model-free-form generation.
 */
function validateSPFIntegrity(spf, runId = 'unknown') {
  const rulesIdx = spf.indexOf('@rules');
  if (rulesIdx === -1) {
    logger.error(runId, 'SPF_INTEGRITY', 'HARD FAILURE — @rules section is MISSING from SPF');
    throw new Error('SPF integrity violation: @rules section is missing. Generation aborted.');
  }

  // Extract @rules content
  const afterRules = spf.slice(rulesIdx + '@rules'.length);
  const nextSection = afterRules.indexOf('\n@');
  const rulesContent = (nextSection !== -1 ? afterRules.slice(0, nextSection) : afterRules).trim();

  if (!rulesContent || rulesContent.length === 0) {
    logger.error(runId, 'SPF_INTEGRITY', 'HARD FAILURE — @rules section is EMPTY');
    throw new Error('SPF integrity violation: @rules section is empty. Generation aborted.');
  }

  const ruleLines = rulesContent.split('\n').filter(l => l.trim().startsWith('-'));
  if (ruleLines.length === 0) {
    logger.error(runId, 'SPF_INTEGRITY', 'HARD FAILURE — @rules section has no rule items');
    throw new Error('SPF integrity violation: @rules has no rule items. Generation aborted.');
  }

  logger.debug(runId, 'SPF_INTEGRITY', `✅ @rules intact — ${ruleLines.length} rules verified`);
  return true;
}

/**
 * Main SPF generation function.
 * Skill + Variables → Inject all Skill rules → Validate integrity → Full SPF.
 */
function generateSPF(skill, variables, runId = 'unknown') {
  // Load template
  const template = loadTemplate(skill.spfTemplate);

  // Inject user variables
  let filled = injectVariables(template, variables);

  // ── Rule Injection Integrity ──
  // Inject ALL Skill.rules into @rules section of SPF
  filled = injectSkillRules(filled, skill);

  // HARD FAILURE if @rules missing or empty after injection
  validateSPFIntegrity(filled, runId);

  // Log full SPF in debug mode
  logger.debug(runId, 'SPF', 'Generated full SPF (post-injection):', filled);

  return filled;
}

/**
 * Prepare SPF for model consumption.
 * Strips @validator, splits into system + user prompt.
 */
function prepareSPFForModel(spf) {
  const cleaned = stripValidatorSection(spf);
  return {
    systemInstruction: extractSystemInstruction(cleaned),
    userPrompt: extractUserPrompt(cleaned),
  };
}

export {
  generateSPF,
  prepareSPFForModel,
  injectFeedback,
  injectSkillRules,
  validateSPFIntegrity,
  stripValidatorSection,
  loadTemplate,
  injectVariables,
};
