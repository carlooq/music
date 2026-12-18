import { currentPlayer, saveIce, watchIce } from "./scores.js";

// Each row is centered. O is an explosive ornament, I is double ice, K is the crown.
const stages=[
  ["Pierwsza gwiazdka",["Y","GGG","GOGGG","GGG","GYGGG","GGGGGOG","GGGGG","GOGGYGG","GGGGOGGGG","YY","YY"]],
  ["Paczka od elfów",["RR...RR","R.R.R.R",".RRORR.","YYYYYYYYY","RORRYRROR","RRRRYRRRR","YYYYOYYYY","RRRRYRRRR","RRRRYRRRR"]],
  ["Dzwonki sań",["YY...YY","IYY...YYI","YYYY.YYYY","YOYY.YYOY","YYYY.YYYY","IOII.IIOI","YY...YY","", "RGRGRGRGR","G.R.O.R.G"]],
  ["Lodowa gwiazda",["C...I...C",".I..C..I.",".CCCICCC.","..ICOCI..","CCCOIOCCC","..ICOCI..",".CCCICCC.",".I..C..I.","C...I...C"]],
  ["Cukrowe laski",["RRR...III","IRRI.IRRI","I..R.R..R","R..I.I..I","...R.R...","...IOI...","...R.R...","...I.I...","...R.R...","GGGOYOGGG","Y..G.G..Y"]],
  ["Wieniec zorzy",["IGGGI","GOGGGOG","IGGCCCGGI","GGI...IGG","OG.....GO","GGI...IGG","IGGCCCGGI","GOGGGOG","IRRRI","RRI.IRR","IR...RI"]],
  ["Forteca śniegu",["I.I.I.I.I","CCCOCOCCC","ICIIYIICI","ICCCYCCCI","OOI...IOO","III...III","CGG...GGC","IOII.IIOI","RRRORORRR","ICICICICI"]],
  ["Król Mrozu",["K","","Y...Y...Y","YY.YYY.YY","YYYYYYYYY","IIIOIOIII","CCIIYIICC","CRI...IRC","CCI...ICC","IOCCCCCOI","IICRRRCII",".IIICIII.","..IIOII..","...III..."]]
];
const palette={Y:"#ffbe38",G:"#09ce9a",R:"#ff4165",C:"#18baff",I:"#99eaff",O:"#ff59d2",K:"#aa6dff"};
const gifts=[
  ["×3","Trzy śnieżki","#54f6ed"],["↔","Szersza paletka","#55efa3"],["⚡","Laser","#ff6087"],
  ["✦","Ognista kula","#ffb441"],["◆","Tarcza","#85bcff"],["♥","Dodatkowe życie","#ff79c5"]
];
// One drop sequence per board. Only stages 3 and 6 offer a spare life.
const difficulty=[
  {width:80, start:262, cap:325, loot:[1,0,2,4]},
  {width:76, start:282, cap:351, loot:[0,2,3,1,0]},
  {width:72, start:305, cap:376, loot:[0,2,5,1,3]},
  {width:68, start:326, cap:397, loot:[4,0,3,1]},
  {width:65, start:345, cap:420, loot:[1,3,2,0]},
  {width:62, start:360, cap:438, loot:[0,4,5,2,1,3]},
  {width:61, start:372, cap:445, loot:[1,0,3,2,4,0,2]},
  {width:59, start:384, cap:458, loot:[4,2,1,0,3,2]}
];
const W=360,H=540,padY=469,radius=5;
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));

function makeBricks(stage){
  return stages[stage][1].flatMap((row,j)=>[...row].flatMap((type,i)=>{
    if(type===".")return [];
    if(type==="K")return [{x:148,y:37,w:64,h:26,type,hp:6}];
    const hp=type==="I"?2:1;
    return [{x:(W-38*row.length)/2+i*38+1,y:39+j*19,w:36,h:17,type,hp}];
  }));
}

