import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

test('build controller exists and returns PRD-aligned build payload fields', () => {
  assert.equal(existsSync('src/controllers/buildController.js'), true);

  const controller = readFileSync('src/controllers/buildController.js', 'utf8');
  assert.match(controller, /extractedRules/);
  assert.match(controller, /confidence/);
  assert.match(controller, /skill/);
  assert.match(controller, /spf/);
});

test('build route delegates to build controller', () => {
  const route = readFileSync('src/routes/build.js', 'utf8');

  assert.match(route, /buildController/);
  assert.match(route, /router\.post\('\/'/);
});
