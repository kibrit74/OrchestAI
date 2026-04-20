# SKILL: payment-default-notice

## Domain
Legal — Turkey

## Capability
Draft pre-enforcement payment default notices for Turkish commercial disputes

## Keywords

### strong
- ihtarname
- odeme ihtari
- ödeme ihtarı
- icra takibi
- alacak ihtarnamesi
- borç ihtarnamesi
- temerrut ihtari
- temerrüt ihtarı

### medium
- tedarikci
- tedarikçi
- odeme anlasmazligi
- ödeme anlaşmazlığı
- fatura numarasi
- fatura numarası
- tbk 117
- tbk 123
- gecikme faizi
- kep
- noter onayli
- noter onaylı

### weak
- faiz
- alacak
- odeme
- ödeme
- fatura
- hukuk departmani
- hukuk departmanı
- tedarik
- vergi numarasi
- vergi numarası

## Rules
- Use formal Turkish legal notice language
- State the receivable amount both in digits and in writing
- Include a 7-day payment deadline warning before enforcement
- Reference all invoice numbers provided by the user
- Mention Turkish Code of Obligations Articles 117 and 123 when requested
- Mention KEP notification validity when requested
- Mask tax numbers if the user provides them masked
- Use exactly 6 numbered sections
- Request a notarized copy when requested

## Validators
- formal_legal_tone: { type: "keyword", check: "contains", value: "ihtar", expected: true }
- payment_deadline_present: { type: "keyword", check: "contains", value: "7", expected: true }
- enforcement_warning_present: { type: "keyword", check: "contains", value: "icra takibi", expected: true }
- tbk_reference_present: { type: "keyword", check: "contains", value: "117", expected: true }
- six_sections_present: { type: "count", check: "section_count", value: 6, expected: true }

## Threshold
0.8

## SPF_Template
payment-default-notice-v1

## Model
gemini-pro
