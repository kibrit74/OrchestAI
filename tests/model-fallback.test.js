import test from 'node:test';
import assert from 'node:assert/strict';
import { isRetryableModelError, shouldAttemptFallback } from '../src/services/candidateGenerator.js';

test('isRetryableModelError returns true for timeouts and resource exhaustion', () => {
  assert.equal(isRetryableModelError(new Error('Timeout after 15000ms')), true);
  assert.equal(isRetryableModelError(new Error('RESOURCE_EXHAUSTED quota exceeded')), true);
  assert.equal(isRetryableModelError(new Error('429 Too Many Requests')), true);
  assert.equal(isRetryableModelError(new Error('API key not valid')), false);
});

test('shouldAttemptFallback requires retryable errors and a different fallback model', () => {
  assert.equal(
    shouldAttemptFallback({
      errors: [new Error('Timeout after 15000ms')],
      primaryModel: 'gemini-3.1-pro-preview',
      fallbackModel: 'gemini-2.5-flash',
    }),
    true
  );

  assert.equal(
    shouldAttemptFallback({
      errors: [new Error('API key not valid')],
      primaryModel: 'gemini-3.1-pro-preview',
      fallbackModel: 'gemini-2.5-flash',
    }),
    false
  );

  assert.equal(
    shouldAttemptFallback({
      errors: [new Error('Timeout after 15000ms')],
      primaryModel: 'gemini-2.5-flash',
      fallbackModel: 'gemini-2.5-flash',
    }),
    false
  );
});
