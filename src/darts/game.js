// Millimetres on the board, positive Y down. Shared by artwork and scoring.
export const sectors=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5]
export const rings=[6.35,15.9,99,107,162,170]
export function score(x,y){
  const r=Math.hypot(x,y)
  if(r<=rings[0])return {label:'BULL',points:50,double:true}
  if(r<=rings[1])return {label:'25',points:25}
  if(r>rings[5])return {label:'Pudło',points:0}
  const index=Math.floor(Math.atan2(x,-y)*10/Math.PI+20.5)%20
  const n=sectors[index]
  const factor=r>=rings[4]?2:r>=rings[2]&&r<=rings[3]?3:1
  return {label:['','','D','T'][factor]+n,points:n*factor,double:factor===2}
}

// A straight stroke spanning 32% of the board diameter in 160 ms
// corresponds to the sight's calibration. No RNG or snapping to a ring.
export function launch(aim,dx,up,ms){
  const pace=up/Math.max(45,ms)
  const speed=9.4+3.1*Math.tanh((pace-.96)*.72)
  const distance=2.37-.5 // release ahead of the throw line
  const time=distance/speed, reference=distance/9.4
  const gravity=9810
  const x=aim.x+Math.max(-160,Math.min(160,dx/up*115))
  const y=aim.y+gravity*(time*time-reference*reference)/2
  // Project from behind the throwing hand. The tip follows a parabola.
  function position(f){
    const scale=2.37/(.5+distance*f)
    const drop=gravity*time*time/2
    return {x:(52*(1-f)+x*f)*scale,y:(86*(1-f)+y*f-drop*f*(1-f))*scale,scale}
  }
  return {x,y,errorY:y-aim.y,time,speed,position,hit:score(x,y)}
}
export const modes={training:'Trening',high:'15 lotek',301:'301',501:'501'}
export function fresh(mode){
  return {mode,remaining:Number(mode)||0,total:0,count:0,turn:[],best:0,bust:false,over:false}
}
export const turnSum=g=>g.turn.reduce((sum,d)=>sum+d.hit.points,0)
export function record(g,dart){
  if(g.over||g.bust||g.turn.length===3)return g
  const turn=[...g.turn,dart], count=g.count+1
  const {points,double}=dart.hit
  const x01=!!Number(g.mode)
  const left=g.remaining-points
  const bust=x01&&(left<0||left===1||(left===0&&!double))
  const over=x01?left===0&&!bust:g.mode==='high'&&count===15
  const total=bust?g.total-turnSum(g):g.total+points
  const best=!bust&&(over||turn.length===3)?Math.max(g.best,turnSum({turn})):g.best
  return {...g,turn,count,bust,over,total,best,remaining:x01?Number(g.mode)-total:0}
}
export function collect(g){
  return !g.over&&(g.bust||g.turn.length===3)?{...g,bust:false,turn:[]}:g
}
