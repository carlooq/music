// Centred silhouettes. One pattern per movement of the concert.
const patterns = [
  ["Choinka", "1/3/5/3/5/7/5/7/9/11/1/3"],
  ["Serce z piernika", "..xx...xx/.xxxx.xxxx/11/11/9/7/5/3/1"],
  ["Dzwoneczek", "1/3/5/x...x/x...x/x.....x/x.....x/x.......x/11/9/3/1"],
  [
    "Pierwszy śnieg",
    "x....x....x/.x..xxx..x/..x..x..x/..xxxxxxx/.x..xxx..x/11/.x..xxx..x/..xxxxxxx/..x..x..x/.x..xxx..x/x....x....x",
  ],
  [
    "Prezent",
    "xx...xx/x.x.x.x/5/11/x...xxx...x/x...xxx...x/11/x...xxx...x/x...xxx...x/x...xxx...x/11",
  ],
  [
    "Wieniec",
    "5/9/xxx...xxx/xxx.....xxx/xx.......xx/xx.......xx/xx.......xx/xxx.....xxx/xxx...xxx/9/5",
  ],
  [
    "Cukrowa laska",
    "5/7/xx...xx/xx...xx/xx...xx/.....xx/.....xx/.....xx/.....xx/.....xx/....xxxx",
  ],
  [
    "Kokarda",
    "xx.......xx/xxx.....xxx/xxxx...xxxx/11/xxxx...xxxx/xxx.....xxx/xx..xxx..xx/xx.xx/xx...xx/xx.....xx/xxx.....xxx",
  ],
  [
    "Zorza",
    "x...x...x../.x.x.x.x.x./..x...x...x/.x.x.x.x.x./x...x...x../.x.x.x.x.x./..x...x...x/.x.x.x.x.x./x...x...x../.x.x.x.x.x./..x...x...x",
  ],
  ["Bałwan", "5/5/7/x.x.x/x...x/5/7/xx..x..xx/x...x...x/xx..x..xx/7/5"],
  ["Gwiazda polarna", "1/1/3/11/9/7/7/xxx...xxx/xx.......xx/x.........x"],
  ["Wielki finał", "1/3/5/x..x..x/9/xx..xxx..xx/7/9/xx..xxx..xx/11/3/5"],
];
export const levels = patterns.length;
export function board(i) {
  const [name, shape] = patterns[i],
    pegs = [];
  const rows = shape.split("/");
  rows.forEach((row, j) => {
    if (+row) row = "x".repeat(+row);
    [...row].forEach((ch, k) => {
      if (ch === "x")
        pegs.push({
          x: 180 + (k - (row.length - 1) / 2) * 29,
          y: 102 + (j * 365) / (rows.length - 1),
          type: "blue",
        });
    });
  });
  const goals = 5 + Math.floor(i * 0.65);
  for (let j = 0; j < goals; j++)
    pegs[Math.floor(((j + 0.5) * pegs.length) / goals)].type = "gold";
  const free = pegs.filter((p) => p.type === "blue");
  ([5, 7, 8].includes(i)
    ? [0.12, 0.46, 0.64, 0.82, 0.96]
    : [0.15, 0.46, 0.78]
  ).forEach(
    (v, j) =>
      (free[Math.floor(free.length * v)].type = j === 1 ? "pink" : "mint"),
  );
  return {
    name,
    pegs,
    goals,
    shots: goals + [6, 5, 3, 5, 5, 5, 4, 6, 6, 1, 2, 1][i],
  };
}
export const dt = 1 / 120;
export function launch(angle) {
  return {
    x: 180,
    y: 40,
    vx: 490 * Math.sin(angle),
    vy: 490 * Math.cos(angle),
    age: 0,
  };
}
// Preview and live shots share the same integration and contact normals.
export function step(ball, pegs) {
  const b = ball;
  b.age += dt;
  b.vy = Math.min(670, b.vy + 445 * dt);
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  if (b.x < 10 || b.x > 350) {
    b.x = b.x < 10 ? 10 : 350;
    b.vx *= -0.94;
  }
  if (b.y < 9) {
    b.y = 9;
    b.vy = Math.abs(b.vy) * 0.8;
  }
  for (const p of pegs) {
    if (p.hit) continue;
    const dx = b.x - p.x,
      dy = b.y - p.y,
      d2 = dx * dx + dy * dy;
    if (d2 >= 18 * 18) continue;
    const d = Math.sqrt(d2) || 1,
      nx = dx / d,
      ny = dy / d;
    const impact = Math.min(0, b.vx * nx + b.vy * ny);
    b.x = p.x + nx * 18;
    b.y = p.y + ny * 18;
    b.vx -= 1.84 * impact * nx;
    b.vy -= 1.84 * impact * ny;
    return p;
  }
}
export function strike(s, p, notify) {
  const hits =
    p.type === "mint"
      ? [
          p,
          ...s.pegs.filter(
            (q) => q !== p && !q.hit && Math.hypot(q.x - p.x, q.y - p.y) < 62,
          ),
        ]
      : [p];
  for (const q of hits) {
    q.hit = true;
    if (q.type === "gold") s.goals--;
    if (q.type === "pink") s.shots++;
    const gain = (q.type === "gold" ? 100 : 25) * Math.min(8, ++s.combo);
    s.score += gain;
    notify?.(q, gain);
  }
}
