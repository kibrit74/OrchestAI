# OrchestAI Platform PRD
## AI Agent Training & Distribution Platform

> "Fine-tuning olmadan. RAG kurmadan. Prompt mühendisi tutmadan."

---

## What Is This

OrchestAI bir AI agent eğitim ve dağıtım platformudur.

Şirket kendi verisini yükler. Platform otomatik olarak o veriye göre eğitilmiş, ölçülebilir, deterministik bir AI agent üretir ve API olarak dağıtır.

Kullanıcı ne prompt yazmak zorunda kalır, ne embedding pipeline kurmak zorunda kalır, ne de model fine-tune etmek zorunda kalır.

---

## The Problem

Bugün bir şirket AI agent kurmak istediğinde şunları yapmak zorunda:

1. Veriyi temizle ve hazırla
2. Embedding pipeline kur (RAG)
3. Prompt mühendisi tut
4. Model fine-tune et (opsiyonel ama pahalı)
5. Output kalitesini manuel kontrol et
6. Her güncellemede baştan başla

Bu süreç:
- Pahalı (embedding + fine-tuning maliyeti)
- Yavaş (haftalarca sürer)
- Kırılgan (model güncellenmesi her şeyi bozar)
- Ölçülemez (output kalitesi subjektif)

---

## The Solution

OrchestAI bu süreci 4 adıma indirir:

```
1. Veriyi yükle (PDF, Excel, URL)
2. Platform Skill + SPF + Manifest üretir
3. Agent'ı test et ve onayla
4. API olarak dağıt
```

Her adım otomatik. Her output ölçülebilir. Her agent deterministik.

---

## Core Architecture

```
RAW DATA
(PDF / Excel / URL)
    ↓
MANIFEST COMPILER
- Temizle
- Section detect
- Chunk + index
- Skill hint çıkar
    ↓
SKILL GENERATOR
- Domain detect
- Rule extraction
- Validator tanımla
- SPF template üret
    ↓
SPF ENGINE
- Static rules + dynamic rules merge
- Context injection
- @model / @context / @rules / @validator / @output
    ↓
AGENT RUNTIME
- 3 candidate generate
- Validator engine (deterministik)
- Scoring + selection
- Feedback loop (retry)
    ↓
API GATEWAY
- REST endpoint
- Rate limiting
- Usage analytics
- Version management
```

---

## Platform Layers

### Layer 1: Manifest Compiler

Ham veriyi platform'a hazır hale getirir.

```
INPUT
├── PDF / Word → text extraction
├── URL / Website → crawler + scraper
└── Excel / CSV → structured parser

CLEAN
├── Duplicate removal
├── Noise filtering (header, footer, boilerplate)
└── Language detection

STRUCTURE
├── Section detection (topic clustering)
├── Domain tagging (legal, technical, HR, finance)
└── Hierarchy build (Level 1 → 2 → 3)

CHUNK
├── Smart chunking (overlap aware)
├── Dynamic chunk size (content aware)
└── Boundary detection

INDEX
├── Keyword index (fast, deterministic)
├── Embedding index (semantic, optional)
└── Cross-encoder prep

OUTPUT
├── manifest.json (structure + metadata)
├── chunks.db (indexed content)
└── skill_hints.json (auto-detected rules)
```

**Context Strategy Decision:**

```
if (data.size < 300 && filterable) → manifest inject
elif (semantic_needed) → embedding search
else → direct SPF
```

Küçük, temiz, filtrelenebilir veri → RAG gereksiz.
Büyük veya semantic arama gereken veri → hybrid mode.

---

### Layer 2: Skill Generator

Manifest'ten Skill dosyası üretir.

```
# SKILL: [auto-generated-id]

## Domain
[auto-detected]

## Capability
[one sentence — what this agent does]

## Keywords
[TR + EN, 10-15 keywords]

## Rules
[numbered, deterministic, extracted from manifest]

## Validators
[one per rule, checkable by regex or counter]

## SPF Generation Hint
[persona, context variables, output format]

## Knowledge Base
[manifest reference — which sections to inject]
```

