function buildIndexManifestContext({ skill, input, variables = {} }) {
  const lines = [
    'IndexAI Context:',
    `Skill: ${skill?.id || 'custom-generated'}`,
    `Domain: ${skill?.domain || 'General Content'}`,
  ];

  if (skill?.capability) {
    lines.push(`Capability: ${skill.capability}`);
  }

  if (variables.platform) {
    lines.push(`Platform: ${variables.platform}`);
  }

  if (variables.tone) {
    lines.push(`Tone: ${variables.tone}`);
  }

  if (typeof input === 'string' && input.trim()) {
    lines.push(`Input summary: ${input.trim().slice(0, 120)}`);
  }

  return lines.join('\n');
}

function injectManifestContext(spf, manifestContext) {
  if (!manifestContext || !spf.includes('@context')) {
    return spf;
  }

  const rulesIndex = spf.indexOf('\n@rules');
  if (rulesIndex === -1) {
    return spf;
  }

  const beforeRules = spf.slice(0, rulesIndex).trimEnd();
  const afterRules = spf.slice(rulesIndex);
  return `${beforeRules}\n\n${manifestContext}${afterRules}`;
}

export { buildIndexManifestContext, injectManifestContext };
