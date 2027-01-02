import {rings,sectors} from './game.js'
import {colors,metals,standard} from './style.js'
import {gradient} from './board.js'

// The barrel foreshortens toward the board, while the flights keep their span.
export function dart(c,x,y,scale,angle,depth,spin,shade=false,style=standard){
  c.save()
  c.translate(x,y)
  c.rotate(angle)
  c.scale(scale,scale)
  const steel=gradient(c,0,-4,0,4,['#222933','#8e9ba8','#fff','#596775','#121825','#abb7c4','#424759'])
  const [,light,mid,dark]=colors[style.color]
  const [,base,glint,low]=metals[style.metal]
  const barrel=gradient(c,0,-5,0,5,[low,base,glint,base,low,'#111831',base])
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
  tube(27,34,1.4,4.6,barrel)
  tube(34,77,4.6,4.25,barrel)
  tube(77,83,4.25,2.4,barrel)
  const [,hi,accent,lo]=colors[style.shaft??style.color]
  tube(82,138,2.65,1.65,gradient(c,0,-2.5,0,2.5,[lo,hi,accent,lo]))
  for(let i=35;i<77;i+=3){
    if(style.grip===1&&i>44&&i<66)continue
    if(style.grip===2){
      poly([[i,-4.5],[i+1.4,-4.5],[i+5,4.3],[i+3.6,4.3]],low)
      continue
    }
    tube(i,i+1.25,4.6,4.6,'#08101ead')
    tube(i+1,i+1.42,4.6,4.6,glint)
  }
  for(const a of [38,44,68,74]){
    tube(a,a+2.6,4.7,4.7,mid)
    tube(a,a+.9,4.7,4.7,light)
  }
  for(const a of [80,83,86,111,113])tube(a,a+1.8,2.8,2.8,barrel)
  const wings=Array.from({length:4},(_,i)=>spin+i*Math.PI/2).sort((a,b)=>Math.cos(a)-Math.cos(b))
  for(const a of wings){
    const v=Math.sin(a)*(style.shape===1?12:19)
    const u=Math.cos(a)*16*Math.sqrt(1-depth*depth)/depth
    const color=gradient(c,110*depth,0,(148+u)*depth,v,[dark,mid,light,mid,dark])
    // Project the insignia with its fin so the artwork turns with the dart.
    const fin=(coords,fill)=>poly(coords.map(([x,y])=>[x+u*y,y*v]),fill)
    const outline=style.shape===2?[[108,0],[136,1.08],[157,.24],[150,0]]:[[108,0],[129,1],[149,.88],[157,.34],[154,0]]
    fin(outline,color)
    c.save()
    c.clip()
    fin([[108,0],[129,1],[149,.88],[130,.91],[115,0]],light)
    fin([[109,0],[154,0],[156,.26],[130,.27]],'#080d4c50')
    if(style.pattern===6){
      for(let j=0;j<4;j++)for(let k=0;k<6;k++){
        if((j+k)%2)continue
        const x=118+5*k,y=j*.22
        fin([[x,y],[x+5,y],[x+5,y+.22],[x,y+.22]],'#fff')
      }
    }else if(style.pattern===7){
      for(const h of [.07,.26])fin([[115,h],[128,h+.34],[136,h+.14],[151,h+.5],[136,h+.28],[128,h+.48]],'#fff')
    }else if(style.pattern===8){
      for(const [x,y] of [[124,.3],[134,.57],[144,.36]])fin([[x-5,y],[x-1,y+.06],[x,y+.24],[x+1,y+.06],[x+5,y],[x+1,y-.06],[x,y-.24],[x-1,y-.06]],'#fff6a6')
    }else if(style.pattern===9){
      for(const f of [-1,1])fin([[134,.42],[134+f*10,.42+f*.08],[134+f*6,.42+f*.33],[134+f*12,.42+f*.32]],'#fff')
    }else if(style.pattern===10){
      fin([[119,.12],[129,.6],[129,.24],[140,.84],[137,.4],[148,.62],[143,.07]],'#ff6c24')
      fin([[126,.09],[135,.51],[134,.2],[140,.34],[139,.09]],'#ffef88')
    }else if(style.pattern===0){
      fin([[115,.09],[132,.6],[130,.34],[147,.82],[138,.38],[141,.4]],'#fff')
    }else if(style.pattern===1){
      for(const x of [120,128,136])fin([[x,.06],[x+10,.53],[x+14,.51],[x+4,.06]],'#fff')
    }else if(style.pattern===3){
      for(let i=0;i<7;i++){
        const x=123+i*3.4,h=[.26,.4,.29,.72,.44,.55,.31][i]
        fin([[x,.1],[x,h],[x+2,h],[x+2,.1]],'#fff')
      }
    }else if(style.pattern===4){
      fin([[121,.4],[129,.29],[134,.81],[139,.34],[150,.61],[144,.14],[128,.14]],'#ffe276')
      fin([[129,.12],[144,.12],[143,.06],[130,.06]],'#fff')
    }else if(style.pattern===5){
      fin([[116,.09],[131,.3],[127,.74],[135,.44],[147,.78],[140,.36],[153,.14],[136,.21],[131,.06]],'#fff')
      fin([[130,.28],[135,.4],[140,.3],[135,.19]],dark)
    }else if(style.pattern===2){
      fin([[120,.14],[133,.76],[148,.36],[137,.08]],'#fff')
      fin([[128,.22],[134,.57],[142,.34],[136,.18]],dark)
    }
    c.restore()
    poly([[109,0],[154,0],[154,.75],[109,.75]],light)
  }
  c.restore()
}

export function paintDarts(canvas,turn,aim,view,style=standard){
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
    dart(c,d.x,d.y+1,1,angle+.78,.42,spin,true,style)
    c.restore()
    dart(c,d.x,d.y,1,angle+swing,depth,spin,false,style)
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
      dart(c,x,y+1+135*(1-f),1,angle+.78,.42,spin,true,style)
      c.restore()
    }
    if(!view.reduce&&f>.12&&f<.94){
      c.save();c.translate(x,y);c.rotate(angle);c.scale(scale,scale)
      c.globalAlpha=.48*Math.sin(f*Math.PI)
      for(const side of [-1,1]){
        c.strokeStyle=gradient(c,70*depth,0,230*depth,0,[colors[style.color][1]+'00',colors[style.color][1],colors[style.color][1]+'00'])
        c.lineWidth=.85;c.beginPath();c.moveTo(70*depth,side*3);c.lineTo(230*depth,side*11);c.stroke()
      }
      c.restore()
    }
    dart(c,x,y,scale,angle,depth,spin,false,style)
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
