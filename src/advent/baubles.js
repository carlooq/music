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
const movements = [
  ["Przeciągnij, by celować • Puść, by strzelić"],
  ["Połączone serca pękają razem", "pairs"],
  ["Unikaj wahadła lub odbij od niego śnieżkę", "bumper"],
  ["Traf dwa razy w zamrożone gwiazdki", "ice"],
  ["Najpierw traf fioletowy klucz", "key"],
  ["Celuj z wyprzedzeniem • Wieniec wiruje", "spin"],
  ["Wlot z boku • Wylot po przeciwnej stronie", "portal"],
  ["Co trzeci strzał przebija bombki", "pierce"],
  ["Wiatr zmienia kierunek po strzale", "wind"],
  ["Traf trzy razy w czerwone guziki bałwana", "boss"],
  ["Wahadło i portale • Spróbuj strzału z dołu", "bumper", "portal"],
  [
    "Rozbij lód na wirującej śnieżynce. Co trzeci strzał przebija bombki",
    "spin",
    "ice",
    "pierce",
  ],
];
export function hint(s) {
  if (s.key && s.unlocked) return "Prezent otwarty! Zbij złote bombki";
  if (s.spin && s.ice && s.turn % 3 !== 2)
    return "Rozbij lód • Co trzeci strzał ognisty";
  if (s.wind) return s.turn % 2 ? "Wiatr w lewo ←" : "Wiatr w prawo →";
  if (s.pierce && s.turn % 3 === 2) return "Ognista śnieżka • Przebija bombki!";
  return s.tip;
}
export function bumperX(t) {
  return 180 + 117 * Math.sin(2.35 * t);
}
export function position(p, t) {
  if (!p.radius) return p;
  const a = p.start + t * p.rate;
  return { x: 180 + p.radius * Math.cos(a), y: 288 + p.radius * Math.sin(a) };
}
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
  const [tip, ...rules] = movements[i];
  const mods = Object.fromEntries(rules.map((k) => [k, true]));
  if (mods.spin) {
    pegs.length = 0;
    if (mods.ice) {
      // Six long and six short arms turn together in the finale.
      for (let j = 0; j < 12; j++) {
        for (const radius of j % 2 ? [61, 92] : [61, 92, 123, 154])
          pegs.push({
            radius,
            start: (j * Math.PI) / 6,
            rate: 0.47,
            type: "blue",
          });
      }
    } else
      for (const [radius, count, rate] of [
        [145, 26, 0.32],
        [99, 18, -0.43],
        [51, 9, 0.56],
      ]) {
        for (let j = 0; j < count; j++)
          pegs.push({
            radius,
            start: (2 * Math.PI * j) / count,
            rate,
            type: "blue",
          });
      }
  }
  const goals = mods.boss ? 3 : 5 + Math.floor(i * 0.65);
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
  if (mods.pairs) {
    const gold = pegs.filter((p) => p.type === "gold");
    gold.slice(0, 4).forEach((p, j) => (p.pair = Math.floor(j / 2) + 1));
  }
  if (mods.ice)
    pegs
      .filter((p) => p.type === "gold")
      .forEach((p, j) => {
        if (j % 2 === 0) p.hp = 2;
      });
  if (mods.key) pegs.find((p) => p.type === "blue").type = "key";
  if (mods.boss) {
    for (const p of pegs) p.type = p.type === "gold" ? "blue" : p.type;
    const buttons = pegs.filter((p) => p.x === 180 && p.y > 300);
    for (const p of buttons.slice(0, 3)) {
      p.type = "gold";
      p.hp = 3;
    }
  }
  return {
    ...mods,
    tip,
    turn: 0,
    phase: 0,
    name,
    pegs,
    goals,
    shots: goals + [6, 4, 4, 7, 6, 6, 4, 4, 7, 13, 4, 8][i],
  };
}
export const dt = 1 / 120;
export function launch(angle, s) {
  return {
    phase: s.phase,
    power: s.pierce && s.turn % 3 === 2,
    wind: s.wind ? (s.turn % 2 ? -245 : 245) : 0,
    x: 180,
    y: 40,
    vx: 490 * Math.sin(angle),
    vy: 490 * Math.cos(angle),
    age: 0,
  };
}
// Preview and live shots share the same integration and contact normals.
export function step(b, s) {
  b.age += dt;
  const time = b.phase + b.age;
  b.vx += b.wind * dt;
  b.vy = Math.min(670, b.vy + 445 * dt);
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  if (b.x < 10 || b.x > 350) {
    const left = b.x < 10;
    if (s.portal && Math.abs(b.y - 163) < 45) {
      b.x = left ? 347 : 13;
      b.y = 432;
      b.vx = left ? -210 : 210;
      b.vy = -515;
      b.warp = true;
    } else {
      b.x = left ? 10 : 350;
      b.vx *= -0.94;
    }
  }
  if (b.y < 9) {
    b.y = 9;
    b.vy = Math.abs(b.vy) * 0.8;
  }
  function reflect(x, y, r, elasticity) {
    const dx = b.x - x,
      dy = b.y - y,
      d2 = dx * dx + dy * dy;
    if (d2 >= r * r) return false;
    const d = Math.sqrt(d2) || 1,
      nx = dx / d,
      ny = dy / d;
    const impact = Math.min(0, b.vx * nx + b.vy * ny);
    b.x = x + nx * r;
    b.y = y + ny * r;
    b.vx -= elasticity * impact * nx;
    b.vy -= elasticity * impact * ny;
    return true;
  }
  if (s.bumper) reflect(bumperX(time), 76, 20, 2);
  for (const p of s.pegs) {
    if (p.hit) continue;
    const { x, y } = position(p, time);
    if (b.power) {
      if ((b.x - x) ** 2 + (b.y - y) ** 2 >= 18 ** 2 || p.lastBall === b)
        continue;
    } else if (!reflect(x, y, 18, 1.84)) continue;
    if (p.type === "gold" && s.key && !s.unlocked) continue;
    return p;
  }
}
export function strike(s, p, b, notify) {
  const time = b.phase + b.age,
    center = position(p, time);
  const hits = [p];
  for (const q of s.pegs) {
    if (q.hit || q === p) continue;
    const pt = position(q, time);
    if (
      (p.type === "mint" &&
        Math.hypot(pt.x - center.x, pt.y - center.y) < 62) ||
      (p.pair && p.pair === q.pair)
    )
      hits.push(q);
  }
  for (const q of hits) {
    if (q.type === "gold" && s.key && !s.unlocked) continue;
    if (q.type === "key") s.unlocked = true;
    q.lastBall = b;
    if (q.hp > 1) q.hp--;
    else {
      q.hit = true;
      if (q.type === "gold") s.goals--;
      if (q.type === "pink") s.shots++;
    }
    const gain = (q.type === "gold" ? 100 : 25) * Math.min(8, ++s.combo);
    s.score += gain;
    notify?.({ ...q, ...position(q, time) }, gain);
  }
}
