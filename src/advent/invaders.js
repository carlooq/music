import { invadersArt } from "./invadersArt.js";
import { currentPlayer, saveInvaders, watchInvaders } from "./scores.js";

import { formations, types, mods, choices } from "./invadersCampaign.js";

const W=360, H=420;
const weapons=[
  {name:"Śnieżki",hint:"Szybkie, skupione strzały",color:"#c8f7ff",delay:.17,damage:1,},
  {name:"Zamieć",hint:"Trzy odłamki w wachlarzu",color:"#a7eab6",delay:.42,damage:1,},
  {name:"Kometa",hint:"Mocny strzał przebija cały rząd",color:"#ffc475",delay:.65,damage:3,},
];
const total=formations.length, maxLevel=10;
const clamp=(v,min,max)=>Math.max(min,Math.min(v,max));

export function mountInvaders(host,test) {
  host.innerHTML = `<article class="santa-letter">
    <h3>🍪 Czy wiecie, skąd wzięła się nazwa piernika?</h3>
    <p>Wbrew pozorom piernik nie zawdzięcza swojej nazwy ani miodowi, ani imbirowi! Pochodzi ona od dawnego słowa „pierny”, oznaczającego… pieprzny. To właśnie korzenne, wyraziste przyprawy, w tym pieprz, nadawały dawnym wypiekom charakterystyczny smak.</p>
    <p>Co ciekawe, pierniki nie zawsze były słodkim, miękkim przysmakiem, jaki znamy dzisiaj. W średniowieczu kosztowne przyprawy sprawiały, że były to produkty wyjątkowe, a ich wypiekiem zajmowali się wyspecjalizowani rzemieślnicy.</p>
    <p>Tak więc za niewinną nazwą piernika kryje się całkiem ostry charakter! A skoro tak, to nic dziwnego, że nasi dzisiejsi Piernikowi Najeźdźcy nie przybywają z pokojowymi zamiarami… 🍪🚀</p>
  </article><button type="button" class="back">Przejdź do gry</button>`;
  let stopGame;
  host.querySelector("button").onclick = () => {
    stopGame = mountInvadersGame(host,test);
    host.querySelector(".inv-action").focus({preventScroll:true});
  };
  return () => {
    if (stopGame) stopGame();
    else host.replaceChildren();
  };
}

