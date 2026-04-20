# SKILL: kvkk-petition

## Domain
Legal — Turkey

## Capability
KVKK Article 11 personal data deletion petition

## Keywords

### strong
- kvkk
- kişisel verilerin korunması
- kişisel veri silme
- kvkk dilekçe
- kvkk başvuru
- gdpr

### medium
- dilekçe
- petition
- silme
- deletion
- kişisel veri
- veri silme
- madde 11
- veri sorumlusu

### weak
- tc kimlik
- kimlik numarası
- başvuru
- veri
- koruma
- anonim
- imha
- şirketi
- tc

## Rules
- Mask TC identity: show as 123456***01 format
- Cite KVKK Article 11/1 (Madde 11/1) explicitly
- Reference 30-day legal response window (KVKK Article 13)
- End with exact phrase: "Gereğini saygılarımla arz ederim"
- Use numbered items, not dashes or bullets
- Six sections required: header / applicant / subject / legal basis / request / signature

## Validators
- tc_masked: { type: "boolean", check: "regex", pattern: "\\d{6}\\*{3}\\d{2}", expected: true }
- kvkk_article_11_cited: { type: "keyword", check: "contains", value: "Madde 11", expected: true }
- thirty_days_referenced: { type: "keyword", check: "contains", value: "30", expected: true }
- formal_closing: { type: "keyword", check: "contains", value: "Gereğini saygılarımla arz ederim", expected: true }
- numbered_items: { type: "boolean", check: "regex", pattern: "^\\d+[.)]", expected: true }
- six_sections: { type: "count", check: "section_count", value: 6, expected: true }

## Threshold
1.0

## SPF_Template
kvkk-petition-v1

## Model
gemini-flash
