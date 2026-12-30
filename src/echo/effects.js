import {palettes,shoreline,pierLine} from './artDirection.js'

const clamp=x=>Math.min(1,Math.max(0,x))
const tau=Math.PI*2
export function colourReturn(g){
  const latest=g.notes.reduce((tick,n)=>Math.max(tick,n.taken||0),0)
  return .73+.34*(g.collected-(latest?1-clamp((g.ticks-latest)/55):0))/g.notes.length
}

// Articulated wings pivot at the staff of the note. Cache the three masks
// once so feather tips remain translucent even when the wings fold.
export function splitNote(atlas){
  const parts=[]
  for(const path of ['M0 0 H134 V160 L116 175 H0Z','M210 0H300V183H163V151L204 125Z',null]){
    const layer=document.createElement('canvas')
    layer.width=300;layer.height=294
    const c=layer.getContext('2d')
    if(path)c.clip(new Path2D(path))
    c.drawImage(atlas,300,288,300,294,0,0,300,294)
    if(!path){
      c.globalCompositeOperation='destination-out'
      for(const wing of parts)c.drawImage(wing,0,0)
    }
    parts.push(layer)
  }
  return parts
}
export function flyingNote(c,parts,n,time,beat,glow){
  const phase=time*11+n.x*.03
  const y=n.y+Math.sin(phase*.5)*3
  glow(n.x,y,41+beat*10,'#ffdb6c98')
  c.save()
  c.translate(n.x,y);c.scale(.196,.196);c.translate(-150,-148)
  for(let i=0;i<2;i++){
    const x=i?186:137
    c.save()
    c.translate(x,145)
    c.rotate((i?1:-1)*.34*Math.sin(phase))
    c.scale(1,.82+.18*Math.cos(phase))
    c.drawImage(parts[i],-x,-145)
    c.restore()
  }
  c.drawImage(parts[2],0,0)
  c.restore()
}

export function collectDust(c,g,cam,width,frame,glow,orb){
  const destX=cam+width*(g.counter?.x??.04)
  const destY=frame.top+frame.height*(g.counter?.y??.07)
  for(const n of g.notes){
    if(!n.taken)continue
    const age=g.ticks-n.taken
    if(age<0||age>79)continue
    for(let i=0;i<16;i++){
      const t=clamp((age-i*1.35)/55)
      if(!t||t===1)continue
      const u=t*t*(3-2*t),arc=Math.sin(t*Math.PI)
      const x=n.x+(destX-n.x)*u+arc*(48+32*Math.cos(i*2.4))
      const y=n.y+(destY-n.y)*u-arc*(68+31*Math.sin(i*2.4))
      if(i===0)glow(x,y,21,'#ffd342d0')
      orb(x,y,(i===0?5:1.6+i%3)*Math.min(1,5*(1-t)),i%2?'#ffe481':'#fffad3')
    }
    if(age>48)glow(destX,destY,34*Math.sin((age-48)/31*Math.PI),'#ffdf84bc')
  }
}

// Independent planes of vapour, with the horizon kept clear of the route.
export function weather(c,g,cam,width,time,glow){
  const {key,mist}=palettes[g.level]
  const count=g.sparse?3:8
  c.save()
  for(let i=0;i<count;i++){
    const x=cam+(5000+i*557-g.x*(.18+i%3*.13)+time*17)%(width+840)-420
    const y=224+i*28+14*Math.sin(i+time*.6)
    c.save();c.translate(x,y);c.scale(1,.16)
    glow(0,0,390,mist+'30')
    c.restore()
  }
  if(g.level===1){
    const flash=time%9.4-4.1
    if(flash>=0&&flash<.52){
      c.globalAlpha=.42*Math.exp(-flash*6)
      glow(cam+width*.69,40,555,'#dcfaff')
      c.strokeStyle='#c9e6ff';c.lineWidth=2;c.beginPath()
      for(let j=0;j<14;j++)c.lineTo(cam+width*.69-j*8+18*Math.sin(j*8),j*21-46)
      c.stroke()
    }
  }
  if(g.level!==3){
    c.globalAlpha=.4+.2*Math.sin(time*1.3)
    const source=cam+width*palettes[g.level].sun
    for(let j=0;j<(g.sparse?2:6);j++){
      const x=source+j*62-160+18*Math.sin(time*.7+j)
      const ray=c.createLinearGradient(x,0,x-216,407)
      ray.addColorStop(0,key+'60');ray.addColorStop(1,key+'00')
      c.fillStyle=ray;c.beginPath();c.moveTo(x,0);c.lineTo(x+10+7*Math.cos(j+time),0)
      c.lineTo(x-180,407);c.lineTo(x-254,407);c.fill()
    }
  }
  c.restore()
}

