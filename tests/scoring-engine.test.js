import test from 'node:test';
import assert from 'node:assert/strict';
import { buildFeedback } from '../src/services/scoringEngine.js';

test('buildFeedback returns actionable guidance for social validator failures', () => {
  const feedback = buildFeedback([
    'has_cta',
    'has_hashtags',
    'hashtag_count',
    'no_meta_commentary',
    'no_generic_filler',
  ]);

  assert.deepEqual(feedback, [
    'Metin soru veya net bir CTA ile bitmeli',
    'Hashtag eklenmeli',
    'En az 3 hashtag kullanilmali',
    'Aciklama, not veya meta ifade eklenmemeli',
    'Genel gecer filler ifadeler kullanilmamali',
  ]);
});
