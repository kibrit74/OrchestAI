const pipelineSteps = [
  { id: 'intent', label: 'Intent Detection' },
  { id: 'spf', label: 'SPF Generation' },
  { id: 'generate', label: 'Executor x3' },
  { id: 'validate', label: 'Validate' },
  { id: 'score', label: 'Score + Select' },
  { id: 'memory', label: 'Memory Log' },
];

const skillCatalog = [
  { id: 'auto', label: 'Auto', icon: '◇' },
  { id: 'social-caption', label: 'social-caption', icon: '◆' },
  { id: 'email-onboarding', label: 'email-copy', icon: '◉' },
  { id: 'landing-page', label: 'landing-page', icon: '▣' },
  { id: 'code-review', label: 'code-review', icon: '⬡' },
  { id: 'payment-default-notice', label: 'legal-petition', icon: '◎' },
  { id: 'custom', label: 'custom ...', icon: '+' },
];

const state = {
  input: '',
  selectedSkill: 'auto',
  selectedModel: 'gemini-3.1-pro-preview',
  iterations: 3,
  buildResult: null,
  generateResult: null,
  loading: {
    build: false,
    generate: false,
  },
  errors: {
    build: '',
    generate: '',
  },
  clarification: null,
  spfExpanded: false,
  copied: false,
};

const userInput = document.querySelector('#user-input');
const buildButton = document.querySelector('#build-button');
const generateButton = document.querySelector('#generate-button');
const rebuildButton = document.querySelector('#rebuild-button');
const copyOutputButton = document.querySelector('#copy-output');
const modelSelect = document.querySelector('#model-select');
const iterationsSelect = document.querySelector('#iterations-select');
const skillGrid = document.querySelector('#skill-grid');
const statusMessage = document.querySelector('#status-message');
const clarificationCandidates = document.querySelector('#clarification-candidates');
const pipelineTracker = document.querySelector('#pipeline-tracker');
const detectedSkill = document.querySelector('#detected-skill');
const skillName = document.querySelector('#skill-name');
const skillDomain = document.querySelector('#skill-domain');
const confidenceValue = document.querySelector('#confidence-value');
const modelLabel = document.querySelector('#model-label');
const rulesCount = document.querySelector('#rules-count');
const ruleChips = document.querySelector('#rule-chips');
const spfToggle = document.querySelector('#spf-toggle');
const spfPreview = document.querySelector('#spf-preview');
const scoreValue = document.querySelector('#score-value');
const scorePercent = document.querySelector('#score-percent');
const scoreState = document.querySelector('#score-state');
const scoreBarFill = document.querySelector('#score-bar-fill');
const bestOutput = document.querySelector('#best-output');
const validatorList = document.querySelector('#validator-list');
const alternativesCount = document.querySelector('#alternatives-count');
const alternativesList = document.querySelector('#alternatives-list');
const runMetadata = document.querySelector('#run-metadata');

const initialPrompt = 'LinkedIn gonderisi yaz, profesyonel ton, 2 emoji, CTA ekle';
userInput.value = initialPrompt;
state.input = initialPrompt;

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function setStatus(message) {
  statusMessage.textContent = message;
}

function renderSkillGrid() {
  skillGrid.innerHTML = skillCatalog
    .map((skill) => `
      <button
        class="skill-chip ${state.selectedSkill === skill.id ? 'active' : ''}"
        type="button"
        data-skill-id="${skill.id}"
      >${skill.icon} ${escapeHtml(skill.label)}</button>
    `)
    .join('');
}

function renderRuleChips(rules = []) {
  if (!rules.length) {
    ruleChips.innerHTML = '<p class="placeholder">Rules will appear here after SPF build.</p>';
    return;
  }

  ruleChips.innerHTML = rules
    .map((rule, index) => `<div class="rule-chip" style="animation-delay:${index * 30}ms">${escapeHtml(rule)}</div>`)
    .join('');
}

function renderPipelineTracker() {
  let activeIndex = 0;

  if (state.loading.build) activeIndex = 1;
  else if (state.buildResult && !state.loading.generate && !state.generateResult) activeIndex = 2;
  else if (state.loading.generate) activeIndex = 4;
  else if (state.generateResult) activeIndex = pipelineSteps.length;

  pipelineTracker.innerHTML = pipelineSteps
    .map((step, index) => {
      const done = index < activeIndex - 1 || (state.generateResult && index < pipelineSteps.length);
      const active = index === activeIndex - 1 && (state.loading.build || state.loading.generate || Boolean(state.buildResult));
      return `
        <li class="pipeline-step ${done ? 'done' : ''} ${active ? 'active' : ''}">
          <span class="pipeline-step-dot"></span>
          <span>${escapeHtml(step.label)}</span>
        </li>
      `;
    })
    .join('');
}

