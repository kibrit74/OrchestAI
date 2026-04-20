# SKILL: code-review

## Domain
Engineering — Code Quality

## Capability
Review code snippets for quality, patterns, and common mistakes

## Keywords

### strong
- code review
- kod incelemesi
- pr review
- pull request

### medium
- review
- inceleme
- refactor
- debug
- hata ayıklama
- bug

### weak
- kod
- code
- pr
- github
- issue
- suggestion
- geliştirme

## Rules
- Flag any console.log statements as issues
- Verify async/await usage (no unhandled promises)
- Check for proper error handling (try/catch or .catch)
- Flag magic numbers and suggest constants
- Check for proper variable naming (camelCase)
- Output must be structured: Issue / Location / Suggestion format

## Validators
- structured_output: { type: "keyword", check: "contains", value: "Issue", expected: true }
- has_suggestions: { type: "keyword", check: "contains", value: "Suggestion", expected: true }
- no_generic_feedback: { type: "absence", check: "regex", pattern: "^(Looks good|No issues|LGTM)$", expected: true }

## Threshold
0.8

## SPF_Template
code-review-v1

## Model
gemini-flash
