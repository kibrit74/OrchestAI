import dotenv from 'dotenv';
dotenv.config();

const config = {
  port: parseInt(process.env.PORT || '3000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  executionMode: process.env.EXECUTION_MODE || 'mock', // 'mock' | 'production'
  debug: process.env.DEBUG === 'true',

  gemini: {
    apiKey: process.env.GEMINI_API_KEY || '',
    model: process.env.GEMINI_MODEL || 'gemini-3.1-pro-preview',
    fallbackModel: process.env.GEMINI_FALLBACK_MODEL || 'gemini-2.5-flash',
    timeout: parseInt(process.env.GEMINI_TIMEOUT || '30000', 10),
    fallbackTimeout: parseInt(process.env.GEMINI_FALLBACK_TIMEOUT || '20000', 10),
  },

  supabase: {
    url: process.env.SUPABASE_URL || '',
    key: process.env.SUPABASE_KEY || '',
  },

  pipeline: {
    maxCandidates: 3,
    maxIterations: 3,
    confidenceThreshold: 0.7,  // Intent Guard minimum (Tiered keyword scoring)
    scoreThresholdRatio: 0.7, // retry if score < maxScore * this
  },
};

// Warn if production mode but no API key
if (config.executionMode === 'production' && !config.gemini.apiKey) {
  console.warn('[CONFIG] ⚠️  EXECUTION_MODE=production but GEMINI_API_KEY is missing. Falling back to mock.');
  config.executionMode = 'mock';
}

export default config;
