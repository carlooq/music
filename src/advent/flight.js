import {currentPlayer, saveFlight, watchFlights} from "./scores.js";

const width = 360, height = 416, pilotX = 77, chimneyWidth = 45;
function newRun(random = Math.random) {
  return { y:201, vy:0, points:0, elapsed:0, distance:0, gates:[{x:350, center:145 + random()*125, gap:152, passed:false}] };
}
function advance(run, dt, random = Math.random) {
  run.elapsed += dt;
  const speed = Math.min(205, 112 + run.elapsed * 1.65);
  run.distance += speed*dt;
  run.vy += 740*dt;
  run.y += run.vy*dt;
  if (run.y<13 || run.y>height-22) return false;
  for (const gate of run.gates) {
    gate.x -= speed*dt;
    const overlaps = pilotX+17>gate.x && pilotX-17<gate.x+chimneyWidth;
    if (overlaps && (run.y-11 < gate.center-gate.gap/2 || run.y+11 > gate.center+gate.gap/2)) return false;
    if (!gate.passed && gate.x+chimneyWidth <= pilotX-17) {gate.passed=true;run.points++;}
  }
  const last = run.gates[run.gates.length-1];
  if (last.x + 185 <= width) {
    // Change altitude on every gate. Near the edges, turn back toward the middle.
    const delta = 44 + random()*85;
    const canRise = last.center - delta >= 92;
    const canDrop = last.center + delta <= 320;
    const rise = canRise && (!canDrop || random() < 0.5);
    const center = Math.max(92, Math.min(320, last.center + (rise ? -delta : delta)));
    const gap = Math.max(114, 147 - run.elapsed * 0.34) + random()*8;
    // Leave enough flight time to change altitude as horizontal speed increases.
    const spacing = 152 + random()*24 + Math.abs(center-last.center)*speed/310;
    run.gates.push({x:last.x+spacing, center, gap, passed:false});
  }
  if (run.gates[0].x < -chimneyWidth) run.gates.shift();
  return true;
}
function paint(ctx,run) {
  const sky=ctx.createLinearGradient(0,0,0,height);
  sky.addColorStop(0,"#111833");sky.addColorStop(.55,"#284060");sky.addColorStop(1,"#4e808a");
  ctx.fillStyle=sky;ctx.fillRect(0,0,width,height);
  function circle(x,y,r,color){ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fill();}
  function shape(points,color){ctx.fillStyle=color;ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fill();}
  circle(288,64,23,"#f7dfa1");
  for(let i=0;i<60;i++) circle(((i*97-run.distance*.12)%width+width)%width,(i*71)%height,i%3===0?1.4:.75,"#d1e6e9");
  for(let i=-1;i<10;i++){
    const x=i*52-(run.distance*.22%52),top=350+Math.cos(i*2)*10;
    ctx.fillStyle="#223247";ctx.fillRect(x,top,48,80);
    shape([[x-3,top],[x+22,top-23],[x+52,top]],"#c2dfe1");
    ctx.fillStyle="#eac17d";ctx.fillRect(x+12,top+9,6,9);ctx.fillRect(x+28,top+9,6,9);
  }
  for(const g of run.gates){
    const x=g.x, tip=g.center-g.gap/2, rim=g.center+g.gap/2;
    ctx.fillStyle="#76aabe";ctx.fillRect(x,0,chimneyWidth,tip-19);
    for(let i=0;i<3;i++){const a=x+i*15;shape([[a,tip-20],[a+15,tip-20],[a+6,tip-(i===1?0:6)]],"#c0f1f5");}
    ctx.fillStyle="#944d49";ctx.fillRect(x+3,rim+6,39,height-rim);
    ctx.fillStyle="#663d43";for(let y=rim+19,i=0;y<height;y+=13,i++){ctx.fillRect(x+3,y,39,2);ctx.fillRect(x+(i%2?14:28),y-11,2,11);}
    ctx.fillStyle="#bb6653";ctx.fillRect(x,rim,chimneyWidth,12);
    ctx.fillStyle="#ecfcff";ctx.fillRect(x,rim,chimneyWidth,5);
  }
  ctx.fillStyle="#d6edf0";ctx.fillRect(0,height-8,width,8);
  ctx.save();ctx.translate(pilotX,run.y);ctx.rotate(Math.max(-.24,Math.min(.33,run.vy/950)));
  circle(-13,0,7,"#be9152");circle(2,-2,9,"#d63643");circle(3,-9,6,"#facea7");
  shape([[-4,-13],[0,-23],[10,-13]],"#df3b48");circle(0,-23,2.4,"#fff4dd");circle(5,-6,4.2,"#fff4dd");
  shape([[-22,0],[11,4],[22,-2],[17,9],[-14,9]],"#d34b42");
  ctx.strokeStyle="#ffcf77";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-20,12);ctx.lineTo(13,12);ctx.quadraticCurveTo(23,11,23,5);ctx.stroke();ctx.restore();
}
export function mountFlight(host) {
  host.innerHTML = '<div class="flight"><div class="flight-frame"><canvas tabindex="0" aria-label="Lot Mikołaja. Dotknij lub naciśnij spację, aby podbić sanie."></canvas><b class="flight-counter"></b><div class="flight-cover"><p></p><button class="back"></button></div></div><p class="flight-record" role="status"></p><button class="flight-retry back" hidden>Ponów zapis</button><details class="pair-ranking"><summary>Ranking lotów · Top 20</summary><ol></ol></details></div>';
  const get = s=>host.querySelector(s), canvas=get("canvas"), ctx=canvas.getContext("2d");
  const scale=Math.min(3,window.devicePixelRatio || 1);
  canvas.width=width*scale;canvas.height=height*scale;ctx.scale(scale,scale);
  let run=newRun(), phase="ready", frame=0, last=0, uid, attempt=0, disposed=false;
  const cover=get(".flight-cover"), action=get(".flight-cover button"), record=get(".flight-record"), retry=get(".flight-retry");
  function overlay(message,label){cover.hidden=false;get(".flight-cover p").textContent=message;action.textContent=label;}
  async function submit(){
    const token=attempt;
    retry.hidden=true;
    if(!uid){record.textContent="Zaloguj się, aby zapisywać rekordy.";return;}
    record.textContent="Zapisywanie wyniku…";
    try{
      const best=await saveFlight(uid,run.points);
      if(!disposed && token===attempt)record.textContent="Twój rekord: "+best+" pkt";
    }catch{
      if(!disposed && token===attempt){record.textContent="Nie udało się zapisać wyniku.";retry.hidden=false;}
    }
  }
  function draw(){paint(ctx,run);get(".flight-counter").textContent=run.points+" pkt";}
  function tick(now){
    if(phase!=="playing")return;
    const dt=last?Math.min(.04,(now-last)/1000):0;last=now;
    const alive=advance(run,dt);draw();
    if(alive){frame=requestAnimationFrame(tick);return;}
    phase="over";overlay("Koniec lotu · "+run.points+" pkt","Leć ponownie");submit();
  }
  function start(){
    if(phase==="playing")return;
    if(phase!=="paused"){attempt++;run=newRun();uid=currentPlayer();record.textContent="";retry.hidden=true;}
    phase="playing";last=0;run.vy=-245;cover.hidden=true;canvas.focus({preventScroll:true});frame=requestAnimationFrame(tick);
  }
  action.onclick=start;
  canvas.onpointerdown=e=>{if(phase==="playing"){e.preventDefault();run.vy=-245;}};
  canvas.onkeydown=e=>{if(e.code==="Space"||e.key==="ArrowUp"){e.preventDefault();if(!e.repeat){if(phase==="playing")run.vy=-245;else start();}}};
  function visibility(){if(document.hidden && phase==="playing"){cancelAnimationFrame(frame);phase="paused";overlay("Lot wstrzymany","Wznów lot");}}
  document.addEventListener("visibilitychange",visibility);
  retry.onclick=submit;draw();overlay("Dotyk lub spacja podbija sanie. Miń komin, żeby zdobyć punkt.","Rozpocznij lot");
  const list=get("ol");list.textContent="Ładowanie wyników…";
  const stop=watchFlights(rows=>{
    list.replaceChildren();let place=0;
    rows.forEach((r,i)=>{if(!i||r.score!==rows[i-1].score)place=i+1;const li=document.createElement("li");li.value=place;li.textContent=r.name+" · "+r.score+" pkt";list.append(li);});
    if(!rows.length)list.textContent="Pierwszy lot czeka na Ciebie.";
  },()=>{list.textContent="Nie udało się pobrać rankingu.";});
  return ()=>{disposed=true;phase="closed";cancelAnimationFrame(frame);document.removeEventListener("visibilitychange",visibility);stop();host.replaceChildren();};
}