Skill Generator prompt'u:

```javascript
const SKILL_GENERATOR_PROMPT = `
You are OrchestAI Skill Generator.

Input: Manifest file + domain hints
Output: A complete Skill definition

Rules:
1. Extract domain from content automatically
2. Rules must be deterministically checkable
3. Keywords in both TR and EN
4. Minimum 5 rules, maximum 12
5. Output only the skill definition — no explanation
`;
```

---

### Layer 3: SPF Engine

Skill + kullanıcı inputu → dinamik SPF üretir.

**İki aşamalı pipeline:**

```
CALL 1 — SPF Generator
Input: Skill file + user input
Output: Complete SPF

CALL 2 — Executor
Input: Generated SPF
Output: Final content
```

**SPF Format:**

```
@model
[Specific expert persona — years, specialization, achievements]

@context
[All variables from user input + injected knowledge chunks]

@rules
[Numbered, hard constraints from Skill]

@validator
[Deterministic boolean checks — no subjective validators]

@output
[Exact format specification]
```

**SPF Generator System Prompt:**

```javascript
const SPF_GENERATOR_PROMPT = `
You are OrchestAI SPF Generator.

CRITICAL RULES:
1. User code/content MUST appear verbatim in @context — empty @context = failure
2. Every @validator must be deterministically checkable (regex/counter)
3. "Follow best practices" type rules are FORBIDDEN
4. SPF must be fully self-contained
5. Output ONLY raw SPF — no explanation, no markdown fences
`;
```

**Executor System Prompt:**

```javascript
const SPF_EXECUTOR_PROMPT = `
You are OrchestAI Execution Engine.

STEP 1 — PERSONA LOCK: Become @model completely
STEP 2 — CONTEXT INGESTION: Every variable is ground truth
STEP 3 — RULES AS HARD CONSTRAINTS: Rules win over defaults
STEP 4 — PRE-OUTPUT AUDIT: Check every @validator before writing
STEP 5 — OUTPUT EXECUTION: Return exactly what @output specifies

ABSOLUTE PROHIBITIONS:
- No explanations before or after output
- No emoji unless @rules permits
- No invented facts
- No clarifying questions

YOU ARE NOT A CHATBOT. YOU ARE AN EXECUTION ENGINE.
`;
```

---

### Layer 4: Validator Engine

Output'u deterministik olarak kontrol eder. Sıfır LLM maliyeti.

```javascript
const VALIDATOR_TYPES = {
  boolean: (output, rule) => regex.test(output),
  count: (output, rule) => (output.match(pattern) || []).length >= n,
  keyword: (output, rule) => output.includes(keyword),
  absence: (output, rule) => !emoji_regex.test(output),
  structure: (output, rule) => output.includes('<header') && output.includes('<footer')
};
```

**Weighted Scoring:**

```javascript
const RULE_WEIGHTS = {
  critical: 3,  // güvenlik, compliance
  important: 2, // yapısal kurallar
  standard: 1   // genel kurallar
};
```

**Feedback Intelligence:**

```javascript
const FEEDBACK_STRATEGIES = {
  tc_masked: "Mask TC using format: 123456***01",
  missing_closing: "Add formal closing: 'Gereğini saygılarımla arz ederim'",
  no_legal_basis: "Insert specific law article reference",
  console_log: "Remove all console.log statements",
  sql_injection: "Use parameterized queries instead of string concatenation"
};
```

---

### Layer 5: Agent Runtime

Tüm pipeline'ı orkestre eder.

```
Request
↓
Intent Detection → Skill match
↓
skillComposer.js → static + dynamic rules merge
↓
SPF Generator → SPF üret
↓
Executor × 3 (parallel candidates)
↓
Validator Engine → her candidate check
↓
Weighted Scoring → best select
↓
Score < threshold?
├── YES → Feedback inject → retry (max 3)
└── NO → deliver output
↓
Memory Logger → Supabase
↓
Response
```

