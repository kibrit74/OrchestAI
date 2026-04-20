# SPF Skill Merge Fix Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the builder and generation pipeline use the same combined context: detected skill, skill rules, and user-extracted dynamic rules.

**Architecture:** Introduce a small shared composition layer that merges static skill rules with extracted request rules without duplication. Use that shared layer in both `buildPrompt()` and `generateController` so the SPF preview and the generated output are driven by the same composed skill context.

**Tech Stack:** Node.js, Express, vanilla frontend, Node test runner

---

### Task 1: Lock merge behavior with tests

**Files:**
- Modify: `tests/prompt-builder.test.js`
- Create: `tests/skill-composer.test.js`

- [ ] Step 1: Add failing tests for deduped skill-rule merging
- [ ] Step 2: Add failing tests for detected skill + merged SPF preview
- [ ] Step 3: Run focused tests and confirm they fail

### Task 2: Implement shared skill composition

**Files:**
- Create: `src/services/skillComposer.js`
- Modify: `src/services/promptBuilderService.js`
- Modify: `src/controllers/generateController.js`

- [ ] Step 1: Add a shared helper for merging static and dynamic rules
- [ ] Step 2: Use it in the builder flow after intent detection
- [ ] Step 3: Use it in the generate flow when the frontend passes built skill context
- [ ] Step 4: Keep fallback custom-generated behavior for unmatched requests

### Task 3: Keep frontend generate step aligned with built SPF

**Files:**
- Modify: `public/app.js`

- [ ] Step 1: Send selected skill id and extracted rules from build state into `/api/generate`
- [ ] Step 2: Preserve current UX while keeping build and generate in sync

### Task 4: Verify

**Files:**
- Modify: `tests/public-ui.test.js`

- [ ] Step 1: Add/update test coverage for frontend payload markers if needed
- [ ] Step 2: Run focused tests
- [ ] Step 3: Run full `npm.cmd test`
