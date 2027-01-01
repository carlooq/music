// Take the last uninterrupted forward stroke. Positions are in board units
// (480 per board diameter), timestamps in ms. Resample before fitting slopes
// so frequency, event batching and stationary pointer-up duplicates don't bias them.
export function stroke(samples){
  const points=[]
  for(const p of samples){
    const prev=points.at(-1)
    if(prev&&prev.t===p.t)points.pop()
    points.push(p)
  }
  if(points.length<2)return null
  let first=0
  for(let i=1;i<points.length;i++){
    if(points[i].y>=points[first].y)first=i
  }
  const end=points.at(-1)
  let last=points.length-1
  while(last>first+1&&Math.hypot(end.x-points[last-1].x,end.y-points[last-1].y)<2)last--
  if(end.t-points[last].t>105)return null
  // Ignore a rest at the bottom, including a stationary finger with no move events.
  if(last-first>=2&&points[first+1].t-points[first].t>90)first++
  const start=points[first],duration=points[last].t-start.t
  const up=start.y-end.y
  if(duration<15||up<40||up/duration<.16)return null
  const window=Math.min(88,duration)
  let vx=0,vy=0,weight=0,i=first+1
  for(let k=0;k<=10;k++){
    const t=points[last].t-window*(1-k/10)
    while(i<last&&points[i].t<t)i++
    const a=points[i-1],b=points[i]
    const f=(t-a.t)/(b.t-a.t)
    vx+=(k-5)*(a.x+(b.x-a.x)*f)
    vy-=(k-5)*(a.y+(b.y-a.y)*f)
    weight+=(k-5)**2*window/10
  }
  const pace=.65*vy/weight+.35*up/duration
  if(pace<.18)return null
  const slope=.35*vx/weight/Math.max(.35,vy/weight)+.65*(end.x-start.x)/up
  return {pace,slope}
}

// Linear drag, with analytic time to cross the board plane (no frame steps).
// Gravity acts down. At the reference speed the sight compensates the drop.
const distance=1870,eye=500,gravity=9810,drag=.23
const flightTime=v=>-Math.log1p(-drag*distance/v)/drag
const travel=t=>-Math.expm1(-drag*t)/drag
const fall=t=>gravity*(t-travel(t))/drag
const reference=fall(flightTime(9400))
export function trajectory(aim,pace,slope){
  const delta=Math.log(pace/.96)
  // Smooth fine corrections near neutral while keeping full range for large gestures.
  const speed=9.4+2.35*Math.tanh(delta*(.28+.44*smooth(Math.abs(delta)/.6)))
  const time=flightTime(speed*1000)
  const lateral=distance*Math.tan(.09*Math.tanh(slope*(.32+.27*smooth(Math.abs(slope)/.45))))
  const errorY=fall(time)-reference
  const x=aim.x+lateral,y=aim.y+errorY
  const origin={x:22,y:59}
  function position(f){
    if(f>=1)return {x,y,scale:1}
    const t=f*time
    const z=speed*1000*travel(t)
    const scale=(eye+distance)/(eye+z)
    const X=origin.x+(x-origin.x)*z/distance
    const Y=origin.y+(aim.y-reference-origin.y)*z/distance+fall(t)
    return {x:X*scale,y:Y*scale,scale}
  }
  // The tail follows the tangent with a decaying pitch wobble.
  function pose(f){
    const t=time*f
    const dropSlope=gravity*travel(t)/(speed*1000*Math.exp(-drag*t))
    const pitch=(aim.y-reference-origin.y)/distance+dropSlope
    const wobble=.105*Math.sin(t*68)*Math.exp(-15*t)
    const angle=-.32-1.6*pitch+wobble+.74*(1-f)**2
    const depth=.34+.32*(1-f)+.06*Math.sin(f*Math.PI)+x*.00022
    return {angle,depth,spin:time*14+f*time*10}
  }
  return {x,y,errorY,errorX:lateral,time,speed,position,pose}
}

const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
// Time dilation belongs only to presentation. Track a point behind the tip,
// ease onto the impact, hold briefly, then pull back to the full board.
export function view(shot,elapsed,reduce=false){
  const duration=shot.time*(reduce?1000:3300)
  const age=Math.max(0,elapsed-duration)
  const phase=Math.min(1,Math.max(0,elapsed/duration))
  const f=reduce?phase:phase+.065*Math.sin(2*Math.PI*phase)
  const tip=shot.position(f)
  const pose=shot.pose(f)
  const hold=reduce?0:1-smooth((age-230)/370)
  const track=smooth(phase/.39)*hold
  const zoom=1+smooth(phase/.58)*hold*(1.12+.30*Math.sin(Math.PI*f))
  const lead=(1-smooth((f-.52)/.48))*78*pose.depth*tip.scale
  const panX=-track*zoom*(tip.x+Math.cos(pose.angle)*lead)
  const panY=-track*zoom*(tip.y+Math.sin(pose.angle)*lead)
  return {reduce,f,age,zoom,panX,panY,tip,pose,done:age>=(reduce?110:600)}
}

// Precision uses draw length for power. A visible, continuous sway shifts
// the launch axis. It depends only on elapsed time and the visit's dart count.
export const drawLength=105
export function handOffset(ms,count){
  const t=Math.max(0,ms)/1000
  const phase=t*4.85+1.23+count*2.4
  const amplitude=1+.64*(1-smooth(t/.48))+.85*smooth((t-1.6)/1.8)
  const breath=Math.sin(phase)
  return {
    x:amplitude*(10*breath+2.6*Math.sin(2.13*phase)),
    y:amplitude*(12*breath+2.8*Math.sin(phase*1.83+.4))
  }
}
export function measuredStroke(dx,up,ms,count){
  if(up<32)return null
  const offset=handOffset(ms,count)
  return {pace:.96*(up/drawLength)**1.85,slope:1.55*dx/up,offset}
}
export function fineAim(anchor,point){
  const x=anchor.x+.38*(point.x-anchor.x),y=anchor.y+.38*(point.y-anchor.y)
  const k=Math.min(1,198/Math.hypot(x,y))
  return {x:x*k,y:y*k}
}
