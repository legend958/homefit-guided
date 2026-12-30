// Assembles Warm Up -> Main -> Cool Down sessions from loaded library exercises.
const WARM_UP_CATEGORIES = ["Warm Up"];
const COOL_DOWN_CATEGORIES = ["Stretching", "Flexibility"];
const LEVEL_ORDER = ["Easy", "Moderate", "Difficult"];

function pickForLevel(pool, level, count) {
  const exact = pool.filter((e) => e.level === level);
  if (exact.length >= count) return exact.slice(0, count);
  const picked = [...exact];
  const index = LEVEL_ORDER.indexOf(level);
  for (const candidateLevel of [LEVEL_ORDER[index - 1], LEVEL_ORDER[index + 1], ...LEVEL_ORDER]) {
    if (!candidateLevel) continue;
    for (const ex of pool) {
      if (ex.level === candidateLevel && !picked.includes(ex)) picked.push(ex);
    }
    if (picked.length >= count) break;
  }
  return picked.slice(0, count);
}

export function buildSmartSession(exercises, { category, level = "Easy", skipWarmUp = false, skipCoolDown = false }) {
  const warmUp = skipWarmUp ? [] : pickForLevel(exercises.filter((e) => WARM_UP_CATEGORIES.includes(e.category)), level, 2);
  const main = pickForLevel(exercises.filter((e) => e.category === category), level, 6);
  const coolDown = skipCoolDown ? [] : pickForLevel(exercises.filter((e) => COOL_DOWN_CATEGORIES.includes(e.category)), level, 2);

  const seen = new Set();
  return [...warmUp, ...main, ...coolDown].filter((ex) => {
    if (seen.has(ex.id)) return false;
    seen.add(ex.id);
    return true;
  });
}
