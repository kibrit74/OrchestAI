import { GoogleGenAI } from '@google/genai';
import config from '../config/index.js';
import logger from '../utils/logger.js';
import { extractVariables, detectIntent } from './intentDetector.js';
import { SKILL_GENERATOR_PROMPT } from './orchestPrompts.js';
import { getAllSkills, getSkill, getSkillIds, loadAllSkills, saveSkill } from '../utils/skillParser.js';
import { logGeneratedSkill } from './memoryLogger.js';

let ai = null;
const EXISTING_SKILL_FALLBACK_CONFIDENCE = 0.25;

const META_PREAMBLE_PATTERN = "^(Here is|Here's|Iste|Aciklama|Not:|Note:|Output:|Cikti:)";
const GENERIC_FILLER_PATTERN = "(In today's fast-paced world|gunumuzun hizli tempolu dunyasinda|artik bir vizyon degil)";
const CTA_ENDING_PATTERN = "(\\?|call to action|cta|link in bio|yorum|comment|share|paylas|inceleyin|tiklayin|tiklayin simdi)\\s*$";
const HASHTAG_PATTERN = "#\\w+";

function getClient() {
  if (!ai && config.gemini.apiKey) {
    ai = new GoogleGenAI({ apiKey: config.gemini.apiKey });
  }
  return ai;
}

function canUseLLM() {
  return config.executionMode === 'production' && Boolean(config.gemini.apiKey);
}

