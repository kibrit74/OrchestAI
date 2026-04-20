import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

test('static single-page app files exist', () => {
  assert.equal(existsSync('public/index.html'), true);
  assert.equal(existsSync('public/app.css'), true);
  assert.equal(existsSync('public/app.js'), true);
});

test('index page declares the three-panel SPF builder layout', () => {
  const html = readFileSync('public/index.html', 'utf8');

  assert.match(html, /INPUT/i);
  assert.match(html, /SPF\s*ENGINE/i);
  assert.match(html, /OUTPUT\s*\+\s*SCORE/i);
  assert.match(html, /Build SPF/i);
  assert.match(html, /Generate Output/i);
  assert.match(html, /History/i);
  assert.match(html, /Agent/i);
  assert.match(html, /pipeline-tracker/i);
  assert.match(html, /id="skill-grid"/i);
  assert.match(html, /id="model-select"/i);
  assert.match(html, /id="iterations-select"/i);
  assert.match(html, /id="copy-output"/i);
  assert.match(html, /id="run-metadata"/i);
  assert.match(html, /id="generate-button"[^>]*disabled/i);
  assert.match(html, /id="rule-chips"/i);
  assert.match(html, /id="spf-preview"/i);
  assert.match(html, /id="best-output"/i);
  assert.match(html, /id="alternatives-list"/i);
});

test('frontend script wires build and generate actions against real API routes', () => {
  const script = readFileSync('public/app.js', 'utf8');

  assert.match(script, /\/api\/build/);
  assert.match(script, /\/api\/generate/);
  assert.match(script, /\/api\/copy/);
  assert.match(script, /generateButton\.disabled\s*=\s*!state\.buildResult/);
  assert.match(script, /state\.generateResult\s*=\s*null/);
  assert.match(script, /state\.selectedSkill/);
  assert.match(script, /state\.selectedModel/);
  assert.match(script, /state\.iterations/);
  assert.match(script, /extractedRules/);
  assert.match(script, /needsClarification/);
  assert.match(script, /clarification-candidates/);
  assert.match(script, /rulesPassed/);
  assert.match(script, /rulesFailed/);
  assert.match(script, /pipelineSteps/);
  assert.match(script, /copy-output/);
});

test('default Gemini model is set to the requested Pro tier', () => {
  const config = readFileSync('src/config/index.js', 'utf8');
  assert.match(config, /model:\s*process\.env\.GEMINI_MODEL\s*\|\|\s*'gemini-3\.1-pro-preview'/);
});