export function mountRicochet(host,test){
  host.innerHTML = `<article class="santa-letter">
    <small>Biegun Północny, 19 grudnia 2026 r.</small>
    <h3>Ho, ho, ho! Kochani!</h3>
    <p>Wczoraj tak pięknie poukładaliście paczki, że po raz pierwszy od listopada zobaczyłem podłogę w pakowni. Jeden z elfów też ją zauważył i uznał, że wreszcie mamy miejsce na bitwę na śnieżki.</p>
    <p>Zdążyłem tylko powiedzieć „Chyba sobie żartu…”, kiedy pierwsza śnieżka odbiła się od mojego kubka, zadzwoniła na dzwoneczkach przy saniach i strąciła mi czapkę. A potem zawróciła. ❄️</p>
    <p>Po trzecim okrążeniu znalazłem w czapce karteczkę. „Założę się, że nie odbijesz jej osiem razy. Król Mrozu”.</p>
    <p>Osiem razy?! Kochani, pokażemy mu, że damy radę przejść <b>osiem całych plansz!</b> Łapcie paletkę i rozbijajcie lodowe klocki. Tylko uważajcie na sople. Król Mrozu bardzo nie lubi przegrywać…</p>
    <p class="santa-sign">Trzymam za Was kciuki!<br><b>Wasz Mikołaj 🎅</b></p>
    <p>PS Gdybyście gdzieś po drodze zobaczyli moją czapkę, złapcie ją, proszę. Znowu poleciała. 😂</p>
  </article><button type="button" class="back">❄️ Podejmuję wyzwanie!</button>`;
  let closeGame;
  host.querySelector("button").onclick = () => {
    closeGame = startRicochet(host,test);
    host.closest(".detail")?.scrollTo(0,0);
    host.querySelector(".ice-go").focus({preventScroll:true});
  };
  return () => {
    if (closeGame) closeGame();
    else host.replaceChildren();
  };
}

