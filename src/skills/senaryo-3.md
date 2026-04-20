# SKILL: senaryo-3

## Domain
Other

## Capability
Produce structured text outputs that follow explicit user constraints.

## Keywords

### strong
- metin yaz
- write text
- olustur
- oluştur

### medium
- kibar
- professional
- generate
- draft

### weak
- text
- icerik
- içerik
- output

## Rules
- Preserve the user requested tone explicitly
- Keep all user provided names and numbers verbatim
- Return only the final requested output
- Do not add explanations or meta commentary
- Follow any explicit structure requested by the user

## Validators
- tone_applied: { type: "keyword", check: "contains", value: "", expected: true }
- verbatim_values_preserved: { type: "keyword", check: "contains", value: "", expected: true }
- final_output_only: { type: "absence", check: "regex", pattern: "^(Açıklama|Explanation):", expected: true }
- no_meta_commentary: { type: "absence", check: "regex", pattern: "^(Here is|İşte)", expected: true }
- structure_followed: { type: "keyword", check: "contains", value: "", expected: true }

## Threshold
0.7

## SPF_Template
generated-generic-v1

## Model
gemini-flash
