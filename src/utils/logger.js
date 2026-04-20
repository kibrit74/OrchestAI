import config from '../config/index.js';

/**
 * Structured logger with run_id tracking.
 * Every pipeline step is traceable.
 */
const logger = {
  info(runId, step, message, data = null) {
    const entry = `[${runId}] ${step}: ${message}`;
    console.log(entry);
    if (data && config.debug) {
      console.log(JSON.stringify(data, null, 2));
    }
  },

  warn(runId, step, message) {
    console.warn(`[${runId}] ⚠️  ${step}: ${message}`);
  },

  error(runId, step, message, err = null) {
    console.error(`[${runId}] ❌ ${step}: ${message}`);
    if (err && config.debug) {
      console.error(err);
    }
  },

  debug(runId, step, message, data = null) {
    if (!config.debug) return;
    console.log(`[${runId}] 🔍 ${step}: ${message}`);
    if (data) console.log(JSON.stringify(data, null, 2));
  },
};

export default logger;