export function wildlife(c,t,g,time,glow){
  const cave=g.level===3
  const beat=g.beat||0
  c.save()
  if(!cave&&g.level!==1&&t.w>530){
    for(let i=0;i<3;i++){
      const perch=t.x+t.w*.73+i*25
      const d=g.x-perch+225-i*12
      if(d>470)continue
      const f=clamp(d/440),flap=Math.sin(time*20+i*3)
      c.save()
      c.translate(perch+f*(280+i*45),t.y-6-f**.76*(267+i*46)+f*flap*4)
      c.globalAlpha=clamp(5*(1-f))
      c.rotate(f>0?-.44:.06*Math.sin(time*5+i))
      c.fillStyle='#28304a'
      c.beginPath();c.ellipse(0,0,9,5,0,0,tau);c.fill()
      c.beginPath();c.arc(6,-4,4,0,tau);c.fill()
      c.beginPath();c.moveTo(-5,0);c.lineTo(-16,-4);c.lineTo(-6,3);c.fill()
      c.fillStyle='#ffd38a';c.beginPath();c.moveTo(9,-5);c.lineTo(15,-3);c.lineTo(9,-2);c.fill()
      c.fillStyle='#526482'
      const lift=f>0?flap*21:3
      c.beginPath();c.moveTo(4,0);c.quadraticCurveTo(-3,-lift,-17,-lift*.8);c.lineTo(-6,2);c.fill()
      c.restore()
    }
  }
  if(g.level===2&&!g.sparse){
    const d=g.x-t.x-t.w*.45
    for(let j=0;j<12;j++){
      const f=(d-j*13)/700
      if(f<=0||f>=1)continue
      c.save()
      c.translate(g.x-d+f*330+90*Math.sin(j+f*6),50+f*355+j*5)
      c.rotate(j+f*8);c.globalAlpha=.84*(1-f*f)
      c.fillStyle=j%2?'#ffa72f':'#e8561b'
      c.beginPath();c.ellipse(0,0,8,1+3*Math.abs(Math.sin(j+f*9)),0,0,tau);c.fill()
      c.restore()
    }
  }
  if(t.surface===2){
    for(const pos of [.212,.5,.788]){
      const x=t.x+pos*t.w,y=t.y+(pierLine-t.y)*.4
      glow(x,y,41+6*Math.sin(time*3+pos*9),'#ffb03965')
    }
  }
  const points=g.sparse?4:10
  for(let j=0;j<points;j++){
    const x=t.x+t.w*(j+.5)/points
    const s=Math.sin(time*3+x)
    if(g.level===1){
      c.strokeStyle='#b8e4ff91';c.beginPath();c.ellipse(x,t.y,6+s*5,1.5,0,0,tau);c.stroke()
    }else if(cave){
      c.globalAlpha=.45+.21*s+.28*beat
      glow(x,t.y+1,36+beat*10,'#80eaff91')
    }else if(g.level===0){
      c.globalAlpha=.5+.4*s
      c.fillStyle='#e2fff9';c.beginPath();c.arc(x,t.y-3,1.7,0,tau);c.fill()
    }
  }
  c.restore()
}

