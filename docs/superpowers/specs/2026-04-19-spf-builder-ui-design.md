# SPF Builder UI Design

**Goal:** Create a single-page test UI that makes OrchestAI feel like a visible "Prompt Firewall + Builder" instead of a chatbot.

**Product framing**

The page should show the pipeline as three explicit stages:

`Input -> SPF Engine -> Output + Score`

The critical product behavior is that users see the SPF and rules before generation. Output is intentionally secondary to the rule engine.

**Approved direction**

- Single page only for now
- Three-panel layout
- Two-step flow with separate `Build SPF` and `Generate Output` actions
- Alternatives visible in the output panel, but visually secondary
- UI model label defaults to `Gemini 3.1 Pro`

**Interaction design**

Left panel:
- Large request textarea
- Metadata rows for detected skill, mode, and model
- Primary action: `Build SPF`
- Secondary action: `Generate Output`
- `Generate Output` stays disabled until SPF exists

Center panel:
- Shows built skill metadata
- Shows rules as chips
- Shows an expandable SPF preview
- Presents SPF as the visible system moat

Right panel:
- Shows best output candidate
- Shows score and pass/fail state
- Shows validator breakdown using passed and failed rule lists
- Shows alternative candidates in a smaller section below the best result

**State model**

The frontend should maintain a minimal runtime state with:

- `input`
- `buildResult`
- `generateResult`
- `loading`
- `errors`
- `spfExpanded`

Rebuilding SPF should clear the prior output state so the product keeps the mental model of "build first, then generate".

**Backend contract**

- `POST /api/build` returns `skill` and `spf`
- `POST /api/generate` returns output, score, max score, rules passed, rules failed, and alternatives

The page should rely on those existing endpoints instead of mocking the pipeline.

**Visual direction**

The interface should feel like a serious operator console rather than a chat app:

- restrained dark graphite base
- one electric cyan accent
- strong typography
- no dashboard card mosaic
- panels read as columns in a live pipeline
- motion limited to panel reveal, button state, and chip entrance

**Out of scope**

- Compare mode
- Full SaaS navigation
- Auth, billing, history, persistence
- Multi-page information architecture
