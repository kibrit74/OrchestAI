import { getAllSkills } from '../utils/skillParser.js';

/**
 * GET /api/skills
 * Returns all loaded skills with their metadata.
 */
function listSkills(req, res) {
  const skills = getAllSkills();

  const skillList = skills.map(s => ({
    id: s.id,
    domain: s.domain,
    capability: s.capability,
    rulesCount: s.rules.length,
    validatorsCount: s.validators.length,
    model: s.model,
  }));

  return res.status(200).json({
    error: false,
    data: {
      count: skillList.length,
      skills: skillList,
    },
  });
}

export { listSkills };
