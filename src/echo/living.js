// Use world distances for reactions: revisiting a tile never rerolls its plants.
export function meadow(c,t,g,time,cam,width){
  if(t.surface===2)return
  const mineral=t.surface===3
  const breeze=g.level===2?6:2
  c.save()
  c.translate(t.x,t.y)
  const step=mineral?55:57
  for(let i=0;i<t.w/step;i++){
    const x=12+i*step+7*Math.sin(t.x+i*23)
    if(x>t.w-9 || x+t.x<cam-22 || x+t.x>cam+width+22)continue
    const distance=g.x-t.x-x
    const pressure=Math.max(0,1-Math.abs(distance-7)/40)*Math.max(0,1-Math.abs(t.y-g.y)/24)
    const wind=Math.sin(time*2.7+x*.032)*breeze
    const height=7+6*Math.cos(i*13.9+t.x)+3*(g.beat||0)
    if(mineral){
      c.globalAlpha=.55+.4*Math.sin(time*3+i)
      c.fillStyle='#beffff'
      c.beginPath();c.moveTo(x-3,1);c.lineTo(x+2,-height);c.lineTo(x+3,1);c.fill()
      continue
    }
    for(let j=-1;j<=1;j++){
      const bend=wind+j*6+pressure*12
      const h=(height+4-j*j*3)*(1-pressure*.84)
      c.fillStyle=(g.level===2?['#a75322','#df9135','#fbd369']:['#486922','#91af33','#cde85e'])[j+1]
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
    for(let i=0;i<(g.sparse?38:85);i++){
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

// A small, deterministic spray. No simulation or random allocation per particle.
const materials=[
  ['#55762b','#e2f693','#9bb949'],['#98847e','#ffebbd','#dab993'],
  ['#9a552b','#ffdf97','#e9a155'],['#8e66de','#e5ffff','#51e4ff']
]
const autumn=['#b53d18','#ffe58c','#ff921a']
export function contactEffects(c,g){
  c.save()
  for(const {kind,tick,x,y,surface} of g.contacts){
    const small=kind==='foot'||kind==='slide'
    const wet=g.level===1
    const leaf=!wet&&(surface===0||g.level===2)
    const colors=g.level===2?autumn:materials[surface]
    const age=Math.max(0,g.ticks-tick)
    const life=small?29:57
    if(age>=life)continue
    for(let i=0;i<(small?4:14);i++){
      const n=(tick*13+i*37)%101/101
      const t=age/(life*(1-.28*n))
      if(t>=1)continue
      const scatter=kind==='land'?((i%2)*2-1):-1
      const dx=scatter*(.25+n)*(small?40:76)
      const height=(small?17:45)*(.24+(i*19%31)/40)
      const r=(small?2:3.6)*(1+n)
      c.save()
      c.translate(x+dx*t-5,y-2-4*height*t*(1-t))
      c.rotate(scatter*(n*6+t*(leaf?8:3)))
      c.globalAlpha=Math.min(.94,3*(1-t))
      c.fillStyle=wet?'#b4e6ffc4':colors[i%3]
      if(leaf){
        c.scale(1,.28+.72*Math.abs(Math.cos(t*7+n)))
        c.beginPath();c.moveTo(-r,0);c.quadraticCurveTo(0,-r,r,0)
        c.quadraticCurveTo(0,r,-r,0);c.fill()
        c.fillStyle=colors[1]
        c.beginPath();c.moveTo(-r,0);c.quadraticCurveTo(0,-r,r,0);c.fill()
      }else if(wet){
        c.beginPath();c.ellipse(0,0,r*.39,r*.75,0,0,7);c.fill()
      }else{
        c.fillRect(-r,0,r*1.6,surface===2?1.4:r*.69)
      }
      c.restore()
    }
  }
  c.restore()
}

export function lightBolt(c,shot,tiles,glow){
  const {x,y,trail}=shot
  const floor=tiles.find(t=>x>=t.x&&x<=t.x+t.w)
  c.save()
  c.globalCompositeOperation='lighter'
  if(floor && Math.abs(y-floor.y)<115){
    c.save()
    c.beginPath();c.rect(floor.x,floor.y-6,floor.w,24);c.clip()
    c.translate(x,floor.y);c.scale(1,.22)
    c.globalAlpha=1-Math.abs(y-floor.y)/115
    glow(0,0,91,'#52dcecba')
    c.restore()
  }
  glow(x,y,52,'#34caff9a')
  c.lineCap='round'
  for(let i=trail.length-1;i>=0;i--){
    const a=trail[i],b=trail[i-1]||shot
    c.lineWidth=(10-i)*1.6
    c.strokeStyle='#1bb1ee88'
    c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke()
    c.lineWidth=(10-i)*.65;c.strokeStyle='#99fffcca';c.stroke()
  }
  c.translate(x,y)
  c.rotate(Math.atan2(y-trail[0].y,x-trail[0].x))
  c.fillStyle='white'
  c.beginPath();c.ellipse(0,0,13,6,0,0,7);c.fill()
  c.restore()
}
