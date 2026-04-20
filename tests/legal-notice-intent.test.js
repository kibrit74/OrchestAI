import test from 'node:test';
import assert from 'node:assert/strict';
import { loadAllSkills } from '../src/utils/skillParser.js';
import { detectIntent } from '../src/services/intentDetector.js';
import { buildPrompt } from '../src/services/promptBuilderService.js';

loadAllSkills();

const legalNoticeInput = `Bir e-ticaret şirketinin hukuk departmanı, tedarikçiyle yaşanan 847.500 TL'lik ödeme anlaşmazlığı için icra takibinden önce son bir ihtarname göndermek istiyor.
7 günlük ödeme ihtarı, süre geçerse icra takibi başlatılacağı uyarısı.
INV-2024-0847, INV-2024-0891, INV-2024-0923 fatura numaraları geçmeli.
Türk Borçlar Kanunu 117. ve 123. madde atfı olsun.`;

test('detectIntent matches legal payment notice requests to the dedicated legal skill', () => {
  const result = detectIntent(legalNoticeInput, 'test-legal-notice');

  assert.equal(result.matched, true);
  assert.equal(result.skill.id, 'payment-default-notice');
});

test('buildPrompt uses the legal payment notice skill for debt warning requests', async () => {
  const result = await buildPrompt(legalNoticeInput);

  assert.equal(result.skill.id, 'payment-default-notice');
  assert.match(result.spf, /@model[\s\S]*@context[\s\S]*@rules[\s\S]*@validator[\s\S]*@output/);
  assert.match(result.spf, /847\.500 TL/i);
  assert.match(result.spf, /INV-2024-0847/i);
  assert.match(result.spf, /117/);
  assert.match(result.spf, /123/);
});

test('detectIntent prioritizes code-review when review action appears with payment-related code terms', () => {
  const result = detectIntent(
    `su processPayment kodunu review et:

const processPayment = async () => {
  const result = await fetch('/api/pay');
  const json = result.json();
  console.log(json);
  return json;
}`,
    'test-code-review-override'
  );

  assert.equal(result.matched, true);
  assert.equal(result.skill.id, 'code-review');
});
