import { getAllSkills, getSkill } from '../utils/skillParser.js';
import config from '../config/index.js';
import logger from '../utils/logger.js';

/**
 * Intent Guard Layer
 * 
 * Evaluates user input against all skills and returns the best match
 * WITH confidence scoring. Prevents misfire by requiring confidence > 0.7.
 * 
 * Anti-Misfire: A single keyword match is NOT enough.
 * Context of the full input is evaluated.
 */

/**
 * Normalize text for robust matching (Turkish character conversion).
 */
function normalize(text) {
  if (!text) return '';
  return text
    .toLowerCase()
    .replace(/ı/g, 'i')
    .replace(/ğ/g, 'g')
    .replace(/ş/g, 's')
    .replace(/ü/g, 'u')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c');
}

const ACTION_OVERRIDES = {
  'code-review': [
    'review et',
    'incele',
    'kontrol et',
    'hata var mi',
    'hata var mı',
    'debug',
    'refactor',
    'duzelt',
    'düzelt',
    'review',
    'check',
    'audit',
    'analyze',
  ],
};

const CODE_CONTEXT_HINTS = [
  'kod',
  'code',
  'function',
  'const',
  'let',
  'var',
  'class',
  'await',
  'async',
  'console.log',
  'fetch(',
  'api',
  'bug',
  'stack trace',
  'pull request',
  'pr',
];

