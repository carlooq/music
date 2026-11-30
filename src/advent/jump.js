import {currentPlayer, saveJump, watchJumps} from "./scores.js";
const clamp=(v,min,max)=>Math.max(min, Math.min(max,v));
function terrain(x){
  if(x<0)return x*.38;
  return 5 + .57*Math.min(x,130)+.18*Math.max(0,x-130);
}
function fresh(){return {phase:"ready",x:-55,y:0,vy:0,v:12,lean:0,wind:Math.random()*1.8-.9,landing:false,time:0,omega:0,slide:0,distance:0};}
function takeoff(r){
  const quality=clamp(1-Math.abs(r.x+1)/13,0,1);
  r.phase="air";r.y=r.x*.38;r.vy=-2.3-5.8*quality;r.v=r.v*.9+2*quality;r.lean=.12;
}
function step(r,dt,steer){
  r.time+=dt;
  if(r.phase==="ramp"){
    r.v+=3.5*dt;r.x+=r.v*dt;r.y=r.x*.38;
    if(r.x>=0){r.x=0;takeoff(r);r.vy=-1.4;r.v=18;}
  }else if(r.phase==="air"){
    const gust=r.wind+.32*Math.sin(r.time*1.8);
    r.omega+=(steer*2.7 + gust*.23 - r.omega*2.5 - r.lean*.27)*dt;
    r.lean=clamp(r.lean+r.omega*dt,-.85,.85);
    const alignment=Math.max(0,1-Math.abs(r.lean-.25)*1.6);
    const airspeed=r.v+gust;
    const lift=airspeed*airspeed*.0064*alignment*(r.landing ? .55 : 1);
    r.vy+=(9.81-lift)*dt;
    r.v=clamp(r.v+(r.vy*.035-.24-(1-alignment)*1.25)*dt,12,30);
    r.x+=r.v*dt;r.y+=r.vy*dt;
    if(r.y>=terrain(r.x)){
      r.distance=Math.max(0,Math.round(r.x*2));
      r.y=terrain(r.x);r.phase=r.landing && Math.abs(r.lean)<.55 && Math.abs(r.omega)<.85?"landed":"fall";
    }
  }else if(r.phase==="landed" || r.phase==="fall"){
    r.slide+=dt;r.v=Math.max(0,r.v-(r.phase==="fall"?23:12)*dt);
    r.x+=r.v*dt;r.y=terrain(r.x);
  }
}
function draw(ctx,r){
  const cx=clamp(r.x*3-95,-250,1000),cy=r.y*2.7-120;
  const X=x=>x*3-cx,Y=y=>y*2.7-cy;
  const sky=ctx.createLinearGradient(0,0,0,245);sky.addColorStop(0,"#101a3c");sky.addColorStop(1,"#719da8");ctx.fillStyle=sky;ctx.fillRect(0,0,400,245);
  function polygon(points,color){ctx.fillStyle=color;ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fill();}
  function line(x,y,a,b,color,w){ctx.strokeStyle=color;ctx.lineWidth=w;ctx.lineCap="round";ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.stroke();}
  function dot(x,y,rad,color){ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,rad,0,Math.PI*2);ctx.fill();}
  const glow=ctx.createRadialGradient(330,40,5,330,40,60);
  glow.addColorStop(0,"#ffe7ab55");glow.addColorStop(1,"#ffe7ab00");
  ctx.fillStyle=glow;ctx.fillRect(260,0,140,110);
  dot(340,37,15,"#ffdfa1");
  for(let i=0;i<42;i++)dot((i*73+500-cx*.09)%405,(i*43+r.time*(4+i%4))%180,1,"#edf7ff");
  for(let i=-1;i<6;i++){const x=i*102-(cx*.13)%102;polygon([[x-75,190],[x+13,70],[x+93,190]],"#587687");polygon([[x-8,99],[x+13,70],[x+35,103],[x+12,94]],"#cadae0");}
  for(let i=-1;i<13;i++){
    const x=i*41-(cx*.26%41), y=158+12*Math.sin(i*9);
    polygon([[x-12,y],[x,y-38],[x+13,y]],"#315563");
    polygon([[x-11,y-7],[x,y-39],[x+6,y-23],[x,y-26]],"#9abdc5");
  }
  for(let i=-1;i<8;i++){
    const x=i*78-(cx*.45%78),y=172+8*Math.sin(i*3);
    ctx.fillStyle="#413e50";ctx.fillRect(x,y,34,25);
    polygon([[x-4,y],[x+16,y-14],[x+38,y]],"#dae2db");
    ctx.fillStyle="#ffd485";for(let k=0;k<3;k++)ctx.fillRect(x+4+k*10,y+6,4,7);
  }
  const ground=[];for(let px=-4;px<=404;px+=4){const x=(px+cx)/3;ground.push([px,Y(x<0?8+Math.max(0,x+55)*.02:terrain(x))]);}
  polygon([...ground,[404,400],[-4,400]],"#d8ebef");
  for(let n=-60;n<=0;n+=10){
    line(X(n),Y(n*.38),X(n),Y(10),"#675651",3);
    line(X(n-10),Y(10),X(n),Y(n*.38),"#84694e",2);
    dot(X(n),Y(n*.38)+3,2,n%20?"#ffc669":"#78efda");
  }
  line(X(-80),Y(-30.4),X(0),Y(0),"#614c49",6);
  line(X(-8),Y(-3.04),X(0),Y(0),"#ffd174",5);
  for(let i=10;i<240;i+=10){const x=X(i),y=Y(terrain(i));if(x<0||x>400)continue;
    line(x,y,x-2,y+7,i%50?"#7aa7b0":"#d24c47",2);
    if(i%50===0){ctx.fillStyle="#214956";ctx.font="bold 11px system-ui";ctx.fillText(i+" m",x+2,y+13);}
  }
  const level=r.phase==="air"?clamp((terrain(r.x)-r.y)/25,0,1):0;
  if(r.phase!=="air" || r.landing){
    for(let i=0;i<8;i++){
      const t=(r.time*2+i/8)%1;
      dot(X(r.x)-8-t*22,Y(r.y)-6*Math.sin(t*Math.PI),1.6*(1-t),"#ffffffbd");
    }
  }
  if(r.phase==="air" && r.x>0){
    ctx.save();ctx.globalAlpha=.25*(1-level*.7);ctx.fillStyle="#304959";ctx.beginPath();
    ctx.ellipse(X(r.x),Y(terrain(r.x))+1,12,2.4,.35,0,Math.PI*2);ctx.fill();ctx.restore();
  }
  ctx.save();ctx.translate(X(r.x),Y(r.y));ctx.rotate(r.phase==="fall"?Math.min(1.3,r.slide*5):r.phase==="air"?r.lean:.34);
  const stride=r.phase==="landed"?8*Math.min(1,r.slide*5):level*4;
  line(-17+stride,3,14+stride,2-level*4,"#314e68",2);
  line(-3+stride,2,2,-7,"#56677c",3);
  line(-14,0,15,0,"#aa3b43",3);line(15,0,18,-2,"#aa3b43",2);
  const tuck=r.phase==="ramp"?3:r.phase==="landed"?2*Math.exp(-3*r.slide):0;
  line(-3,-2,2,-7+tuck,"#232e43",3);line(2,-7+tuck,-2,-10+tuck,"#232e43",3);
  ctx.translate(0,tuck);line(-2,-10,5,-15,"#d63e4b",6);
  line(0,-12,-8-level*5,-9-Math.sin(r.time*8)*1.5,"#ac303b",3);
  polygon([[-1,-13],[-12,-14+Math.sin(r.time*11)*2],[-7,-10]],"#efbe55");
  dot(7,-17,3.8,"#f4cba3");polygon([[2,-20],[7,-27],[11,-19]],"#e25455");dot(7,-27,1.6,"#fff");
  ctx.restore();
  ctx.fillStyle="#0c2139c9";ctx.fillRect(10,10,90,25);ctx.fillStyle="#ffe2a5";
  ctx.font="bold 14px system-ui";ctx.fillText(Math.round(r.v*3.6)+" km/h",18,28);
  if(r.phase==="air"){
    ctx.fillStyle="#102837cc";ctx.fillRect(294,10,95,25);ctx.fillStyle="#eeefdc";
    ctx.fillText(Math.max(0,Math.round(r.x))+" m",306,28);
  }
}
export function mountJump(host,test=false){
  host.innerHTML='<section class="jump"><p>Wybij się na złotym końcu progu. W locie przytrzymaj strzałkę, żeby zmienić pochylenie. Tuż przed śniegiem wybierz „Ląduj”.</p><canvas aria-label="Skocznia widziana z boku" tabindex="0"></canvas><p class="jump-info" role="status"></p><div class="jump-controls"><button class="back left" aria-label="Pochyl do tyłu">←</button><button class="back action">Start</button><button class="back right" aria-label="Pochyl do przodu">→</button></div><p class="jump-save" role="status"></p><button class="back jump-retry" hidden>Ponów zapis</button><details class="pair-ranking"><summary>Najdłuższe skoki · Top 20</summary><ol></ol></details></section>';
  const get=s=>host.querySelector(s),canvas=get("canvas"),ctx=canvas.getContext("2d"),action=get(".action"),info=get(".jump-info");
  const scale=Math.min(3,window.devicePixelRatio||1);canvas.width=400*scale;canvas.height=245*scale;ctx.scale(scale,scale);
  let r=fresh(),steer=0,frame=0,last=0;
  let uid,attempt=0,disposed=false;
  const message=get(".jump-save"),retry=get(".jump-retry"),list=get("ol");
  async function submit(){
    const token=attempt;
    retry.hidden=true;
    if(!uid){message.textContent="Zaloguj się, aby zapisywać rekordy.";return;}
    message.textContent="Zapisywanie…";
    try{
      const best=await saveJump(uid,r.distance,test);
      if(!disposed && token===attempt)message.textContent="Twój rekord: "+best/2+" m";
    }catch{
      if(!disposed && token===attempt){message.textContent="Nie udało się zapisać skoku.";retry.hidden=false;}
    }
  }
  retry.onclick=submit;
  list.textContent="Ładowanie wyników…";
  const unsubscribe=watchJumps(test,rows=>{
    list.replaceChildren();let rank=0;
    rows.forEach((row,i)=>{
      if(!i || row.score!==rows[i-1].score)rank=i+1;
      const item=document.createElement("li");item.value=rank;item.textContent=row.name+" · "+row.score/2+" m";list.append(item);
    });
    if(!rows.length)list.textContent="Czekamy na pierwszy ustany skok.";
  },()=>{list.textContent="Nie udało się pobrać rankingu.";});
  function ui(){
    const labels={ready:"Start",ramp:"Wybij się",air:r.landing?"Telemark":"Ląduj",landed:"Jeszcze raz",fall:"Jeszcze raz"};
    action.textContent=labels[r.phase];action.disabled=r.phase==="air" && r.landing;
    const wind="Wiatr: "+Math.abs(r.wind).toFixed(1)+" m/s "+(r.wind>=0?"pod narty":"w plecy");
    info.textContent=r.phase==="landed"?"Telemark! Odległość: "+r.distance/2+" m":r.phase==="fall"?"Upadek · "+r.distance/2+" m":r.phase==="air"?"Lot · "+wind:wind;
  }
  function tick(now){
    const dt=last?Math.min(.04,(now-last)/1000):0;last=now;
    const before=r.phase;
    const steps=Math.max(1,Math.ceil(dt*120));
    for(let i=0;i<steps;i++)step(r,dt/steps,steer);draw(ctx,r);if(r.phase!==before)ui();
    if(before==="air" && r.phase==="landed")submit();
    if(r.phase==="air" || r.phase==="ramp" || r.v>0)frame=requestAnimationFrame(tick);
  }
  function press(){
    if(r.phase==="ramp")takeoff(r);
    else if(r.phase==="air"){
      if(r.x>0 && r.vy>0 && terrain(r.x)-r.y<9){r.landing=true;r.lean*=.5;}
      else {info.textContent="Jeszcze za wysoko na telemark.";return;}
    }else{cancelAnimationFrame(frame);attempt++;uid=currentPlayer();message.textContent="";retry.hidden=true;r=fresh();r.phase="ramp";r.y=r.x*.38;last=0;steer=0;frame=requestAnimationFrame(tick);}
    ui();
  }
  action.onclick=press;
  for(const [name,dir] of [[".left",-1],[".right",1]]){
    const b=get(name);b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);steer=dir;};b.onlostpointercapture=()=>{if(steer===dir)steer=0;};
  }
  function key(e){if(!e.target.closest(".jump-controls,canvas"))return;if(!["Space","ArrowLeft","ArrowRight"].includes(e.code))return;e.preventDefault();
    if(e.code==="Space"){if(e.type==="keydown"&&!e.repeat && !action.disabled)press();}
    else steer=e.type==="keyup"?0:e.code==="ArrowLeft"?-1:1;
  }
  host.addEventListener("keydown",key);host.addEventListener("keyup",key);
  r.y=r.x*.38;draw(ctx,r);ui();
  return ()=>{disposed=true;unsubscribe();cancelAnimationFrame(frame);host.removeEventListener("keydown",key);host.removeEventListener("keyup",key);host.replaceChildren();};
}
