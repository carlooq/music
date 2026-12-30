// Use world distances for reactions: revisiting a tile never rerolls its plants.
export function meadow(c,t,g,time,cam,width){
  if(t.surface===2)return
  const mineral=t.surface===3
  const breeze=g.level===2?6:2
  c.save()
  c.translate(t.x,t.y)
  const step=mineral?55:29
  for(let i=0;i<t.w/step;i++){
    const x=12+i*step+7*Math.sin(t.x+i*23)
    if(x>t.w-9 || x+t.x<cam-22 || x+t.x>cam+width+22)continue
    const distance=g.x-t.x-x
    const pressure=Math.max(0,1-Math.abs(distance-7)/40)*Math.max(0,1-Math.abs(t.y-g.y)/24)
    const wind=Math.sin(time*2.7+x*.032)*breeze
    const height=7+6*Math.cos(i*13.9+t.x)
    if(mineral){
      c.globalAlpha=.55+.4*Math.sin(time*3+i)
      c.fillStyle='#beffff'
      c.beginPath();c.moveTo(x-3,1);c.lineTo(x+2,-height);c.lineTo(x+3,1);c.fill()
      continue
    }
    for(let j=-1;j<=1;j++){
      const bend=wind+j*6+pressure*12
      const h=(height+4-j*j*3)*(1-pressure*.84)
      c.fillStyle=['#486922','#91af33','#cde85e'][j+1]
      c.beginPath();c.moveTo(x-2,1);c.quadraticCurveTo(x,-h*.83,x+bend,-h)
      c.quadraticCurveTo(x+3,-h*.5,x+2,1);c.fill()
    }
  }
  c.restore()
}

function butterflies(c,t,g,time){
  for(let i=0;i<3;i++){
    const start=t.x+t.w*(.39+i*.18)
    const d=Math.max(0,g.x-start+132)
    if(d>440)continue
    const flight=1-Math.exp(-d/110)
    const phase=time*2.3+i*8
    const x=start+flight*(120+24*i)+Math.sin(phase)*16
    const y=t.y-18-6*Math.cos(phase)-flight*(104+44*i)
    const angle=Math.sin(phase*6)
    c.save()
    c.globalAlpha=Math.min(1,(440-d)/100)
    c.translate(x,y)
    c.rotate(.36*Math.sin(phase)+flight*.47)
    c.scale(.27+.73*Math.abs(angle),1)
    for(const side of [-1,1]){
      c.fillStyle=['#82ecfc','#ffaf61','#efadff'][i]
      c.beginPath();c.ellipse(side*5,-3,4,8,side*.73,0,7);c.fill()
      c.fillStyle='#fff9bb'
      c.beginPath();c.ellipse(side*3,3,3,4,-side*.6,0,7);c.fill()
    }
    c.restore()
  }
}

export function atmosphere(c,g,cam,width,time){
  c.save()
  if(g.level===0){
    for(const t of g.tiles)if(t.surface===0&&t.x<cam+width&&t.x+t.w>cam)butterflies(c,t,g,time)
  }else if(g.level===1){
    c.strokeStyle='#c2deff55'
    c.lineWidth=1
    c.beginPath()
    for(let i=0;i<85;i++){
      const x=cam+(20000+i*317-g.x*.72-time*96)%(width+40)
      const y=(i*167+time*(416+31*(i%6)))%670-55
      c.moveTo(x,y);c.lineTo(x-3,y+11+i%8)
    }
    c.stroke()
  }else if(g.level===3){
    for(let i=0;i<13;i++){
      const x=cam+(20000+i*453-g.x*.61)%width
      const f=(time*.58+i*.32)%1
      if(f<.78){
        c.fillStyle='#a1faffac'
        c.beginPath();c.ellipse(x,453*(f/.78)**2,1.35,2+5*f,0,0,7);c.fill()
      }else{
        const r=(f-.78)/.22
        c.strokeStyle='#a1faff';c.globalAlpha=(1-r)*.74
        c.beginPath();c.ellipse(x,454,34*r,6*r,0,0,7);c.stroke()
        c.globalAlpha=1
      }
    }
  }
  c.restore()
}

// A shallow sag in the ropes carries the runner's weight across the span.
export function ropes(c,t,g,time){
  const u=Math.max(0,Math.min(1,(g.x-t.x)/t.w))
  const pull=Math.sin(Math.PI*u)*Math.max(0,1-Math.abs(t.y-g.y)/36)
  const sway=2*Math.sin(time*3+t.x)+pull*11
  c.save()
  c.translate(t.x,t.y)
  for(const [color,w] of [['#301729',6],['#bc8145',3],['#fad374',1]]){
    c.strokeStyle=color;c.lineWidth=w
    c.beginPath();c.moveTo(20,21)
    c.quadraticCurveTo(t.w*(.5+.12*(u-.5)),146+sway,t.w-20,21);c.stroke()
  }
  c.restore()
}
