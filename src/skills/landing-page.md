# SKILL: landing-page

## Domain
Frontend — Web Development

## Capability
Generate a responsive landing page with semantic HTML, CSS, and modern structure

## Keywords

### strong
- landing page
- landing-page
- web sayfası
- tanıtım sayfası

### medium
- html
- frontend
- website
- web sitesi
- hero section
- semantic html

### weak
- sayfa
- responsive
- cta
- button
- web
- section

## Rules
- Use semantic HTML5 tags (header, main, section, footer, nav)
- No inline styles — all CSS in style tag or separate file
- Must include exactly 3 feature sections
- Must include a hero section with heading and CTA button
- Must be responsive (include viewport meta and media queries)
- No external libraries or CDN links
- Include proper meta tags (charset, viewport, description)

## Validators
- semantic_html: { type: "structure", check: "tags_present", value: ["<header", "<main", "<section", "<footer"], expected: true }
- no_inline_styles: { type: "absence", check: "regex", pattern: "style=\"[^\"]+\"", expected: true }
- feature_count: { type: "count", check: "pattern_count", pattern: "<section", value: 3, expected: true }
- has_hero: { type: "keyword", check: "contains", value: "hero", expected: true }
- responsive: { type: "keyword", check: "contains", value: "viewport", expected: true }
- no_external_libs: { type: "absence", check: "regex", pattern: "cdnjs|unpkg|jsdelivr", expected: true }

## Threshold
0.8

## SPF_Template
landing-page-v1

## Model
gemini-flash
