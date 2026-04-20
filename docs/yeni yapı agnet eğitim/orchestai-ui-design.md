# OrchestAI UI Design Spec
## 3-Panel Operator Console

> Tasarım yönü: Terminal + IDE estetiği. Güç, kontrol, hassasiyet hissi.
> Kullanıcı bir chatbot değil, bir execution engine kullanıyor — bunu hissettir.

---

## Aesthetic Direction

**Tone:** Industrial operator console — dark graphite, electric accent, mono typography
**Unforgettable moment:** Pipeline'ın adım adım ilerlemesi — kullanıcı kara kutuyu görüyor
**Constraint:** Vanilla HTML/CSS/JS — framework yok, external library yok (Google Fonts hariç)

**Font pair:**
- Display: `Syne` (başlıklar, logo)
- Body/Code: `JetBrains Mono` (her şey)

**Color system:**
```css
--bg: #07090d;
--surface: #0d1117;
--surface2: #161b22;
--surface3: #1c2128;
--border: #21262d;
--border2: #30363d;
--accent: #00ff88;
--accent-dim: rgba(0,255,136,0.08);
--text: #e6edf3;
--text2: #8b949e;
--text3: #3d444d;
--red: #ff4444;
--yellow: #ffcc00;
--mono: 'JetBrains Mono', monospace;
--display: 'Syne', sans-serif;
```

---

## Layout

```
┌─────────────────────────────────────────────────────────────┐
│ TOPBAR: Logo | Tab nav (Build / History / Agent) | Plan + Avatar │
├───────────────┬──────────────────┬──────────────────────────┤
│               │                  │                          │
│  LEFT PANEL   │  CENTER PANEL    │  RIGHT PANEL             │
│  Input        │  SPF Preview     │  Output + Score          │
│               │                  │                          │
│  - Textarea   │  - Skill meta    │  - Best candidate        │
│  - Skill chips│  - Rules chips   │  - Score gauge           │
│  - Build btn  │  - SPF expand    │  - Validator breakdown   │
│  - Gen btn    │                  │  - Alternatives          │
│               │                  │                          │
└───────────────┴──────────────────┴──────────────────────────┘
```

**Panel widths:** 30% | 35% | 35%
**Height:** 100vh minus topbar (48px)
**Overflow:** Each panel scrolls independently

---

## Topbar

```
[OrchestAI logo] ........... [Build] [History] [Agent] ........... [PRO badge] [YO avatar]
```

- Height: 48px
- Background: `--surface`
- Border-bottom: 1px `--border`
- Logo: Syne 800, "Orches**t**AI" — t harfi accent rengi
- Tab nav: pill style, active = surface2 bg
- Avatar: 28px circle, click → dropdown (Settings, API Keys, Logout)

---

## Left Panel — Input

### Bölümler (yukarıdan aşağı):

**1. Panel header**
```
● ○ ○  INPUT
```
- Mac window dots style
- Yeşil dot = active/connected

**2. Request textarea**
- Min height: 120px
- Placeholder: `"Write what you need in plain text...\n\ne.g. "Review this code for security issues"`
- Font: JetBrains Mono 12px
- Focus: border-color → accent

**3. Skill selector**
```
// DETECTED SKILL
[◈ social-caption] [◉ email-copy] [▣ landing-page]
[⬡ code-review] [◎ legal-petition] [+ custom ···]
```
- Chip grid: 2 columns
- Active chip: accent border + accent-dim bg
- Custom chip: dashed border, text3 color

**4. Config row**
```
Model: [gemini-flash ▾]    Iterations: [3 ▾]
```
- Select elements, minimal style

**5. Action buttons**
```
[→ Build SPF]          (primary — accent bg)
[→ Generate Output]    (secondary — ghost, disabled until SPF exists)
```
- Build: full width, accent bg, black text
- Generate: full width, ghost style
- Generate disabled state: opacity 0.4, cursor not-allowed

**6. Pipeline mini-tracker** (Build sonrası görünür)
```
● Intent Detection    ✓
● SPF Generation      ✓ (active — pulsing)
○ Generate × 3
○ Validate
○ Score + Select
○ Memory Log
```
- Each step: 6px dot + label
- Active: accent dot + glow
- Done: accent dot (no glow) + text2 color

---

## Center Panel — SPF Preview

### Bölümler:

**1. Panel header**
```
○ ● ○  SPF ENGINE
```

**2. Skill metadata block**
```
SKILL          code-review
DOMAIN         Engineering — Code Quality
CONFIDENCE     0.95
MODEL          gemini-flash
```
- Table style, label = text3, value = text

**3. Rules chips** (Build sonrası)
```
EXTRACTED RULES  [13]
● Flag console.log statements
● Verify async/await usage
● Check try/catch blocks
● Flag magic numbers
● Check naming conventions
● SQL injection check
● ...
```
- Her kural: küçük bullet + text, list style
- Scrollable if > 8 rules
- Count badge: accent color

**4. SPF Preview block**
```
SPF PREVIEW                              [Expand ▾]
─────────────────────────────────────────
@model
Senior Node.js Security Engineer...

@context
Language: JavaScript
Code snippet:
[code here]

@rules
1. Flag console.log...
...
```
- Collapsed default: 200px height + fade
- Expand: full height
- Syntax highlight:
  - `@model`, `@context`, `@rules`, `@validator`, `@output` → accent color
  - Values → text
  - Comments → text3

