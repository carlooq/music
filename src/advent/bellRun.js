// Fixed world coordinates, y grows upwards. Every player gets the same route.
const clamp = (x,a,b) => Math.max(a,Math.min(x,b));
export function newRun(){
  return {x:180,y:0,vx:0,vy:0,base:0,floor:0,best:0,points:0,combo:0,
    timer:0,buffer:0,grace:0,time:0,seed:201226,face:1,over:false,
    platforms:[{x:0,y:0,w:360,n:0}]};
}

export function extend(s){
  const list=s.platforms;
  while(list[0].y<s.base-125) list.shift();
  while(list.at(-1).y<s.base+550){
    const prev=list.at(-1), n=prev.n+1;
    s.seed=s.seed*16807%2147483647;
    const w=n%10===0?178:Math.max(76,144-n*1.1);
    // Bound the gap even at the narrowest part of the climb.
    const delta=(s.seed%2?1:-1)*(65+s.seed%94);
    const x=n===1?165:clamp(prev.x+prev.w/2+delta-w/2,9,351-w);
    list.push({x,y:n*58,w,n});
  }
}

export function tick(s,dir,dt){
  s.time+=dt;
  s.timer=Math.max(0,s.timer-dt);
  if(!s.timer)s.combo=0;
  s.grace-=dt;
  const grounded=s.floor!==null;
  if(dir)s.face=dir;
  if(dir)s.vx=clamp(s.vx+dir*(grounded?1450:890)*dt,-340,340);
  else s.vx=Math.sign(s.vx)*Math.max(0,Math.abs(s.vx)-(grounded?930:270)*dt);
  if(s.buffer>0 && (grounded||s.grace>0)){
    s.vy=456+Math.abs(s.vx)*.89;
    s.floor=null;
    s.buffer=s.grace=0;
  }
  s.buffer-=dt;
  s.x+=s.vx*dt;
  if(s.x<11||s.x>349){
    s.x=clamp(s.x,11,349);
    s.vx*=-.86;
    s.face=Math.sign(s.vx);
  }
  const old=s.y;
  s.vy-=1320*dt;
  s.y+=s.vy*dt;
  if(s.vy<=0){
    const p=s.platforms.find(p=>p.y<=old && p.y>=s.y && s.x>=p.x-6 && s.x<=p.x+p.w+6);
    if(p){
      s.y=p.y;
      s.vy=0;
      s.floor=p.n;
      const gain=p.n-s.best;
      if(gain>0){
        s.combo=gain>=2?s.combo+1:0;
        s.timer=s.combo?2.45:0;
        const bell=p.n%10===0;
        const award=gain*10+15*s.combo*gain+(bell?100:0);
        s.points+=award;
        s.best=p.n;
        s.flash={time:s.time,x:s.x,y:s.y,award,bell};
      }
    }else if(grounded){
      s.floor=null;
      s.grace=.085;
    }
  }
  const speed=Math.min(97,22+s.time*.68+s.best*.42);
  if(s.time>4)s.base+=speed*dt;
  s.base=Math.max(s.base,s.y-266);
  s.over=s.y<s.base-65;
  extend(s);
}