function renderClarification() {
  const candidates = state.clarification?.candidates || [];

  if (!candidates.length) {
    clarificationCandidates.innerHTML = '';
    return;
  }

  clarificationCandidates.innerHTML = candidates
    .map((candidate) => `
      <article class="clarification-card">
        <strong>${escapeHtml(candidate.id)}</strong>
        <span>${escapeHtml(candidate.domain || '')}</span>
      </article>
    `)
    .join('');
}

function renderValidators(result) {
  if (!result) {
    validatorList.innerHTML = '<li class="placeholder">Validator breakdown will appear after generation.</li>';
    return;
  }

  const passed = result.rulesPassed.map((rule) => ({ rule, passed: true }));
  const failed = result.rulesFailed.map((rule) => ({ rule, passed: false }));
  const items = [...passed, ...failed];

  validatorList.innerHTML = items.length
    ? items
        .map(({ rule, passed }) => `
          <li class="validator-item ${passed ? 'pass' : 'fail'}">
            <span>${passed ? '✓' : '✕'} ${escapeHtml(rule)}</span>
            <span>${passed ? 'pass' : 'fail'}</span>
          </li>
        `)
        .join('')
    : '<li class="placeholder">No validator results returned.</li>';
}

function renderAlternatives(result) {
  const alternatives = result?.alternatives || [];
  alternativesCount.textContent = `${alternatives.length}`;

  if (!alternatives.length) {
    alternativesList.innerHTML = '<p class="placeholder">Alternative candidates will appear here.</p>';
    return;
  }

  alternativesList.innerHTML = alternatives
    .map((candidate, index) => `
      <article class="alternative-item">
        <header class="section-title-row">
          <strong>Candidate ${index + 2}</strong>
          <span class="soft-badge">${candidate.score} / ${result.maxScore}</span>
        </header>
        <div>${escapeHtml(candidate.output)}</div>
      </article>
    `)
    .join('');
}

function renderBuildPanel() {
  const buildResult = state.buildResult;
  const skill = buildResult?.skill;

  detectedSkill.textContent = skill?.id || state.selectedSkill;
  skillName.textContent = skill?.id || 'Not built yet';
  skillDomain.textContent = skill?.domain || 'Domain pending';
  confidenceValue.textContent = (buildResult?.confidence ?? 0).toFixed(2);
  modelLabel.textContent = state.selectedModel;
  rulesCount.textContent = `${buildResult?.extractedRules?.length || 0}`;
  renderRuleChips(buildResult?.extractedRules || []);

  spfPreview.textContent = buildResult?.spf || 'Build SPF to inspect the generated structure.';
  spfPreview.classList.toggle('collapsed', !state.spfExpanded);
  spfToggle.textContent = state.spfExpanded ? 'Collapse' : 'Expand';
}

function renderGeneratePanel() {
  const result = state.generateResult;

  if (!result) {
    scoreValue.textContent = '-- / --';
    scorePercent.textContent = '0%';
    scoreState.textContent = 'Awaiting generation';
    scoreState.className = 'score-state neutral';
    scoreBarFill.style.width = '0%';
    bestOutput.textContent = 'Generate output to view the top candidate.';
    runMetadata.textContent = 'skill: -- | iterations: -- | model: -- | cost: --';
    renderValidators(null);
    renderAlternatives(null);
    return;
  }

  const percent = result.maxScore ? Math.round((result.score / result.maxScore) * 100) : 0;
  scoreValue.textContent = `${result.score} / ${result.maxScore}`;
  scorePercent.textContent = `${percent}%`;
  scoreBarFill.style.width = `${percent}%`;
  scoreState.textContent = percent >= 80 ? 'PASS' : 'FAIL';
  scoreState.className = `score-state ${percent >= 80 ? 'pass' : 'fail'}`;
  bestOutput.textContent = result.output;
  runMetadata.textContent = `skill: ${result.skill} | iterations: ${result.iterations} | model: ${state.selectedModel} | cost: --`;

  renderValidators(result);
  renderAlternatives(result);
}