function slugify(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

function uniqueId(baseId, existingIds) {
  const existing = new Set(existingIds);
  if (!existing.has(baseId)) {
    return baseId;
  }

  let index = 2;
  while (existing.has(`${baseId}-${index}`)) {
    index++;
  }

  return `${baseId}-${index}`;
}

function createValidator(name, config) {
  const serialized = Object.entries(config)
    .map(([key, value]) => {
      if (typeof value === 'string') {
        return `${key}: "${value}"`;
      }

      return `${key}: ${JSON.stringify(value)}`;
    })
    .join(', ');

  return {
    name,
    ...config,
    raw: `{ ${serialized} }`,
  };
}

function cloneValidators(validators) {
  return validators.map((validator) => ({ ...validator }));
}

function getGenericTextValidators() {
  return [
    createValidator('final_output_only', {
      type: 'absence',
      check: 'regex',
      pattern: '^(Aciklama|Not:|Note:|Output:|Cikti:)',
      expected: true,
    }),
    createValidator('no_meta_commentary', {
      type: 'absence',
      check: 'regex',
      pattern: META_PREAMBLE_PATTERN,
      expected: true,
    }),
  ];
}

function getSocialContentValidators() {
  return [
    createValidator('has_cta', {
      type: 'boolean',
      check: 'regex',
      pattern: CTA_ENDING_PATTERN,
      expected: true,
    }),
    createValidator('has_hashtags', {
      type: 'boolean',
      check: 'regex',
      pattern: HASHTAG_PATTERN,
      expected: true,
    }),
    createValidator('hashtag_count', {
      type: 'count',
      check: 'pattern_count',
      pattern: HASHTAG_PATTERN,
      value: 3,
      expected: true,
    }),
    createValidator('no_meta_commentary', {
      type: 'absence',
      check: 'regex',
      pattern: META_PREAMBLE_PATTERN,
      expected: true,
    }),
    createValidator('no_generic_filler', {
      type: 'absence',
      check: 'regex',
      pattern: GENERIC_FILLER_PATTERN,
      expected: true,
    }),
  ];
}

function inferDomain(input) {
  const text = input.toLowerCase();

  if (/(code|kod|const|function|class|review|debug|refactor|bug|api)/i.test(text)) return 'Engineering';
  if (/(ihtar|hukuk|tbk|dava|kvkk|sozlesme|sozlesme|icra)/i.test(text)) return 'Legal';
  if (/(linkedin|instagram|caption|gonderi|gnderi|post|social)/i.test(text)) return 'Content';
  if (/(email|mail|onboarding|subject line|cta|copy)/i.test(text)) return 'Copywriting';
  if (/(landing page|hero|ui|frontend|react|tailwind|component)/i.test(text)) return 'Frontend';
  if (/(payment|odeme|invoice|finance|faiz|budget)/i.test(text)) return 'Finance';
  return 'Other';
}

function buildFallbackSkill(input, existingIds = []) {
  const domain = inferDomain(input);
  const baseLabel =
    domain === 'Engineering' ? 'code-review' :
    domain === 'Legal' ? 'legal-drafting' :
    domain === 'Content' ? 'content-generation' :
    domain === 'Copywriting' ? 'copywriting-task' :
    domain === 'Frontend' ? 'frontend-task' :
    domain === 'Finance' ? 'finance-task' :
    slugify(input.split(/\s+/).slice(0, 4).join(' ')) || 'general-task';

  const id = uniqueId(baseLabel, existingIds);

  const byDomain = {
    Engineering: {
      capability: 'Review code snippets for correctness, maintainability, and production safety.',
      keywords: {
        strong: ['code review', 'kod incelemesi', 'review et'],
        medium: ['debug', 'incele', 'check', 'refactor'],
        weak: ['kod', 'code', 'function', 'bug'],
      },
      rules: [
        'Flag debug statements such as console.log or print usage',
        'Identify missing async error handling for awaited operations',
        'Call out unhandled promises or missing await usage',
        'Flag magic numbers and recommend named constants',
        'Structure every finding as Issue / Location / Suggestion',
      ],
      validators: [
        createValidator('debug_statements_checked', { type: 'keyword', check: 'contains', value: 'Issue', expected: true }),
        createValidator('async_handling_checked', { type: 'keyword', check: 'contains', value: 'Location', expected: true }),
        createValidator('promise_handling_checked', { type: 'keyword', check: 'contains', value: 'Suggestion', expected: true }),
        createValidator('magic_numbers_checked', { type: 'absence', check: 'regex', pattern: '^(Looks good|LGTM)$', expected: true }),
        createValidator('structured_findings', { type: 'keyword', check: 'contains', value: 'Issue', expected: true }),
      ],
      threshold: 0.7,
      spfTemplate: 'generated-generic-v1',
    },
    Legal: {
      capability: 'Draft formal Turkish legal documents with structured sections and enforceable constraints.',
      keywords: {
        strong: ['ihtarname', 'legal notice', 'hukuki metin'],
        medium: ['sozlesme', 'tbk', 'incele'],
        weak: ['hukuk', 'legal', 'madde', 'tebligat'],
      },
      rules: [
        'Use formal Turkish legal language',
        'Preserve all exact names, dates, and numbers from the request',
        'Keep the document in clearly labeled sections',
        'Do not expose masked identifiers in unmasked form',
        'Return only the requested legal document with no commentary',
      ],
      validators: [
        createValidator('formal_language', { type: 'keyword', check: 'contains', value: 'Madde', expected: true }),
        createValidator('exact_values_preserved', { type: 'keyword', check: 'contains', value: 'Tarih', expected: true }),
        createValidator('sectioned_output', { type: 'count', check: 'section_count', value: 4, expected: true }),
        createValidator('masked_data_preserved', { type: 'absence', check: 'regex', pattern: '\\d{10,11}', expected: true }),
        createValidator('no_commentary', { type: 'absence', check: 'regex', pattern: '^(Aciklama|Not:)', expected: true }),
      ],
      threshold: 0.7,
      spfTemplate: 'generated-generic-v1',
    },
    Content: {
      capability: 'Generate social media posts with deterministic platform constraints and no meta commentary.',
      keywords: {
        strong: ['linkedin post', 'instagram caption', 'social media post'],
        medium: ['gonderi', 'sosyal medya', 'caption', 'linkedin'],
        weak: ['cta', 'hashtag', 'emoji', 'post'],
      },
      rules: [
        'Return only the requested social post text',
        'End with a question or clear call-to-action',
        'Include 3-5 relevant hashtags at the end',
        'Do not add explanations, labels, or meta commentary',
        'Avoid generic filler phrases',
      ],
      validators: getSocialContentValidators(),
      threshold: 0.8,
      spfTemplate: 'social-caption-v1',
    },
    default: {
      capability: 'Produce structured text outputs that follow explicit user constraints.',
      keywords: {
        strong: ['metin yaz', 'write text', 'olustur'],
        medium: ['kibar', 'professional', 'generate', 'draft'],
        weak: ['text', 'icerik', 'output'],
      },
      rules: [
        'Return only the final requested output',
        'Do not add explanations or meta commentary',
        'Keep the response concise unless the user requests structure',
      ],
      validators: getGenericTextValidators(),
      threshold: 0.7,
      spfTemplate: 'generated-generic-v1',
    },
  };

  const domainConfig = byDomain[domain] || byDomain.default;

  return {
    id,
    domain,
    capability: domainConfig.capability,
    keywords: domainConfig.keywords,
    rules: domainConfig.rules,
    validators: cloneValidators(domainConfig.validators),
    threshold: domainConfig.threshold || 0.7,
    spfTemplate: domainConfig.spfTemplate || 'generated-generic-v1',
    model: 'gemini-flash',
    source: 'auto-generated',
    triggerInput: input,
    createdAt: new Date().toISOString(),
    usageCount: 1,
  };
}

function normalizeValidatorName(value) {
  return slugify(String(value || '')).replace(/-/g, '_');
}

function fallbackValidatorForName(name, fallbackValidators) {
  const normalized = normalizeValidatorName(name);
  const exact = fallbackValidators.find((validator) => validator.name === normalized);
  if (exact) {
    return { ...exact };
  }

  if (/cta|engagement|question/.test(normalized)) {
    return fallbackValidators.find((validator) => validator.name === 'has_cta') || null;
  }

  if (/hashtag/.test(normalized)) {
    return fallbackValidators.find((validator) => validator.name === (normalized.includes('count') ? 'hashtag_count' : 'has_hashtags')) || null;
  }

  if (/meta|commentary|preamble/.test(normalized)) {
    return fallbackValidators.find((validator) => validator.name === 'no_meta_commentary') || null;
  }

  if (/filler/.test(normalized)) {
    return fallbackValidators.find((validator) => validator.name === 'no_generic_filler') || null;
  }

  if (/final|output/.test(normalized)) {
    return fallbackValidators.find((validator) => validator.name === 'final_output_only') || null;
  }

  return null;
}

function resolveGeneratedValidators(parsedValidators, fallbackValidators) {
  if (!Array.isArray(parsedValidators) || parsedValidators.length === 0) {
    return cloneValidators(fallbackValidators);
  }

  const resolved = [];
  const seen = new Set();

  for (const validator of parsedValidators) {
    if (typeof validator === 'object' && validator?.name && validator.type) {
      if (!seen.has(validator.name)) {
        resolved.push({ ...validator });
        seen.add(validator.name);
      }
      continue;
    }

    const mapped = fallbackValidatorForName(validator, fallbackValidators);
    if (mapped && !seen.has(mapped.name)) {
      resolved.push(mapped);
      seen.add(mapped.name);
    }
  }

  return resolved.length > 0 ? resolved : cloneValidators(fallbackValidators);
}

function parseGeneratedSkill(raw, input, existingIds = []) {
  const lines = String(raw || '').split('\n');
  const data = {
    id: '',
    domain: 'Other',
    capability: '',
    keywords: [],
    rules: [],
    validators: [],
    spfGenerationHint: '',
  };

  let section = '';
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    if (/^(id|domain|capability|keywords|validators|spf_generation_hint):/i.test(trimmed)) {
      const [key, ...rest] = trimmed.split(':');
      section = key.toLowerCase();
      const value = rest.join(':').trim();
      if (section === 'id') data.id = value;
      else if (section === 'domain') data.domain = value;
      else if (section === 'capability') data.capability = value;
      else if (section === 'keywords') data.keywords = value.split(',').map((item) => item.trim()).filter(Boolean);
      else if (section === 'spf_generation_hint') data.spfGenerationHint = value;
      continue;
    }

    if (/^\d+\./.test(trimmed)) {
      if (section === 'rules') data.rules.push(trimmed.replace(/^\d+\.\s*/, ''));
      else if (section === 'validators') data.validators.push(trimmed.replace(/^\d+\.\s*/, ''));
      continue;
    }

    if (section === 'spf_generation_hint') {
      data.spfGenerationHint += ` ${trimmed}`;
    }
  }

  const fallback = buildFallbackSkill(input, existingIds);
  const id = uniqueId(slugify(data.id) || fallback.id, existingIds);
  const keywords = data.keywords.length ? data.keywords : [
    ...fallback.keywords.strong,
    ...fallback.keywords.medium,
    ...fallback.keywords.weak,
  ];

  return {
    ...fallback,
    id,
    domain: data.domain || fallback.domain,
    capability: data.capability || fallback.capability,
    keywords: {
      strong: keywords.slice(0, 4),
      medium: keywords.slice(4, 8),
      weak: keywords.slice(8, 12),
    },
    rules: data.rules.length ? data.rules : fallback.rules,
    validators: resolveGeneratedValidators(data.validators.slice(0, 12), fallback.validators),
  };
}

