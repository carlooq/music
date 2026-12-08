// Distances in metres, time in seconds. Positive y points downhill.
export const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
export const hill = { gate: -63, k: 110, hs: 125 };
export const stepTime = 1 / 120;

export function ramp(x) {
  // A steep straight inrun blends into a ten-degree takeoff table.
  const bend = clamp(-x - 5, 0, 27);
  return x * .17 - .009 * bend * bend - .486 * Math.max(0, -x - 32);
}

export function slope(x) {
  if (x < 0) return 7;
  if (x < 28) return 7 + .30 * x + .006 * x * x;
  const u = x - 28;
  if (u < 48) return 20.104 + .636 * u;
  const v = Math.min(60, u - 48);
  return 50.632 + .636 * v - .0049 * v * v + .048 * Math.max(0, x - 136);
}

const lengths = [0];
for (let x = 1; x <= 250; x++) lengths.push(lengths[x-1] + Math.hypot(1, slope(x)-slope(x-1)));
export function distanceAt(x) {
  const pos = clamp(x, 0, lengths.length-2), i = Math.floor(pos);
  return lengths[i] + (pos-i)*(lengths[i+1]-lengths[i]);
}
export function fresh(wind = Math.random()*2.6-1.3) {
  return {phase:"ready", x:hill.gate, y:ramp(hill.gate), v:0, vy:0, lean:0, omega:0,
    wind, gust:wind, time:0, landing:0, slide:0, distance:0, quality:0, pushed:false, extension:0, pitch:0, airTime:0};
}
export function push(r) {
  if (r.phase !== "ramp" || r.pushed) return;
  r.pushed = true;
  r.extension = stepTime;
}
export function prepareLanding(r) {
  if (r.phase === "air" && !r.landing) r.landing = stepTime;
}
export function advance(r, dt, steer) {
  r.time += dt;
  r.gust = r.wind + .38 * Math.sin(r.time*1.35);
  if (r.phase === "ramp") {
    if (r.pushed) r.extension += dt;
    const angle = Math.atan((ramp(r.x+.1)-ramp(r.x))/.1);
    r.v += (9.81*Math.sin(angle)-.055*r.v*r.v/100)*dt;
    r.x += r.v*Math.cos(angle)*dt;
    r.y = ramp(r.x);
    if (r.x >= 0) {
      r.phase = "air"; r.x = 0; r.y = 0;
      r.v *= Math.cos(angle);
      // The legs deliver their strongest impulse after about a fifth of a second.
      r.quality = r.pushed ? Math.exp(-((r.extension-.19)**2)/.022) : 0;
      r.vy = r.v*.17 - .8 - 4.9*r.quality;
      r.pitch = angle;
    }
  } else if (r.phase === "air") {
    r.airTime += dt;
    if (r.landing) r.landing += dt;
    // The pilot trims the hip angle. The skis pitch independently, with inertia.
    r.lean = clamp(r.lean + steer*dt*1.25, -.9,.9);
    const ax = r.v + r.gust, speed = Math.hypot(ax,r.vy);
    const flow = Math.atan2(r.vy,ax);
    const open = clamp(.48-r.lean*.56,0,1);
    const target = flow - (.12+.36*open) + .09*Math.exp(-4*r.airTime);
    r.omega += ((target-r.pitch)*9 - 3.8*r.omega)*dt;
    r.pitch += r.omega*dt;
    const alpha = clamp(flow-r.pitch,-.2,.9);
    const spread = clamp(r.airTime*2.7,0,1)*(1-clamp(r.landing*3,0,1));
    const stall = clamp((alpha-.33)/.28,0,1);
    const lift = speed*.0064*clamp(alpha*3.4,-.5,1.35)*(1-.75*stall)*(.60+.40*spread);
    const drag = speed*(.0032 + .009*alpha*alpha + .002*open*open + .007*stall + .004*(1-spread));
    const gap = slope(r.x)-r.y, oldX = r.x;
    r.v += (lift*r.vy-drag*ax)*dt;
    r.vy += (9.81-lift*ax-drag*r.vy)*dt;
    r.x += r.v*dt; r.y += r.vy*dt;
    const remaining = slope(r.x)-r.y;
    if (remaining <= 0) {
      r.x = oldX + (r.x-oldX)*gap/(gap-remaining);
      r.y = slope(r.x); r.distance = Math.round(distanceAt(r.x)*2);
      const stable = Math.abs(r.lean)<.78 && Math.abs(r.pitch-Math.atan((slope(r.x+.1)-slope(r.x))/.1))<.64;
      r.phase = r.landing >= .09 && stable ? "landed" : "fall";
    }
  } else if (r.phase === "landed" || r.phase === "fall") {
    r.slide += dt; r.v = Math.max(0,r.v-(r.phase==="fall"?19:9)*dt);
    r.x += r.v*dt; r.y = slope(r.x);
  }
}
