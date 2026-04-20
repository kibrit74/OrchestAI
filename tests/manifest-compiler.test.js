import test from 'node:test';
import assert from 'node:assert/strict';
import { compileManifest } from '../src/services/manifestCompiler.js';

test('compileManifest turns raw text into a ready manifest with sections, chunks, and skill hints', () => {
  const result = compileManifest({
    source: 'text',
    data: `# Agent Platform

User input flows through intent detection and a skill generator.

Validators check final output only and reject meta commentary.`,
  });

  assert.equal(result.status, 'ready');
  assert.match(result.manifestId, /^manifest-/);
  assert.equal(result.source, 'text');
  assert.ok(result.sections.length >= 1);
  assert.ok(result.chunks.length >= 1);
  assert.ok(result.skillHints.some((hint) => hint.validator === 'final_output_only'));
  assert.equal(result.manifest.manifestId, result.manifestId);
});

test('compileManifest removes duplicate lines before sectioning and chunking', () => {
  const result = compileManifest({
    source: 'text',
    data: `Preserve explicit values.
Preserve explicit values.
Return only the final output.`,
  });

  assert.equal(result.normalizedText, 'Preserve explicit values.\nReturn only the final output.');
});

test('compileManifest infers deterministic domain hints from legal content', () => {
  const result = compileManifest({
    source: 'text',
    data: 'KVKK kapsaminda veri silme talebi ve basvuru dilekcesi hazirla.',
  });

  assert.equal(result.domain, 'Legal');
  assert.ok(result.skillHints.some((hint) => hint.validator === 'preserves_user_values'));
});

test('compileManifest rejects empty source data with a clear error', () => {
  assert.throws(
    () => compileManifest({ source: 'text', data: '   ' }),
    /Manifest data is required/
  );
});
