// Turns the AI's checklist of job requirements into the score and lists shown on the site.
// The AI decides what is met; this code decides what it is worth.

export type Importance = 'must' | 'preferred' | 'soft';

export interface Requirement {
  name: string;
  importance: Importance;
  met: boolean;
}

const WEIGHTS: Record<Importance, number> = { must: 3, preferred: 2, soft: 1 };

/** The AI sometimes writes true as "true" or must as "Must" */
const tidy = (value: unknown) => (typeof value === 'string' ? value.trim().toLowerCase() : value);

/** Keeps only well-formed requirements, and each one only once */
export function readRequirements(value: unknown): Requirement[] {
  if (!Array.isArray(value)) return [];

  const seen = new Set<string>();
  const requirements: Requirement[] = [];
  for (const item of value) {
    const name = typeof item?.name === 'string' ? item.name.trim() : '';
    const key = name.toLowerCase();
    const met = String(tidy(item?.met));
    if (!name || (met !== 'true' && met !== 'false') || seen.has(key)) continue;
    seen.add(key);
    const level = tidy(item.importance);
    const importance: Importance = level === 'preferred' || level === 'soft' ? level : 'must';
    requirements.push({ name, importance, met: met === 'true' });
  }
  return requirements;
}

export function scoreRequirements(requirements: Requirement[]) {
  const weigh = (list: Requirement[]) => list.reduce((sum, item) => sum + WEIGHTS[item.importance], 0);
  const met = requirements.filter((item) => item.met);
  const missing = requirements
    .filter((item) => !item.met)
    .sort((a, b) => WEIGHTS[b.importance] - WEIGHTS[a.importance]); // most important first
  const total = weigh(requirements);

  return {
    matchScore: total ? Math.round((weigh(met) / total) * 100) : 0,
    keySkills: met.map((item) => item.name),
    missingKeywords: missing.map((item) => item.name),
  };
}
