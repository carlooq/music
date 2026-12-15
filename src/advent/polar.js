import { currentPlayer, savePolar, watchPolar } from "./scores.js";

const santa=[
"....rrrrr.....","...rrrrrrr....","..rrRRRRrrr...","..w.wwwwwww...","....psspsk....","....pssssss...","...wwwwrrww...","..rwwwwwww....",".rrrwwwwrrr...",".wrRrwwrRrw...",".kkrrrrrrkk...","..kkkyykkk....","..rrrrrrrr....","..wwwwwwww...."
];
const imp=["..b......b..","...b....b...","..cccccccc..",".cwwccccwwc.","ccwkccccwkc.","cccccccccccc",".bbccccccbb.","..bbwwwwbb.."];
const inks={r:"#ff3849",R:"#b41349",w:"#fff8eb",s:"#ffbf83",p:"#e58464",k:"#201631",y:"#ffce55",c:"#53edee",b:"#177db1"};
const floorY=200, goal=2930;
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
const overlap=(a,b)=>a.x<b.x+b.w && a.x+a.w>b.x && a.y<b.y+b.h && a.y+a.h>b.y;

function village(){
  const blocks=[],coins=[],foes=[];
  const block=(x,y,w,h,kind)=>blocks.push({x,y,w,h,kind});
  for(const [x,end] of [[0,530],[578,925],[989,1370],[1428,1790],[1848,2150],[2204,2420],[2480,3080]])
    block(x,floorY,end-x,60,"snow");
  for(const [x,y,w] of [[320,157,86],[636,153,95],[745,111,85],[1110,166,90],[1200,137,68],[1480,152,95],[1630,126,70],[1915,156,62],[2025,118,84],[2270,155,70],[2540,165,95],[2660,132,88]])
    block(x,y,w,12,"ledge");
  for(const [x,y] of [[174,142],[365,99],[1050,143],[1510,96],[2000,144],[2590,106]])block(x,y,20,20,"gift");
  for(const [x,y,n] of [[95,175,3],[331,132,2],[451,174,3],[650,128,3],[760,85,3],[1120,141,3],[1210,112,2],[1490,128,3],[1638,101,3],[1922,130,2],[2040,92,3],[2275,129,3],[2550,138,3],[2670,106,3],[2790,174,4]])
    for(let i=0;i<n;i++)coins.push({x:x+i*22,y,w:10,h:13});
  for(const x of [530,925,1370,1790,2150,2420]){
    for(let i=0;i<3;i++)coins.push({x:x-10+i*27,y:i===1?116:132,w:10,h:13});
  }
  for(const [left,right,speed] of [[253,408,28],[670,855,39],[1055,1250,45],[1540,1700,48],[1890,2070,52],[2245,2375,43],[2540,2640,54],[2675,2825,55]])
    foes.push({x:right,y:180,w:22,h:20,left,right,v:-speed});
  return {blocks,coins,foes};
}

