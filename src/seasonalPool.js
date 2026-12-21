export const premiere = Date.parse("2026-12-22T00:00:00+01:00");
export function seasonalPool(pool, selected = [], now = Date.now()) {
  if (now >= premiere && selected.includes("swiateczne") && !selected.includes("wszystkie")) return pool;
  return pool.filter(song => !(song.categories || []).some(c => c.trim().toLowerCase() === "swiateczne"));
}
