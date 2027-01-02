import {rings,sectors} from './game.js'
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

export function paintDarts(canvas,turn,aim,view){
  const c=canvas.getContext('2d')
  // Render in screen space so the flights can cross the edge of the
  // magnified board and remain sharp while the camera moves.
  const s=canvas.width/480
  c.setTransform(s,0,0,s,240*s,240*s)
  c.clearRect(-240,-240,480,480)
  c.save()
  const {zoom=1,panX=0,panY=0}=view||{}
  c.translate(panX,panY);c.scale(zoom,zoom)
  const flying=view&&view.f<1
  turn.forEach((d,i)=>{
    const age=view&&!flying&&i===turn.length-1?view.age:1000
    const {angle,depth,spin}=d.pose(1)
    if(age<500&&!view.reduce)illuminate(c,d,age,view.kind)
    const swing=view?.reduce?0:.13*Math.exp(-age/86)*Math.sin(age/16)
    c.save();c.globalAlpha=.28
    dart(c,d.x,d.y+1,1,angle+.78,.42,spin,true)
    c.restore()
    dart(c,d.x,d.y,1,angle+swing,depth,spin)
    if(age<600&&view.training){
      const x=d.x-d.errorX,y=d.y-d.errorY
      c.save()
      c.globalAlpha=Math.min(1,(600-age)/140)
      for(const [color,width] of [['#041833',2.4],['#70f6ff',1.1]]){
        c.strokeStyle=color;c.lineWidth=width
        c.beginPath();c.arc(x,y,4,0,Math.PI*2);c.stroke()
        if(Math.hypot(d.errorX,d.errorY)>5){
          c.setLineDash([2,2])
          c.beginPath();c.moveTo(x,y);c.lineTo(d.x,d.y);c.stroke()
          c.setLineDash([])
        }
      }
      c.restore()
    }
    if(age<320&&!view.reduce){
      c.strokeStyle='rgba(180,240,255,'+.8*(1-age/320)+')'
      c.lineWidth=.85
      c.beginPath();c.arc(d.x,d.y,3+age*.042,0,2*Math.PI);c.stroke()
    }
  })
  if(flying){
    const {tip:{x,y,scale},pose:{angle,depth,spin},f}=view
    if(f>.8){
      c.save();c.globalAlpha=.28*((f-.8)*5)**2
      dart(c,x,y+1+135*(1-f),1,angle+.78,.42,spin,true)
      c.restore()
    }
    if(!view.reduce&&f>.12&&f<.94){
      c.save();c.translate(x,y);c.rotate(angle);c.scale(scale,scale)
      c.globalAlpha=.48*Math.sin(f*Math.PI)
      for(const side of [-1,1]){
        c.strokeStyle=gradient(c,70*depth,0,230*depth,0,["#90edff00","#95edff","#75eaff00"])
        c.lineWidth=.85;c.beginPath();c.moveTo(70*depth,side*3);c.lineTo(230*depth,side*11);c.stroke()
      }
      c.restore()
    }
    dart(c,x,y,scale,angle,depth,spin)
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
  c.restore()
}

function illuminate(c,d,age,kind){
  const special=['checkout','maximum','t20','bull'].includes(kind)
  const color=kind==='bust'?'#ff5368':special?'#ffd36a':kind==='triple'?'#ce95ff':'#55eaff'
  const t=age/500
  c.save()
  c.globalAlpha=(1-t)**2
  c.strokeStyle=color;c.fillStyle=color
  const label=d.hit.label
  if(label==='BULL'||/^[DT]/.test(label)){
    c.beginPath()
    if(label==='BULL')c.arc(0,0,rings[0],0,Math.PI*2)
    else{
      const k=label[0]==='D'?4:2
      const a=(sectors.indexOf(Number(label.slice(1)))-5)*Math.PI/10,h=Math.PI/20
      c.arc(0,0,rings[k+1],a-h,a+h)
      c.arc(0,0,rings[k],a+h,a-h,true)
      c.closePath()
    }
    c.lineWidth=1.25;c.shadowBlur=14;c.shadowColor=color;c.stroke()
    c.shadowBlur=0;c.globalAlpha*=.45;c.fill()
  }
  c.translate(d.x,d.y)
  const count=special?24:kind==='double'||kind==='triple'?14:5
  c.globalAlpha=(1-t)**1.5
  for(let i=0;i<count;i++){
    const a=2.4*i,r=3+(1-(1-t)**3)*(8+count*(.5+(i*17%11)/9))
    const y=15*t*t
    c.lineWidth=i%3 ? .8:1.4
    c.beginPath();c.moveTo(r*Math.cos(a),r*Math.sin(a)+y)
    c.lineTo((r+6*(1-t))*Math.cos(a),(r+6*(1-t))*Math.sin(a)+y);c.stroke()
  }
  c.restore()
}

export function loupe(canvas,face,{x,y}){
  const c=canvas.getContext('2d'),size=canvas.width,k=face.width/480
  c.drawImage(face,(x+216)*k,(y+216)*k,48*k,48*k,0,0,size,size)
  c.save();c.translate(size/2,size/2)
  for(const [color,width] of [['#021126',7],['#75faff',3]]){
    c.strokeStyle=color;c.lineWidth=width;c.beginPath()
    for(let i=0;i<4;i++){c.moveTo(13,0);c.lineTo(64,0);c.rotate(Math.PI/2)}
    c.stroke()
  }
  c.fillStyle='white';c.beginPath();c.arc(0,0,5,0,2*Math.PI);c.fill();c.restore()
}
