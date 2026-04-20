import { compileManifest } from '../services/manifestCompiler.js';

function compileManifestController(req, res, next) {
  try {
    const result = compileManifest(req.body || {});
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export { compileManifestController };
