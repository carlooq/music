import {conflict,hintFor} from "./logic.js";
import { boards } from "./boards.js";

// Normalize the original signed snapshot once, before a move or a read.
// Keep earned points, elapsed time, used hints, penalties and completed levels.
export function upgrade(game) {
  if(!game || game.rules===2 || game.end)return game;
  const g={...game,rules:2,lives:game.lives+2,wrong:null};
  if(g.phase==="playing"){
    if([3,8,9,17,18].includes(g.level)){
      g.stars=[];
      g.replaced=true;
    }
    if(g.hint!==null)g.hint=hintFor(boards[g.level].grid,g.stars);
  }
  return g;
}

export function view(game) {
  if (!game) return null;
  const {score, ...rest} = game;
  return {...rest, points:Math.max(0,score), grid:boards[game.level].grid};
}

export function play(old, {action, cell, version}, now) {
  if ((old?.version ?? 0) !== version) return null;
  const g = structuredClone(upgrade(old));
  if (action === "start" || action === "next") {
    const fresh = action === "start";
    if (fresh ? g && !g.end : g?.phase !== "cleared") return null;
    return {
      version:version+1, level:fresh?0:g.level+1, phase:"playing",
      rules:2, lives:fresh?5:g.lives, score:fresh?0:g.score, elapsed:fresh?0:g.elapsed,
      since:now, stars:[], hint:null, mistakes:0
    };
  }
  if (g?.phase !== "playing") return null;
  const {grid} = boards[g.level];
  const n = Math.sqrt(grid.length);
  g.error=null;
  g.replaced=false;
  g.version++;
  g.wrong = null;
  if (action === "hint") {
    if (g.hint !== null) return null;
    g.hint = hintFor(grid,g.stars);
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
  const clash=g.stars.find(i=>conflict(grid,i,cell));
  if (clash!==undefined) {
    g.error=conflict(grid,clash,cell);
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
      g.bonus.life = 100*g.lives;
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
