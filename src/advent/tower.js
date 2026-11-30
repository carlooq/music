import {currentPlayer, saveTower, watchTowers} from "./scores.js";

const width=360, height=416, layer=21;
const paper=["#ba4359","#339e99","#b178ce","#3983b5","#d58845"];
function newRun(){
  return {stack:[{x:108,w:144}],points:0,x:0,dir:1,fall:null,camera:0,perfect:0,scrap:null};
}
function advance(r,dt){
  const top=r.stack[r.stack.length-1];
  r.camera+=(Math.max(0,r.points*layer-130)-r.camera)*Math.min(1,dt*9);
  r.perfect=Math.max(0,r.perfect-dt);
  if(r.scrap){r.scrap.time+=dt;if(r.scrap.time>0.65)r.scrap=null;}
  if(r.fall===null){
    r.x+=r.dir*Math.min(245,87+7*r.points)*dt;
    if(r.x<=0 || r.x>=width-top.w){r.x=Math.max(0,Math.min(width-top.w,r.x));r.dir*=-1;}
    return true;
  }
  r.fall+=dt;
  if(r.fall<0.20)return true;
  const aligned=Math.abs(r.x-top.x)<=Math.min(3,top.w/3);
  const x=aligned?top.x:Math.max(r.x,top.x);
  const w=aligned?top.w:Math.min(r.x+top.w,top.x+top.w)-x;
  if(w<=0)return false;
  if(aligned){r.perfect=.75;r.scrap=null;}
  else r.scrap={x:r.x<x?r.x:x+w,w:top.w-w,level:r.points+1,dir:r.x<x?-1:1,time:0};
  r.points++;r.stack.push({x,w});r.dir=r.points%2?-1:1;
  r.x=r.dir<0?width-w:0;r.fall=null;
  return true;
}
function paint(ctx,r){
  const floor=380+r.camera,top=r.stack[r.points];
  const sky=ctx.createLinearGradient(0,0,0,height);
  sky.addColorStop(0,"#11213f");sky.addColorStop(1,"#425e70");
  ctx.fillStyle=sky;ctx.fillRect(0,0,width,height);
  function circle(x,y,rad,color){ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,rad,0,2*Math.PI);ctx.fill();}
  function triangle(x,y,w,h,color){ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-w/2,y+h);ctx.lineTo(x+w/2,y+h);ctx.fill();}
  circle(290,62,18,"#ffe5ae");
  for(let i=0;i<42;i++)circle((i*73)%width,(i*47+r.camera*.14)%height,1,"#d1e6e9");
  for(let i=0;i<8;i++){
    const x=i*55-14,y=258+(i%3)*16+r.camera*.34;
    ctx.fillStyle="#22334a";ctx.fillRect(x,y,53,170);
    triangle(x+25,y-22,60,24,"#c7e4ea");
    ctx.fillStyle="#ffd78d";ctx.fillRect(x+10,y+13,7,10);
  }
  for(let i=0;i<4;i++)triangle(70,floor-233+i*45,78+i*28,90,"#24534f");
  ctx.font="25px Georgia";ctx.fillStyle="#ffe19c";ctx.fillText("★",58,floor-226);
  for(let i=0;i<17;i++)circle(70+Math.sin(i*2.7)*(12+i*2),floor-194+i*11,2,i%2?"#ffd77c":"#ee9394");
  ctx.fillStyle="#50424a";ctx.fillRect(0,floor,width,height);
  function gift(x,y,w,index){
    ctx.save();ctx.beginPath();ctx.rect(x,y,w,layer);ctx.clip();
    ctx.fillStyle=paper[index%paper.length];ctx.fillRect(x,y,w,layer);
    ctx.fillStyle="#0003";ctx.fillRect(x,y+5,w,2);
    ctx.fillStyle="#ffe1a3";ctx.fillRect(x+w*.5-Math.min(4,w*.12),y,Math.min(8,w*.24),layer);
    ctx.fillStyle="#ffffff55";ctx.fillRect(x,y,w,2);ctx.restore();
  }
  for(let i=Math.max(0,r.points-22);i<r.stack.length;i++){const p=r.stack[i];gift(p.x,floor-layer*(i+1),p.w,i);}
  const landing=floor-layer*(r.points+2),progress=Math.min(1,(r.fall||0)/.2);
  gift(r.x,landing-39*(1-progress*progress),top.w,r.points+1);
  if(r.scrap){const p=r.scrap;gift(p.x+65*p.dir*p.time,floor-layer*(p.level+1)+520*p.time*p.time,p.w,p.level);}
  if(r.perfect){ctx.textAlign="center";ctx.font="bold 17px system-ui";ctx.fillStyle="#ffdf91";ctx.fillText("Idealnie!",180,70);ctx.textAlign="left";}
}
export function mountTower(host) {
  host.innerHTML = '<div class="flight"><div class="flight-frame"><canvas tabindex="0" aria-label="Wieża prezentów. Dotknij planszy lub naciśnij spację, aby upuścić paczkę."></canvas><b class="flight-counter"></b><div class="flight-cover"><p></p><button class="back"></button></div></div><p class="flight-record" role="status"></p><button class="flight-retry back" hidden>Ponów zapis</button><details class="pair-ranking"><summary>Najwyższe wieże · Top 20</summary><ol></ol></details></div>';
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
      const best=await saveTower(uid,run.points);
      if(!disposed && token===attempt)record.textContent="Twój rekord: "+best+" 🎁";
    }catch{
      if(!disposed && token===attempt){record.textContent="Nie udało się zapisać wyniku.";retry.hidden=false;}
    }
  }
  function draw(){paint(ctx,run);get(".flight-counter").textContent=run.points+" 🎁";}
  function drop(){if(phase==="playing" && run.fall===null)run.fall=0;}
  function tick(now){
    if(phase!=="playing")return;
    const dt=last?Math.min(.04,(now-last)/1000):0;last=now;
    const alive=advance(run,dt);draw();
    if(alive){frame=requestAnimationFrame(tick);return;}
    phase="over";overlay("Wysokość wieży · "+run.points+" 🎁","Zbuduj kolejną");submit();
  }
  function start(){
    if(phase==="playing")return;
    if(phase!=="paused"){attempt++;run=newRun();uid=currentPlayer();record.textContent="";retry.hidden=true;}
    phase="playing";last=0;cover.hidden=true;canvas.focus({preventScroll:true});frame=requestAnimationFrame(tick);
  }
  action.onclick=start;
  canvas.onpointerdown=e=>{if(phase==="playing"){e.preventDefault();drop();}};
  canvas.onkeydown=e=>{if(e.code==="Space"||e.key==="ArrowUp"){e.preventDefault();if(!e.repeat){if(phase==="playing")drop();else start();}}};
  function visibility(){if(document.hidden && phase==="playing"){cancelAnimationFrame(frame);phase="paused";overlay("Gra wstrzymana","Wznów grę");}}
  document.addEventListener("visibilitychange",visibility);
  retry.onclick=submit;draw();overlay("Dotknij planszy, gdy paczka znajdzie się nad stosem. Wystający kawałek odpadnie.","Zacznij układać");
  const list=get("ol");list.textContent="Ładowanie wyników…";
  const stop=watchTowers(rows=>{
    list.replaceChildren();let place=0;
    rows.forEach((r,i)=>{if(!i||r.score!==rows[i-1].score)place=i+1;const li=document.createElement("li");li.value=place;li.textContent=r.name+" · "+r.score+" 🎁";list.append(li);});
    if(!rows.length)list.textContent="Pierwsza wieża czeka na Ciebie.";
  },()=>{list.textContent="Nie udało się pobrać rankingu.";});
  return ()=>{disposed=true;phase="closed";cancelAnimationFrame(frame);document.removeEventListener("visibilitychange",visibility);stop();host.replaceChildren();};
}
