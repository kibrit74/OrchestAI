# SKILL: email-onboarding

## Domain
Copywriting — Email Marketing

## Capability
Generate a concise onboarding email for new users with CTA and PS line

## Keywords

### strong
- onboarding email
- welcome email
- hoş geldin maili
- karşılama maili

### medium
- email
- e-posta
- onboarding
- welcome
- mail
- newsletter
- karşılama

### weak
- hoş geldin
- kullanıcı
- yeni üye
- cta
- ps line

## Rules
- Maximum 3 sentences in body (before CTA)
- Must include exactly one clear CTA (call to action) button or link text
- Must include a PS line at the end
- Maximum 150 words total
- Warm, friendly but professional tone
- Must address user by name placeholder {{name}}

## Validators
- max_sentences: { type: "count", check: "sentence_count", value: 3, expected: true }
- has_cta: { type: "boolean", check: "regex", pattern: "(CTA|\\[.*\\]|Click here|Get Started|Hemen Başla|Başla)", expected: true }
- has_ps_line: { type: "keyword", check: "contains", value: "P.S.", expected: true }
- max_words: { type: "count", check: "word_count", value: 150, expected: true }

## Threshold
0.8

## SPF_Template
email-onboarding-v1

## Model
gemini-flash