**Adaptive Model Router:**

```javascript
function chooseModel(task, complexity) {
  if (task === 'legal' || complexity === 'high') return 'gemini-pro';
  if (task === 'code' || complexity === 'medium') return 'gemini-flash';
  return 'gemini-flash'; // default cheap
}
```

---

### Layer 6: API Gateway

Agent'ı dışarıya açar.

```
POST /api/agent/:agentId/run
{
  "input": "user message",
  "context": {} // optional extra context
}

Response:
{
  "output": "...",
  "score": 5,
  "maxScore": 5,
  "skill": "customer-support",
  "iterations": 1,
  "model": "gemini-flash",
  "cost": 0.0008
}
```

---

## MVP Scope

### In (MVP)

- Manifest Compiler: PDF + URL + Excel input
- Auto Skill generation (5 built-in + auto-generated)
- SPF Generator (two-call pipeline)
- Validator Engine (5 types: boolean, count, keyword, absence, structure)
- Weighted scoring + retry loop (max 3)
- Feedback Intelligence (deterministic repair)
- 3-panel UI (Input → SPF Preview → Output + Score)
- /api/build + /api/generate endpoints
- Memory logging (Supabase)
- Basic API Gateway (REST)

### Out (V2+)

- Embedding / semantic search
- Cross-encoder reranking
- Context cache
- Multi-tenant workspaces
- Advanced analytics
- White-label
- MCP integration

---

## File Structure

```
OrchestAI/
├── server.js
├── src/
│   ├── services/
│   │   ├── skillComposer.js        ← NEW: static + dynamic merge
│   │   ├── manifestCompiler.js     ← NEW: raw data → manifest
│   │   ├── skillGenerator.js       ← NEW: manifest → skill
│   │   ├── spfGenerator.js         ← UPDATE: two-call pipeline
│   │   ├── candidateGenerator.js   ← UPDATE: parallel, not sequential
│   │   ├── validatorEngine.js      ← UPDATE: weighted scoring
│   │   ├── feedbackEngine.js       ← NEW: deterministic repair
│   │   ├── modelRouter.js          ← NEW: adaptive model selection
│   │   └── memoryLogger.js
│   ├── controllers/
│   │   ├── buildController.js      ← NEW: /api/build handler
│   │   └── generateController.js   ← UPDATE: uses skillComposer
│   ├── routes/
│   │   ├── build.js                ← NEW
│   │   ├── generate.js
│   │   └── agent.js                ← NEW: /api/agent/:id/run
│   ├── skills/                     ← static skill files
│   ├── manifests/                  ← compiled manifest files
│   └── validators/
│       ├── boolean.js
│       ├── count.js
│       ├── keyword.js
│       ├── absence.js
│       └── structure.js
├── public/
│   ├── index.html                  ← 3-panel UI
│   ├── app.css
│   └── app.js
└── tests/
    ├── skill-composer.test.js      ← NEW
    ├── prompt-builder.test.js
    ├── validator.test.js
    └── pipeline.test.js
```

---

## skillComposer.js (Core Fix)

```javascript
// src/services/skillComposer.js

export function composeSkill(staticSkill, dynamicRules = []) {
  // Deduplicate rules
  const staticRules = staticSkill.rules || [];
  const merged = [...staticRules];

  for (const rule of dynamicRules) {
    const isDuplicate = staticRules.some(r =>
      r.toLowerCase().trim() === rule.toLowerCase().trim()
    );
    if (!isDuplicate) merged.push(rule);
  }

  return {
    ...staticSkill,
    rules: merged,
    validators: buildValidators(merged),
    source: 'composed'
  };
}

function buildValidators(rules) {
  return rules.map(rule => ({
    rule,
    type: inferValidatorType(rule),
    check: buildCheck(rule)
  }));
}

function inferValidatorType(rule) {
  if (rule.includes('==')) return 'boolean';
  if (rule.includes('>=') || rule.includes('<=')) return 'count';
  if (rule.includes('contains')) return 'keyword';
  if (rule.includes('no ') || rule.includes('never')) return 'absence';
  return 'boolean';
}
```

