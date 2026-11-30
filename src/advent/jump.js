const clamp=(v,min,max)=>Math.max(min, Math.min(max,v));
function terrain(x){
  if(x<0)return x*.38;
  return 5 + .57*Math.min(x,130)+.18*Math.max(0,x-130);
}
function fresh(){return {phase:"ready",x:-55,y:0,vy:0,v:12,lean:0,wind:Math.random()*1.8-.9,landing:false};}
function takeoff(r){
  const quality=clamp(1-Math.abs(r.x+1)/13,0,1);
  r.phase="air";r.y=r.x*.38;r.vy=-2.3-5.8*quality;r.v=19+4*quality;r.lean=.12;
}
function step(r,dt,steer){
  if(r.phase==="ramp"){
    r.v+=3.5*dt;r.x+=r.v*dt;r.y=r.x*.38;
    if(r.x>=0){r.x=0;takeoff(r);r.vy=-1.4;r.v=18;}
  }else if(r.phase==="air"){
    r.lean=clamp(r.lean+(steer*1.1+r.wind*.085)*dt,-.85,.85);
    const drag=Math.abs(r.lean-.24);
    r.vy+=(8.2+drag*3.4-r.wind*.55)*dt;
    r.x+=r.v*dt;r.y+=r.vy*dt;
    if(r.y>=terrain(r.x)){r.y=terrain(r.x);r.phase=r.landing && Math.abs(r.lean)<.55?"landed":"fall";}
  }
}
function draw(ctx,r){
  const cx=clamp(r.x*3-95,-250,1000),cy=r.y*2.7-120;
  const X=x=>x*3-cx,Y=y=>y*2.7-cy;
  const sky=ctx.createLinearGradient(0,0,0,245);sky.addColorStop(0,"#101a3c");sky.addColorStop(1,"#719da8");ctx.fillStyle=sky;ctx.fillRect(0,0,400,245);
  function polygon(points,color){ctx.fillStyle=color;ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fill();}
  function line(x,y,a,b,color,w){ctx.strokeStyle=color;ctx.lineWidth=w;ctx.lineCap="round";ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.stroke();}
  function dot(x,y,rad,color){ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,rad,0,Math.PI*2);ctx.fill();}
  dot(340,37,15,"#ffdfa1");
  for(let i=0;i<42;i++)dot((i*73+500-cx*.09)%405,(i*43)%136,1,"#edf7ff");
  for(let i=-1;i<6;i++){const x=i*102-(cx*.13)%102;polygon([[x-75,190],[x+13,70],[x+93,190]],"#587687");polygon([[x-8,99],[x+13,70],[x+35,103],[x+12,94]],"#cadae0");}
  const ground=[];for(let px=-4;px<=404;px+=4){const x=(px+cx)/3;ground.push([px,Y(x<0?8+Math.max(0,x+55)*.02:terrain(x))]);}
  polygon([...ground,[404,400],[-4,400]],"#d8ebef");
  line(X(-80),Y(-30.4),X(0),Y(0),"#614c49",6);
  line(X(-8),Y(-3.04),X(0),Y(0),"#ffd174",5);
  for(let i=10;i<240;i+=10){const x=X(i),y=Y(terrain(i));if(x<0||x>400)continue;
    line(x,y,x-2,y+7,i%50?"#7aa7b0":"#d24c47",2);
    if(i%50===0){ctx.fillStyle="#214956";ctx.font="bold 11px system-ui";ctx.fillText(i+" m",x+2,y+13);}
  }
  ctx.save();ctx.translate(X(r.x),Y(r.y));ctx.rotate(r.phase==="fall"?1:r.phase==="air"?r.lean:.34);
  line(-14,0,15,0,"#aa3b43",3);line(15,0,18,-2,"#aa3b43",2);
  line(-3,-2,2,-7,"#232e43",3);line(2,-7,-2,-10,"#232e43",3);line(-2,-10,5,-15,"#d63e4b",6);
  dot(7,-17,3.8,"#f4cba3");polygon([[2,-20],[7,-27],[11,-19]],"#e25455");dot(7,-27,1.6,"#fff");
  ctx.restore();
}
export function mountJump(host){
  host.innerHTML='<section class="jump"><p>Wybij się na złotym końcu progu. W locie przytrzymaj strzałkę, żeby zmienić pochylenie. Tuż przed śniegiem wybierz „Ląduj”.</p><canvas aria-label="Skocznia widziana z boku" tabindex="0"></canvas><p class="jump-info" role="status"></p><div class="jump-controls"><button class="back left" aria-label="Pochyl do tyłu">←</button><button class="back action">Start</button><button class="back right" aria-label="Pochyl do przodu">→</button></div></section>';
  const get=s=>host.querySelector(s),canvas=get("canvas"),ctx=canvas.getContext("2d"),action=get(".action"),info=get(".jump-info");
  const scale=Math.min(3,window.devicePixelRatio||1);canvas.width=400*scale;canvas.height=245*scale;ctx.scale(scale,scale);
  let r=fresh(),steer=0,frame=0,last=0;
  function ui(){
    const labels={ready:"Start",ramp:"Wybij się",air:r.landing?"Telemark":"Ląduj",landed:"Jeszcze raz",fall:"Jeszcze raz"};
    action.textContent=labels[r.phase];action.disabled=r.phase==="air" && r.landing;
    const wind="Wiatr: "+Math.abs(r.wind).toFixed(1)+" m/s "+(r.wind>=0?"pod narty":"w plecy");
    info.textContent=r.phase==="landed"?"Telemark! Odległość: "+Math.round(r.x*2)/2+" m":r.phase==="fall"?"Upadek · "+Math.round(r.x*2)/2+" m":r.phase==="air"?"Lot · "+wind:wind;
  }
  function tick(now){
    const dt=last?Math.min(.04,(now-last)/1000):0;last=now;
    const before=r.phase;step(r,dt,steer);draw(ctx,r);if(r.phase!==before)ui();
    if(r.phase==="air" || r.phase==="ramp")frame=requestAnimationFrame(tick);
  }
  function press(){
    if(r.phase==="ramp")takeoff(r);
    else if(r.phase==="air"){
      if(r.x>0 && r.vy>0 && terrain(r.x)-r.y<9){r.landing=true;r.lean*=.5;}
      else {info.textContent="Jeszcze za wysoko na telemark.";return;}
    }else{r=fresh();r.phase="ramp";r.y=r.x*.38;last=0;steer=0;frame=requestAnimationFrame(tick);}
    ui();
  }
  action.onclick=press;
  for(const [name,dir] of [[".left",-1],[".right",1]]){
    const b=get(name);b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);steer=dir;};b.onlostpointercapture=()=>{if(steer===dir)steer=0;};
  }
  function key(e){if(!["Space","ArrowLeft","ArrowRight"].includes(e.code))return;e.preventDefault();
    if(e.code==="Space"){if(e.type==="keydown"&&!e.repeat && !action.disabled)press();}
    else steer=e.type==="keyup"?0:e.code==="ArrowLeft"?-1:1;
  }
  host.addEventListener("keydown",key);host.addEventListener("keyup",key);
  r.y=r.x*.38;draw(ctx,r);ui();
  return ()=>{cancelAnimationFrame(frame);host.removeEventListener("keydown",key);host.removeEventListener("keyup",key);host.replaceChildren();};
}
