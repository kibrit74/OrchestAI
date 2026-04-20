import test from 'node:test';
import assert from 'node:assert/strict';
import { SPF_GENERATOR_PROMPT, SPF_EXECUTOR_PROMPT } from '../src/services/orchestPrompts.js';

test('SPF generator prompt enforces exact SPF section order and numbered deterministic rules', () => {
  assert.match(SPF_GENERATOR_PROMPT, /YOUR OUTPUT MUST BE A VALID SPF WITH THESE EXACT SECTIONS IN THIS EXACT ORDER:/);
  assert.match(SPF_GENERATOR_PROMPT, /@model[\s\S]*@context[\s\S]*@rules[\s\S]*@validator[\s\S]*@output/);
  assert.match(SPF_GENERATOR_PROMPT, /Number each rule starting from 1\. No bullets\. No dashes\./);
  assert.match(SPF_GENERATOR_PROMPT, /Subjective validators like "quality == high" are strictly forbidden\./);
  assert.match(SPF_GENERATOR_PROMPT, /Output ONLY the raw SPF text/);
});

test('SPF executor prompt enforces zero-deviation execution and no-chatbot behavior', () => {
  assert.match(SPF_EXECUTOR_PROMPT, /STEP 1 — PERSONA LOCK/);
  assert.match(SPF_EXECUTOR_PROMPT, /STEP 4 — PRE-OUTPUT AUDIT/);
  assert.match(SPF_EXECUTOR_PROMPT, /No clarifying questions — execute with what you have/);
  assert.match(SPF_EXECUTOR_PROMPT, /YOU ARE NOT A CHATBOT\. YOU ARE NOT AN ASSISTANT\./);
  assert.match(SPF_EXECUTOR_PROMPT, /RETURN OUTPUT\. NOTHING ELSE\./);
});
