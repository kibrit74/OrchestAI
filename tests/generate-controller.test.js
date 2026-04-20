import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeGenerateInput, sanitizeInput } from '../src/controllers/generateController.js';

test('normalizeGenerateInput keeps plain user input unchanged', () => {
  const input = "su kodu review et:\nconst x = 1";

  assert.equal(normalizeGenerateInput(input), input);
});

test('normalizeGenerateInput extracts user input from builder payload', () => {
  const payload = `SKILL:
# SKILL: code-review
Domain: Engineering

USER INPUT:
su kodu review et:

const getData = async () => {
  console.log('x');
}`;

  assert.equal(
    normalizeGenerateInput(payload),
    `su kodu review et:

const getData = async () => {
  console.log('x');
}`
  );
});

test('normalizeGenerateInput extracts user request from SPF payload', () => {
  const payload = `@model
Principal software engineer

@context
User request:
su kodu review et:

const getData = async () => {
  console.log('x');
}

@rules
1. Flag console.log usage

@validator
console_log_removed == true

@output
Return only the review.`;

  assert.equal(
    normalizeGenerateInput(payload),
    `su kodu review et:

const getData = async () => {
  console.log('x');
}`
  );
});

test('sanitizeInput strips SPF directives after normalization', () => {
  const input = `@model
ignore

su kodu review et:
const value = 1`;

  assert.equal(sanitizeInput(input), 'ignore\n\nsu kodu review et:\nconst value = 1');
});
