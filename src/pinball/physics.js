// Fixed 120 Hz clock shared by the table and the server replay.
// Input bits: left bat, right bat, plunger, nudge.
export const HZ=120, LIMIT=HZ*600;
// Slow the ball only. Controls, replay timestamps and mission clocks stay real-time.
const DT=.68/HZ, MAX_SPEED=945;
export const ranks=["Garażowy muzyk","Debiutant","Lokalna gwiazda","Radiowy przebój","Gwiazda festiwali","Platynowy artysta","Światowa gwiazda","Legenda muzyki"];
export const missions=[
  ["Guitar Solo","Traf w gryfy po bokach",5],
  ["Złota płyta","Rozświetl trzy winyle",3],
  ["Drum Solo","Traf w bębny",10],
  ["Koncert","Przejedź obie rampy",2],
  ["Rock Fever","Zdobądź 1200 pkt w 30 s",1200],
  ["World Tour","Gryf, winyl, bęben i rampa",4]
];
export const disks=[[113,152,23],[215,152,23],[164,222,25],[78,298,16],[250,298,16],[164,86,14]];
export const guitars=[[30,223,45,259],[298,223,283,259]];
export const slings=[[71,434,112,508,66,482],[257,434,216,508,262,482]];
export const rails=[
 [10,414,10,109,17,75,42,44,80,24,128,14,223,14,268,22,307,42,334,70,346,107,346,606],
 [322,605,322,115,311,88,286,70,262,64],
 [10,414,23,474,48,516,98,545],[322,414,305,474,280,516,230,545],

 [18,330,38,370,19,400],[310,330,290,370,309,400],
 ...slings.map(a=>[...a,...a.slice(0,2)])
];
export const ramps=[
 [45,192,42,125,66,89,101,63,128,60,136,82,113,102,78,120,67,182,88,216],
 [283,192,286,125,262,89,227,63,200,60,192,82,215,102,250,120,261,182,240,216]
];
export function pathPoint(path,t){
  const pos=Math.min(.999999,t)*(path.length/2-1),i=Math.floor(pos)*2,u=pos%1;
  return [path[i]+u*(path[i+2]-path[i]),path[i+1]+u*(path[i+3]-path[i+1])];
}
const round=x=>Math.round(x*10000)/10000;
const ball=(x,y,vx,vy)=>({x,y,vx,vy,hit:-99,slow:0});
export function create(){
  return {tick:0,points:0,reserve:3,balls:[],mask:0,charge:0,bats:[0,0],heat:0,tilt:0,
    cooldowns:{},combo:0,last:-500,multi:1,lights:0,ramps:0,mission:0,progress:0,seen:0,deadline:0,
    bonus:false,nextMulti:0,over:false,events:[]};
}
export function bat(side,p){
  const x=side?230:98,ang=.48-.96*p;
  return [x,545,round(x+(side?-1:1)*53*Math.cos(ang)),round(545+53*Math.sin(ang))];
}
function event(g,text,x=164,y=395){g.events.push({text,x,y});}
export const rank=g=>Math.min(7,Math.floor(g.points/4500)+Math.floor(g.mission/2));
function hit(g,b,kind,id,base){
  const key=kind*10+id;
  // A trapped ball cannot repeatedly collect the same target or mission.
  if(g.tick-b.hit<18 || g.tick<(g.cooldowns[key]||0))return;
  g.cooldowns[key]=g.tick+HZ;
  b.hit=g.tick;
  g.combo=g.tick-g.last<180?g.combo+1:1;
  g.last=g.tick;
  g.multi=g.combo>=14?5:g.combo>=9?3:g.combo>=5?2:1;
  const pts=base*g.multi;
  g.points+=pts;
  event(g,"+"+pts,b.x,b.y);
  if(kind===1)g.lights|=1<<id;
  if(kind===3)g.ramps|=1<<id;
  if(g.lights===7&&g.tick>=g.nextMulti&&g.balls.length===1){
    g.lights=0;g.nextMulti=g.tick+1800;
    g.balls.push(ball(113,64,70,180),ball(215,64,-70,180));
    event(g,"MULTIBALL ×3");
  }
  if(g.ramps===3&&!g.bonus){
    g.bonus=true;g.reserve++;event(g,"EXTRA BALL");
  }
  const m=g.mission%6;
  if(m===4){
    if(!g.deadline)g.deadline=g.tick+30*HZ;
    g.progress+=pts;
  }else if(m===5||m===kind){
    const flag=1<<(m===5?kind:id);
    if(m===0||m===2||!(g.seen&flag))g.progress++;
    g.seen|=flag;
  }
  if(g.progress>=missions[m][2]){
    event(g,missions[m][0]+" +750");
    g.points+=750;g.mission++;g.progress=g.seen=g.deadline=0;
  }
}
// Resolve a sphere against a capsule in the local velocity of its contact point.
function bounce(b,x,y,X,Y,r,restitution,kick=0,omega=0){
  const dx=X-x,dy=Y-y;
  const t=Math.max(0,Math.min(1,((b.x-x)*dx+(b.y-y)*dy)/(dx*dx+dy*dy||1)));
  const px=b.x-x-t*dx,py=b.y-y-t*dy,d2=px*px+py*py;
  if(d2>=(8+r)**2)return false;
  const d=Math.sqrt(d2)||.001,nx=px/d,ny=py/d;
  b.x+=nx*(8+r-d);b.y+=ny*(8+r-d);
  const vn=(b.vx+omega*dy*t)*nx+(b.vy-omega*dx*t)*ny;
  if(vn>=0)return false;
  const impulse=-(1+restitution)*vn+kick;
  b.vx+=impulse*nx;b.vy+=impulse*ny;
  return vn < -20;
}
function move(g,b,spin){
  if(b.track!=null){
    const t=(g.tick-b.enter)/130;
    [b.x,b.y]=pathPoint(ramps[b.track],t);
    // Blend in from the actual entry point instead of snapping to the rail.
    const blend=Math.max(0,1-t*6);
    b.x+=b.offsetX*blend;b.y+=b.offsetY*blend;
    if(t>=1){b.vx=(b.track?-1:1)*b.exitX;b.vy=b.exitY;b.track=null;}
    return;
  }
  b.vy+=830*DT;
  const speed=Math.sqrt(b.vx*b.vx+b.vy*b.vy);
  const drag=Math.min(.9996,(b.inPlay?MAX_SPEED:1600)/(speed||1));
  b.vx*=drag;b.vy*=drag;
  b.x+=b.vx*DT;b.y+=b.vy*DT;
  if(b.x>322&&b.y>547&&b.vy>0){b.y=547;b.vy=-1450;}
  // Once launched, a one-way gate keeps the ball out of the shooter lane.
  if(b.x<220)b.inPlay=true;
  if(b.inPlay)bounce(b,262,64,230,19,2,.58);
  for(let i=0;i<rails.length;i++){
    const a=rails[i];
    for(let j=0;j<a.length-2;j+=2){
      const sling=i>=rails.length-2&&j===0;
      if(bounce(b,a[j],a[j+1],a[j+2],a[j+3],3,.6,sling?85:0)&&sling)event(g,"",b.x,b.y);
    }
  }
  for(let i=0;i<2;i++){
    const p=ramps[i];
    if(b.vy<-95&&Math.abs(b.x-p[0])<19&&Math.abs(b.y-p[1])<7){
      b.offsetX=b.x-p[0];b.offsetY=b.y-p[1];
      b.exitX=round(100+Math.min(190,Math.abs(b.vx)*.47));
      b.exitY=round(170+Math.min(200,-b.vy*.23));
      b.track=i;b.enter=g.tick;hit(g,b,3,i,200);return;
    }
    if(bounce(b,...guitars[i],6,.62,90))hit(g,b,0,i,75);
    bounce(b,...bat(i,g.bats[i]),7,.32,0,spin[i]);
  }
  disks.forEach(([x,y,r],i)=>{
    if(bounce(b,x,y,x,y,r,.58,135))hit(g,b,i<3?1:2,i, i<3?60:40);
  });
  if((b.y<500||!g.bats.some(Boolean))&&b.vx*b.vx+b.vy*b.vy<320)b.slow++;else b.slow=0;
  if(b.slow>180){b.vx=b.x<164?85:-85;b.vy=-155;b.slow=0;}
  if(b.inPlay){
    const scale=Math.min(1,MAX_SPEED/(Math.sqrt(b.vx*b.vx+b.vy*b.vy)||1));
    b.vx*=scale;b.vy*=scale;
  }
  b.x=round(b.x);b.y=round(b.y);b.vx=round(b.vx);b.vy=round(b.vy);
}
export function step(g,mask){
  if(g.over)return;
  g.tick++;g.events.length=0;
  if(g.deadline&&g.tick>g.deadline){g.progress=g.deadline=0;event(g,"Rock Fever · ponów");}
  if(g.tick-g.last>=180)g.multi=1;
  g.heat=Math.max(0,g.heat-1);
  if((mask&8)&&!(g.mask&8)&&g.balls.length&&g.tilt<=g.tick){
    g.heat+=150;
    if(g.heat>330){g.tilt=g.tick+300;g.heat=0;event(g,"TILT!");}
    else for(const b of g.balls){b.vx+=b.x<164?80:-80;b.vy-=105;}
  }
  if(!g.balls.length){
    if(mask&4)g.charge=Math.min(100,g.charge+1);
    else if(g.charge){
      g.balls.push(ball(334,547,0,-1200-g.charge*3.5));g.charge=0;g.reserve--;g.combo=0;g.multi=1;
    }
  }
  const spin=g.bats.map((old,i)=>{
    const up=(mask&(1<<i))&&g.tilt<=g.tick;
    g.bats[i]=Math.max(0,Math.min(1,old+(up ? .125 : -.08)));
    return (g.bats[i]-old)*.96*HZ*(i?1:-1);
  });
  g.mask=mask;
  for(const b of g.balls)move(g,b,spin);
  for(let i=0;i<g.balls.length;i++)for(let j=0;j<i;j++){
    const a=g.balls[i],b=g.balls[j];
    if(a.track!=null||b.track!=null)continue;
    const dx=a.x-b.x,dy=a.y-b.y,d=Math.sqrt(dx*dx+dy*dy);
    if(d>0&&d<16){
      const nx=dx/d,ny=dy/d,v=Math.min(0,(a.vx-b.vx)*nx+(a.vy-b.vy)*ny);
      a.vx-=v*nx;a.vy-=v*ny;b.vx+=v*nx;b.vy+=v*ny;
      a.x+=nx*(16-d);a.y+=ny*(16-d);
    }
  }
  g.balls=g.balls.filter(b=>b.y<620&&b.y>0&&b.x>0&&b.x<360);
  if((!g.balls.length&&!g.reserve)||g.tick>=LIMIT)g.over=true;
}

export function replay(inputs){
  if(!Array.isArray(inputs)||inputs.length>LIMIT)return null;
  const g=create();
  let prev=-1;
  for(const item of inputs){
    if(!Number.isInteger(item)||item<0||item>=LIMIT*16)return null;
    const tick=Math.floor(item/16);
    if(tick<=prev)return null;
    while(g.tick<tick&&!g.over)step(g,g.mask);
    if(g.over)return null;
    step(g,item%16);prev=tick;
  }
  return g.over?g:null;
}