function hasCodeReviewOverride(text, skillId) {
  if (skillId !== 'code-review') {
    return false;
  }

  const actions = ACTION_OVERRIDES['code-review'] || [];
  const hasAction = actions.some((action) => text.includes(normalize(action)));
  if (!hasAction) {
    return false;
  }

  const hasCodeHint =
    CODE_CONTEXT_HINTS.some((hint) => text.includes(normalize(hint))) ||
    /(?:const|let|var|function|class|=>|console\.log|await|async|fetch\(|return\s|\{|\})/.test(text);

  return hasCodeHint;
}

/**
 * Calculate deterministic score based on tiered keywords.
 * Includes explicit double-count prevention via Set.
 *
 * @returns {object} { score, matched }
 */
function calculateConfidence(input, skill) {
  const text = normalize(input);
  const keywords = skill.keywords || { strong: [], medium: [], weak: [] };

  let score = 0;
  let matched = { strong: 0, medium: 0, weak: 0 };
  const used = new Set();

  function matchKeyword(keyword) {
    const key = normalize(keyword);
    if (!key || used.has(key)) return false;
    if (text.includes(key)) {
      used.add(key);
      return true;
    }
    return false;
  }

  (keywords.strong || []).forEach(k => {
    if (matchKeyword(k)) {
      score += 0.6;
      matched.strong++;
    }
  });

  (keywords.medium || []).forEach(k => {
    if (matchKeyword(k)) {
      score += 0.25;
      matched.medium++;
    }
  });

  (keywords.weak || []).forEach(k => {
    if (matchKeyword(k)) {
      score += 0.1;
      matched.weak++;
    }
  });

  if (hasCodeReviewOverride(text, skill.id)) {
    score = 1;
  }

  if (score > 1) score = 1;

  console.log(`[INTENT DEBUG] ${skill.id}`, { score, matched });

  return { score, matched };
}

/**
 * Extract variables from user input using simple pattern matching.
 * Returns an object with extracted entities.
 */
function extractVariables(input, skillId) {
  const vars = {};

  // TC number detection
  const tcMatch = input.match(/\b(\d{11})\b/);
  if (tcMatch) vars.tc_number = tcMatch[1];

  // Name detection (basic: words after "for" / "için" or capitalized sequences)
  const forMatch = input.match(/(?:for|için)\s+([A-ZÇĞİÖŞÜa-zçğıöşü]+(?:\s+[A-ZÇĞİÖŞÜa-zçğıöşü]+)*)/i);
  if (forMatch) vars.applicant_name = forMatch[1].trim();

  // Company detection (words before A.Ş., Inc, Corp, Ltd, etc.)
  const companyMatch = input.match(/(?:at|@|de|da)\s+([A-ZÇĞİÖŞÜa-zçğıöşü\s]+?(?:\s*(?:A\.Ş\.|Inc|Corp|Ltd|LLC|GmbH))?)/i);
  if (companyMatch) vars.company_name = companyMatch[1].trim();

  // Platform detection (for social captions)
  const platforms = ['instagram', 'linkedin', 'twitter', 'facebook', 'tiktok'];
  for (const p of platforms) {
    if (input.toLowerCase().includes(p)) {
      vars.platform = p.charAt(0).toUpperCase() + p.slice(1);
      break;
    }
  }

  // Product name / project name (generic extraction)
  if (!vars.applicant_name && !vars.company_name) {
    const aboutMatch = input.match(/(?:about|for|hakkında|için)\s+(.+?)(?:\.|$)/i);
    if (aboutMatch) {
      vars.project_name = aboutMatch[1].trim();
      vars.product_name = aboutMatch[1].trim();
    }
  }

  // Store raw input
  vars.description = input;
  vars.amount = input.match(/\b[\d.]+(?:,\d+)?\s*TL\b/i)?.[0] || '';
  vars.invoice_numbers = (input.match(/\b[A-Z]{2,}-\d{4}-\d+\b/g) || []).join(', ');
  vars.tax_number = input.match(/\b\d{7}\*{4}\b/)?.[0] || '';
  vars.interest_basis = input.match(/3095.*?% ?\d+\s*yıllık/i)?.[0] || '';
  vars.delivery_channel = /kep/i.test(input) ? 'KEP' : '';
  vars.document_date = new Date().toLocaleDateString('tr-TR');
  vars.topic = input;
  vars.user_name = vars.applicant_name || '{{name}}';
  vars.brand_name = vars.company_name || vars.project_name || '';
  vars.tone = 'professional';
  vars.features = '';
  vars.key_feature = '';
  vars.cta_link = 'https://example.com';
  vars.language = 'JavaScript';
  vars.code = '';

  return vars;
}

/**
 * Main intent detection entry point.
 * Implements Intent Guard Layer with confidence threshold.
 */
function detectIntent(input, runId = 'unknown') {
  const skills = getAllSkills();

  if (skills.length === 0) {
    throw new Error('No skills loaded. Cannot detect intent.');
  }

  // Score each skill
  const scored = skills.map(skill => {
    const result = calculateConfidence(input, skill);
    return {
      skill,
      confidence: result.score,
      matched: result.matched
    };
  });

  // Sort by confidence descending
  scored.sort((a, b) => b.confidence - a.confidence);

  const best = scored[0];
  // BONUS: Guard Upgrade
  // 1. Fallback to clarification if best match is weak
  if (best.confidence < 0.7) {
    logger.warn(runId, 'INTENT', `Best match "${best.skill.id}" confidence ${best.confidence} < 0.7`);
      return {
        matched: false,
        skill: null,
        confidence: best.confidence,
        candidates: scored.slice(0, 3).map(s => ({ id: s.skill.id, domain: s.skill.domain, confidence: s.confidence, matched: s.matched })),
        clarification: buildClarification(scored.slice(0, 3)),
      };
  }

  // 2. Ambiguity check: if top-2 are very close AND have high base confidence
  if (scored.length > 1) {
    const secondBest = scored[1];
    if (secondBest.confidence > 0.6 && (best.confidence - secondBest.confidence) < 0.15) {
      logger.warn(runId, 'INTENT', `Ambiguous: "${best.skill.id}" (${best.confidence}) vs "${secondBest.skill.id}" (${secondBest.confidence})`);
      return {
        matched: false,
        skill: null,
        confidence: best.confidence,
        candidates: scored.slice(0, 3).map(s => ({ id: s.skill.id, domain: s.skill.domain, confidence: s.confidence, matched: s.matched })),
        clarification: buildClarification(scored.slice(0, 2)),
      };
    }
  }

  // Matched!
  logger.info(runId, 'INTENT', `Matched skill: ${best.skill.id} (confidence: ${best.confidence})`);

  const variables = extractVariables(input, best.skill.id);

  return {
    matched: true,
    skill: best.skill,
    confidence: best.confidence,
    matchedTokens: best.matched,
    variables,
    clarification: null,
  };
}

/**
 * Build a clarification message when intent is ambiguous.
 */
function buildClarification(topCandidates) {
  const options = topCandidates
    .map(c => `• ${c.skill.id} (${c.skill.domain})`)
    .join('\n');

  return `I couldn't determine the exact intent. Did you mean one of these?\n\n${options}\n\nPlease specify or rephrase your request.`;
}

/**
 * Force-select a specific skill (when user provides skill explicitly).
 */
function forceSkill(skillId, input, runId = 'unknown') {
  const skill = getSkill(skillId);
  if (!skill) {
    throw new Error(`Skill "${skillId}" not found.`);
  }

  logger.info(runId, 'INTENT', `Force-selected skill: ${skillId}`);
  const variables = extractVariables(input, skillId);

  return {
    matched: true,
    skill,
    confidence: 1.0,
    variables,
    clarification: null,
  };
}

export { detectIntent, forceSkill, calculateConfidence as calculateScore, normalize, extractVariables };
