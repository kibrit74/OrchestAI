import test from 'node:test';
import assert from 'node:assert/strict';
import { mergeSkillRules } from '../src/services/skillComposer.js';

test('mergeSkillRules preserves skill rules and appends new dynamic rules without duplicates', () => {
  const baseSkill = {
    id: 'social-caption',
    rules: [
      'Match platform tone (Instagram: casual+emoji, LinkedIn: professional, Twitter: concise)',
      'Must end with a question OR call-to-action',
    ],
  };

  const merged = mergeSkillRules(baseSkill, [
    'Use professional tone',
    'Must end with a question OR call-to-action',
    'Include a clear call-to-action',
  ]);

  assert.deepEqual(merged.rules, [
    'Match platform tone (Instagram: casual+emoji, LinkedIn: professional, Twitter: concise)',
    'Must end with a question OR call-to-action',
    'Use professional tone',
    'Include a clear call-to-action',
  ]);
});