---

## API Contract

### POST /api/build
```json
Request:
{
  "input": "user plain text",
  "skill": "auto"
}

Response:
{
  "skill": {
    "id": "code-review",
    "domain": "Engineering",
    "rules": [...],
    "validators": [...]
  },
  "spf": "@model\n...\n@context\n...",
  "extractedRules": [...],
  "confidence": 0.95
}
```

### POST /api/generate
```json
Request:
{
  "input": "user plain text",
  "skill": "code-review",
  "extractedRules": [...],
  "spf": "...",
  "maxIterations": 3
}

Response:
{
  "output": "...",
  "score": 5,
  "maxScore": 5,
  "scorePercent": 100,
  "skill": "code-review",
  "model": "gemini-flash",
  "iterations": 1,
  "rulesPassed": [...],
  "rulesFailed": [],
  "alternatives": [...],
  "cost": 0.0008
}
```

### POST /api/manifest/compile
```json
Request:
{
  "source": "url",
  "data": "https://example.com",
  "domain": "auto"
}

Response:
{
  "manifestId": "uuid",
  "sections": 24,
  "chunks": 180,
  "skillHints": [...],
  "status": "ready"
}
```

---

## Implementation Order

| Step | Task | File | Priority |
|---|---|---|---|
| 1 | skillComposer.js | src/services/skillComposer.js | 🔴 NOW |
| 2 | buildController.js | src/controllers/buildController.js | 🔴 NOW |
| 3 | /api/build route | src/routes/build.js | 🔴 NOW |
| 4 | Parallel candidates | candidateGenerator.js | 🔴 NOW |
| 5 | feedbackEngine.js | src/services/feedbackEngine.js | 🟡 NEXT |
| 6 | modelRouter.js | src/services/modelRouter.js | 🟡 NEXT |
| 7 | 3-panel UI | public/ | 🟡 NEXT |
| 8 | manifestCompiler.js | src/services/manifestCompiler.js | 🟢 V2 |
| 9 | skillGenerator.js | src/services/skillGenerator.js | 🟢 V2 |
| 10 | /api/agent route | src/routes/agent.js | 🟢 V2 |

---

## Success Metrics

| Metric | Target |
|---|---|
| First-run success rate (score ≥ 80%) | > 70% |
| Avg iterations per run | < 2 |
| Latency per request | < 15 seconds |
| Output copy rate | > 60% |
| Validator accuracy | > 95% |
| API cost per run | < $0.01 |

---

## The Moat

```
Klasik AI tool:
User → Prompt → LLM → Output

OrchestAI Platform:
User → Intent → Skill → SPF → LLM → Validate → Score → Retry → Output
                                                    ↓
                                              Memory Layer
                                                    ↓
                                          "We learn what works"
```

Fine-tuning yapmadan davranış kontrolü.
RAG kurmadan bilgi enjeksiyonu.
Prompt mühendisi tutmadan deterministik output.

**"There's no bad model. Only bad prompts."**

---

## Next: IndexAI Integration (V2)

OrchestAI → execution engine
IndexAI → knowledge engine

```
IndexAI (Manifest Compiler + Vector Store)
    ↓
OrchestAI (Skill + SPF + Validator)
    ↓
Agent Runtime
    ↓
API Gateway
```

İki proje birleşince:
- IndexAI bilgiyi hazırlar
- OrchestAI davranışı kontrol eder
- Agent her ikisini kullanır

Bu = gerçek "fine-tuning alternative"
