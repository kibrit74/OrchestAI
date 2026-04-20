import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPrompt, buildGeneratorInput, hasRequiredSPFSections } from '../src/services/promptBuilderService.js';

test('buildPrompt merges detected skill and extracted rules into SPF preview', async () => {
  const result = await buildPrompt('LinkedIn gonderisi yaz, profesyonel ton, 2 emoji, CTA ekle');

  assert.ok(['social-caption', 'corporate-social-post'].includes(result.skill.id));
  assert.match(result.skill.domain, /(Content|Copywriting)/i);
  assert.ok(result.dynamicRules.includes('Use professional tone'));
  assert.ok(result.dynamicRules.includes('Include a clear call-to-action'));
  assert.ok(result.skill.rules.includes('Use professional tone'));
  assert.ok(result.skill.rules.includes('Include a clear call-to-action'));
  assert.match(result.spf, /@model[\s\S]*@context[\s\S]*@rules[\s\S]*@validator[\s\S]*@output/);
  assert.match(result.spf, /LinkedIn/i);
  assert.match(result.spf, /professional/i);
  assert.match(result.spf, /call-to-action|CTA/i);
  assert.equal(
    result.skill.validators.some((validator) => ['Issue', 'Suggestion', ''].includes(validator.value)),
    false
  );
  assert.equal(
    result.skill.validators.some((validator) => /Issue|Suggestion/.test(validator.pattern || '')),
    false
  );
  assert.equal(result.skill.spfTemplate, 'social-caption-v1');
  assert.match(result.spf, /Senior social media strategist/i);
  assert.doesNotMatch(result.spf, /Follow best writing practices/i);
  assert.match(result.spf, /IndexAI Context:/i);
});

test('buildPrompt generates a new reusable skill when no existing intent is matched', async () => {
  const result = await buildPrompt('Bana rastgele ama kibar bir seyler yaz');

  assert.equal(result.skill.id, 'custom-generated');
  assert.equal(result.skill.domain, 'General Content');
  assert.ok(Array.isArray(result.dynamicRules));
  assert.match(result.spf, /You are an expert content writer/i);
  assert.doesNotMatch(result.spf, /Follow best writing practices/i);
});

test('buildPrompt does not auto-generate a persisted skill for low-confidence scenario text in fast preview mode', async () => {
  const input = `---

**Senaryo 3 - Multi-Domain Agent (En Zor)**`;

  const result = await buildPrompt(input);

  assert.equal(result.skill.id, 'custom-generated');
  assert.deepEqual(result.dynamicRules, []);
  assert.match(result.spf, /User request:\n---/);
  assert.doesNotMatch(result.spf, /Follow best writing practices/i);
});

test('generator input includes both skill content and original user input', () => {
  const generatorInput = buildGeneratorInput('# SKILL: demo', 'Write a legal notice');

  assert.match(generatorInput, /SKILL:\n# SKILL: demo/);
  assert.match(generatorInput, /USER INPUT:\nWrite a legal notice/);
});

test('hasRequiredSPFSections validates complete SPF documents', () => {
  assert.equal(
    hasRequiredSPFSections('@model\nA\n@context\nB\n@rules\n1. X\n@validator\nx == true\n@output\nC'),
    true
  );
  assert.equal(
    hasRequiredSPFSections('@model\nA\n@context\nB\n@rules\n1. X\n@output\nC'),
    false
  );
});
