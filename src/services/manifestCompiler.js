import crypto from 'node:crypto';

const SUPPORTED_SOURCES = new Set(['text', 'url', 'pdf', 'excel']);
const CHUNK_SIZE = 900;

const DOMAIN_PATTERNS = [
  {
    domain: 'Legal',
    pattern: /\b(kvkk|dilekce|dilekcesi|ihtarname|icra|sozlesme|kanun|madde|hukuk)\b/i,
  },
  {
    domain: 'Engineering',
    pattern: /\b(api|endpoint|javascript|typescript|react|node|code|debug|async|database)\b/i,
  },
  {
    domain: 'Content',
    pattern: /\b(linkedin|instagram|twitter|sosyal|gonderi|post|caption|cta|hashtag)\b/i,
  },
  {
    domain: 'Finance',
    pattern: /\b(fatura|odeme|tahsilat|bakiye|tl|usd|eur|invoice|payment)\b/i,
  },
];

function coerceText(data) {
  if (typeof data === 'string') {
    return data;
  }

  if (data && typeof data === 'object') {
    if (typeof data.text === 'string') {
      return data.text;
    }

    if (typeof data.content === 'string') {
      return data.content;
    }

    if (typeof data.url === 'string') {
      return data.url;
    }
  }

  return '';
}

function normalizeText(data) {
  const seen = new Set();
  const lines = coerceText(data)
    .replace(/\r\n/g, '\n')
    .replace(/\t/g, ' ')
    .split('\n')
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter(Boolean);

  return lines
    .filter((line) => {
      const key = line.toLowerCase();
      if (seen.has(key)) {
        return false;
      }
      seen.add(key);
      return true;
    })
    .join('\n');
}

function inferDomain(text, explicitDomain) {
  if (explicitDomain && typeof explicitDomain === 'string' && explicitDomain.trim()) {
    return explicitDomain.trim();
  }

  const match = DOMAIN_PATTERNS.find((entry) => entry.pattern.test(text));
  return match?.domain || 'General';
}

function extractSections(text) {
  const headingBlocks = text
    .split(/\n(?=#{1,6}\s+)/)
    .map((block) => block.trim())
    .filter(Boolean);

  const blocks = headingBlocks.length > 1
    ? headingBlocks
    : text.split(/\n{2,}/).map((block) => block.trim()).filter(Boolean);

  return blocks.map((block, index) => {
    const lines = block.split('\n');
    const titleLine = lines[0].replace(/^#{1,6}\s*/, '').trim();
    const title = titleLine || `Section ${index + 1}`;

    return {
      id: `section-${index + 1}`,
      title,
      text: block,
      order: index + 1,
    };
  });
}

function buildChunks(sections) {
  const chunks = [];

  for (const section of sections) {
    const text = section.text;
    if (text.length <= CHUNK_SIZE) {
      chunks.push({
        id: `chunk-${chunks.length + 1}`,
        sectionId: section.id,
        text,
        tokenEstimate: estimateTokens(text),
      });
      continue;
    }

    for (let start = 0; start < text.length; start += CHUNK_SIZE) {
      const slice = text.slice(start, start + CHUNK_SIZE).trim();
      if (!slice) {
        continue;
      }

      chunks.push({
        id: `chunk-${chunks.length + 1}`,
        sectionId: section.id,
        text: slice,
        tokenEstimate: estimateTokens(slice),
      });
    }
  }

  return chunks;
}

function estimateTokens(text) {
  return Math.max(1, Math.ceil(text.length / 4));
}

function buildSkillHints({ domain, text }) {
  const hints = [
    {
      validator: 'preserves_user_values',
      rule: 'Preserve concrete names, numbers, dates, legal references, and requested phrases.',
    },
    {
      validator: 'final_output_only',
      rule: 'Return only the requested final output.',
    },
    {
      validator: 'no_meta_commentary',
      rule: 'Do not add explanations, labels, or process commentary.',
    },
  ];

  if (domain === 'Content') {
    hints.push(
      {
        validator: 'ends_with_engagement',
        rule: 'When a social CTA is requested, end with a question or clear call-to-action.',
      },
      {
        validator: 'emoji_limit_respected',
        rule: 'Respect explicit emoji count or maximum emoji constraints.',
      }
    );
  }

  if (domain === 'Legal') {
    hints.push({
      validator: 'legal_references_preserved',
      rule: 'Preserve cited legal articles and formal notice constraints exactly.',
    });
  }

  if (/\b(hashtag|etiket)\b/i.test(text)) {
    hints.push({
      validator: 'hashtag_count',
      rule: 'Check hashtag presence and count only when hashtags are requested.',
    });
  }

  return hints;
}

function compileManifest({ source = 'text', data, domain } = {}) {
  if (!SUPPORTED_SOURCES.has(source)) {
    throw new Error(`Unsupported manifest source: ${source}`);
  }

  const normalizedText = normalizeText(data);
  if (!normalizedText) {
    throw new Error('Manifest data is required');
  }

  const resolvedDomain = inferDomain(normalizedText, domain);
  const sections = extractSections(normalizedText);
  const chunks = buildChunks(sections);
  const skillHints = buildSkillHints({ domain: resolvedDomain, text: normalizedText });
  const manifestId = `manifest-${crypto.randomUUID()}`;

  const manifest = {
    manifestId,
    source,
    domain: resolvedDomain,
    sections,
    chunks,
    skillHints,
    metadata: {
      sectionCount: sections.length,
      chunkCount: chunks.length,
      tokenEstimate: chunks.reduce((sum, chunk) => sum + chunk.tokenEstimate, 0),
    },
  };

  return {
    manifestId,
    source,
    domain: resolvedDomain,
    normalizedText,
    sections,
    chunks,
    skillHints,
    status: 'ready',
    manifest,
  };
}

export { compileManifest };
