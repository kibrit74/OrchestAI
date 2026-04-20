# SPF Builder UI Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a single-page three-panel UI in `public/` that exposes the real SPF build and generation pipeline.

**Architecture:** Serve a static single-page app from Express using plain HTML, CSS, and browser JavaScript. Keep the backend endpoints unchanged and bind the UI directly to `/api/build` and `/api/generate`, with frontend-only state handling for the two-step flow.

**Tech Stack:** Express static hosting, vanilla HTML/CSS/JavaScript, Node test runner

---

### Task 1: Establish the static app shell

**Files:**
- Create: `public/index.html`
- Create: `public/app.css`
- Create: `public/app.js`
- Test: `tests/public-ui.test.js`

- [ ] Step 1: Write failing tests for the page shell and pipeline labels
- [ ] Step 2: Run the tests and confirm they fail
- [ ] Step 3: Add the minimal HTML/CSS/JS shell with three named panels
- [ ] Step 4: Run the tests and confirm they pass

### Task 2: Add SPF build interaction

**Files:**
- Modify: `public/index.html`
- Modify: `public/app.js`
- Test: `tests/public-ui.test.js`

- [ ] Step 1: Write failing tests for build button state and API wiring markers
- [ ] Step 2: Run the tests and confirm they fail
- [ ] Step 3: Implement build-state rendering and SPF panel population
- [ ] Step 4: Run the tests and confirm they pass

### Task 3: Add generation, score, and alternatives presentation

**Files:**
- Modify: `public/index.html`
- Modify: `public/app.css`
- Modify: `public/app.js`
- Test: `tests/public-ui.test.js`

- [ ] Step 1: Write failing tests for output sections and validator summaries
- [ ] Step 2: Run the tests and confirm they fail
- [ ] Step 3: Implement generation rendering and alternative candidate list
- [ ] Step 4: Run the tests and confirm they pass

### Task 4: Verify end-to-end surface

**Files:**
- Modify: `tests/public-ui.test.js`

- [ ] Step 1: Add assertions for reset behavior and disabled state
- [ ] Step 2: Run the focused test file
- [ ] Step 3: Run the full test suite
