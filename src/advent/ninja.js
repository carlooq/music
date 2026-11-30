import {currentPlayer, saveNinja, watchNinja} from "./scores.js";

const W=360,H=390;
const colors=["#ce8648","#ff9c34","#f55665","#46cad1"];
function contact(a,b,o){
  const dx=b.x-a.x,dy=b.y-a.y,len=dx*dx+dy*dy;
  if(len<1)return null;
  const t=Math.max(0,Math.min(1,((o.x-a.x)*dx+(o.y-a.y)*dy)/len));
  return Math.hypot(a.x+t*dx-o.x,a.y+t*dy-o.y)<=o.r ? t : null;
}
function drawItem(c,o){
  c.save();c.translate(o.x,o.y);c.rotate(o.angle);
  function circle(x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();}
  function line(x,y,a,b,color,w){c.strokeStyle=color;c.lineWidth=w;c.lineCap="round";c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke();}
  if(o.kind===0){
    line(-12,-4,12,-4,colors[0],8);line(0,4,-8,15,colors[0],8);line(0,4,8,15,colors[0],8);circle(0,0,9,colors[0]);circle(0,-12,9,colors[0]);
    circle(-3,-14,1.3,"#fff4cf");circle(3,-14,1.3,"#fff4cf");circle(0,-2,2,"#e84f53");circle(0,4,2,"#ffeda1");
  } else if(o.kind===1){
    circle(0,1,16,colors[1]);circle(-5,-4,3,"#ffcc7c");line(0,-14,8,-19,"#63bd73",5);
  } else if(o.kind===2){
    c.beginPath();c.moveTo(5,16);c.lineTo(5,-9);c.arc(-2,-9,7,0,-Math.PI,true);c.strokeStyle="#fff3dc";c.lineWidth=8;c.lineCap="round";c.stroke();
    for(let i=0;i<3;i++)line(2,-6+i*9,8,-3+i*9,colors[2],3);
  } else{
    circle(0,2,17,colors[3]);line(-13,6,13,6,"#d4f4ed",3);circle(-6,-4,3,"#edffff");c.fillStyle="#e9bd68";c.fillRect(-5,-18,10,5);c.strokeStyle="#e9bd68";c.lineWidth=2;c.beginPath();c.arc(0,-20,4,0,Math.PI*2);c.stroke();
  }
  c.restore();
}
export function mountNinja(host,test){
  host.innerHTML='<section class="ninja"><p>Przetnij słodycze jednym ruchem. Pierwsze trafienie daje 10 pkt, drugie 20, kolejne do 50. Szklana bombka zabiera 25 pkt i przerywa combo.</p><div class="ninja-hud"><b></b><span></span></div><canvas aria-label="Plansza: przeciągaj palcem lub myszą przez słodycze"></canvas><p class="ninja-note" role="status"></p><button class="back ninja-start">Rozpocznij rundę</button> <button class="back ninja-retry" hidden>Ponów zapis</button><details class="pair-ranking"><summary>Najlepsze wyniki · Top 20</summary><ol></ol></details></section>';
  const get=s=>host.querySelector(s),cv=get("canvas"),c=cv.getContext("2d"),start=get(".ninja-start"),note=get(".ninja-note"),retry=get(".ninja-retry");
  const scale=Math.min(3,window.devicePixelRatio||1);cv.width=W*scale;cv.height=H*scale;c.scale(scale,scale);
  let objs=[],bits=[],trail=[],phase="ready",score=0,combo=0,best=0,time=0,wave=0,frame,last,uid,turn=0,dead=false,stroke=null,pop=null;
  function paint(){
    const bg=c.createLinearGradient(0,0,0,H);bg.addColorStop(0,"#102d40");bg.addColorStop(1,"#16453d");c.fillStyle=bg;c.fillRect(0,0,W,H);
    for(let i=0;i<48;i++){c.fillStyle="#e7fffc77";c.fillRect((i*73)%W,(i*47+time*(7+i%4))%H,2,2);}
    c.strokeStyle="#617970";c.beginPath();c.moveTo(0,6);c.quadraticCurveTo(180,38,360,6);c.stroke();
    for(let i=0;i<12;i++){c.fillStyle=["#ffd76c","#ed738c","#65d8d2"][i%3];c.beginPath();c.arc(i*32,8+14*Math.sin(i*Math.PI/11),3,0,7);c.fill();}
    objs.forEach(o=>drawItem(c,o));for(const p of bits){c.fillStyle=p.color;c.fillRect(p.x,p.y,4,4);}
    if(trail.length>1){c.beginPath();trail.forEach((p,i)=>i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));c.strokeStyle="#ffdf87";c.lineWidth=4;c.lineCap="round";c.stroke();}
    if(pop){c.fillStyle="#fff0b0";c.font="bold 20px system-ui";c.textAlign="center";c.fillText(pop.text,Math.max(58,Math.min(W-58,pop.x)),Math.max(40,pop.y));}
    get(".ninja-hud b").textContent=score+" pkt";get(".ninja-hud span").textContent=Math.ceil(45-time)+" s";
  }
  function launch(){
    const center=100+Math.random()*160,n=time>13?4:3;
    const hazard=Math.random()<(time>13 ? .52 : .25)?Math.floor(Math.random()*n):-1;
    for(let i=0;i<n;i++){const x=center+(i-(n-1)/2)*41;objs.push({x,y:H+22+i*4,vx:(W/2-x)*.24+(Math.random()-.5)*53,vy:-387-Math.random()*83,angle:0,spin:(Math.random()-.5)*3,kind:i===hazard?3:Math.floor(Math.random()*3),r:17});}
  }
  async function submit(){
    const token=turn;retry.hidden=true;
    if(!uid){note.textContent+=" Zaloguj się, aby zapisywać rekordy.";return;}
    try{const b=await saveNinja(uid,score,test);if(!dead&&token===turn)note.textContent="Wynik: "+score+" pkt · Najlepsze combo: ×"+best+" · Rekord: "+b+" pkt";}
    catch{if(!dead&&token===turn){note.textContent="Nie udało się zapisać wyniku: "+score+" pkt.";retry.hidden=false;}}
  }
  function release(){stroke=null;combo=0;}
  function tick(now){
    const dt=Math.min(.05,(now-last)/1000);last=now;time=Math.min(45,time+dt);wave-=dt;
    if(wave<=0){launch();wave=1.65-time*.009;}
    for(const o of objs){o.vy+=410*dt;o.x+=o.vx*dt;o.y+=o.vy*dt;o.angle+=o.spin*dt;}
    objs=objs.filter(o=>o.y<H+60||o.vy<0);
    for(const p of bits){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=300*dt;p.life-=dt;}
    bits=bits.filter(p=>p.life>0);trail=trail.filter(p=>now-p.at<145);
    if(pop && now-pop.at>510)pop=null;
    paint();if(time>=45){phase="over";release();start.hidden=false;start.textContent="Zagraj ponownie";note.textContent="Wynik: "+score+" pkt · Najlepsze combo: ×"+best;submit();return;}
    frame=requestAnimationFrame(tick);
  }
  function point(e){const box=cv.getBoundingClientRect();return {x:(e.clientX-box.left)*W/box.width,y:(e.clientY-box.top)*H/box.height,at:performance.now()};}
  cv.onpointerdown=e=>{if(phase!=="play"||!e.isPrimary||e.button!==0)return;cv.setPointerCapture(e.pointerId);stroke=point(e);trail=[stroke];combo=0;};
  cv.onpointermove=e=>{
    if(!stroke||!e.isPrimary||phase!=="play")return;
    const b=point(e),a=stroke;stroke=b;trail.push(b);if(b.at-a.at>210)combo=0;
    const hits=objs.map(o=>({o,t:contact(a,b,o)})).filter(h=>h.t!==null).sort((h,k)=>h.t-k.t);
    for(const {o} of hits){
      objs.splice(objs.indexOf(o),1);
      const penalty=o.kind===3;
      combo=penalty?0:combo+1;best=Math.max(best,combo);
      const gain=penalty?-25:10*Math.min(5,combo);score=Math.max(0,score+gain);
      pop={x:o.x,y:o.y-22,text:penalty?"Bombka! −25":(combo>1?"×"+combo+"  ":"")+"+"+gain,at:b.at};
      for(let i=0;i<10;i++)bits.push({x:o.x,y:o.y,vx:(Math.random()-.5)*155,vy:-95+Math.random()*105,life:.35+Math.random()*.23,color:i%3?colors[o.kind]:"#fff1d2"});
    }
  };
  cv.onlostpointercapture=release;cv.onpointercancel=release;
  cv.onpointerup=e=>{if(e.isPrimary){cv.onpointermove(e);release();}};
  start.onclick=()=>{
    if(phase!=="pause"){turn++;time=score=best=wave=0;uid=currentPlayer();objs=[];bits=[];trail=[];pop=null;retry.hidden=true;}
    phase="play";start.hidden=true;note.textContent="";last=performance.now();frame=requestAnimationFrame(tick);
  };
  function visibility(){if(document.hidden&&phase==="play"){cancelAnimationFrame(frame);release();phase="pause";start.hidden=false;start.textContent="Wznów rundę";}}
  document.addEventListener("visibilitychange",visibility);retry.onclick=submit;
  const list=get("ol");list.textContent="Ładowanie wyników…";
  const stop=watchNinja(test,rows=>{list.replaceChildren();let place=0;rows.forEach((r,i)=>{
    if(!i||r.score!==rows[i-1].score)place=i+1;const li=document.createElement("li");li.value=place;li.textContent=r.name+" · "+r.score+" pkt";list.append(li);
  });if(!rows.length)list.textContent="Pierwszy wynik czeka na Ciebie.";},()=>{list.textContent="Nie udało się pobrać rankingu.";});
  paint();return ()=>{dead=true;cancelAnimationFrame(frame);stop();document.removeEventListener("visibilitychange",visibility);host.replaceChildren();};
}
