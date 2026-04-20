import { readFileSync, readdirSync, writeFileSync, existsSync } from 'fs';
import { join, basename } from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const SKILLS_DIR = join(__dirname, '..', 'skills');
const SKILL_CACHE = new Map();
const SKILL_SOURCE_CACHE = new Map();

/**
 * Parse a Markdown skill file into a structured object.
 */
function parseSkillFile(content, filename) {
  const skill = {
    id: basename(filename, '.md'),
    domain: '',
    capability: '',
    keywords: { strong: [], medium: [], weak: [] },
    rules: [],
    validators: [],
    threshold: 0.8,
    spfTemplate: '',
    model: 'gemini-flash',
  };

  const lines = content.split('\n');
  let currentSection = null;
  let currentSubSection = null;

  for (const line of lines) {
    const trimmed = line.trim();

    // H1 — skill name
    if (trimmed.startsWith('# SKILL:')) {
      skill.id = trimmed.replace('# SKILL:', '').trim();
      continue;
    }

    // H2 — section headers
    if (trimmed.startsWith('## ')) {
      currentSection = trimmed.replace('## ', '').trim().toLowerCase();
      currentSubSection = null;
      continue;
    }

    // H3 — sub-section headers (e.g. tier definitions like ### strong)
    if (trimmed.startsWith('### ')) {
      currentSubSection = trimmed.replace('### ', '').trim().toLowerCase();
      continue;
    }

    if (!trimmed || trimmed.startsWith('#')) continue;

    switch (currentSection) {
      case 'domain':
        skill.domain = trimmed;
        break;

      case 'capability':
        skill.capability = trimmed;
        break;

      case 'keywords':
        if (currentSubSection && trimmed.startsWith('- ')) {
          const kw = trimmed.slice(2).trim().toLowerCase();
          if (currentSubSection === 'strong') skill.keywords.strong.push(kw);
          else if (currentSubSection === 'medium') skill.keywords.medium.push(kw);
          else if (currentSubSection === 'weak') skill.keywords.weak.push(kw);
        }
        break;

      case 'rules':
        if (trimmed.startsWith('- ')) {
          skill.rules.push(trimmed.slice(2));
        }
        break;

      case 'validators':
        if (trimmed.startsWith('- ')) {
          const validatorLine = trimmed.slice(2);
          const colonIdx = validatorLine.indexOf(':');
          if (colonIdx > -1) {
            const name = validatorLine.slice(0, colonIdx).trim();
            try {
              // Parse the JSON-like validator config
              let configStr = validatorLine.slice(colonIdx + 1).trim();
              // Convert from YAML-like to proper JSON
              configStr = configStr
                .replace(/(\w+):/g, '"$1":')
                .replace(/\[([^\]]+)\]/g, (match, inner) => {
                  const items = inner.split(',').map(s => s.trim());
                  return '[' + items.map(i => i.startsWith('"') ? i : `"${i}"`).join(',') + ']';
                });
              const config = JSON.parse(configStr);
              skill.validators.push({ name, ...config });
            } catch {
              // Fallback: simple validator
              skill.validators.push({ name, type: 'keyword', check: 'contains', value: name, expected: true });
            }
          }
        }
        break;

      case 'threshold':
        skill.threshold = parseFloat(trimmed) || 0.8;
        break;

      case 'spf_template':
        skill.spfTemplate = trimmed;
        break;

      case 'model':
        skill.model = trimmed;
        break;
    }
  }

  return skill;
}

/**
 * Validate a parsed skill has all required fields.
 */