function startRicochet(host,test){
  host.innerHTML=`<section class="ice">
    <header><span>PUNKTY<b>0</b></span><span>ETAP<b>1 / 8</b></span><span>ŻYCIA<b>♥ 3</b></span>
      <button class="ice-sound" aria-label="Dźwięki" aria-pressed="true">♫</button>
      <button class="ice-pause" aria-label="Pauza" disabled>Ⅱ</button>
    </header>
    <div class="ice-board">
      <canvas width="720" height="1080" aria-label="Plansza ze śnieżkami i paletką"></canvas>
      <div class="ice-cover">
        <div class="ice-menu">
          <small>✦ SANTAZIA · 19 XII ✦</small>
          <h3>Śnieżny<br>rykoszet</h3>
          <p>Rozbij 8 zimowych plansz i pokonaj Króla Mrozu!</p>
          <span role="status"></span>
          <button class="ice-go">Zagraj</button>
          <button class="ice-retry" hidden>Ponów zapis</button>
          <div><button class="ice-guide">Jak grać?</button><button class="ice-top">🏆 Top 20</button></div>
        </div>
        <div class="ice-more" hidden><strong></strong><div></div><button>Wróć</button></div>
      </div>
    </div>
  </section>`;
  const get=s=>host.querySelector(s),cv=get("canvas"),c=cv.getContext("2d");
  c.scale(2,2);
  const [points,stageLabel,hearts]=host.querySelectorAll("header b");
  const cover=get(".ice-cover"),menu=get(".ice-menu"),more=get(".ice-more");
  const go=get(".ice-go"),pause=get(".ice-pause"),sound=get(".ice-sound");
  const status=get('[role="status"]'),retry=get(".ice-retry");
  const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
  let mode="intro",beforePause,stage,score,lives,combo,record,bricks,balls,drops,shots,sparks;
  let wide,fire,laser,shield,clock,gun,broken,sinceHit,pad,aim,speed,notice,noticeEnd;
  let iceRain,freeze,attack,dropAt;
  let frame,last,lag,uid,turn=0,stop,muted=false,audio,drag,held=new Set();
  const width=()=> (difficulty[stage].width+(wide>clock?20:0))*(freeze>clock ? .72:1);
  const move=x=>{pad=clamp(x,width()/2,W-width()/2);};
  function enable(){
    if(muted)return;
    try{audio??=new (window.AudioContext||window.webkitAudioContext)();audio.resume().catch(()=>{});}catch{}
  }
  function tone(hz,len=.09){
    if(muted||audio?.state!=="running")return;
    const t=audio.currentTime,o=audio.createOscillator(),g=audio.createGain();
    o.type="sine";o.frequency.value=hz;
    g.gain.setValueAtTime(.085,t);g.gain.exponentialRampToValueAtTime(.0001,t+len);
    o.connect(g).connect(audio.destination);o.start();o.stop(t+len);
  }
  function hud(){
    points.textContent=score.toLocaleString("pl-PL");
    stageLabel.textContent=(stage+1)+" / "+stages.length;
    hearts.textContent="♥ "+lives;
  }
  function say(text){notice=text;noticeEnd=clock+1.55;}
  function ball(x,y,angle){return {x,y,vx:Math.sin(angle),vy:-Math.cos(angle),trail:[]};}
  function serve(){
    mode="serve";pad=180;aim=stage%2?-.32:.32;combo=0;balls=[];shots=[];drops=[];
    iceRain=[];freeze=0;attack=clock+4;
    wide=laser=fire=gun=sinceHit=noticeEnd=0;shield=false;held.clear();drag=null;
    hud();
  }
  function launch(){
    if(mode!=="serve")return;
    enable();mode="play";balls=[ball(pad,padY-radius-1,aim)];tone(494);
  }
  function level(){
    bricks=makeBricks(stage);
    const {start,loot}=difficulty[stage];
    dropAt=new Map(loot.map((type,i)=>[Math.round(bricks.length*(i+.55)/(loot.length+.5)),type]));
    speed=start;clock=broken=0;sparks=[];serve();
  }
  function burst(x,y,color){
    if(reduced)return;
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      sparks.push({x,y,vx:Math.sin(a)*66,vy:Math.cos(a)*62-30,color,life:.36});
    }
  }
  function damage(b,power=1){
    if(b.hp<=0)return;
    sinceHit=0;b.hp-=power;
    if(b.hp>0){score+=10;tone(360);hud();return;}
    broken++;combo++;record=Math.max(record,combo);
    score+=(b.type==="K"?500:50)+Math.min(combo-1,10)*10;
    speed=Math.min(difficulty[stage].cap,speed+1.6);
    burst(b.x+18,b.y+8,palette[b.type]);
    tone(523*2**([0,2,4,7,9,12][(combo-1)%6]/12));
    if(dropAt.has(broken)){
      const reward=dropAt.get(broken);
      drops.push({x:b.x+18,y:b.y+8,type:reward===5&&lives>=4?4:reward});
    }
    if(b.type==="I" && stage>=4 && stage<7 && clock>=attack){
      iceRain.push({x:b.x+18,y:b.y+17});
      attack=clock+5;
    }
    if(b.type==="K"){iceRain=[];freeze=0;say("Król pokonany!");}
    if(b.type==="O"){
      for(const other of bricks){
        if(other.hp>0&&Math.abs(other.x-b.x)<=39&&Math.abs(other.y-b.y)<=20)damage(other);
      }
    }
    hud();
  }
  function collect(type){
    say(gifts[type][1]);tone(1320,.23);
    if(type===0){
      const src=balls[0];
      if(src)for(const angle of [-.61,.61])if(balls.length<3)balls.push(ball(src.x,src.y,angle));
    }
    if(type===1)wide=clock+9;
    if(type===2)laser=clock+5.5;
    if(type===3)fire=clock+5;
    if(type===4)shield=true;
    if(type===5){lives++;hud();}
  }
  function collide(a,b){
    const dx=a.x-clamp(a.x,b.x,b.x+b.w),dy=a.y-clamp(a.y,b.y,b.y+b.h);
    const d2=dx*dx+dy*dy;
    if(d2>=radius*radius)return false;
    const d=Math.sqrt(d2);
    const nx=d?dx/d:0,ny=d?dy/d:-Math.sign(a.vy);
    const dot=a.vx*nx+a.vy*ny;
    if(dot>=0)return false;
    const piercing=fire>clock && b.type!=="K" && b.type!=="I";
    damage(b,piercing?2:1);
    if(!piercing){
      a.x+=nx*(radius-d+.01);a.y+=ny*(radius-d+.01);
      a.vx-=2*dot*nx;a.vy-=2*dot*ny;
      // Preserve speed while avoiding nearly horizontal or vertical loops.
      const angle=Math.asin(clamp(Math.abs(a.vx),.12,.94));
      a.vx=(a.vx<0?-1:1)*Math.sin(angle);
      a.vy=(a.vy<0?-1:1)*Math.cos(angle);
    }
    return true;
  }
  function step(dt){
    const dir=Number(held.has("ArrowRight"))-Number(held.has("ArrowLeft"));
    if(dir)move(pad+dir*dt*365);
    if(mode!=="play")return;
    clock+=dt;sinceHit+=dt;
    move(pad);
    if(stage>=4){
      const king=bricks.find(b=>b.type==="K");
      if(king){
        king.x=148+134*Math.sin(clock*1.38);
        if(clock>attack){
          attack=clock+(king.hp<=3?1.9:2.7);
          iceRain.push({x:king.x+32,y:king.y+27});
        }
      }
      for(const icicle of iceRain){
        icicle.y+=dt*190;
        if(Math.abs(icicle.y-padY)<8&&Math.abs(icicle.x-pad)<width()/2+3){
          freeze=clock+3;icicle.y=H;say("Mróz! Mniejsza paletka");tone(125,.25);
        }
      }
      iceRain=iceRain.filter(s=>s.y<padY+10);
    }
    if(laser>clock&&clock>=gun){
      gun=clock+.48;
      for(const sign of [-1,1])shots.push({x:pad+sign*(width()/2-6),y:padY});
    }
    for(const s of shots){
      s.y-=dt*570;
      const b=bricks.find(b=>b.hp>0&&s.x>=b.x&&s.x<=b.x+b.w&&s.y>=b.y&&s.y<=b.y+b.h);
      if(b){damage(b);s.y=-1;}
    }
    shots=shots.filter(s=>s.y>0);
    for(const a of balls){
      const y0=a.y;
      a.x+=speed*dt*a.vx;a.y+=speed*dt*a.vy;
      if(a.x<radius||a.x>W-radius){a.vx*=-1;a.x=clamp(a.x,radius,W-radius);}
      if(a.y<radius){a.y=radius;a.vy=Math.abs(a.vy);}
      if(a.vy>0&&y0<=padY-radius&&a.y>=padY-radius&&Math.abs(a.x-pad)<width()/2+radius){
        let angle=clamp((a.x-pad)/(width()/2),-1,1)*1.12;
        // A central return can line up the last isolated blocks.
        if(bricks.length<=3 && sinceHit>4 && Math.abs(angle)<.45){
          const target=bricks.reduce((near,b)=>Math.abs(b.x+b.w/2-a.x)<Math.abs(near.x+near.w/2-a.x)?b:near);
          angle=Math.atan2(target.x+target.w/2-a.x,padY-radius-target.y-target.h/2);
        }else if(Math.abs(angle)<.085)angle=a.vx<0?-.085:.085;
        speed=Math.min(difficulty[stage].cap,speed+2.5);
        a.y=padY-radius;a.vx=Math.sin(angle);a.vy=-Math.cos(angle);combo=0;tone(294);
      }
      if(shield&&a.y>padY+18&&a.vy>0){
        a.vy*=-1;shield=false;burst(a.x,a.y,"#94ecff");tone(233);
      }
      for(const b of bricks)if(b.hp>0&&collide(a,b))break;
    }
    bricks=bricks.filter(b=>b.hp>0);
    if(!bricks.length){
      score+=500+100*lives;hud();tone(1046,.38);
      if(stage===stages.length-1)finish(true);
      else show("clear","Etap "+(stage+1)+" ukończony!",stages[stage+1][0]+(stage===3||stage===6?" · Unikaj sopli, bo na chwilę skrócą paletkę!":""),"Dalej · "+(stage+2)+" / 8");
      return;
    }
    balls=balls.filter(a=>a.y<=padY+29);
    if(!balls.length){
      lives--;hud();tone(160,.35);
      if(!lives)finish(false);
      else {
        speed=Math.max(difficulty[stage].start,speed-32);
        serve();
      }
      return;
    }
    for(const d of drops){
      d.y+=dt*(148+stage*5);
      if(Math.abs(d.y-padY)<13&&Math.abs(d.x-pad)<width()/2+10){collect(d.type);d.y=H;}
    }
    drops=drops.filter(d=>d.y<padY+16);
    // Help with a stubborn last target only if the player catches the parcel.
    if(sinceHit>10 && bricks.length<=3 && !bricks.some(b=>b.type==="K")){
      drops.push({x:180,y:185,type:2});
      sinceHit=0;
    }
    for(const s of sparks){s.life-=dt;s.x+=s.vx*dt;s.y+=s.vy*dt;s.vy+=dt*250;}
    sparks=sparks.filter(s=>s.life>0);
  }
  function box(x,y,w,h,r,fill){
    c.fillStyle=fill;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
  }
  function dot(x,y,r,fill){
    c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
  }
  function text(str,x,y,size,color="#fff"){
    c.fillStyle=color;c.font="800 "+size+"px system-ui";c.textAlign="center";c.fillText(str,x,y);
  }
  // Cache the night scene and the beveled glass blocks for mobile GPUs.
  const background=document.createElement("canvas");
  background.width=720;background.height=1080;
  const g=background.getContext("2d");g.scale(2,2);
  const sky=g.createLinearGradient(0,0,0,H);
  sky.addColorStop(0,"#080e30");sky.addColorStop(.52,"#142654");sky.addColorStop(.78,"#485687");sky.addColorStop(1,"#071128");
  g.fillStyle=sky;g.fillRect(0,0,W,H);
  const halo=g.createRadialGradient(284,312,8,284,312,72);
  halo.addColorStop(0,"#ffe8b597");halo.addColorStop(1,"#e7ccee00");
  g.fillStyle=halo;g.fillRect(205,230,155,160);
  g.fillStyle="#fce4bf";g.beginPath();g.arc(284,312,19,0,7);g.fill();
  for(let i=0;i<100;i++){
    g.fillStyle=i%3?"#ffffff66":"#ffe6c1";g.fillRect(i*107%W,i*i*11%365,1,1);
  }
  for(let i=0;i<14;i++){
    const x=i*31-19,y=343+Math.sin(i*1.9)*36;
    g.fillStyle=i%2?"#334576":"#293a69";
    g.beginPath();g.moveTo(x-71,450);g.lineTo(x,y);g.lineTo(x+77,450);g.fill();
    g.fillStyle="#8892bb";g.beginPath();g.moveTo(x-13,y+(450-y)*.18);g.lineTo(x,y);
    g.lineTo(x+9,y+(450-y)*.12);g.lineTo(x+1,y+7);g.fill();
  }
  for(let i=0;i<22;i++){
    const x=i*18,y=364+Math.cos(i*13.4)*20;
    for(let n=0;n<6;n++){
      const w=5+n*3;
      g.fillStyle=i%2?"#10274b":"#10203e";
      g.beginPath();g.moveTo(x,y+n*10);g.lineTo(x-w,y+24+n*10);g.lineTo(x+w,y+24+n*10);g.fill();
      g.fillStyle=n%2?"#ffa871":"#8edcdf";g.fillRect(x+Math.sin(n+i)*w*.6,y+20+n*10,2,2);
    }
  }
  const shade=g.createLinearGradient(0,385,0,475);
  shade.addColorStop(0,"#06133100");shade.addColorStop(1,"#060e25");
  g.fillStyle=shade;g.fillRect(0,385,W,170);
  const tiles={};
  for(const [type,color] of Object.entries(palette)){
    const tile=document.createElement("canvas");tile.width=72;tile.height=34;
    const t=tile.getContext("2d");t.scale(2,2);
    const fill=t.createLinearGradient(0,0,0,17);
    for(const [offset,v] of [[0,"#fff9e7"],[.12,color],[.7,color],[1,"#101439"]])fill.addColorStop(offset,v);
    t.beginPath();t.roundRect(.7,.7,34.6,15.6,4);t.fillStyle=fill;t.fill();
    t.strokeStyle="#ffffffaa";t.lineWidth=.75;t.stroke();
    t.fillStyle="#ffffff45";t.fillRect(4,3,28,3);
    t.fillStyle="#121a48";t.font="bold 13px system-ui";t.textAlign="center";
    t.fillText(({O:"✹",K:"♛",I:"❄",Y:"✦"})[type]||"",18,13);
    tiles[type]=tile;
  }
  function draw(){
    c.drawImage(background,0,0,W,H);
    for(let i=0;i<54;i++)dot((i*97+4*clock)%W,(i*31+clock*(12+i%14))%H,i%2+.45,"#def9ff77");
    for(const icicle of iceRain){
      c.fillStyle="#93deff";c.beginPath();c.moveTo(icicle.x-6,icicle.y-16);
      c.lineTo(icicle.x+6,icicle.y-16);c.lineTo(icicle.x,icicle.y+4);c.fill();
      text("!",icicle.x,icicle.y-19,13,"#ff6986");
    }
    text(stages[stage][0].toUpperCase(),180,21,11,"#abddf7");
    for(const b of bricks){
      c.drawImage(tiles[b.type],b.x,b.y,b.w,b.h);
      if(b.type==="I"&&b.hp===1)text("╱",b.x+11,b.y+14,12,"#295592");
      if(b.type==="K"){
        for(let i=0;i<6;i++)box(b.x+3+i*10,b.y+28,8,3,1,i<b.hp?"#ffc55d":"#564077");
        text("✦",b.x+32,b.y-1,12,"#ffd673");
      }
    }
    for(const s of sparks){c.globalAlpha=s.life/.36;dot(s.x,s.y,2.4,s.color);}
    c.globalAlpha=1;
    for(const d of drops){
      const [symbol,,color]=gifts[d.type];
      box(d.x-13,d.y-11,26,22,6,color);box(d.x-11,d.y-9,22,18,4,"#101736");
      text("⋈",d.x,d.y-9,15,color);text(symbol,d.x,d.y+5,13,color);
    }
    for(const s of shots)box(s.x-1.6,s.y,3.2,15,2,"#ff6c91");
    if(shield)box(0,padY+22,W,3,1,"#76fbfc");
    const half=width()/2;
    box(pad-half,padY,width(),12,6,"#60efff");
    box(pad-half+2,padY+3,width()-4,8,4,"#18467c");
    box(pad-half+10,padY+3,width()-20,6,3,"#d4fcff");
    for(const side of [-1,1])box(pad+side*(half-5)-5,padY-(laser>clock?6:0),10,13,4,"#ff5268");
    for(const a of mode==="serve"?[{x:pad,y:padY-radius-1,trail:[]}]:balls){
      const tint=fire>clock?"#ff9137":"#59d6ff";
      if(!reduced){
        a.trail.push({x:a.x,y:a.y});if(a.trail.length>8)a.trail.shift();
        a.trail.forEach((v,i)=>dot(v.x,v.y,i*.59,tint+"88"));
      }
      c.shadowColor=tint;c.shadowBlur=14;dot(a.x,a.y,radius,fire>clock?"#fff297":"#fff");c.shadowBlur=0;
    }
    if(mode==="serve"){
      for(let j=1;j<=7;j++)dot(pad+Math.sin(aim)*j*10,463-Math.cos(aim)*j*10,1.5,"#e7f8ff");
      box(61,324,238,49,14,"#091334dd");
      text("Stuknij, żeby wybić śnieżkę",180,345,14);
      text("Przesuwaj palcem po ekranie",180,362,11,"#b8e3ff");
    }
    if(clock<noticeEnd){box(97,281,166,28,14,"#091334dd");text(notice,180,300,13,"#ffe280");}
    if(combo>=2)text("×"+combo,28,21,13,"#ffe183");
    const active=[wide,laser,fire].map((t,i)=>t>clock?gifts[i+1][0]+" "+Math.ceil(t-clock)+" s":"").filter(Boolean);
    if(shield)active.push("◆");
    if(freeze>clock)active.push("❄ "+Math.ceil(freeze-clock)+" s");
    text(active.join("    ")||"‹    PRZESUŃ PALETKĘ    ›",180,516,11,"#bde6ff");
    box(148,526,64,3,2,"#7ab9db77");
  }
  function tick(now){
    lag+=Math.min(.09,Math.max(0,now-last)/1000);last=now;
    while(lag>=1/180){step(1/180);lag-=1/180;}
    draw();
    if(mode==="play"||mode==="serve")frame=requestAnimationFrame(tick);
  }
  function show(phase,title,summary,button){
    mode=phase;cancelAnimationFrame(frame);held.clear();drag=null;
    get("h3").textContent=title;get(".ice-menu p").textContent=summary;
    go.textContent=button;pause.disabled=true;cover.hidden=false;
    get(".ice-menu small").textContent="✦ ETAP "+(stage+1)+" · "+stages[stage][0]+" ✦";
  }
  function suspend(){
    if(mode!=="play"&&mode!=="serve")return;
    beforePause=mode;show("pause","Pauza",score+" pkt · Rekord combo ×"+record,"Wznów");
  }
  function finish(win){
    show("over",win?"Zima uratowana!":"Koniec gry",score+" pkt · Najlepsze combo ×"+record,"Jeszcze raz");
    if(score>0)submit();
  }
  async function submit(){
    const token=turn;retry.hidden=true;
    if(!uid){status.textContent="Zaloguj się, by zapisać wynik.";return;}
    status.textContent="Zapisywanie…";
    try{
      const best=await saveIce(uid,score,test);
      if(turn===token)status.textContent="Twój rekord: "+best+" pkt";
    }catch{
      if(turn!==token)return;
      status.textContent="Nie udało się zapisać wyniku.";retry.hidden=false;
    }
  }
  go.onclick=()=>{
    enable();
    if(mode==="pause")mode=beforePause;
    else if(mode==="clear"){stage++;level();}
    else{
      turn++;uid=currentPlayer();retry.hidden=true;status.textContent="";
      score=stage=record=0;lives=3;level();
    }
    cover.hidden=true;pause.disabled=false;lag=0;last=performance.now();frame=requestAnimationFrame(tick);
  };
  pause.onpointerup=pause.onclick=suspend;retry.onclick=submit;
  sound.onclick=()=>{muted=!muted;sound.textContent=muted?"×♫":"♫";sound.setAttribute("aria-pressed",String(!muted));if(!muted){enable();tone(660);}};
  function info(title){
    menu.hidden=true;more.hidden=false;get(".ice-more strong").textContent=title;
    const body=get(".ice-more div");body.replaceChildren();body.scrollTop=0;return body;
  }
  get(".ice-guide").onclick=()=>{
    const body=info("Jak grać?");
    body.innerHTML=`<p>Stuknij, by wybić piłkę. Przesuwaj palcem także pod paletką. Na komputerze użyj myszy albo strzałek i spacji.</p>
      <p>Odbijaj krawędzią, żeby posłać piłkę na skos. Kolejne rozbicia bez dotknięcia paletki zwiększają combo.</p>
      <p>❄ Lód pęka po dwóch trafieniach. ✹ Bombka uderza w sąsiednie klocki. ♛ Król Mrozu wymaga sześciu trafień.</p>
      <p>Piłka przyspiesza po odbiciach. Od 5. etapu unikaj sopli. Przy ostatnich trzech klockach po kilku sekundach bez trafienia celuj środkiem paletki. Dodatkowe życie możesz złapać na 3. i 6. etapie. Przy 4 życiach dostaniesz tarczę.</p>
      <b>Łap paczki paletką</b>`+gifts.map(([icon,name,color])=>`<div style="color:${color}">${icon}  ${name}</div>`).join("");
  };
  get(".ice-top").onclick=()=>{
    const list=document.createElement("ol");info("Ranking · Top 20").append(list);
    list.textContent="Ładowanie…";
    stop=watchIce(test,rows=>{
      list.replaceChildren();let place=0;
      rows.forEach((row,i)=>{
        if(!i||row.score!==rows[i-1].score)place=i+1;
        const li=document.createElement("li");li.value=place;
        li.textContent=row.name+" · "+row.score+" pkt";list.append(li);
      });
      if(!rows.length)list.textContent="Pierwszy wynik czeka na Ciebie!";
    },()=>{list.textContent="Nie udało się pobrać rankingu.";});
  };
  get(".ice-more button").onclick=()=>{stop?.();stop=null;menu.hidden=false;more.hidden=true;};
  function position(e){
    const bounds=cv.getBoundingClientRect();return (e.clientX-bounds.left)*W/bounds.width;
  }
  cv.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    e.preventDefault();cv.setPointerCapture(e.pointerId);
    drag={x:position(e),pad,moved:false};
    if(e.pointerType==="mouse")move(drag.x);
  };
  cv.onpointermove=e=>{
    if(!e.isPrimary)return;
    if(drag){
      const dx=position(e)-drag.x;
      if(Math.abs(dx)>3)drag.moved=true;
      move(e.pointerType==="mouse"?position(e):drag.pad+dx*1.24);
    }else if(e.pointerType==="mouse")move(position(e));
  };
  cv.onpointerup=e=>{if(e.isPrimary&&drag){if(!drag.moved)launch();drag=null;}};
  cv.onpointercancel=()=>{drag=null;};
  function keyboard(e){
    if(mode!=="play"&&mode!=="serve")return;
    if(!["ArrowLeft","ArrowRight","Space","KeyP"].includes(e.code))return;
    e.preventDefault();
    if(e.type==="keyup"){held.delete(e.code);return;}
    if(e.code==="Space")launch();else if(e.code==="KeyP")suspend();else held.add(e.code);
  }
  function visibility(){if(document.hidden)suspend();}
  document.addEventListener("keydown",keyboard);document.addEventListener("keyup",keyboard);
  document.addEventListener("visibilitychange",visibility);window.addEventListener("blur",suspend);
  stage=score=record=0;lives=3;level();mode="intro";draw();
  return ()=>{
    turn++;cancelAnimationFrame(frame);stop?.();audio?.close();
    document.removeEventListener("keydown",keyboard);document.removeEventListener("keyup",keyboard);
    document.removeEventListener("visibilitychange",visibility);window.removeEventListener("blur",suspend);
    host.replaceChildren();
  };
}
