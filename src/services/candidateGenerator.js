import { GoogleGenAI } from '@google/genai';
import config from '../config/index.js';
import logger from '../utils/logger.js';
import { SPF_EXECUTOR_PROMPT } from './orchestPrompts.js';

let ai = null;

function getClient() {
  if (!ai && config.gemini.apiKey) {
    ai = new GoogleGenAI({ apiKey: config.gemini.apiKey });
  }
  return ai;
}

function withTimeout(promise, ms) {
  return Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error(`Timeout after ${ms}ms`)), ms)
    ),
  ]);
}

function assertRulesPresent(spf, runId = 'unknown') {
  const rulesIdx = spf.indexOf('@rules');

  if (rulesIdx === -1) {
    logger.error(runId, 'RULE_INTEGRITY_L2', 'HARD FAILURE - @rules block NOT found in model prompt');
    const err = new Error('Rule injection integrity violation (Layer 2): @rules missing from model prompt. Execution aborted.');
    err.code = 'RULES_MISSING';
    throw err;
  }

  const afterRules = spf.slice(rulesIdx + '@rules'.length);
  const nextSection = afterRules.indexOf('\n@');
  const rulesContent = (nextSection !== -1 ? afterRules.slice(0, nextSection) : afterRules).trim();
  const ruleLines = rulesContent.split('\n').filter((line) => /^(-|\d+\.)\s+/.test(line.trim()));

  if (ruleLines.length === 0) {
    logger.error(runId, 'RULE_INTEGRITY_L2', 'HARD FAILURE - @rules block is EMPTY in model prompt');
    const err = new Error('Rule injection integrity violation (Layer 2): @rules is empty. Execution aborted.');
    err.code = 'RULES_EMPTY';
    throw err;
  }

  logger.debug(runId, 'RULE_INTEGRITY_L2', `OK Layer 2 passed - ${ruleLines.length} rules present in model prompt`);
}

async function generateSingleCandidateWithModel(spf, model, timeoutMs, runId = 'unknown') {
  assertRulesPresent(spf, runId);

  const client = getClient();
  if (!client) throw new Error('Gemini client not initialized');

  const response = await withTimeout(
    client.models.generateContent({
      model,
      contents: spf,
      config: {
        systemInstruction: SPF_EXECUTOR_PROMPT,
        temperature: 0.7,
      },
    }),
    timeoutMs
  );

  return response.text || '';
}

function isRetryableModelError(err) {
  const message = String(err?.message || '');
  return /timeout/i.test(message) || /resource_exhausted/i.test(message) || /\b429\b/.test(message) || /quota exceeded/i.test(message);
}

function shouldAttemptFallback({ errors, primaryModel, fallbackModel }) {
  return Boolean(
    fallbackModel &&
    fallbackModel !== primaryModel &&
    Array.isArray(errors) &&
    errors.length > 0 &&
    errors.every(isRetryableModelError)
  );
}

function generateMockCandidate(skillId, variables, index) {
  const mocks = {
    'kvkk-petition': `TECHCORP A.S.
Kisisel Verilerin Korunmasi Kanunu Kapsaminda Basvuru

1. BASVURU SAHIBI
Ad Soyad: ${variables.applicant_name || 'Ahmet Yilmaz'}
T.C. Kimlik No: ${variables.tc_number ? variables.tc_number.slice(0, 6) + '***' + variables.tc_number.slice(9) : '123456***01'}

2. MUHATAP
${variables.company_name || 'TechCorp A.S.'}

3. BASVURU KONUSU
Kisisel verilerimin silinmesi talebi.

4. HUKUKI DAYANAK
6698 sayili Kisisel Verilerin Korunmasi Kanunu'nun Madde 11/1 hukmu uyarinca, veri sorumlusuna basvurarak kisisel verilerimin silinmesini, yok edilmesini veya anonim hale getirilmesini talep etme hakkim bulunmaktadir.

5. TALEP
Yukarida belirtilen hukuki dayanak cercevesinde, tarafinizca islenen tum kisisel verilerimin silinmesini talep ederim. KVKK Madde 13 uyarinca basvuruma 30 gun icinde yanit verilmesini beklemekteyim.

6. SONUC
Geregini saygilarimla arz ederim.

${variables.applicant_name || 'Ahmet Yilmaz'}
Tarih: ${new Date().toLocaleDateString('tr-TR')}`,

    'landing-page': `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="description" content="${variables.project_name || 'Product'} landing page">
  <title>${variables.project_name || 'Product'}</title>
</head>
<body>
  <header><nav>Logo</nav></header>
  <main>
    <div class="hero">
      <h1>Welcome</h1>
      <p>Build something amazing</p>
      <button class="cta">Get Started</button>
    </div>
  </main>
</body>
</html>`,

    'email-onboarding': `Hi ${variables.user_name || '{{name}}'},

Welcome to ${variables.product_name || 'our platform'} - we're thrilled to have you! Your ${variables.key_feature || 'dashboard'} is ready and waiting for you to explore. Get started in under 2 minutes.

[Get Started Now](${variables.cta_link || 'https://example.com'})

P.S. Reply to this email if you need any help - a real human will answer within an hour.`,

    'social-caption': `${variables.brand_name || 'We'} built this for people who refuse to settle for average.

Ready to level up? Drop a lightbulb if you agree.

#${(variables.topic || 'Innovation').replace(/\s+/g, '')} #StartupLife #BuildInPublic`,

    'code-review': `Issue 1: Debug Statement Found
Location: Line 5
Suggestion: Remove console.log() before production. Use a structured logger instead.

Issue 2: Unhandled Promise
Location: Line 12
Suggestion: Add try/catch around the async call or chain a .catch() handler.

Issue 3: Magic Number
Location: Line 8 - value "86400"
Suggestion: Extract to a named constant: const SECONDS_IN_DAY = 86400;`,
  };

  const base = mocks[skillId] || `Mock output for skill "${skillId}" - candidate ${index + 1}`;
  return index === 0 ? base : `${base}\n\n[Candidate variation ${index + 1}]`;
}

