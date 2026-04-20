import test from 'node:test';
import assert from 'node:assert/strict';
import { buildIndexManifestContext, injectManifestContext } from '../src/services/indexManifestService.js';

test('buildIndexManifestContext creates a compact manifest block for skill and input', () => {
  const context = buildIndexManifestContext({
    skill: {
      id: 'social-caption',
      domain: 'Content',
      capability: 'Generate social posts',
    },
    input: 'LinkedIn gonderisi yaz, profesyonel ton, 2 emoji, CTA ekle',
    variables: {
      platform: 'Linkedin',
      tone: 'professional',
    },
  });

  assert.match(context, /IndexAI Context:/);
  assert.match(context, /Skill: social-caption/);
  assert.match(context, /Domain: Content/);
  assert.match(context, /Platform: Linkedin/);
  assert.match(context, /Tone: professional/);
});

test('injectManifestContext inserts manifest block inside @context before @rules', () => {
  const spf = `@model
Demo

@context
User request:
test

@rules
- Rule
`;

  const injected = injectManifestContext(spf, 'IndexAI Context:\nSkill: demo');

  assert.match(injected, /@context[\s\S]*IndexAI Context:\nSkill: demo[\s\S]*@rules/);
});
