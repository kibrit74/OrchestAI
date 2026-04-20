function buildFeedback(failedRules) {
  if (!failedRules || failedRules.length === 0) return [];

  const feedbackMap = {
    tc_masked: 'TC kimlik numarasi maskeli gosterilmeli (123456***01 formatinda)',
    kvkk_article_11_cited: 'KVKK Madde 11/1 acikca belirtilmeli',
    thirty_days_referenced: '30 gunluk yasal sure referans verilmeli',
    formal_closing: '"Geregini saygilarimla arz ederim" ile bitirilmeli',
    numbered_items: 'Madde isaretleri yerine numarali liste kullanilmali (1. 2. 3.)',
    six_sections: 'Tam olarak 6 bolum icermeli',
    semantic_html: 'Semantic HTML5 etiketleri kullanilmali (header, main, section, footer)',
    no_inline_styles: 'Inline style kullanilmamali',
    feature_count: 'Tam olarak 3 feature bolumu olmali',
    has_hero: 'Hero section olmali',
    responsive: 'Responsive olmali (viewport meta tag)',
    no_external_libs: 'Harici kutuphane veya CDN kullanilmamali',
    has_cta: 'Metin soru veya net bir CTA ile bitmeli',
    no_meta_commentary: 'Aciklama, not veya meta ifade eklenmemeli',
    no_generic_filler: 'Genel gecer filler ifadeler kullanilmamali',
    has_ps_line: 'P.S. satiri eklenmeli',
    max_words: 'Maksimum kelime sayisi asilamali',
    max_sentences: 'Maksimum cumle sayisi asilamali',
    has_hashtags: 'Hashtag eklenmeli',
    hashtag_count: 'En az 3 hashtag kullanilmali',
    ends_with_engagement: 'Soru veya CTA ile bitirilmeli',
    structured_output: 'Cikti yapilandirilmis formatta olmali (Issue / Location / Suggestion)',
    has_suggestions: 'Oneri (Suggestion) icermeli',
  };

  return failedRules.map((rule) => feedbackMap[rule] || `Rule "${rule}" failed - fix it.`);
}

export { buildFeedback };