**5. Rebuild button** (SPF varken)
```
[↺ Rebuild SPF]    (ghost, small)
```
- Rebuild → output state temizle

---

## Right Panel — Output + Score

### Bölümler:

**1. Panel header**
```
○ ○ ●  OUTPUT
```

**2. Score gauge**
```
BEST CANDIDATE                    ████████░░  4/5
                                  80% — PASS ✓
```
- Progress bar: accent fill, border bg
- PASS: accent color
- FAIL: red color
- Threshold line at 80%

**3. Output text box**
```
┌─────────────────────────────────────┐
│ BEST CANDIDATE                      │
│─────────────────────────────────────│
│                                     │
│ [output text here]                  │
│                                     │
│─────────────────────────────────────│
│ COPY OUTPUT →                       │
└─────────────────────────────────────┘
```
- Min height: 150px
- Typing animation on generation
- Copy button: bottom, full width, ghost

**4. Validator breakdown**
```
VALIDATOR BREAKDOWN
──────────────────
✓ console_log_checked
✓ async_checked
✓ trycatch_checked
✓ finding_count >= 3
✗ select_star_checked     ← red
```
- Pass: accent ✓
- Fail: red ✗
- Each line: monospace, small

**5. Run metadata**
```
skill: code-review  |  iterations: 1  |  model: gemini-flash  |  cost: $0.0008
```
- Single row, text3, tiny font

**6. Alternatives section**
```
ALTERNATIVES  [2]
──────────────────
▸ Candidate 2  (score: 3/5)
▸ Candidate 3  (score: 3/5)
```
- Collapsed default
- Click → expand, show text
- Visually secondary (smaller, text2)

---

## State Machine

```javascript
const STATE = {
  input: '',           // textarea value
  selectedSkill: null, // chip selection
  buildResult: null,   // { skill, spf, extractedRules, confidence }
  generateResult: null,// { output, score, maxScore, rulesPassed, rulesFailed, alternatives }
  loading: false,      // spinner state
  error: null,         // error message
  spfExpanded: false   // center panel expand
};
```

**State transitions:**
```
IDLE
  → [Build click] → BUILDING
  
BUILDING
  → [Success] → BUILT (spf visible, generate enabled)
  → [Error] → ERROR

BUILT
  → [Generate click] → GENERATING
  → [Rebuild click] → BUILDING (clears generateResult)

GENERATING
  → [Success] → COMPLETE (output visible)
  → [Error] → ERROR

COMPLETE
  → [Rebuild] → BUILDING
  → [New input] → IDLE
```

---

## Animations

**1. Panel reveal on load:**
```css
@keyframes slideIn {
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: translateY(0); }
}
/* Stagger: panel1 0s, panel2 0.1s, panel3 0.2s */
```

**2. Pipeline step activation:**
```css
@keyframes stepPulse {
  0%, 100% { box-shadow: 0 0 4px rgba(0,255,136,0.3); }
  50% { box-shadow: 0 0 12px rgba(0,255,136,0.7); }
}
```

**3. Output typing:**
```javascript
// Character by character, 8ms interval
for (let i = 0; i < output.length; i++) {
  el.textContent += output[i];
  if (i % 4 === 0) await sleep(8);
}
```

**4. Score fill:**
```css
.score-bar-fill {
  transition: width 0.6s cubic-bezier(0.4, 0, 0.2, 1);
}
```

**5. Chip entrance:**
```css
.rule-chip {
  animation: chipIn 0.2s ease both;
  animation-delay: calc(var(--i) * 30ms);
}
```

---

## Responsive

**Desktop (>1200px):** 3 column layout
**Tablet (768–1200px):** 2 column (left + center), right panel below
**Mobile (<768px):** Single column, tab navigation between panels

---

## API Wiring

```javascript
// Build
async function buildSPF() {
  setState({ loading: true });
  const res = await fetch('/api/build', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      input: state.input,
      skill: state.selectedSkill || 'auto'
    })
  });
  const data = await res.json();
  setState({
    buildResult: data,
    generateResult: null, // clear previous output
    loading: false
  });
}

// Generate
async function generateOutput() {
  setState({ loading: true });
  const res = await fetch('/api/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      input: state.input,
      skill: state.buildResult.skill.id,
      extractedRules: state.buildResult.extractedRules,
      spf: state.buildResult.spf,
      maxIterations: 3
    })
  });
  const data = await res.json();
  setState({ generateResult: data, loading: false });
}
```

---

## File Structure

```
public/
├── index.html     ← single page, semantic HTML5
├── app.css        ← all styles, CSS variables, animations
└── app.js         ← state machine, API calls, DOM manipulation
```

**index.html bölümleri:**
```html
<body>
  <header class="topbar">...</header>
  <main class="workspace">
    <section class="panel panel-input" id="panelInput">...</section>
    <section class="panel panel-spf" id="panelSPF">...</section>
    <section class="panel panel-output" id="panelOutput">...</section>
  </main>
</body>
```

---

## Out of Scope (MVP)

- Compare mode
- Auth / login UI
- Billing / plan upgrade UI
- History panel (backend var, UI V2)
- Agent deployment UI (V2)
- Dark/light toggle (dark only MVP)
- Mobile nav (desktop first)
