import { createClient } from '@supabase/supabase-js';
import config from '../config/index.js';
import logger from '../utils/logger.js';

let supabase = null;

/**
 * Get or create Supabase client (lazy init).
 */
function getSupabase() {
  if (!supabase && config.supabase.url && config.supabase.key) {
    supabase = createClient(config.supabase.url, config.supabase.key);
  }
  return supabase;
}

/**
 * Log a pipeline run to Supabase.
 * Graceful degrade: if Supabase is not configured, log to console only.
 */
async function logRun(runData) {
  const {
    runId,
    skill,
    spfVersion,
    model,
    input,
    candidateCount,
    iterations,
    finalScore,
    maxScore,
    rulesPassed,
    rulesFailed,
    outputCopied = false,
  } = runData;

  const logEntry = {
    run_id: runId,
    skill: skill,
    spf_version: spfVersion || 'v1',
    model: model || config.gemini.model,
    input: input,
    candidates: candidateCount,
    iterations: iterations,
    final_score: finalScore,
    max_score: maxScore,
    rules_passed: rulesPassed,
    rules_failed: rulesFailed,
    output_copied: outputCopied,
    timestamp: new Date().toISOString(),
  };

  // Always log to console
  logger.info(runData.runId, 'MEMORY', `Score: ${finalScore}/${maxScore} | Iterations: ${iterations} | Skill: ${skill}`);

  // Try Supabase
  const client = getSupabase();
  if (!client) {
    logger.debug(runData.runId, 'MEMORY', 'Supabase not configured — console-only logging');
    return logEntry;
  }

  try {
    const { error } = await client
      .from('runs')
      .insert([logEntry]);

    if (error) {
      logger.error(runData.runId, 'MEMORY', `Supabase insert failed: ${error.message}`);
    } else {
      logger.info(runData.runId, 'MEMORY', 'Run logged to Supabase');
    }
  } catch (err) {
    // Graceful degrade — don't crash pipeline for logging failures
    logger.error(runData.runId, 'MEMORY', `Supabase error: ${err.message}`);
  }

  return logEntry;
}

/**
 * Mark a run's output as copied by user.
 */
async function markCopied(runId) {
  const client = getSupabase();
  if (!client) return;

  try {
    await client
      .from('runs')
      .update({ output_copied: true })
      .eq('run_id', runId);
  } catch (err) {
    logger.error(runId, 'MEMORY', `Failed to mark copied: ${err.message}`);
  }
}

async function logGeneratedSkill({ runId = 'unknown', skillId, triggerInput, usageCount = 1, createdAt = new Date().toISOString() }) {
  const logEntry = {
    skill_id: skillId,
    source: 'auto-generated',
    trigger_input: triggerInput,
    usage_count: usageCount,
    created_at: createdAt,
  };

  logger.info(runId, 'MEMORY', `Generated skill logged: ${skillId}`);

  const client = getSupabase();
  if (!client) {
    logger.debug(runId, 'MEMORY', 'Supabase not configured - generated skill log is console-only');
    return logEntry;
  }

  try {
    const { error } = await client.from('generated_skills').insert([logEntry]);
    if (error) {
      logger.error(runId, 'MEMORY', `Generated skill insert failed: ${error.message}`);
    }
  } catch (err) {
    logger.error(runId, 'MEMORY', `Generated skill log failed: ${err.message}`);
  }

  return logEntry;
}

export { logRun, markCopied, logGeneratedSkill };
