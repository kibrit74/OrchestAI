import app from './src/app.js';
import config from './src/config/index.js';

const { port, executionMode, nodeEnv } = config;

app.listen(port, () => {
  console.log(`
  ╔═══════════════════════════════════════╗
  ║          OrchestAI Engine v1          ║
  ╠═══════════════════════════════════════╣
  ║  Port:      ${String(port).padEnd(25)} ║
  ║  Mode:      ${executionMode.padEnd(25)} ║
  ║  Env:       ${nodeEnv.padEnd(25)} ║
  ╚═══════════════════════════════════════╝
  `);
});