export function reflectedShot(c,shot,time,glow){
  c.save()
  c.globalAlpha=.55*clamp(1-(shoreline-shot.y)/420)
  const base=shoreline+71+(shoreline-shot.y)*.24
  c.translate(shot.x,base);c.scale(1,.24)
  glow(0,0,108,'#6bf1ffa1')
  c.fillStyle='#acffff'
  for(let i=-4;i<=4;i++){
    const wave=Math.sin(time*17+i*35)
    c.fillRect(-18+wave*12,i*17,34+12*wave,4)
  }
  c.restore()
}

// A small elastic displacement of the timber only. Stone foundations and
// the collision plane stay fixed, including during moving-platform travel.
export function bridgePose(t,g){
  if(t.surface!==2||!g.ground||g.tiles[g.support]!==t)return t
  const u=clamp((g.x-t.x)/t.w)
  const land=Math.max(0,g.ticks-(g.landed??-120))
  const bounce=2.3*Math.exp(-land/21)*Math.sin(land*.24)
  return {...t,y:t.y+Math.sin(u*Math.PI)*(1.55+bounce+.5*Math.cos(g.motion.stride*tau*2))}
}

export function wake(c,g,glow){
  const speed=Math.max(g.motion.slide,Math.min(1,Math.abs(g.vy)/680))
  if(speed<.15)return
  c.save()
  c.globalAlpha=speed*.62
  const x=g.x-22,y=g.y-18+g.motion.slide*9
  const trail=c.createLinearGradient(x,y,x-108,y)
  const tint=g.trail||'#ccffff'
  trail.addColorStop(0,tint);trail.addColorStop(1,tint+'00')
  c.fillStyle=trail
  const lift=g.vy*.11
  c.beginPath();c.moveTo(x,y-5)
  c.quadraticCurveTo(x-54,y-lift*.45-8,x-113,y-lift)
  c.quadraticCurveTo(x-57,y-lift*.48+4,x,y+5);c.fill()
  glow(x,y,26,'#66ffff85')
  c.restore()
}

export function soundWave(c,g){
  const p=(g.ticks-g.doubleAt.tick)/53
  if(p<=0||p>=1)return
  c.save()
  c.translate(g.doubleAt.x,g.doubleAt.y)
  for(let i=0;i<3;i++){
    const f=p-i*.11
    if(f<=0)continue
    c.globalAlpha=(1-p)*.85
    c.lineWidth=2.8-1.6*p;c.strokeStyle=i===1?'#ffe89a':'#aeffff'
    c.beginPath()
    for(let j=0;j<=72;j++){
      const a=j*tau/72
      const r=15+82*f+Math.sin(a*12-p*12)*7*(1-p)
      c.lineTo(Math.cos(a)*r,Math.sin(a)*r*.35)
    }
    c.stroke()
  }
  c.restore()
}

// A low-resolution, soft-focus plane. Keep it above and below the path.
const foliage=[]
export function nearLeaves(c,g,cam,width,time,frame){
  if(g.sparse||g.level===3)return
  if(!foliage[g.level]){
    const leaf=document.createElement('canvas')
    leaf.width=22;leaf.height=17
    const p=leaf.getContext('2d')
    const color=['#254e38','#41253a','#a3471a'][g.level]
    p.shadowColor=color;p.shadowBlur=3;p.fillStyle=color
    p.beginPath();p.moveTo(3,10);p.quadraticCurveTo(10,0,19,7)
    p.quadraticCurveTo(12,16,3,10);p.fill()
    foliage[g.level]=leaf
  }
  for(let i=0;i<5;i++){
    const x=cam+((i*547+50000-g.x*1.52+time*28)%(width+220))-110
    const f=time*1.65+i
    c.save()
    c.globalAlpha=.58
    c.translate(x,frame.top+(i%2?frame.height-42:60)+34*Math.sin(f))
    c.rotate(f*.78);c.scale(1,.28+.66*Math.abs(Math.cos(f)))
    c.drawImage(foliage[g.level],-35,-28,70,56)
    c.restore()
  }
}