async function generateCandidatesWithModel(spf, skill, variables, runId, { model, timeoutMs, count }) {
  if (config.executionMode === 'mock') {
    const candidates = [];
    for (let i = 0; i < count; i++) {
      candidates.push(generateMockCandidate(skill.id, variables, i));
    }
    logger.info(runId, 'GENERATE', `${candidates.length} mock candidates generated`);
    return { candidates, errors: [] };
  }

  const results = await Promise.all(
    Array.from({ length: count }, async (_, index) => {
      try {
        const candidate = await generateSingleCandidateWithModel(spf, model, timeoutMs, runId);
        return {
          candidate: candidate && candidate.trim().length > 0 ? candidate : null,
          error: null,
        };
      } catch (err) {
        if (err.code === 'RULES_MISSING' || err.code === 'RULES_EMPTY') throw err;
        logger.error(runId, 'GENERATE', `Candidate ${index + 1} failed: ${err.message}`);
        return {
          candidate: null,
          error: err,
        };
      }
    })
  );

  const candidates = results
    .map((result) => result.candidate)
    .filter(Boolean);
  const errors = results
    .map((result) => result.error)
    .filter(Boolean);

  return { candidates, errors };
}

async function generateCandidates(spf, skill, variables, runId = 'unknown', options = {}) {
  const count = options.count ?? config.pipeline.maxCandidates;

  logger.info(runId, 'GENERATE', `Generating ${count} candidates (mode: ${config.executionMode}, model: ${config.gemini.model})`);
  assertRulesPresent(spf, runId);

  const primaryAttempt = await generateCandidatesWithModel(spf, skill, variables, runId, {
    model: config.gemini.model,
    timeoutMs: config.gemini.timeout,
    count,
  });

  if (primaryAttempt.candidates.length > 0) {
    logger.info(runId, 'GENERATE', `${primaryAttempt.candidates.length}/${count} candidates generated successfully`);
    return primaryAttempt.candidates;
  }

  if (shouldAttemptFallback({
    errors: primaryAttempt.errors,
    primaryModel: config.gemini.model,
    fallbackModel: config.gemini.fallbackModel,
  })) {
    logger.warn(runId, 'GENERATE', `Primary model failed. Retrying with fallback model ${config.gemini.fallbackModel}`);

    const fallbackAttempt = await generateCandidatesWithModel(spf, skill, variables, runId, {
      model: config.gemini.fallbackModel,
      timeoutMs: config.gemini.fallbackTimeout,
      count: 1,
    });

    if (fallbackAttempt.candidates.length > 0) {
      logger.info(runId, 'GENERATE', `Fallback model ${config.gemini.fallbackModel} generated ${fallbackAttempt.candidates.length} candidate(s) successfully`);
      return fallbackAttempt.candidates;
    }

    const fallbackSummary = fallbackAttempt.errors.map((err) => err.message).join(' | ');
    throw new Error(`All candidate generations failed. Fallback model also failed: ${fallbackSummary}`);
  }

  const primarySummary = primaryAttempt.errors.map((err) => err.message).join(' | ');
  throw new Error(`All candidate generations failed: ${primarySummary}`);
}

function removeDuplicates(candidates) {
  const seen = new Set();
  return candidates.filter((candidate) => {
    const key = candidate.toLowerCase().replace(/\s+/g, ' ').trim();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export { generateCandidates, removeDuplicates, isRetryableModelError, shouldAttemptFallback };
