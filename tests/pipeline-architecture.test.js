import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('generate controller delegates generation flow to pipeline orchestrator', () => {
  const controller = readFileSync(new URL('../src/controllers/generateController.js', import.meta.url), 'utf8');

  assert.match(controller, /runGenerationPipeline/);
  assert.doesNotMatch(controller, /generateCandidates\(/);
  assert.doesNotMatch(controller, /validateAllCandidates\(/);
});
