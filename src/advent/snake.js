const size = 16;
const vectors = { up: [0,-1], down: [0,1], left: [-1,0], right: [1,0] };
const keys = { ArrowUp:"up", ArrowDown:"down", ArrowLeft:"left", ArrowRight:"right", w:"up", s:"down", a:"left", d:"right" };

export function mountSnake(host) {
  host.innerHTML = `<article class="santa-letter">
    <small>Biegun Północny, 5 grudnia 2026 r.</small>
    <h3>🐍 Sssss… ale ślisko!</h3>
    <p>Sssss… Coś tu dzisiaj nieźle mrozi! 🥶 Uważaj na zakrętach, bo na oblodzonej trasie łatwo stracić głowę… i ogon! Sprawdź, jak długo uda Ci się przetrwać!</p>
    <p><b>Czy wiecie, że…?</b><br>10 grudnia 2015 roku w londyńskiej szkole The Harrodian School aż 1081 osób utworzyło łańcuch, wspólnie rozciągając <i>Christmas crackers</i> - świąteczne niespodzianki w papierowych opakowaniach, które otwierają się z trzaskiem!</p>
    <p class="santa-sign">Szerokiej ślizgawki!<br><b>Wasz Mikołaj</b></p>
    <button class="back snake-enter">Wejdź na lodowisko</button></article>
    <section class="snake-game" hidden>
      <div class="snake-hud"><strong>Bombki <b>0</b></strong><button class="back snake-toggle">Start</button></div>
      <div class="snake-screen"><canvas width="480" height="480" tabindex="0" aria-label="Lodowisko. Steruj wężem strzałkami, przyciskami lub przesunięciem palca."></canvas></div>
      <div class="snake-pad" role="group" aria-label="Krzyżak kierunkowy"><button data-dir="left" aria-label="W lewo">◀</button><button data-dir="up" aria-label="W górę">▲</button><button data-dir="down" aria-label="W dół">▼</button><button data-dir="right" aria-label="W prawo">▶</button></div>
      <p role="status">Zbieraj złote bombki. Uważaj na bandę i własny ogon!</p></section>`;
  const game = host.querySelector(".snake-game");
  const board = game.querySelector("canvas");
  const ctx = board.getContext("2d");
  const toggle = game.querySelector(".snake-toggle");
  const status = game.querySelector('[role="status"]');
  const score = game.querySelector(".snake-hud b");
  const cell = board.width / size;
  const frost = document.createElement("canvas");
  frost.width = board.width; frost.height = board.height;
  const bg = frost.getContext("2d");
  const ice = bg.createLinearGradient(0,0,180,480);
  ice.addColorStop(0,"#133946"); ice.addColorStop(.58,"#104953"); ice.addColorStop(1,"#163642");
  bg.fillStyle = ice; bg.fillRect(0,0,480,480);
  for(let y=0;y<size;y++) for(let x=0;x<size;x++) {
    bg.fillStyle = (x+y)%2 ? "#b4f1f507" : "#031e310a";
    bg.fillRect(x*cell,y*cell,cell,cell);
    bg.fillStyle = "#b4f1f536"; bg.fillRect(x*cell,y*cell,1.5,1.5);
  }
  // Frosted fir silhouettes around the edge of the rink.
  for(let i=0;i<32;i++) {
    const x=i*16, h=10+(i*17)%30;
    bg.fillStyle = i%2 ? "#87d1c121" : "#bbf5ed1c";
    for(let tier=1;tier<=3;tier++){
      const y=480-h+tier*h/5;
      bg.beginPath();bg.moveTo(x,y-8);bg.lineTo(x-tier*4,y+11);bg.lineTo(x+tier*4,y+11);bg.fill();
    }
  }
  for(let i=0;i<70;i++){
    bg.fillStyle = "#d9fbff3d";bg.fillRect((i*137)%479,(i*i*31+17)%479,i%3+1,1.5);
  }
  let body, previous, dir, turns, food, points, frame, lastTime, elapsed, touch, phase;
  const interval = () => Math.max(92,220-points*5);
  function reset() {
    body = [[5,8],[4,8],[3,8]];
    dir = "right"; turns = []; points = 0; food = [10,8];
    previous=body; elapsed=interval();
    score.textContent = "0";
    draw();
  }
  function dot(x,y,r,color) {
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fill();
  }
  function draw(progress=1) {
    ctx.drawImage(frost,0,0);
    const pose = body.map(([x,y],i)=>{
      const [oldX,oldY]=previous[Math.min(i,previous.length-1)];
      return [oldX+(x-oldX)*progress,oldY+(y-oldY)*progress];
    });
    if(food) {
      const x=(food[0]+.5)*cell, y=(food[1]+.5)*cell;
      dot(x,y+2,14,"#ffdf6124");ctx.fillStyle="#efd08b";ctx.fillRect(x-3,y-13,6,6);
      dot(x,y+2,10,"#e8a82e");dot(x-3,y-2,3,"#fff4c4");
      ctx.fillStyle="#fff5c2";ctx.fillRect(x-9,y+3,18,2);
    }
    ctx.lineCap="round";ctx.lineWidth=19;ctx.strokeStyle="#064335";ctx.lineJoin="round";
    ctx.beginPath();
    pose.forEach(([x,y],i)=>{if(i===0)ctx.moveTo((x+.5)*cell,(y+.5)*cell);else ctx.lineTo((x+.5)*cell,(y+.5)*cell);});
    ctx.stroke();
    pose.forEach(([x,y],i)=>{
      if(!i)return;
      dot((x+.5)*cell,(y+.5)*cell,11,i%2?"#ce344f":"#539e65");
      ctx.fillStyle="#ffe7ad";ctx.fillRect((x+.5)*cell-7,(y+.5)*cell+2,14,2);
      dot((x+.42)*cell,(y+.40)*cell,2.4,"#fff2dc");
    });
    const [hx,hy]=pose[0], [dx,dy]=vectors[dir];
    ctx.save();ctx.translate((hx+.5)*cell,(hy+.5)*cell);ctx.rotate(Math.atan2(dy,dx));
    dot(0,0,12,"#82dfa6");dot(5,-5,3,"#15362d");dot(5,5,3,"#15362d");
    ctx.fillStyle="#d74350";ctx.beginPath();ctx.moveTo(-2,-11);ctx.lineTo(-8,8);ctx.lineTo(-14,-9);ctx.fill();
    ctx.strokeStyle="#fff4e0";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-2,-11);ctx.lineTo(-8,8);ctx.stroke();dot(-13,-9,3,"#fff4e0");ctx.restore();
  }
  function placeFood() {
    const occupied = new Set(body.map(([x,y])=>y*size+x));
    const free = [];
    for(let i=0;i<size*size;i++) if(!occupied.has(i))free.push(i);
    if(!free.length)return null;
    const i=free[Math.floor(Math.random()*free.length)];
    return [i%size,Math.floor(i/size)];
  }
  function finish(message) {
    phase="over";turns=[];toggle.textContent="Zagraj ponownie";
    status.textContent=message+" Zebrane bombki: "+points+".";
  }
  function animate(now) {
    elapsed += Math.min(Math.max(0,now-lastTime),64);
    lastTime=now;
    const duration=interval();
    if(elapsed>=duration){
      elapsed-=duration;
      step();
    }
    if(phase!=="playing"){draw();return;}
    draw(Math.min(1,elapsed/interval()));
    frame=requestAnimationFrame(animate);
  }
  function step() {
    if(phase!=="playing")return;
    dir=turns.shift() || dir;
    const [dx,dy]=vectors[dir], x=body[0][0]+dx, y=body[0][1]+dy;
    const eating=x===food[0] && y===food[1];
    if(x<0 || y<0 || x>=size || y>=size || body.some(([a,b],i)=>a===x && b===y && (eating || i<body.length-1))){
      finish("Koniec ślizgu!");return;
    }
    previous=body.slice();
    body.unshift([x,y]);
    if(eating){score.textContent=String(++points);food=placeFood();}
    else body.pop();
    if(!food)finish("Całe lodowisko jest Twoje!");
  }
  function pause() {
    if(phase!=="playing")return;
    cancelAnimationFrame(frame);phase="paused";turns=[];toggle.textContent="Wznów";status.textContent="Pauza.";
  }
  toggle.onclick=()=>{
    if(phase==="playing"){pause();return;}
    if(phase==="over")reset();
    phase="playing";toggle.textContent="Pauza";status.textContent="Zbieraj złote bombki!";board.focus({preventScroll:true});lastTime=performance.now();frame=requestAnimationFrame(animate);
  };
  function steer(next) {
    if(phase!=="playing" || turns.length>=2)return;
    const [dx,dy]=vectors[turns.at(-1) || dir], [nx,ny]=vectors[next];
    if(dx*nx+dy*ny===0)turns.push(next);
  }
  game.onkeydown=e=>{
    const next=keys[e.key];
    if(next){e.preventDefault();steer(next);}
    if(e.code==="Space" && e.target===board){e.preventDefault();if(!e.repeat)toggle.click();}
  };
  const pad=game.querySelector(".snake-pad");
  pad.onpointerdown=e=>{
    const button=e.target.closest("[data-dir]");
    if(button && e.button===0){e.preventDefault();steer(button.dataset.dir);}
  };
  pad.onclick=e=>{
    if(e.detail===0 && e.target.dataset.dir)steer(e.target.dataset.dir);
  };
  board.onpointerdown=e=>{if(!e.isPrimary)return;touch=[e.clientX,e.clientY];board.setPointerCapture(e.pointerId);};
  board.onpointermove=e=>{
    if(!touch || !e.isPrimary)return;
    const x=e.clientX-touch[0], y=e.clientY-touch[1];
    if(Math.max(Math.abs(x),Math.abs(y))<14)return;
    steer(Math.abs(x)>Math.abs(y)?(x>0?"right":"left"):(y>0?"down":"up"));
    touch=[e.clientX,e.clientY];
  };
  board.onpointerup=board.onpointercancel=()=>{touch=null;};
  host.querySelector(".snake-enter").onclick=()=>{
    host.querySelector("article").hidden=true;game.hidden=false;phase="ready";reset();toggle.focus();
  };
  const visibility=()=>{if(document.hidden)pause();};
  document.addEventListener("visibilitychange",visibility);
  return ()=>{cancelAnimationFrame(frame);document.removeEventListener("visibilitychange",visibility);host.replaceChildren();};
}
