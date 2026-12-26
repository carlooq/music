import { boards } from "./boards.js";

export function view(game) {
  if (!game) return null;
  const {score, ...rest} = game;
  return {...rest, points:Math.max(0,score), grid:boards[game.level].grid};
}

export function play(old, {action, cell, version}, now) {
  if ((old?.version ?? 0) !== version) return null;
  const g = structuredClone(old);
  if (action === "start" || action === "next") {
    const fresh = action === "start";
    if (fresh ? g && !g.end : g?.phase !== "cleared") return null;
    return {
      version:version+1, level:fresh?0:g.level+1, phase:"playing",
      lives:fresh?3:g.lives, score:fresh?0:g.score, elapsed:fresh?0:g.elapsed,
      since:now, stars:[], hint:null, mistakes:0
    };
  }
  if (g?.phase !== "playing") return null;
  const {grid,answer} = boards[g.level];
  const n = answer.length;
  const solution = [...answer].map((c,r)=>r*n+parseInt(c,16));
  g.version++;
  g.wrong = null;
  if (action === "hint") {
    if (g.hint !== null) return null;
    g.hint = solution.find(i=>!g.stars.includes(i));
    g.score -= 50;
    return g;
  }
  if (!Number.isInteger(cell) || cell<0 || cell>=grid.length) return null;
  if (action !== "star") return null;
  if (g.stars.includes(cell)) {
    g.stars = g.stars.filter(i=>i!==cell);
    return g;
  }
  const duration = Math.max(0,now-g.since);
  if (!solution.includes(cell)) {
    g.wrong = cell;
    g.mistakes++;
    if (--g.lives) return g;
    g.phase = "lost";
  } else {
    g.stars.push(cell);
    if (g.stars.length<n) return g;
    const tier = Math.floor(g.level/5);
    const speed = Math.max(0,50-Math.floor(duration/(1000*(tier+1))));
    const clean = g.mistakes ? 0 : 50;
    const base = [100,150,200,300][tier];
    g.bonus = {speed, clean, base};
    g.score += speed+clean+base;
    g.phase = g.level===19 ? "won" : "cleared";
    if (g.phase==="won") {
      g.bonus.life = [0,100,300,500][g.lives];
      g.score += 500+g.bonus.life;
    }
  }
  g.elapsed += duration;
  if(g.phase!=="cleared") g.end=now;
  return g;
}

export const compare = (a,b)=>b.points-a.points || a.time-b.time || a.date-b.date;
export function result(g) {
  return {points:Math.max(0,g.score), time:g.elapsed, date:g.end, completed:g.phase==="won"?20:g.level};
}
