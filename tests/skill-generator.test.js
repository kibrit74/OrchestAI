import test from 'node:test';
import assert from 'node:assert/strict';
import { buildFallbackSkill } from '../src/services/skillGeneratorService.js';

test('buildFallbackSkill creates a reusable engineering skill for unmatched code review-like requests', () => {
  const skill = buildFallbackSkill(
    'su processPayment kodunu review et const processPayment = async () => { console.log("x") }',
    ['code-review']
  );

  assert.notEqual(skill.id, 'code-review');
  assert.equal(skill.domain, 'Engineering');
  assert.equal(skill.spfTemplate, 'generated-generic-v1');
  assert.ok(skill.rules.length >= 5);
});

test('buildFallbackSkill creates deterministic social validators for social post requests', () => {
  const skill = buildFallbackSkill(
    'LinkedIn gonderisi yaz, profesyonel ton, 2 emoji, CTA ekle',
    ['social-caption', 'corporate-social-post']
  );

  assert.equal(skill.domain, 'Content');
  assert.equal(skill.spfTemplate, 'social-caption-v1');
  assert.deepEqual(
    skill.validators.map((validator) => validator.name),
    ['has_cta', 'has_hashtags', 'hashtag_count', 'no_meta_commentary', 'no_generic_filler']
  );
  assert.equal(
    skill.validators.some((validator) => ['Issue', 'Suggestion', ''].includes(validator.value)),
    false
  );
});

test('buildFallbackSkill keeps generic text validators conservative and never uses review placeholders', () => {
  const skill = buildFallbackSkill('Bana rastgele ama kibar bir seyler yaz', ['custom-generated']);

  assert.equal(skill.domain, 'Other');
  assert.equal(skill.spfTemplate, 'generated-generic-v1');
  assert.equal(
    skill.validators.some((validator) => ['Issue', 'Suggestion', ''].includes(validator.value)),
    false
  );
  assert.deepEqual(
    skill.validators.map((validator) => validator.name),
    ['final_output_only', 'no_meta_commentary']
  );
});
