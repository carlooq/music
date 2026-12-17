import { currentPlayer, saveWorkshop, watchWorkshop } from "./scores.js";

const columns=9, rows=16, size=48;
const shapes=["111","11/11","010/111","11/01","111/001","011/110","1111","101/111","11/011","111/100"];
const colors=["#d64867","#138d85","#9b59c4","#e88b2d","#3876c9","#64a54d","#ce3e39","#5870bc","#159bbb","#de568c"];
const emptyRow=()=>Array(columns).fill(null);

function packageShape(id,star) {
  const pattern=shapes[id].split("/");
  const cells=[];
  pattern.forEach((line,y)=>[...line].forEach((value,x)=>{
    if(value==="1") cells.push({x,y,id,star:false});
  }));
  cells[Math.floor(cells.length/2)].star=star;
  return {cells,w:pattern[0].length,h:pattern.length};
}

function rotate(shape) {
  return {w:shape.h,h:shape.w,cells:shape.cells.map(c=>({...c,x:shape.h-1-c.y,y:c.x}))};
}

function wrapGift(ctx,x,y,cell) {
  ctx.save();
  ctx.translate(x*size,y*size);
  ctx.beginPath();
  ctx.roundRect(1,1,46,46,7);
  const fill=ctx.createLinearGradient(0,0,9,47);
  fill.addColorStop(0,"#fff9e2");
  fill.addColorStop(.12,colors[cell.id]);
  fill.addColorStop(1,"#210c2e");
  ctx.fillStyle=fill;
  ctx.fill();
  ctx.strokeStyle="#fff3cd99";
  ctx.stroke();
  ctx.fillStyle=cell.id%2?"#ffe09c":"#fff7dd";
  ctx.fillRect(21,2,6,43);
  ctx.fillRect(2,17,44,5);
  ctx.strokeStyle=ctx.fillStyle;
  ctx.lineWidth=3;
  for(const direction of [-1,1]){
    ctx.beginPath();
    ctx.moveTo(24,19);
    ctx.bezierCurveTo(24+direction*15,19,24+direction*13,1,24,19);
    ctx.stroke();
  }
  if(cell.star){
    ctx.fillStyle="#662447";
    ctx.beginPath();ctx.arc(24,24,19,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="#ffdf68";ctx.font="bold 34px sans-serif";ctx.textAlign="center";
    ctx.fillText("★",24,36);
  }
  ctx.restore();
}

export function mountWorkshop(host,test) {
  host.innerHTML = `<article class="santa-letter">
    <small>Biegun Północny, 18 grudnia 2026 r.</small>
    <h3>Ho, ho, ho! Kochani!</h3>
    <p>Muszę Wam zdradzić, że w mojej pracowni ostatnio zrobiło się naprawdę ciasno! Pudła z prezentami piętrzą się pod sam sufit, paczki czekają na zapakowanie, a elfy wciąż przynoszą kolejne rzeczy. Chyba ktoś zapomniał, że w warsztacie też trzeba umieć dobrze gospodarować przestrzenią!</p>
    <p>Postanowiłem więc wprowadzić trochę porządku. Każdy przedmiot musi znaleźć swoje miejsce, a wolna przestrzeń jest dziś na wagę złota. Nie będzie łatwo, bo niektóre paczki są wyjątkowo nieustawne…</p>
    <p>Dlatego dziś oddaję Wam stery. Zobaczymy, czy macie lepszą rękę do układania niż moje elfy. Tylko pamiętajcie – tutaj liczy się nie tylko refleks, ale i odrobina sprytu!</p>
    <p class="santa-sign">Powodzenia!<br><b>Wasz Mikołaj 🎅</b></p>
  </article><button type="button" class="back">🎁 Wejdź do pakowni</button>`;
  let closeGame;
  host.querySelector("button").onclick = () => {
    closeGame = startWorkshop(host,test);
    host.closest(".detail")?.scrollTo(0,0);
    host.querySelector(".pack-go").focus({preventScroll:true});
  };
  return () => {
    if (closeGame) closeGame();
    else host.replaceChildren();
  };
}

function startWorkshop(host,test) {
  host.innerHTML=`<section class="pack">
    <div class="pack-layout">
      <canvas class="pack-field" width="432" height="768" aria-label="Plansza na prezenty"></canvas>
      <aside>
        <span>Punkty<b>0</b></span><span>Poziom<b>1</b></span><span>Rzędy<b>0</b></span>
        <span>Następna<canvas width="192" height="112"></canvas></span>
        <span>Sanie<b>☆☆☆</b></span>
        <button class="pack-pause" disabled>Pauza</button>
      </aside>
      <div class="pack-screen">
        <div class="pack-menu">
          <div class="pack-icon">🎁</div>
          <strong>Zmiana w pakowni</strong>
          <p>Obracaj paczki i układaj pełne rzędy. Znikające rzędy dają punkty i uwalniają gwiazdki.</p>
          <p>Za 3 gwiazdki sanie zabiorą też dolny rząd!</p>
          <small role="status"></small>
          <button class="pack-go">Zacznij grę</button>
          <button class="pack-retry" hidden>Ponów zapis</button>
          <button class="pack-top">🏆 Ranking</button>
        </div>
        <div class="pack-ranks" hidden><strong>Najlepsi · Top 20</strong><ol></ol><button>Wróć</button></div>
      </div>
    </div>
    <div class="pack-controls">
      <button data-move="left" aria-label="W lewo">←</button>
      <button data-move="right" aria-label="W prawo">→</button>
      <button data-move="rotate" aria-label="Obróć">↻</button>
      <button data-move="down" aria-label="W dół">↓</button>
      <button data-move="drop" aria-label="Upuść">⇊</button>
    </div>
    <small class="pack-tip">↻ Obróć · ↓ Przyspiesz · ⇊ Upuść</small>
  </section>`;
  const get=s=>host.querySelector(s);
  const canvas=get(".pack-field"), ctx=canvas.getContext("2d");
  const preview=get("aside canvas").getContext("2d");
  const [points,stage,lines,stars]=host.querySelectorAll("aside b");
  const screen=get(".pack-screen"), menu=get(".pack-menu"), ranks=get(".pack-ranks");
  const go=get(".pack-go"), pause=get(".pack-pause"), retry=get(".pack-retry"), status=get(".pack-menu small");
  const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
  let board,piece,next,x,y,bag,count,score,level,cleared,charge,uid;
  let phase="ready", timer, repeat, frame, last, fall, grounded, stop, round=0;
  let effects=[], banner="", until=0;
  const background=document.createElement("canvas");
  background.width=canvas.width; background.height=canvas.height;
  const bg=background.getContext("2d");
  const sky=bg.createLinearGradient(0,0,0,768);
  sky.addColorStop(0,"#0b1536");sky.addColorStop(.66,"#184767");sky.addColorStop(1,"#57aba6");
  bg.fillStyle=sky;bg.fillRect(0,0,432,768);
  for(let i=1;i<110;i++){
    bg.fillStyle=i%3?"#ceffff66":"#ffe9b7";
    bg.fillRect((i*137)%432,(i*i*13)%710,i%4+1,i%4+1);
  }
  bg.fillStyle="#ffe9ad";bg.beginPath();bg.arc(346,92,42,0,Math.PI*2);bg.fill();
  for(let i=0;i<17;i++){
    const cx=i*29,top=490+(i*73)%150;
    bg.fillStyle=i%2?"#134555":"#0d3148";
    for(let n=0;n<6;n++){
      const w=17+n*6,py=top+n*38;
      bg.beginPath();bg.moveTo(cx,py);bg.lineTo(cx-w,py+83);bg.lineTo(cx+w,py+83);bg.fill();
    }
  }
  bg.strokeStyle="#d8fffc1f";
  for(let j=0;j<rows;j++)for(let i=0;i<columns;i++)bg.strokeRect(i*size,j*size,size,size);

  function draw(now=performance.now()){
    ctx.drawImage(background,0,0);
    board.forEach((line,j)=>line.forEach((cell,i)=>{if(cell)wrapGift(ctx,i,j,cell);}));
    if(piece){
      const target=landing();
      for(const c of piece.cells){
        ctx.strokeStyle="#ffdb8d";ctx.lineWidth=2;
        ctx.strokeRect((x+c.x)*size+4,(target+c.y)*size+4,40,40);
      }
      for(const c of piece.cells)wrapGift(ctx,x+c.x,y+c.y,c);
    }
    effects=effects.filter(e=>now-e.time<500);
    for(const e of effects){
      const t=(now-e.time)/500;
      ctx.globalAlpha=1-t;ctx.fillStyle="#ffefaf";
      ctx.fillRect(0,e.y*size,432,size*(1-t));
      ctx.font="32px sans-serif";
      for(let i=0;i<9;i++)ctx.fillText("✦",i*48+9,e.y*size+25-t*(45+i%3*40));
      ctx.globalAlpha=1;
    }
    if(now<until){
      ctx.fillStyle="#071526dc";ctx.fillRect(0,265,432,64);
      ctx.fillStyle="#ffe49e";ctx.font="bold 30px system-ui";ctx.textAlign="center";
      ctx.fillText(banner,216,307);
    }
  }
  function take(){
    if(!bag.length)bag=shapes.map((_,i)=>i);
    const id=bag.splice(Math.floor(Math.random()*bag.length),1)[0];
    return packageShape(id,++count%4===0);
  }
  function fits(a,b,shape=piece){
    return shape.cells.every(c=>a+c.x>=0 && a+c.x<columns && b+c.y>=0 && b+c.y<rows && !board[b+c.y][a+c.x]);
  }
  function landing(){
    let bottom=y;
    while(fits(x,bottom+1))bottom++;
    return bottom;
  }
  function hud(){
    points.textContent=score;stage.textContent=level;lines.textContent=cleared;
    stars.textContent="★".repeat(charge)+"☆".repeat(3-charge);
  }
  function spawn(){
    piece=next;next=take();x=Math.floor((columns-piece.w)/2);y=0;
    fall=grounded=0;
    preview.clearRect(0,0,192,112);
    preview.save();preview.translate((192-next.w*size)/2,(112-next.h*size)/2);
    for(const c of next.cells)wrapGift(preview,c.x,c.y,c);
    preview.restore();
    if(!fits(x,y)){piece=null;end();}
  }
  function lock(){
    release();
    for(const c of piece.cells)board[y+c.y][x+c.x]=c;
    const full=board.filter(line=>line.every(Boolean));
    const n=full.length;
    if(n){
      if(!reduced)board.forEach((line,i)=>{if(full.includes(line))effects.push({y:i,time:performance.now()});});
      charge+=full.flat().filter(c=>c.star).length;
      board=board.filter(line=>!full.includes(line));
      let bonus=0;
      while(charge>=3){charge-=3;bonus+=300;if(board.length)board.pop();}
      while(board.length<rows)board.unshift(emptyRow());
      const gain=(100*n*n+bonus)*level;
      score+=gain;cleared+=n;level=1+Math.floor(cleared/6);
      banner=(bonus?"🛷 Sanie! ":"✦ ")+"+"+gain+" pkt";until=performance.now()+760;
    }
    hud();spawn();
  }
  function action(key){
    if(phase!=="play")return;
    if(key==="drop"){
      const bottom=landing();score+=(bottom-y)*2;y=bottom;lock();
    }else if(key==="rotate"){
      const turned=rotate(piece);
      for(const offset of [0,-1,1,-2,2,-3,3]){
        const py=Math.min(y,rows-turned.h);
        if(fits(x+offset,py,turned)){piece=turned;x+=offset;y=py;break;}
      }
    }else if(key==="down"){
      if(fits(x,y+1)){y++;score++;fall=0;hud();}
    }else{
      const dx=key==="left"?-1:1;
      if(fits(x+dx,y))x+=dx;
    }
    draw();
  }
  function tick(now){
    if(phase!=="play")return;
    const dt=Math.max(0,Math.min(100,now-last));last=now;
    let dirty=effects.length>0 || until>0;
    if(now>=until)until=0;
    if(!fits(x,y+1)){
      grounded+=dt;
      if(grounded>=400){lock();dirty=true;}
    }else{
      grounded=0;fall+=dt;
      if(fall>=Math.max(105,790*.83**(level-1))){fall=0;y++;dirty=true;}
    }
    if(dirty)draw(now);
    if(phase==="play")frame=requestAnimationFrame(tick);
  }
  function release(){clearTimeout(timer);clearInterval(repeat);}
  function reset(){
    board=Array.from({length:rows},emptyRow);bag=[];effects=[];
    count=score=cleared=charge=until=0;level=1;next=take();spawn();hud();draw();
  }
  function run(){
    if(phase!=="pause"){
      round++;uid=currentPlayer();retry.hidden=true;status.textContent="";reset();
    }
    phase="play";screen.hidden=true;pause.disabled=false;
    last=performance.now();frame=requestAnimationFrame(tick);
  }
  function show(title,description,label){
    release();cancelAnimationFrame(frame);
    screen.hidden=false;pause.disabled=true;
    get(".pack-menu strong").textContent=title;
    get(".pack-menu p").textContent=description;
    get(".pack-menu p+p").hidden=true;
    go.textContent=label;
  }
  function suspend(){
    if(phase!=="play")return;
    phase="pause";show("Przerwa w pakowni","Poziom "+level+" · "+score+" pkt","Wznów grę");
  }
  async function submit(){
    const current=round;
    retry.hidden=true;
    if(!uid){status.textContent="Zaloguj się, by zapisać wynik.";return;}
    status.textContent="Zapisywanie…";
    try{
      const record=await saveWorkshop(uid,score,test);
      if(current===round)status.textContent="Twój rekord: "+record+" pkt";
    }catch{
      if(current!==round)return;
      status.textContent="Zapis nie powiódł się.";retry.hidden=false;
    }
  }
  function end(){
    phase="over";
    show(score+" pkt","Koniec rundy · Rzędy: "+cleared+" · Poziom "+level,"Zagraj ponownie");
    if(score>0)submit();
  }
  go.onclick=run;pause.onclick=suspend;retry.onclick=submit;
  get(".pack-top").onclick=()=>{
    menu.hidden=true;ranks.hidden=false;
    const list=get("ol");list.textContent="Ładowanie…";
    stop=watchWorkshop(test,results=>{
      list.replaceChildren();let place=0;
      results.forEach((row,i)=>{
        if(!i||results[i-1].score!==row.score)place=i+1;
        const li=document.createElement("li");li.value=place;
        li.textContent=row.name+" · "+row.score+" pkt";
        if(row.uid===currentPlayer())li.style.color="#ffe198";
        list.append(li);
      });
      if(!results.length)list.textContent="Pierwszy wynik czeka na Ciebie!";
    },()=>{list.textContent="Nie udało się pobrać rankingu.";});
  };
  get(".pack-ranks button").onclick=()=>{stop?.();stop=null;menu.hidden=false;ranks.hidden=true;};
  for(const button of host.querySelectorAll("[data-move]")){
    const key=button.dataset.move;
    button.onpointerdown=e=>{
      if(e.button!==0||phase!=="play")return;
      e.preventDefault();button.setPointerCapture(e.pointerId);release();action(key);
      if(["left","right","down"].includes(key)){
        timer=setTimeout(()=>{repeat=setInterval(()=>action(key),70);},155);
      }
    };
    button.onlostpointercapture=release;
    button.onclick=e=>{if(!e.detail)action(key);};
  }
  function keyboard(e){
    if(phase!=="play"||e.ctrlKey||e.altKey||e.metaKey)return;
    const key={ArrowLeft:"left",ArrowRight:"right",ArrowUp:"rotate",ArrowDown:"down",Space:"drop",KeyP:"pause"}[e.code];
    if(!key)return;
    e.preventDefault();
    if(e.repeat&&["drop","rotate","pause"].includes(key))return;
    if(key==="pause")suspend();else action(key);
  }
  function visibility(){if(document.hidden)suspend();}
  document.addEventListener("visibilitychange",visibility);
  document.addEventListener("keydown",keyboard);
  reset();
  return ()=>{
    round++;release();cancelAnimationFrame(frame);stop?.();
    document.removeEventListener("keydown",keyboard);
    document.removeEventListener("visibilitychange",visibility);
    host.replaceChildren();
  };
}