function mountInvadersGame(host,test) {
  host.innerHTML=`<section class="inv-game">
    <div class="inv-hud"><strong>Fala <b class="inv-wave">1/${total}</b></strong><span class="inv-lives" aria-label="3 życia">♥ ♥ ♥</span><strong><b class="inv-points">0</b> pkt</strong></div>
    <div class="inv-field"><canvas tabindex="0" width="720" height="840" aria-label="Pole gry. Przesuwaj sanie palcem lub strzałkami."></canvas>
      <div class="inv-overlay"><div><h3></h3><p></p><button class="back inv-action"></button><div class="inv-draft"></div></div></div></div>
    <div class="inv-controls" role="group" aria-label="Wybór broni"></div><p class="inv-hint"></p><small class="inv-build"></small>
    <button class="back inv-pause" hidden>Pauza</button>
    <details><summary>Ranking punktowy</summary><ol></ol><p class="inv-rank-note"></p></details>
    <p class="inv-status" role="status"></p></section>`;
  const find=s=>host.querySelector(s), canvas=find("canvas"), c=canvas.getContext("2d");
  const overlay=find(".inv-overlay"), action=find(".inv-action"), pauseButton=find(".inv-pause");
  const art=invadersArt();c.scale(2,2);
  const keys=new Set(), owned=new Set();
  let levels=[1,1,1],kills=0,nextGift=5,iceLeft=0,iceTime=0,shield=false,toast="",toastTime=0;
  function announce(text){toast=text;toastTime=1.6;}
  function buildLabel(){find(".inv-build").textContent=mods.filter(m=>owned.has(m.key)).map(m=>m.name).join(" · ");}
  let phase="intro",wave=0,points=0,lives=3,weapon=0,age=0,time=0,transition=0,fire=0,attack=0,immune=0,boost=0;
  let ship={x:180,y:365},target=null,drag=null,foes=[],shots=[],hazards=[],flakes=[],drops=[];
  let frame=0,last=0,uid,disposed=false,run=0,resumePhase,unwatch;
  const rank=find("details"), note=find(".inv-rank-note"), message=find(".inv-status");
  rank.ontoggle=()=>{
    if(!rank.open || unwatch)return;
    unwatch=watchInvaders(test,rows=>{
      const list=find("ol"); if(!list)return;
      list.replaceChildren(...rows.map(row=>{const li=document.createElement("li");li.textContent=row.name+" · "+row.score+" pkt";return li;}));
      note.textContent=rows.length?"":"Pierwszy wynik czeka na zdobycie.";
    },()=>{note.textContent="Ranking chwilowo niedostępny.";});
  };
  function choose(i){
    weapon=i;find(".inv-hint").textContent=weapons[i].hint;
    buttons.forEach((b,j)=>{b.setAttribute("aria-pressed",String(i===j));b.textContent=weapons[j].name+" · "+levels[j];});
  }
  const buttons=weapons.map((w,i)=>{
    const b=document.createElement("button");b.type="button";b.textContent=w.name;b.style.setProperty("--ammo",w.color);
    b.onclick=()=>choose(i);find(".inv-controls").append(b);return b;
  });
  function hud(){
    find(".inv-wave").textContent=(wave+1)+"/"+total;find(".inv-points").textContent=points;
    const hearts=find(".inv-lives");hearts.textContent="♥ ".repeat(lives).trim() || "♡";hearts.setAttribute("aria-label","Pozostałe życia: "+lives);
  }
  function panel(title,body,label){
    overlay.hidden=false;find("h3").textContent=title;overlay.querySelector("p").textContent=body;action.textContent=label;action.hidden=false;find(".inv-draft").replaceChildren();
  }
  function spawn(){
    foes=[];shots=[];hazards=[];age=0;attack=1.25;fire=.15;
    const stage=formations[wave];iceLeft=stage.ice || 0;iceTime=0;shield=owned.has("shield");
    if(stage.boss)foes.push({kind:stage.boss,x:180,y:65,r:33,hp:stage.hp,max:stage.hp,beat:0,value:stage.boss==="boss"?1800:800});
    for(const [j,row] of (stage.rows || []).entries())for(const [i,symbol] of [...row].entries()){
      if(symbol===".")continue;
      const [kind,hp,value]=types[symbol],ox=180+(i-(row.length-1)/2)*41,oy=53+j*40;
      foes.push({kind,ox,oy,x:ox,y:oy,r:14,hp,max:hp,col:i,row:j,value});
    }
    hud();phase="between";transition=1.2;target=null;
  }
  function start(){
    run++;uid=currentPlayer();points=0;lives=3;wave=0;time=0;boost=0;immune=0;flakes=[];
    ship={x:180,y:365};levels=[1,1,1];kills=0;nextGift=5;drops=[];toastTime=0;owned.clear();buildLabel();choose(0);spawn();keys.clear();message.textContent="";
    overlay.hidden=true;pauseButton.hidden=false;canvas.focus({preventScroll:true});loop();
  }
  function advance(){
    wave++;spawn();
    if(wave%3!==0)return;
    phase="draft";pauseButton.hidden=true;keys.clear();drag=null;
    panel("Warsztat elfów","Wybierz jedno ulepszenie do końca tej wyprawy.","");
    action.hidden=true;
    for(const m of choices(owned)){
      const b=document.createElement("button");b.type="button";b.className="back";
      const title=document.createElement("strong"),sub=document.createElement("small");
      title.textContent=m.name;sub.textContent=m.detail;b.append(title,sub);find(".inv-draft").append(b);
      b.onclick=()=>{
        if(phase!=="draft")return;
        owned.add(m.key);buildLabel();
        if(m.key==="repair")lives=Math.min(5,lives+2);
        if(m.key==="shield")shield=true;
        hud();overlay.hidden=true;action.hidden=false;pauseButton.hidden=false;phase="between";canvas.focus({preventScroll:true});loop();
      };
    }
    find(".inv-draft button").focus({preventScroll:true});
  }
  function loop(){last=performance.now();cancelAnimationFrame(frame);frame=requestAnimationFrame(tick);}
  function pause(){
    if(phase!=="play" && phase!=="between")return;
    resumePhase=phase;phase="paused";cancelAnimationFrame(frame);keys.clear();drag=null;target=null;
    pauseButton.hidden=true;panel("Postój sań","Rozgrywka jest wstrzymana.","Wznów");action.focus({preventScroll:true});
  }
  pauseButton.onclick=pause;
  action.onclick=()=>{
    if(phase==="paused"){phase=resumePhase;overlay.hidden=true;pauseButton.hidden=false;canvas.focus({preventScroll:true});loop();}
    else start();
  };
  function finish(won){
    phase="end";pauseButton.hidden=true;target=null;drag=null;keys.clear();
    if(won)points+=500*lives;
    hud();panel(won?"Niebo jest Twoje!":"Sanie w zaspie!",(won?"Pokonane fale: "+total+"/"+total:"Fala "+(wave+1)+"/"+total)+" · "+points+" pkt","Zagraj ponownie");
    action.focus({preventScroll:true});
    const stamp=run;
    if(uid && points>0)saveInvaders(uid,points,test).then(best=>{
      if(!disposed && stamp===run)message.textContent="Twój rekord: "+best+" pkt.";
    }).catch(()=>{if(!disposed && stamp===run)message.textContent="Nie udało się zapisać wyniku.";});
  }
  function burst(x,y,color,n=8){
    for(let i=0;i<n;i++){const a=i*2.4,s=22+Math.random()*65;flakes.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:.36,color});}
  }
  function volley(){
    const w=weapons[weapon],level=levels[weapon],tier=Math.floor((level-1)/3);
    const count=weapon===1?3+tier*2:weapon===0?1+tier:1+Math.floor(tier/2);
    for(let i=0;i<count;i++){
      const lane=i-(count-1)/2, angle=weapon===1?lane*.16:0;
      shots.push({x:ship.x+(weapon===1?0:lane*7),y:ship.y-16,vx:Math.sin(angle)*350,vy:-Math.cos(angle)*350,
        kind:weapon,level,damage:w.damage+Math.floor(level/3)+(owned.has("heavy")?1:0),hit:new Set()});
    }
    fire=w.delay*(boost>0?.58:1)*(owned.has("rapid")?.8:1)/(1+(level-1)*.07);
  }
  function cast(e){
    const aim=Math.atan2(ship.x-e.x,ship.y-e.y);
    let angles=[e.kind==="scout"?aim:0],speed=118+wave*5;
    if(e.kind==="bell")angles=[aim-.20,aim,aim+.20];
    if(e.kind==="baker")angles=e.beat++%2?[aim-.23,aim+.23]:[-.7,-.35,0,.35,.7];
    if(e.kind==="boss"){
      const fast=e.hp<=e.max/2;
      angles=e.beat++%2===0?(fast?[-.82,-.55,-.28,0,.28,.55,.82]:[-.65,-.32,0,.32,.65]):[aim-.16,aim,aim+.16];
      speed=fast?188:160;
    }
    for(const a of angles)hazards.push({x:e.x,y:e.y+e.r,vx:Math.sin(a)*speed,vy:Math.cos(a)*speed});
  }
  function hitShip(){
    if(immune>0)return;
    if(shield){shield=false;announce("Tarcza rozbita");}else lives--;
    hud();immune=1.45;burst(ship.x,ship.y,"#ff7b77",16);if(!lives)finish(false);
  }
  function dropItems(e){
    kills++;
    if(kills>=nextGift){
      drops.push({x:e.x,y:e.y,gift:true});nextGift=kills+5+Math.floor(Math.random()*3);
    }else if(e.kind==="guard"){
      drops.push({x:e.x,y:e.y});
    }
  }
  function collect(dt){
    for(const d of drops){
      const dx=ship.x-d.x,dy=ship.y-d.y,r=Math.hypot(dx,dy);
      if(owned.has("magnet") && r<94){d.x+=dx*dt*4;d.y+=dy*dt*4;}
      d.y+=(d.gift?77:102)*dt;
      if(Math.hypot(d.x-ship.x,d.y-ship.y)>=23)continue;
      d.used=true;
      if(d.gift){
        if(levels[weapon]<maxLevel){levels[weapon]++;choose(weapon);announce(weapons[weapon].name+" · poziom "+levels[weapon]);}
        else {points+=150;announce("Broń maks. · +150 pkt");}
      }else boost=owned.has("spark")?6:4;
      points+=25;hud();burst(ship.x,ship.y,"#ffdf89");
    }
    drops=drops.filter(d=>!d.used && d.y<H+12);
  }
  function update(dt){
    time+=dt;toastTime-=dt;
    flakes.forEach(p=>{p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;});flakes=flakes.filter(p=>p.life>0);

    age+=dt;immune-=dt;boost-=dt;fire-=dt;attack-=dt;
    if(target){
      const dx=target.x-ship.x,dy=target.y-ship.y,d=Math.hypot(dx,dy),k=Math.min(1,dt*(owned.has("engine")?740:570)/(d||1));
      ship.x+=dx*k;ship.y+=dy*k;
    }else{
      const dx=Number(keys.has("ArrowRight"))-Number(keys.has("ArrowLeft")),dy=Number(keys.has("ArrowDown"))-Number(keys.has("ArrowUp"));
      const speed=(owned.has("engine")?312:240)*dt/(Math.hypot(dx,dy)||1);ship.x+=dx*speed;ship.y+=dy*speed;
    }
    ship.x=clamp(ship.x,15,W-15);ship.y=clamp(ship.y,235,H-17);
    collect(dt);
    if(phase==="between"){transition-=dt;if(transition<=0){phase="play";age=0;attack=1.15;}return;}
    const stage=formations[wave];
    if(stage.ice && iceLeft>0 && (iceTime-=dt)<=0){
      iceLeft--;iceTime=wave<6?.58:.40;
      const x=30+Math.random()*300,r=12+Math.random()*8;
      foes.push({kind:"ice",x,y:-20,r,hp:2,max:2,vx:stage.crosswind?(Math.floor(iceLeft/4)%2?1:-1)*stage.crosswind:(Math.random()-.5)*68,vy:96+Math.random()*58,value:65});
    }
    for(const e of foes){
      if(e.kind==="ice" || e.kind==="crumb"){
        e.x+=e.vx*dt;e.y+=e.vy*dt;
        if(e.x<e.r || e.x>W-e.r)e.vx=e.x<e.r?Math.abs(e.vx):-Math.abs(e.vx);
        if(Math.hypot(e.x-ship.x,e.y-ship.y)<e.r+8){hitShip();e.hp=0;if(phase==="end")return;}
        if(e.y>H+24)e.hp=0;
        continue;
      }
      if(stage.boss){e.x=180+(e.kind==="baker"?88:108)*Math.sin(age*.9);e.y=69+10*Math.sin(age*1.6);}
      else{
        const flight=stage.flight;
        e.x=e.ox+29*Math.sin(age*(.9+wave*.09)+(flight==="split"?e.row*2:flight==="orbit"?e.col*.57:0));
        e.y=e.oy+(flight==="orbit"?23:7)*Math.sin(age*1.8+e.col*.53);
        if(flight==="pincer"){
          const closing=(1-Math.cos(age*1.6+e.row*.45))*.5;
          e.x=e.ox-Math.sign(e.ox-W/2)*50*closing;
        }else if(flight==="pendulum"){
          const swing=age*1.45+e.row*.85;
          e.x=e.ox+36*Math.sin(swing);
          e.y=e.oy+21*(1-Math.cos(swing));
        }
        if(e.kind==="scout")e.y+=(flight==="dive"?140:88)*Math.pow(Math.max(0,Math.sin(age*1.3+e.col)),4);
        if(e.kind==="scout" && Math.hypot(e.x-ship.x,e.y-ship.y)<e.r+8){hitShip();if(phase==="end")return;}
      }
      if(e.warn>0){e.warn-=dt;if(e.warn<=0)cast(e);}
    }
    if(attack<=0 && !stage.ice){
      const active=foes.filter(e=>e.hp>0 && e.kind!=="crumb");
      if(active.length){
        const index=Math.floor(Math.random()*active.length),enemy=active[index];
        enemy.warn=.50;
        if(wave>=4 && active.length>1)active[(index+1)%active.length].warn=.63;
        attack=stage.boss?(enemy.hp<=enemy.max/2?.9:1.26):Math.max(.67,1.52-wave*.08-(wave>=7?.04:0));
      }
    }
    if(fire<=0)volley();
    for(const s of shots){
      s.x+=s.vx*dt;s.y+=s.vy*dt;
      for(const e of foes){
        if(e.hp<=0 || s.hit.has(e) || Math.hypot(s.x-e.x,s.y-e.y)>e.r+3)continue;
        s.hit.add(e);e.hp-=s.damage;e.flash=.10;burst(s.x,s.y,weapons[s.kind].color,3);
        if(e.hp<=0){
          points+=e.value;hud();burst(e.x,e.y,"#ffc078",14);
          dropItems(e);
          if(e.kind==="splitter")for(const sign of [-1,1])foes.push({kind:"crumb",x:e.x+sign*10,y:e.y,r:7,hp:1,max:1,vx:sign*69,vy:130,value:25});
        }
        if(s.kind!==2){s.spent=true;break;}
      }
    }
    shots=shots.filter(s=>!s.spent && s.y>-20 && s.x>-10 && s.x<W+10);
    foes=foes.filter(e=>e.hp>0);
    if(!foes.length && !iceLeft){if(wave===total-1)finish(true);else advance();return;}
    for(const h of hazards){
      h.x+=h.vx*dt;h.y+=h.vy*dt;
      if(immune<=0 && Math.hypot(h.x-ship.x,h.y-ship.y)<12){
        h.spent=true;hitShip();if(phase==="end")return;
      }
    }
    hazards=hazards.filter(h=>!h.spent && h.y<H+12 && h.x>-12 && h.x<W+12);
    foes.forEach(e=>{e.flash=Math.max(0,(e.flash||0)-dt);});
  }
  function sprite(img,x,y,w,h){c.drawImage(img,x-w/2,y-h/2,w,h);}
  function line(x,y,x2,y2,color,width){
    c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.stroke();
  }
  function draw(){
    c.drawImage(art.auroras[Math.floor(wave/3)],0,0,W,H);c.lineCap="round";
    for(let i=0;i<24;i++){c.fillStyle="#d6f4f38a";c.fillRect((i*97+time*(4+i%4))%W,(i*57+time*(12+i%7))%H,1.4,2);}
    for(const s of shots){
      const color=weapons[s.kind].color,len=(s.kind===2?24:8)+s.level*.8;
      line(s.x,s.y,s.x-s.vx*.028,s.y+len,color,(s.kind===2?6:4)+s.level*.25);
      line(s.x,s.y,s.x-s.vx*.02,s.y+len*.6,"white",1.5);
    }
    for(const e of foes){
      const big=e.kind==="boss" || e.kind==="baker";const bob=Math.sin(time*5+(e.col||0))*1.6;
      c.save();c.translate(e.x,e.y+bob);c.rotate(e.kind==="ice" || e.kind==="crumb"?time*(e.vx<0?-.75:.75):Math.sin(time*3+(e.col||0))*.06);
      if(e.flash>0)c.globalAlpha=.68;
      sprite(art[e.kind],0,0,big?84:e.kind==="crumb"?16:e.kind==="ice"?e.r*2:33,big?79:e.kind==="crumb"?16:e.kind==="ice"?e.r*2:36);c.restore();
      if(e.warn>0){c.strokeStyle="#ff9262";c.lineWidth=2;c.beginPath();c.arc(e.x,e.y,e.r+3+e.warn*8,0,Math.PI*2);c.stroke();}
      if(big){c.fillStyle="#081c29";c.fillRect(76,11,208,6);c.fillStyle="#ffb766";c.fillRect(77,12,206*e.hp/e.max,4);}
    }
    for(const h of hazards){
      c.fillStyle="#f65a60";c.beginPath();c.arc(h.x,h.y,5.5,0,Math.PI*2);c.fill();
      line(h.x-3,h.y,h.x+3,h.y,"#fff0c4",1.8);
    }
    c.font="bold 21px system-ui";c.fillStyle="#ffdc70";c.textAlign="center";for(const d of drops){
      if(!d.gift){c.fillStyle="#ffdc70";c.fillText("★",d.x,d.y+5);continue;}
      sprite(art.gift,d.x,d.y,26,27);
    }
    if(shield){c.strokeStyle="#95ecff";c.lineWidth=2;c.beginPath();c.arc(ship.x,ship.y,22,0,Math.PI*2);c.stroke();}
    c.save();if(immune>0)c.globalAlpha=.45+.45*Math.abs(Math.sin(time*14));
    line(ship.x,ship.y+10,ship.x,ship.y+20+Math.sin(time*24)*4,boost>0?"#ffe68b":"#66c6d6",5);
    sprite(art.sleigh,ship.x,ship.y,38,35);c.restore();
    for(const p of flakes){c.globalAlpha=Math.min(1,p.life*4);c.fillStyle=p.color;c.fillRect(p.x,p.y,2.7,2.7);}
    c.globalAlpha=1;
    if(toastTime>0 && phase==="play"){c.fillStyle="#fff1bc";c.font="bold 14px system-ui";c.fillText(toast,180,397);}
    if(phase==="between"){
      c.fillStyle="#0d1d32e8";c.fillRect(0,164,W,71);
      c.fillStyle="#ffcf83";c.font="bold 12px system-ui";c.fillText("FALA "+(wave+1)+" / "+total,180,186);
      c.fillStyle="#fff6da";c.font="bold 21px Georgia";c.fillText(formations[wave].name,180,213);
      c.font="11px system-ui";c.fillText(formations[wave].ice?"Rozbijaj albo omijaj bryły lodu":"Zbieraj prezenty, aby ulepszać aktywną broń",180,230);
    }
  }
  function tick(now){
    const dt=Math.min(.04,(now-last)/1000);last=now;update(dt);draw();
    if(phase==="play" || phase==="between")frame=requestAnimationFrame(tick);
  }
  function position(e){const r=canvas.getBoundingClientRect();return {x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height};}
  canvas.onpointerdown=e=>{
    if(!e.isPrimary || (phase!=="play" && phase!=="between"))return;
    canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);
    const p=position(e);drag={x:ship.x-p.x,y:ship.y-p.y};target={...ship};
  };
  canvas.onpointermove=e=>{if(!drag || !e.isPrimary)return;const p=position(e);target={x:clamp(p.x+drag.x,15,W-15),y:clamp(p.y+drag.y,235,H-17)};};
  canvas.onpointerup=canvas.onpointercancel=()=>{drag=null;};
  const game=find(".inv-game");
  game.onkeydown=e=>{
    if(phase!=="play" && phase!=="between")return;
    if(["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(e.key)){e.preventDefault();target=null;keys.add(e.key);}
    if(["1","2","3"].includes(e.key))choose(Number(e.key)-1);
    if(e.code==="KeyP" && !e.repeat)pause();
  };
  game.onkeyup=e=>keys.delete(e.key);
  const visibility=()=>{if(document.hidden)pause();};
  document.addEventListener("visibilitychange",visibility);window.addEventListener("blur",pause);
  choose(0);hud();foes=[{kind:"boss",x:94,y:70,r:33,hp:64,max:64}];draw();
  panel("Piernikowi Najeźdźcy","Przeciągaj sanie palcem lub użyj strzałek. Sanie strzelają same. Zmieniaj broń przyciskami lub klawiszami 1-3. Łap prezenty, żeby podnosić poziom aktywnej broni. Co trzy fale zajrzysz do warsztatu.","Start");
  return ()=>{disposed=true;cancelAnimationFrame(frame);unwatch?.();document.removeEventListener("visibilitychange",visibility);window.removeEventListener("blur",pause);host.replaceChildren();};
}
