import { GoogleGenAI } from '@google/genai';
import config from '../config/index.js';
import logger from '../utils/logger.js';
import { generateSPF } from './spfGenerator.js';
import { mergeSkillRules, selectSkillForBuilder } from './skillComposer.js';
import { getSkillSource } from '../utils/skillParser.js';
import { SPF_GENERATOR_PROMPT } from './orchestPrompts.js';
import { buildIndexManifestContext, injectManifestContext } from './indexManifestService.js';

let ai = null;

function getClient() {
  if (!ai && config.gemini.apiKey) {
    ai = new GoogleGenAI({ apiKey: config.gemini.apiKey });
  }
  return ai;
}

function normalize(text) {
  return text.toLowerCase();
}

function canUseLLM() {
  return config.executionMode === 'production' && Boolean(config.gemini.apiKey);
}

function validateRules(rules) {
  if (!Array.isArray(rules)) return [];
  return rules.filter((rule) => typeof rule === 'string' && rule.length > 5 && rule.length < 120);
}

function regexExtract(input) {
  const rules = [];
  const text = normalize(input);

  if (text.includes('emoji')) {
    const match = text.match(/emoji.*?(\d+)/);
    rules.push(match ? `Max ${match[1]} emojis` : 'Use emojis carefully');
  }

  if (text.includes('profesyonel') || text.includes('professional')) {
    rules.push('Use professional tone');
  }

  if (text.includes('cta')) {
    rules.push('Include a clear call-to-action');
  }

  if (text.includes('kisa') || text.includes('kısa') || text.includes('short')) {
    rules.push('Keep it concise');
  }

  if (text.includes('samimi')) {
    rules.push('Use a friendly tone');
  }

  return rules;
}

async function classifyRules(input) {
  const client = getClient();
  if (!client) {
    logger.warn('unknown', 'BUILDER', 'Gemini client not available, using basic fallback');
    return [];
  }

  const systemInstruction = `You are a rule extraction engine.
Analyze the user request and extract atomic, testable, regex-enforceable rules for a content writer model.

CRITICAL INSTRUCTIONS:
- Return ONLY a raw JSON array of strings.
- No explanation. No markdown formatting.
- Rules MUST NOT be generic. Make them specific and enforceable.

Example valid output:
["Must use professional tone", "Include exactly 3 bullet points"]`;

  try {
    const response = await client.models.generateContent({
      model: config.gemini.model,
      contents: input,
      config: {
        systemInstruction,
        temperature: 0.1,
        responseMimeType: 'application/json',
      },
    });

    const parsed = JSON.parse(response.text);
    return validateRules(parsed);
  } catch (err) {
    logger.error('unknown', 'BUILDER_AI', `Failed to classify rules via LLM: ${err.message}`);
    return [];
  }
}

async function extractRules(input, options = {}) {
  const rules = regexExtract(input);
  const allowLLM = options.allowLLM !== false;

  if (rules.length >= 2) {
    return rules;
  }

  if (!allowLLM) {
    return rules;
  }

  logger.info('unknown', 'BUILDER', 'Regex insufficient (<2 rules), falling back to LLM Classifier');
  const aiRules = await classifyRules(input);

  if (aiRules.length > 0) {
    return aiRules;
  }

  return rules;
}

function buildGeneratorInput(skillSource, input) {
  return `SKILL:\n${skillSource}\n\nUSER INPUT:\n${input}`;
}

function hasRequiredSPFSections(spf) {
  return ['@model', '@context', '@rules', '@validator', '@output'].every((section) => spf.includes(section));
}

async function generateLLMSPF(skill, input) {
  const client = getClient();
  if (!client) {
    throw new Error('Gemini client not initialized');
  }

  const skillSource = getSkillSource(skill.id);
  if (!skillSource) {
    throw new Error(`Missing skill source for "${skill.id}"`);
  }

  const response = await client.models.generateContent({
    model: config.gemini.model,
    contents: buildGeneratorInput(skillSource, input),
    config: {
      systemInstruction: SPF_GENERATOR_PROMPT,
      temperature: 0.2,
    },
  });

  const spf = (response.text || '').trim();
  if (!hasRequiredSPFSections(spf)) {
    throw new Error('Generated SPF is missing required sections');
  }

  return spf;
}

function buildSkill(input, rules) {
  return {
    id: 'custom-generated',
    domain: 'General Content',
    capability: input,
    rules,
  };
}

function buildSPF(skill, input) {
  const numberedRules = skill.rules.map((rule, index) => `${index + 1}. ${rule}`).join('\n');
  const validators = skill.rules.map((_, index) => `custom_rule_${index + 1} == true`).join('\n');

  return `@model
You are an expert content writer.

@context
User request:
${input}

@rules
${numberedRules}

@validator
${validators}

@output
Return only the final content.
No explanations.`;
}

async function buildPromptFromResolvedSkill(input, baseSkill, variables, dynamicRules = [], runId = 'builder-preview', options = {}) {
  const skill = mergeSkillRules(baseSkill, dynamicRules);
  const useLLM = options.useLLM !== false;
  const manifestContext = buildIndexManifestContext({ skill, input, variables });

  if (useLLM && canUseLLM()) {
    try {
      const spf = injectManifestContext(await generateLLMSPF(skill, input), manifestContext);
      return { skill, dynamicRules, spf };
    } catch (err) {
      logger.error(runId, 'SPF_GENERATOR', `LLM SPF generation failed: ${err.message}`);
    }
  }

  const spf = injectManifestContext(generateSPF(skill, variables, runId), manifestContext);
  return { skill, dynamicRules, spf };
}

async function buildPrompt(input, options = {}) {
  if (!input || input.length < 5) {
    throw new Error('Input too short');
  }

  const fastPreview = options.fastPreview !== false;
  const intentResult = selectSkillForBuilder(input, 'builder-preview');
  const dynamicRules = await extractRules(input, { allowLLM: !fastPreview });

  let skill;
  let spf;

  const shouldUseResolvedSkill = intentResult.matched && !intentResult.builderFallback;

  if (shouldUseResolvedSkill) {
    const result = await buildPromptFromResolvedSkill(
      input,
      intentResult.skill,
      intentResult.variables,
      dynamicRules,
      'builder-preview',
      { useLLM: !fastPreview }
    );
    skill = result.skill;
    spf = result.spf;
  } else {
    skill = buildSkill(input, dynamicRules);
    spf = buildSPF(skill, input);
  }

  return {
    skill,
    dynamicRules,
    extractedRules: dynamicRules,
    spf,
    confidence: intentResult.confidence || 0,
  };
}

export { buildPrompt, buildGeneratorInput, hasRequiredSPFSections, buildPromptFromResolvedSkill, extractRules };