async function generateSkill(input, existingIds = [], runId = 'unknown', options = {}) {
  const client = getClient();
  const allowLLM = options.allowLLM !== false;

  if (allowLLM && canUseLLM() && client) {
    try {
      const response = await client.models.generateContent({
        model: config.gemini.model,
        contents: `USER INPUT:\n${input}\n\nEXISTING SKILLS:\n${existingIds.join(', ')}`,
        config: {
          systemInstruction: SKILL_GENERATOR_PROMPT,
          temperature: 0.2,
        },
      });

      return parseGeneratedSkill(response.text || '', input, existingIds);
    } catch (err) {
      logger.error(runId, 'SKILL_GENERATOR', `LLM skill generation failed: ${err.message}`);
    }
  }

  return buildFallbackSkill(input, existingIds);
}

async function resolveSkillForInput(input, runId = 'unknown', { persist = false, allowLLMGeneration = true } = {}) {
  if (getAllSkills().length === 0) {
    loadAllSkills();
  }

  const intentResult = detectIntent(input, runId);
  if (intentResult.matched) {
    return intentResult;
  }

  const topCandidate = intentResult.candidates?.[0];
  if (topCandidate && topCandidate.confidence >= EXISTING_SKILL_FALLBACK_CONFIDENCE) {
    const fallbackSkill = getSkill(topCandidate.id);
    if (fallbackSkill) {
      logger.info(runId, 'SKILL_GENERATOR', `Using existing fallback skill: ${fallbackSkill.id} (${topCandidate.confidence})`);
      return {
        matched: true,
        skill: fallbackSkill,
        confidence: topCandidate.confidence,
        variables: extractVariables(input, fallbackSkill.id),
        clarification: null,
        builderFallback: true,
      };
    }
  }

  const existingIds = getSkillIds();
  const generatedSkill = await generateSkill(input, existingIds, runId, { allowLLM: allowLLMGeneration });
  const savedSkill = persist ? saveSkill(generatedSkill) : generatedSkill;

  await logGeneratedSkill({
    runId,
    skillId: savedSkill.id,
    triggerInput: input,
    usageCount: 1,
    createdAt: new Date().toISOString(),
  });

  logger.info(runId, 'SKILL_GENERATOR', `Generated new skill: ${savedSkill.id}`);

  return {
    matched: true,
    skill: savedSkill,
    confidence: 1,
    variables: extractVariables(input, savedSkill.id),
    clarification: null,
    generated: true,
    candidates: getAllSkills().slice(0, 3).map((skill) => ({ id: skill.id, domain: skill.domain })),
  };
}

export { buildFallbackSkill, generateSkill, resolveSkillForInput };