function renderButtons() {
  buildButton.disabled = state.loading.build || !state.input.trim();
  buildButton.textContent = state.loading.build ? 'Building...' : 'Build SPF';
  generateButton.disabled = !state.buildResult || state.loading.generate;
  generateButton.textContent = state.loading.generate ? 'Generating...' : 'Generate Output';
  copyOutputButton.disabled = !state.generateResult;
}

function renderStatus() {
  if (state.clarification) {
    setStatus('Intent net degil. Asagidaki skill adaylarindan biriyle devam etmen gerekiyor.');
    return;
  }

  if (state.errors.build) {
    setStatus(state.errors.build);
    return;
  }

  if (state.errors.generate) {
    setStatus(state.errors.generate);
    return;
  }

  if (state.loading.build) {
    setStatus('Building SPF and extracting deterministic rules...');
    return;
  }

  if (state.loading.generate) {
    setStatus('Generating candidates and scoring validators...');
    return;
  }

  if (state.generateResult) {
    setStatus(`Run ${state.generateResult.runId} scored ${state.generateResult.score}/${state.generateResult.maxScore} in ${state.generateResult.elapsed}.`);
    return;
  }

  if (state.buildResult) {
    setStatus('SPF built. Inspect the engine, then generate output.');
    return;
  }

  setStatus('Build the SPF first to expose the rule engine.');
}

function render() {
  renderSkillGrid();
  renderPipelineTracker();
  renderButtons();
  renderBuildPanel();
  renderGeneratePanel();
  renderStatus();
  renderClarification();
}

async function buildSpf() {
  state.loading.build = true;
  state.errors.build = '';
  state.errors.generate = '';
  state.clarification = null;
  state.generateResult = null;
  render();

  try {
    const response = await fetch('/api/build', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        input: state.input,
        skill: state.selectedSkill,
      }),
    });

    const payload = await response.json();

    if (!response.ok || payload.success === false) {
      throw new Error(payload.error || 'SPF build failed.');
    }

    state.buildResult = payload;
  } catch (error) {
    state.buildResult = null;
    state.errors.build = error.message;
  } finally {
    state.loading.build = false;
    render();
  }
}

async function generateOutput() {
  if (!state.buildResult) return;

  state.loading.generate = true;
  state.errors.generate = '';
  state.clarification = null;
  render();

  try {
    const response = await fetch('/api/generate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        input: state.input,
        skill: state.selectedSkill === 'auto' ? 'auto' : state.buildResult.skill.id,
        extractedRules: state.buildResult.extractedRules,
        spf: state.buildResult.spf,
        model: state.selectedModel,
        maxIterations: state.iterations,
      }),
    });

    const payload = await response.json();

    if (!response.ok || payload.error) {
      throw new Error(payload.message || 'Generation failed.');
    }

    if (payload.data.needsClarification) {
      state.clarification = {
        candidates: (payload.data.candidates || []).map((candidate) => ({
          id: candidate.id,
          domain: candidate.domain || '',
        })),
      };
      throw new Error(payload.data.message || 'Intent clarification required.');
    }

    state.generateResult = payload.data;
  } catch (error) {
    state.generateResult = null;
    state.errors.generate = error.message;
  } finally {
    state.loading.generate = false;
    render();
  }
}

async function copyOutput() {
  if (!state.generateResult) return;

  await navigator.clipboard.writeText(state.generateResult.output);
  state.copied = true;

  await fetch('/api/copy', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ runId: state.generateResult.runId }),
  });
}

userInput.addEventListener('input', (event) => {
  state.input = event.target.value;
  state.errors.build = '';
  state.errors.generate = '';
  state.clarification = null;
  render();
});

skillGrid.addEventListener('click', (event) => {
  const button = event.target.closest('[data-skill-id]');
  if (!button) return;
  state.selectedSkill = button.dataset.skillId;
  render();
});

modelSelect.addEventListener('change', (event) => {
  state.selectedModel = event.target.value;
  render();
});

iterationsSelect.addEventListener('change', (event) => {
  state.iterations = Number(event.target.value);
  render();
});

buildButton.addEventListener('click', buildSpf);
generateButton.addEventListener('click', generateOutput);
rebuildButton.addEventListener('click', buildSpf);
copyOutputButton.addEventListener('click', copyOutput);

spfToggle.addEventListener('click', () => {
  state.spfExpanded = !state.spfExpanded;
  renderBuildPanel();
});

render();