export function mountPolar(host,test){
  host.innerHTML=`<section class="polar">
    <canvas width="480" height="240" aria-label="Sanie o północy"></canvas>
    <div class="pl-pad"><button data-key="left" aria-label="Lewo">◀</button><button data-key="right" aria-label="Prawo">▶</button></div>
    <div class="pl-pad pl-actions"><button data-key="throw" aria-label="Rzuć śnieżkę">❄</button><button data-key="jump" aria-label="Skocz">↑</button></div>
    <div class="pl-overlay"><small>1-1 · Dolina dzwonków</small><h3>SANIE O PÓŁNOCY</h3>
      <p>Dotrzyj do sań za wioską! Skacz po lodowych chochlikach i uderzaj w prezenty od dołu, żeby zdobyć śnieżki.</p>
      <p class="pl-help">Przytrzymaj ↑, by skoczyć wyżej. Najlepiej grać w poziomie.</p>
      <div class="pl-status" role="status"></div>
      <ol hidden></ol>
      <div><button class="pl-go">Graj</button> <button class="pl-top">🏆 Ranking</button> <button class="pl-retry" hidden>Ponów zapis</button></div>
    </div>
    <div class="pl-bar"><button class="pl-audio" aria-label="Dźwięk" aria-pressed="true">♫</button><button class="pl-pause" hidden>Pauza</button></div>
  </section>`;
  const get=s=>host.querySelector(s),ctx=get("canvas").getContext("2d");
  const overlay=get(".pl-overlay"),go=get(".pl-go"),pause=get(".pl-pause"),top=get(".pl-top");
  const help=get(".pl-help"),status=get(".pl-status"),retry=get(".pl-retry"),list=get("ol");
  if(matchMedia("(pointer:fine)").matches)help.textContent="← → Bieg · Spacja Skok · X Śnieżka · P Pauza";
  const controlsHint=help.textContent;
  const rect=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(Math.round(x),Math.round(y),w,h);};
  function label(msg,x,y,color="#fff",font=9){
    ctx.font="bold "+font+"px monospace";ctx.fillStyle="#101435";ctx.fillText(msg,x,y+1);
    ctx.fillStyle=color;ctx.fillText(msg,x,y);
  }
  function sprite(lines,x,y){
    lines.forEach((line,j)=>[...line].forEach((ch,i)=>{if(inks[ch])rect(x+i*2,y+j*2,2,2,inks[ch]);}));
  }
  const sky=ctx.createLinearGradient(0,0,0,216);
  ["#121746","#21407b","#4667a3","#f0959d"].forEach((c,i)=>sky.addColorStop(i/3,c));
  function pine(x,y,h){
    rect(x-2,y-h,5,h,"#412945");
    for(let i=0;i<3;i++){
      const width=8+i*4;
      for(let j=0;j<width;j+=2){
        rect(x-j,y-h+i*12+j*2,j*2+2,5,j<width*.55?"#aef2ff":"#105978");
        rect(x-j,y-h+i*12+j*2+4,3,2,"#39b7ac");
      }
    }
  }
  function scenery(){
    rect(0,0,480,240,sky);
    for(let i=0;i<480;i+=4){
      const py=32+Math.sin((i+cam*.11)/46)*15+Math.sin(i/24)*6;
      rect(i,py,4,22,"#3df7d526");rect(i,py+18,4,9,"#57ffc430");
    }
    for(let i=0;i<65;i++)rect(i*127%480,i*i*11%104,1,1,"#fff4d9");
    for(let j=-20;j<=20;j+=2){
      const w=Math.round(Math.sqrt(400-j*j));rect(365-w,57+j,w*2,2,"#ffedb4");
    }
    for(let i=0;i<10;i++){
      const x=i*72-(cam*.16%72)-55,py=75+i%3*13;
      for(let j=0;j<112;j+=3){
        rect(x-j,py+j,2*j,4,j<24?"#c5dcf4":"#3f5b98");
        rect(x,py+j,j,4,j<24?"#879bd3":"#33457b");
      }
    }
    for(let i=0;i<7;i++){
      const x=i*104-(cam*.41%104)-26,y=147+(i%3)*8;
      rect(x,y,55,64,"#582e54");rect(x+4,y-22,7,23,"#763e52");
      for(let j=0;j<32;j+=2){
        rect(x+26-j,y-32+j,j*2+3,4,"#992f52");
        rect(x+26-j,y-32+j,6,4,"#fff5eb");rect(x+22+j,y-32+j,6,4,"#d4ebff");
      }
      rect(x-5,y,65,4,"#e4faff");
      for(let j=0;j<3;j++){
        rect(x+5+j*17,y+10,11,15,"#ff994a");rect(x+6+j*17,y+11,8,11,"#ffe37d");
        rect(x+9+j*17,y+10,2,15,"#7f3943");
      }
      pine(x+72,207,75);
    }
    rect(0,204,480,36,"#142654");
    for(let i=0;i<72;i++)rect((i*97+time*8)%480,(i*47+time*(10+i%6))%240,1+i%2,1+i%2,"#fff9");
  }
  let phase="intro",world,p,cam,time,lives,points,ammo,checkpoint,shield,buffer,grace,shots,secret;
  let raf,last,lag,uid,turn=0,stop,sound=true,audio,melody=0,toast,toastTime;
  const keys=new Set(),pointers=new Map();
  function tone(hz,duration=.08,volume=.04){
    if(!sound||!audio||audio.state!=="running")return;
    const osc=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime;
    osc.type="square";osc.frequency.value=hz;gain.gain.setValueAtTime(volume,t);
    gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
    osc.connect(gain).connect(audio.destination);osc.start();osc.stop(t+duration);
  }
  function enable(){
    try{audio??=new (window.AudioContext||window.webkitAudioContext)();audio.resume().catch(()=>{});}catch{}
  }
  function notice(msg){toast=msg;toastTime=1.5;}
  function respawn(){
    p={x:checkpoint?1440:55,y:172,vx:0,vy:0,w:18,h:28,face:1};
    cam=Math.max(0,p.x-132);grace=.1;buffer=0;shots=[];shield=1.55;
  }
  function reset(){
    world=village();lives=3;points=ammo=time=melody=toastTime=0;
    checkpoint=secret=false;respawn();shield=0;
  }
  function hit(fall){
    if(!fall&&shield>0)return;
    tone(115,.28);lives--;
    if(!lives){finish(false);return;}
    respawn();notice("Jeszcze raz!");
  }
  function down(key){
    if(phase!=="play"||keys.has(key))return;
    keys.add(key);
    if(key==="jump")buffer=.13;
    if(key==="throw"){
      if(ammo){ammo--;shots.push({x:p.x+7,y:p.y+12,w:7,h:7,v:p.face*296});tone(445);}
      else notice("Uderz w prezent od dołu!");
    }
  }
  function step(dt){
    time+=dt;shield-=dt;toastTime-=dt;grace-=dt;buffer-=dt;
    if(time>=melody){
      const riff=[392,0,494,587,659,587,494,0,440,523,659,0,587,494,440,0,392,494,587,784,740,587,494,0,523,440,392,330,392,0,0,0];
      const hz=riff[Math.floor(melody*4)%riff.length];if(hz)tone(hz,.2,.012);melody+=.25;
    }
    const dir=Number(keys.has("right"))-Number(keys.has("left"));
    if(dir)p.face=dir;
    const speed=dir*155,acc=(dir?680:920)*dt;
    p.vx+=clamp(speed-p.vx,-acc,acc);
    if(buffer>0&&grace>0){p.vy=-346;buffer=grace=0;tone(636,.13);}
    p.vy=Math.min(445,p.vy+dt*(p.vy<0&&!keys.has("jump")?1720:800));
    p.x=clamp(p.x+p.vx*dt,0,goal+10);
    for(const b of world.blocks){
      if(b.kind==="gift"&&overlap(p,b)){p.x=p.vx>0?b.x-p.w:b.x+b.w;p.vx=0;}
    }
    const prev=p.y;
    p.y+=p.vy*dt;
    for(const b of world.blocks){
      if(!overlap(p,b))continue;
      if(p.vy>=0&&prev+p.h<=b.y+.01){p.y=b.y-p.h;p.vy=0;grace=.1;}
      else if(b.kind==="gift"&&p.vy<0&&prev>=b.y+b.h-.01){
        p.y=b.y+b.h;p.vy=0;
        if(!b.open){b.open=true;ammo+=4;points+=50;tone(970);notice("+4 śnieżki");}
      }
    }
    if(p.y>244){hit(true);return;}
    if(!checkpoint&&p.x>=1440&&p.y<=172){checkpoint=true;notice("Latarnia · zapis trasy");tone(1100);}
    if(!secret&&p.x>761&&p.x<815&&Math.abs(p.y-83)<1){
      secret=true;points+=500;notice("Tajna trasa +500");
      world.blocks.push({x:847,y:95,w:175,h:12,kind:"magic"});
      for(let i=0;i<7;i++)world.coins.push({x:863+i*22,y:72,w:10,h:13});
      tone(1280,.25);
    }
    for(const c of world.coins)if(!c.taken&&overlap(p,c)){c.taken=true;points+=25;tone(1046);}
    for(const s of shots)s.x+=s.v*dt;
    shots=shots.filter(s=>Math.abs(p.x-s.x)<450&&!world.blocks.some(b=>b.kind==="gift"&&overlap(s,b)));
    for(const e of world.foes){
      if(e.dead)continue;
      e.x+=e.v*dt;
      if(e.x<=e.left||e.x>=e.right){e.x=clamp(e.x,e.left,e.right);e.v*=-1;}
      const shot=shots.find(s=>!s.used&&overlap(e,s));
      if(shot){shot.used=e.dead=true;points+=100;tone(288);continue;}
      if(overlap(p,e)){
        if(p.vy>0&&prev+p.h<=e.y+5){e.dead=true;p.vy=-248;points+=150;grace=0;tone(755);}
        else if(shield<=0){hit(false);return;}
      }
    }
    shots=shots.filter(s=>!s.used);
    cam=clamp(p.x-147,0,2600);
    if(p.x>=goal)finish(true);
  }
  function paint(){
    scenery();ctx.save();ctx.translate(-Math.round(cam),0);
    for(const b of world.blocks){
      if(b.x+b.w<cam||b.x>cam+480)continue;
      const {x,y,w,kind}=b;
      if(kind==="gift"){
        rect(x,y,20,20,"#512044");rect(x+1,y+1,18,17,b.open?"#805274":"#f33149");
        if(!b.open){
          rect(x+8,y,4,19,"#ffd455");rect(x,y+5,20,3,"#ffe191");
          rect(x+4,y-4,5,4,"#ffe191");rect(x+11,y-4,5,4,"#ffe191");
        }
      }else{
        const snow=kind==="snow";
        rect(x,y,w,b.h,snow?"#263465":kind==="magic"?"#17abbc":"#742945");
        for(let i=0;i<w-9;i+=12){
          if(snow){
            rect(x+i,y+9,10,9,"#38508a");rect(x+i+3,y+21,8,7,"#333e78");
            rect(x+i,y+5,5,6+i%7,"#75c6ed");
          }else rect(x+i,y+5,5,6,"#ffb97a");
        }
        rect(x,y,w,6,"#95e3ff");rect(x,y,w,4,"#fffaf5");
      }
    }
    for(const c of world.coins)if(!c.taken&&c.x>=cam-12&&c.x<cam+480){
      const y=c.y+Math.sin(time*5+c.x)*2;
      rect(c.x,y+2,10,9,"#ac4e18");rect(c.x+1,y,8,12,"#ffc02d");
      rect(c.x+3,y+1,3,9,"#fff6ac");rect(c.x+6,y+3,2,6,"#df7414");
    }
    rect(1444,134,4,66,"#3d2648");rect(1438,124,16,19,"#51254b");
    rect(1440,126,12,14,checkpoint?"#aaffca":"#ffbd55");rect(1436,121,20,4,"#fff");
    rect(2910,164,58,27,"#bc1740");rect(2905,153,9,38,"#ed3344");rect(2965,158,8,33,"#fd514f");
    rect(2900,193,78,4,"#ffd665");rect(2976,187,4,8,"#ffd665");
    rect(2916,144,31,20,"#0aaf81");rect(2928,144,5,20,"#fff179");
    label("META",2923,131,"#fff1aa",12);
    for(const e of world.foes)if(!e.dead&&e.x>cam-25&&e.x<cam+480){
      sprite(imp,e.x,e.y);rect(e.x+2+Math.floor(time*7)%2*6,196,12,4,"#1a275e");
    }
    for(const s of shots)rect(s.x,s.y,7,7,"white");
    if(shield<=0||Math.floor(time*12)%2){
      ctx.save();ctx.translate(Math.round(p.x+9),Math.round(p.y));ctx.scale(p.face,1);
      const gait=p.vy?4:Math.abs(p.vx)>8?Math.round(Math.sin(time*23)*4):0;
      rect(-13,10,10,14,"#7d293b");sprite(santa,-13,-4);
      rect(-6-gait,24,7,4,"#241635");rect(2+gait,24,7,4,"#241635");
      ctx.restore();
    }
    ctx.restore();
    rect(126,4,228,20,"#081435cf");
    label("1-1",132,17,"#9dfff4");label("♥ "+lives,163,17,"#ff8897");
    label("❄ "+ammo,194,17,"#abedff");label(points+" PKT",232,17,"#ffdf67");
    label(Math.floor(time)+" s",312,17);rect(126,23,Math.floor(p.x/goal*228),2,"#f8d075");
    if(toastTime>0){rect(156,35,168,17,"#0c1745e0");label(toast,164,47,"#fff3af");}
  }
  function tick(now){
    lag+=Math.min(.1,(now-last)/1000);last=now;
    while(lag>=1/120&&phase==="play"){step(1/120);lag-=1/120;}
    paint();
    if(phase==="play")raf=requestAnimationFrame(tick);
  }
  function clear(){
    keys.clear();pointers.clear();buffer=0;
    host.querySelectorAll(".on").forEach(b=>b.classList.remove("on"));
  }
  function show(heading,message,button){
    help.textContent=controlsHint;
    clear();cancelAnimationFrame(raf);
    get("h3").textContent=heading;get("p").textContent=message;
    go.textContent=button;overlay.hidden=false;pause.hidden=true;
  }
  function suspend(){
    if(phase!=="play")return;
    phase="pause";show("PAUZA",points+" pkt · "+lives+" ♥","Wznów");
  }
  async function submit(){
    const token=turn;
    retry.hidden=true;
    if(!uid){status.textContent="Zaloguj się, by zapisać wynik.";return;}
    status.textContent="Zapisuję…";
    try{
      const best=await savePolar(uid,points,test);
      if(turn===token)status.textContent="Rekord: "+best+" pkt";
    }catch{
      if(turn!==token)return;
      status.textContent="Błąd zapisu";retry.hidden=false;
    }
  }
  function finish(win){
    phase="over";
    if(win)points+=500*lives+Math.max(0,90-Math.floor(time))*10;
    show(win?"SANIE GOTOWE!":"KONIEC GRY",points+" pkt · "+Math.floor(time)+" s"+(secret?" · Sekret znaleziony!":""),"Jeszcze raz");
    help.textContent=win?"Bonus za czas i pozostałe życia wliczony.":"Przytrzymaj skok, żeby dolecieć dalej.";
    if(points)submit();
  }
  go.onclick=()=>{
    if(phase!=="pause"){
      turn++;uid=currentPlayer();reset();retry.hidden=true;status.textContent="";
    }
    if(sound)enable();
    overlay.hidden=true;pause.hidden=false;phase="play";last=performance.now();lag=0;
    raf=requestAnimationFrame(tick);
  };
  pause.onclick=suspend;retry.onclick=submit;
  top.onclick=()=>{
    list.hidden=!list.hidden;
    for(const node of host.querySelectorAll(".pl-overlay p,.pl-go,.pl-status"))node.hidden=!list.hidden;
    if(list.hidden){stop?.();stop=null;top.textContent="🏆 Ranking";return;}
    top.textContent="Wróć";list.textContent="Ładowanie…";
    stop=watchPolar(test,rows=>{
      list.replaceChildren();let place=0;
      rows.forEach((row,i)=>{
        if(!i||row.score!==rows[i-1].score)place=i+1;
        const li=document.createElement("li");li.value=place;
        li.textContent=row.name+" · "+row.score+" pkt";list.append(li);
      });
      if(!rows.length)list.textContent="Pierwszy wynik czeka na Ciebie!";
    },()=>{list.textContent="Nie udało się pobrać rankingu.";});
  };
  const toggle=get(".pl-audio");
  toggle.onclick=()=>{
    sound=!sound;toggle.textContent=sound?"♫":"× ♫";toggle.setAttribute("aria-pressed",String(sound));
    if(sound)enable();
  };
  for(const button of host.querySelectorAll("[data-key]")){
    const key=button.dataset.key;
    button.onpointerdown=e=>{
      if(phase!=="play")return;
      e.preventDefault();button.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId,key);button.classList.add("on");down(key);
    };
    button.onlostpointercapture=button.onpointerup=button.onpointercancel=e=>{
      pointers.delete(e.pointerId);
      if(![...pointers.values()].includes(key)){button.classList.remove("on");keys.delete(key);}
    };
  }
  function keyboard(e){
    if(phase!=="play"||e.ctrlKey||e.altKey||e.metaKey)return;
    const key={ArrowLeft:"left",ArrowRight:"right",ArrowUp:"jump",Space:"jump",KeyX:"throw",KeyP:"pause"}[e.code];
    if(!key)return;
    e.preventDefault();
    if(e.type==="keyup")keys.delete(key);
    else if(!e.repeat){if(key==="pause")suspend();else down(key);}
  }
  function visibility(){if(document.hidden)suspend();}
  document.addEventListener("keydown",keyboard);document.addEventListener("keyup",keyboard);
  document.addEventListener("visibilitychange",visibility);window.addEventListener("blur",suspend);
  reset();paint();
  return ()=>{
    turn++;phase="closed";stop?.();cancelAnimationFrame(raf);audio?.close();
    document.removeEventListener("keydown",keyboard);document.removeEventListener("keyup",keyboard);
    document.removeEventListener("visibilitychange",visibility);window.removeEventListener("blur",suspend);
    host.replaceChildren();
  };
}
