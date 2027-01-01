import {gradient} from './board.js'

// The barrel foreshortens toward the board, while the flights keep their span.
export function dart(c,x,y,scale,angle,depth,spin,shade=false){
  c.save()
  c.translate(x,y)
  c.rotate(angle)
  c.scale(scale,scale)
  const steel=gradient(c,0,-4,0,4,['#222933','#8e9ba8','#fff','#596775','#121825','#abb7c4','#424759'])
  function poly(points,fill){
    c.beginPath()
    for(const [u,v] of points)c.lineTo(u*depth,v)
    c.closePath()
    c.fillStyle=shade?'#02081a':fill;c.fill()
  }
  function tube(l,r,a,b,color){
    poly([[l,-a],[r,-b],[r,b],[l,a]],color)
  }
  tube(0,30,.25,1.3,steel)
  tube(27,34,1.4,3.8,steel)
  tube(34,77,3.8,3.55,steel)
  tube(77,83,3.55,2,steel)
  tube(82,138,2.1,1.35,gradient(c,0,-2,0,2,['#172539','#83efff','#006eba','#041333']))
  for(let i=35;i<77;i+=2){
    tube(i,i+1.15,3.85,3.85,i%10===5?'#009edc':'#151c25')
    tube(i+1,i+1.36,3.85,3.85,'#f3fbff96')
  }
  for(const a of [80,83,86,111,113])tube(a,a+1.8,2.3,2.3,steel)
  const wings=Array.from({length:4},(_,i)=>spin+i*Math.PI/2).sort((a,b)=>Math.cos(a)-Math.cos(b))
  for(const a of wings){
    const v=Math.sin(a)*16
    const u=Math.cos(a)*14*Math.sqrt(1-depth*depth)/depth
    const color=gradient(c,110*depth,0,(148+u)*depth,v,['#001133','#07488c','#00b9fc','#0054a4','#071733'])
    poly([[108,0],[129+u,v],[149+u,v*.88],[157+u*.36,v*.34],[154,0]],color)
    poly([[113,0],[129+u,v],[132+u,v*.99],[119,0]],'#a6f5ff')
    poly([[128,0],[144+u,v*.92],[149+u,v*.88],[137+u*.25,v*.3],[146+u*.3,v*.35]],'#e3faff')
    poly([[109,0],[154,0],[154,.65],[109,.65]],'#89cdef')
  }
  c.restore()
}

export function paintDarts(canvas,turn,aim,flight,f,age){
  const c=canvas.getContext('2d')
  const s=canvas.width/480
  c.setTransform(s,0,0,s,240*s,240*s)
  c.clearRect(-240,-240,480,480)
  turn.forEach((d,i)=>{
    const swing=i===turn.length-1 ? .17*Math.exp(-age/80)*Math.sin(age/17):0
    const theta=-.65+d.y*.001+swing
    const spin=i*1.3+d.speed
    c.save();c.globalAlpha=.38
    dart(c,d.x,d.y+1,1,theta+.78,.42,spin,true)
    c.restore()
    dart(c,d.x,d.y,1,theta,.34+d.x*.00054,spin)
  })
  if(flight){
    const {x,y,scale}=flight.position(f)
    dart(c,x,y,scale,-.65+flight.y*.001+(1-f)*1.45,.34+flight.x*.00054+.34*(1-f),flight.speed+turn.length*1.3+(1-f)*2)
  }else if(aim){
    c.save();c.translate(aim.x,aim.y)
    for(const [w,color] of [[3.5,'#021126'],[1.65,'#5cf5ff']]){
      c.strokeStyle=color;c.lineWidth=w
      c.beginPath();c.arc(0,0,12,0,2*Math.PI)
      for(let j=0;j<4;j++){
        c.moveTo(6,0);c.lineTo(18,0);c.rotate(Math.PI/2)
      }
      c.stroke()
    }
    c.fillStyle='white';c.beginPath();c.arc(0,0,1.9,0,Math.PI*2);c.fill()
    c.restore()
  }
}
