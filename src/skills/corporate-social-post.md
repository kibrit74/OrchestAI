# SKILL: corporate-social-post

## Domain
Copywriting

## Capability
Generates corporate social media posts with deterministic social constraints and no meta commentary.

## Keywords

### strong
- instagram
- linkedin
- social media
- post

### medium
- gonderi
- sosyal medya
- corporate
- kurumsal

### weak
- cta
- call to action
- brand
- marka

## Rules
- Return only the requested social post text
- End with a question or clear call-to-action
- Include 3-5 relevant hashtags at the end
- Do not add explanations, labels, or meta commentary
- Avoid generic filler phrases

## Validators
- has_cta: { type: "boolean", check: "regex", pattern: "(\\?|call to action|cta|link in bio|yorum|comment|share|paylas|inceleyin|tiklayin|tiklayin simdi)\\s*$", expected: true }
- has_hashtags: { type: "boolean", check: "regex", pattern: "#\\w+", expected: true }
- hashtag_count: { type: "count", check: "pattern_count", pattern: "#\\w+", value: 3, expected: true }
- no_meta_commentary: { type: "absence", check: "regex", pattern: "^(Here is|Here's|Iste|Aciklama|Not:|Note:|Output:|Cikti:)", expected: true }
- no_generic_filler: { type: "absence", check: "regex", pattern: "(In today's fast-paced world|gunumuzun hizli tempolu dunyasinda|artik bir vizyon degil)", expected: true }

## Threshold
0.8

## SPF_Template
social-caption-v1

## Model
gemini-flash