function validateSkill(skill) {
  const required = ['id', 'domain', 'capability', 'spfTemplate'];
  const missing = required.filter(f => !skill[f]);
  if (missing.length > 0) {
    throw new Error(`Skill "${skill.id}" missing required fields: ${missing.join(', ')}`);
  }

  // Silent Bug Prevention: enforce strong keywords
  if (!skill.keywords || !skill.keywords.strong || skill.keywords.strong.length === 0) {
    throw new Error(`[SKILL ERROR] ${skill.id} missing strong keywords. At least 1 strong keyword is required.`);
  }

  const totalKeywords = skill.keywords.strong.length + skill.keywords.medium.length + skill.keywords.weak.length;
  if (totalKeywords === 0) {
    console.warn(`[SKILL] ⚠️  Skill "${skill.id}" has no keywords — intent detection will be weak.`);
  }
  return true;
}

/**
 * Load all skills from /skills directory into SKILL_CACHE.
 * Called once at app startup.
 */
function loadAllSkills() {
  SKILL_CACHE.clear();
  SKILL_SOURCE_CACHE.clear();

  const files = readdirSync(SKILLS_DIR).filter(f => f.endsWith('.md'));

  for (const file of files) {
    try {
      const content = readFileSync(join(SKILLS_DIR, file), 'utf-8');
      const skill = parseSkillFile(content, file);
      validateSkill(skill);
      SKILL_CACHE.set(skill.id, skill);
      SKILL_SOURCE_CACHE.set(skill.id, content);
      console.log(`[SKILL] ✅ Loaded: ${skill.id} (${skill.validators.length} validators)`);
    } catch (err) {
      console.error(`[SKILL] ❌ Failed to load ${file}: ${err.message}`);
    }
  }

  console.log(`[SKILL] Total skills loaded: ${SKILL_CACHE.size}`);
  return SKILL_CACHE;
}

/**
 * Get a skill by ID.
 */
function getSkill(id) {
  return SKILL_CACHE.get(id) || null;
}

/**
 * Get all loaded skills.
 */
function getAllSkills() {
  return Array.from(SKILL_CACHE.values());
}

function getSkillSource(id) {
  return SKILL_SOURCE_CACHE.get(id) || null;
}

function serializeSkillToMarkdown(skill) {
  const strongKeywords = skill.keywords?.strong || [];
  const mediumKeywords = skill.keywords?.medium || [];
  const weakKeywords = skill.keywords?.weak || [];
  const validators = skill.validators || [];

  return `# SKILL: ${skill.id}

## Domain
${skill.domain}

## Capability
${skill.capability}

## Keywords

### strong
${strongKeywords.map((keyword) => `- ${keyword}`).join('\n')}

### medium
${mediumKeywords.map((keyword) => `- ${keyword}`).join('\n')}

### weak
${weakKeywords.map((keyword) => `- ${keyword}`).join('\n')}

## Rules
${(skill.rules || []).map((rule) => `- ${rule}`).join('\n')}

## Validators
${validators.map((validator) => `- ${validator.name}: ${validator.raw || `{ type: "keyword", check: "contains", value: "${validator.value || validator.name}", expected: true }`}`).join('\n')}

## Threshold
${skill.threshold || 0.8}

## SPF_Template
${skill.spfTemplate}

## Model
${skill.model || 'gemini-flash'}
`;
}

function cacheSkill(skill, source) {
  validateSkill(skill);
  SKILL_CACHE.set(skill.id, skill);
  SKILL_SOURCE_CACHE.set(skill.id, source);
  return skill;
}

function saveSkill(skill) {
  const filename = `${skill.id}.md`;
  const filePath = join(SKILLS_DIR, filename);
  const source = serializeSkillToMarkdown(skill);

  if (!existsSync(filePath)) {
    writeFileSync(filePath, source, 'utf-8');
  }

  return cacheSkill(parseSkillFile(source, filename), source);
}

function getSkillIds() {
  return Array.from(SKILL_CACHE.keys());
}

export {
  loadAllSkills,
  getSkill,
  getAllSkills,
  getSkillIds,
  getSkillSource,
  parseSkillFile,
  serializeSkillToMarkdown,
  saveSkill,
  cacheSkill,
  SKILL_CACHE,
};
