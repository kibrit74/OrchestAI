import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { loadAllSkills } from './utils/skillParser.js';
import generateRoute from './routes/generate.js';
import skillsRoute from './routes/skills.js';
import healthRoute from './routes/health.js';
import copyRoute from './routes/copy.js';
import buildRoute from './routes/build.js';
import manifestRoute from './routes/manifest.js';
import errorHandler from './middleware/errorHandler.js';
import apiLimiter from './middleware/rateLimiter.js';

const app = express();

// ─── Security & Parsing ───
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors());
app.use(express.json({ limit: '1mb' }));

// ─── Rate Limiting ───
app.use('/api/', apiLimiter);

// ─── Static files ───
app.use(express.static('public'));

// ─── API Routes ───
app.use('/api/generate', generateRoute);
app.use('/api/skills', skillsRoute);
app.use('/api/health', healthRoute);
app.use('/api/copy', copyRoute);
app.use('/api/build', buildRoute);
app.use('/api/manifest', manifestRoute);

// ─── Error Handler ───
app.use(errorHandler);

// ─── Load Skills at startup ───
loadAllSkills();

export default app;
