import bridges from './bridges.webp'
import {grade,pierRipples} from './artDirection'
import {meadow,atmosphere} from './living'
import {createWorld} from './gpu'
import vine from './vine.webp'
import {prepareHazards,hazard,crystal} from './hazards'
import forest from './forest.webp'
import spirit from './actions.webp'
import rig from './rig.webp'
import {animateEcho} from './motion'
import props from './props.webp'
import canopy from './land0.webp'
import cave from './land1.webp'
import fringe from './fringe.webp'
import terrain from './terrain.webp'
import scenery from './scenery.webp'
import valley from './valley.webp'
import creatures from './creatures.webp'
import {liftGlow,cameraFrame,prepareDepth,foreground,panorama,landscape,drawTile,prepareTerrain,darken,renderScale,lightSource,water} from './world'

export async function assets(){
  const art=await Promise.all([forest,spirit,terrain,vine,rig,props,canopy,cave,fringe,scenery,valley,creatures,bridges].map(async src=>{
    const img=new Image()
    img.src=src
    await img.decode()
    const level=[forest,valley,canopy,cave].indexOf(src)
    if(level>=0)return darken(img,level)
    return img
  }))
  art[2]=prepareTerrain(art[2],art.pop())
  art[4]=[0,1,2,3].map(i=>grade(art[4],i))
  art[9]=prepareDepth(art[9],art[8])
  art[11]=prepareHazards(art[11],art[5],art[3])
  return art
}

let silhouette
function shadowMask(body,g,time){
  if(!silhouette){
    silhouette=document.createElement('canvas')
    silhouette.width=120;silhouette.height=96
  }
  const p=silhouette.getContext('2d')
  p.clearRect(0,0,120,96)
  p.save()
  p.translate(72,88)
  animateEcho(p,body,g,time)
  p.globalCompositeOperation='source-in'
  p.fillStyle='#312444'
  p.fillRect(-72,-88,120,96)
  p.restore()
  return silhouette
}

const worlds=new WeakMap()
export function releaseWorld(view){
  worlds.get(view)?.destroy()
  worlds.delete(view)
}
export function useCompatibility(view){
  if(view && worlds.get(view)){
    releaseWorld(view)
    worlds.set(view,null)
    view.dataset.backend='canvas'
  }
}
function drawWorld(view,...args){
  if(!view)return false
  try{
    if(!worlds.has(view))worlds.set(view,createWorld(view))
    return worlds.get(view)?.render(...args)??false
  }catch(error){
    console.warn('Echo - tryb zgodności Canvas 2D',error)
    releaseWorld(view)
    worlds.set(view,null)
    return false
  }
}

export function paint(canvas,[woods,hero,ground,,bodies,atlas,autumn,cavern,plants,layers,night,foes],g,ending=0,view=null){
  const body=bodies[g.level]
  const c=canvas.getContext('2d')
  const scale=renderScale(canvas)
  const w=Math.round(canvas.clientWidth*scale), h=Math.round(canvas.clientHeight*scale)
  if(!w||!h)return
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  c.imageSmoothingEnabled=true
  const bg=[woods,night,autumn,cavern][g.level]
  const time=g.ticks/120+ending*.45
  const death=g.end==='win'?0:ending
  const shake=death?Math.sin(death*93)*Math.max(0,1-death*5)*7:0
  const frame=cameraFrame(g.level,g.y,time)
  const unit=h/frame.height, width=w/unit, cam=g.x-width*.25
  const gpu=drawWorld(view,bg,layers,ground,g,cam-shake,width,time,frame,w,h)
  if(view){
    const backend=gpu?'webgl':'canvas'
    if(view.dataset.backend!==backend)view.dataset.backend=backend
  }
  if(gpu)c.clearRect(0,0,w,h)
  else panorama(c,bg,g.x,g.level)
  c.setTransform(unit,0,0,unit,(-cam+shake)*unit,-frame.top*unit)
  function orb(x,y,r,color){
    c.fillStyle=color
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()
  }
  function glow(x,y,r,color){
    const light=c.createRadialGradient(x,y,0,x,y,r)
    light.addColorStop(0,color)
    light.addColorStop(1,'transparent')
    c.fillStyle=light
    c.fillRect(x-r,y-r,2*r,2*r)
  }
  function shade(x,y,r,alpha=.72){
    c.save()
    c.translate(x,y)
    c.scale(1,.21)
    c.globalAlpha=alpha
    glow(0,0,r,'#352444')
    c.restore()
  }
  function prop(index,x,y,w,h){
    const row=index<3?0:1
    c.drawImage(atlas,index%3*300+2,row?288:0,296,row?293:280,x-w/2,y-h/2,w,h)
  }
  if(!gpu)landscape(c,layers,g,cam,width,time,frame.rise)
  for(let i=0;i<38;i++){
    const x=cam+((i*1799+50000-g.x*.4)%width)
    orb(x,45+(i*113)%480+Math.sin(time+i)*13,1+i%3*.45,i%2?'#ffde8dba':'#83fffdb8')
  }
  // Three depths of floating leaves, drifting independently of the camera.
  for(let i=0;i<(g.level===2?38:g.level===3?0:12);i++){
    const depth=(i%3+1)*.32
    const x=cam+(50000+i*317-g.x*depth+Math.sin(time+i)*36-(g.level===2?time*140:0))%(width+60)-30
    const y=(73*i+time*(24+i%11))%620-40
    c.save()
    c.translate(x,y)
    c.rotate(i+time*.9)
    c.fillStyle=i%3?'#ffc759b0':'#67edc784'
    c.beginPath();c.ellipse(0,0,9*depth,3*depth*Math.abs(Math.cos(i+time)),0,0,7);c.fill()
    c.restore()
  }
  if(g.level!==3)for(let i=0;i<6;i++){
    const x=cam+(i*45+time*55)%(width+260)-90
    const y=114+Math.sin(i+time)*17+i*8
    const wing=8*Math.sin(time*10+i)
    c.strokeStyle='#03223eaa';c.lineWidth=2
    c.beginPath();c.moveTo(x-11,y+wing);c.quadraticCurveTo(x-4,y-4,x,y)
    c.quadraticCurveTo(x+4,y-4,x+11,y+wing);c.stroke()
  }
  if(!gpu)water(c,cam,width,time,g.level,g.tiles,ground)
  const lightX=cam+lightSource(width,time,g.level)
  for(const t of g.tiles){
    if(t.x>cam+width || t.x+t.w<cam)continue
    if(!gpu)drawTile(c,ground,t)
    liftGlow(c,t,time)
    if(t.surface===2 || t.surface===1)pierRipples(c,t,time,g.level)
    else meadow(c,t,g,time,cam,width)
    // The light pool follows the direction of the shafts above.
    c.save()
    c.beginPath();c.rect(t.x,t.y-7,t.w,15);c.clip()
    c.translate(lightX-t.y*.53,t.y)
    c.scale(1,.052)
    glow(0,0,195,g.level===3?'#a0e9ff91':'#fff2a87a')
    c.restore()
  }
  atmosphere(c,g,cam,width,time)
  for(const t of g.traps){
    if(Math.abs(t.x-cam-width/2)>width/2+96)continue
    hazard(c,foes,t,time,lightX,g.tiles[t.tile].y,glow,orb,g.ticks)
  }
  c.save()
  for(const gem of g.crystals){
    if(gem.x<cam-80||gem.x>cam+width+80)continue
    c.save()
    c.translate(gem.x,gem.y-86)
    if(gem.broken){
      const f=Math.max(0,g.ticks-gem.broken)/85
      if(f<1){
        c.globalAlpha=1-f
        glow(0,0,230*(1-f),'#e2cbff')
        c.lineWidth=4*(1-f);c.strokeStyle='#ffceff'
        c.beginPath();c.arc(0,0,120*Math.sqrt(f),0,Math.PI*2);c.stroke()
        for(let i=0;i<28;i++){
          c.save()
          c.translate(Math.cos(i*2.4)*f*(92+i*3),Math.sin(i*2.4)*f*174+f*f*192)
          c.rotate(i+f*10)
          c.fillStyle=['#dc86ff','#fff8ff','#985bfd'][i%3]
          c.beginPath();c.moveTo(0,-9);c.lineTo(5,2);c.lineTo(0,13);c.lineTo(-4,1);c.fill()
          c.restore()
        }
      }
    }else{
      shade((gem.x-lightX)*.034,86,74,.56)
      c.save();c.scale(1,.15)
      glow(0,563,117,'#f77affaf')
      c.restore()
      glow(0,0,137+10*Math.sin(time*5),'#d712f7ad')
      crystal(c,foes,g.crystals.indexOf(gem),time,Math.tanh((lightX-gem.x)/240),glow)
    }
    c.restore()
  }
  for(const shot of g.shots){
    for(const [i,point] of shot.trail.entries())orb(point.x,point.y,9-i,'#58fff9ad')
    glow(shot.x,shot.y,28,'#65fffbc2')
    orb(shot.x,shot.y,8,'white')
  }

  for(const n of g.notes){
    if(n.x<cam-15 || n.x>cam+width+15)continue
    if(n.taken){
      const f=Math.max(0,g.ticks-n.taken)/45
      if(f<1)for(let i=0;i<7;i++)orb(n.x+Math.cos(i*4)*36*f,n.y+Math.sin(i*4)*36*f,3*(1-f),'#fff8bf')
    }else{
      const y=n.y+Math.sin(time*4+n.x)*3
      glow(n.x,y,38,'#ffab00bd')

      prop(4,n.x,y,57,51+Math.sin(time*7+n.x)*3)
    }
  }
  const exit=g.tiles.at(-1)
  if(g.finish<cam+width+150){
    const open=Math.min(1,Math.max(0,1-(g.finish-g.x)/390))
    glow(g.finish,exit.y-85,100+open*70,'#3ffaff99')
    prop(5,g.finish,exit.y-83,152,192)
    if(open>0){
      c.save()
      c.translate(g.finish,exit.y-83)
      c.globalAlpha=open
      c.scale(.72,1)
      glow(0,0,66,'#ccffff')
      for(let i=0;i<4;i++){
        const radius=60-((time*41+i*15)%60)
        c.lineWidth=1.5
        c.strokeStyle='#e3ffffb0'
        c.beginPath();c.arc(0,0,radius,time*4+i*2,time*4+i*2+3.4);c.stroke()
      }
      c.restore()
    }
    for(let i=0;i<17;i++){
      const angle=time*2+i*2.4
      orb(g.finish+Math.cos(angle)*44,exit.y-77+Math.sin(angle)*83,2+i%3,'#fffbcf')
    }
  }
  c.restore()
  if(g.jumpTick!==null && g.jumpTick!==g.doubleAt?.tick){
    const f=Math.max(0,(g.ticks-g.jumpTick)/43)
    if(f<1){
      const base=g.tiles[g.support]
      for(let j=0;j<10;j++){
        const x=g.x-f*(94+j*7)
        const y=base.y-4*f*(1-f)*(11+(j*29)%40)
        c.fillStyle=j%2?'#eff4aa':'#a7c636'
        c.beginPath();c.ellipse(x,y,5*(1-f),2*(1-f),f*9+j,0,7);c.fill()
      }
    }
  }
  // Wisps, moss kicked up on landing, and the sliding wake.
  if(!ending)for(let i=0;i<13;i++){
    const f=(i/13+time*2)%1
    const py=g.y-20+12*g.motion.slide+Math.sin(i+time*7)*6-g.vy*.08*f
    orb(g.x-32-f*66,py,(1-f)*4,'#96fffcc4')
  }
  if(g.landed && g.ticks>=g.landed && g.ticks-g.landed<35){
    const t=(g.ticks-g.landed)/35
    for(let i=0;i<12;i++){
      orb(g.x-84*t+Math.cos(i*7)*55*t,g.y-(10+i*2)*4*t*(1-t),4*(1-t),i%2?'#fff59c':'#88fda2')
    }
  }
  if(g.slide&&!ending)for(let i=0;i<14;i++){
    const f=(time*4+i/14)%1
    orb(g.x-20-85*f,g.y-Math.sin(f*Math.PI)*(i+1),3*(1-f),'#ffdf89')
  }

  if(!ending){
    const y=g.y-(g.slide?16:33)
    glow(g.x-13,y,44,'#4de9ff4f')
  }
  const floor=g.tiles.find(t=>t.x<=g.x && t.x+t.w>=g.x)
  if(floor && g.y<=floor.y){
    const lift=floor.y-g.y
    const cast=(g.x-lightX)/900
    shade(g.x+cast*lift,floor.y+2,33+lift*.08,.65-Math.min(.59,lift/240))
    if(!ending && lift<125){
      const shadow=shadowMask(body,g,time)
      c.save()
      c.beginPath();c.rect(floor.x,floor.y-2,floor.w,20);c.clip()
      c.translate(g.x+cast*lift,floor.y)
      c.transform(1,0,-cast,-.25,0,0)
      c.globalAlpha=.36*(1-lift/125)
      c.drawImage(shadow,-72,-88,120,96)
      c.restore()
    }
  }
  const fall=g.end==='Przepaść'
  const baseY=fall?g.y-75*Math.min(1,death*4):g.y
  const hitX=g.x-58*death
  const hitY=baseY-33-83*Math.sin(death*Math.PI)+26*death
  if(ending){
    const cx=death?hitX:g.x,cy=death?hitY:g.y-64
    glow(cx,cy,134*Math.sin(ending*Math.PI),'#adffffd0')
    c.save()
    c.globalAlpha=Math.sin(ending*Math.PI)
    for(let i=0;i<40;i++){
      const radius=(32+((i*71)%116))*ending
      const angle=2.4*i+ending
      const px=cx+Math.cos(angle)*radius,py=cy+Math.sin(angle)*radius-62*ending
      orb(px,py,1+i%4,i%2?'#ceffff':'#ffd78b')
    }
    c.restore()
  }
  c.save()
  c.translate(hitX,hitY)
  c.globalAlpha=Math.max(0,1-ending**2)
  glow(0,0,54,g.level===2?'#ffcf6a42':'#77f9fe40')
  if(ending){
    if(death)c.rotate(-death*2.6)
    const frame=death?(death<.46?6:7):1
    c.drawImage(hero,frame%4*200+3,frame>=4?203:3,194,194,-42,-40,84,82)
  }else{
    // A somersault on the second impulse reads differently from takeoff.
    const turn=(g.ticks-g.doubleAt?.tick)/46
    if(turn>0 && turn<1)c.rotate(Math.PI*2*turn*turn*(3-2*turn))
    c.translate(0,33)
    animateEcho(c,body,g,time)
  }
  c.restore()
  if(g.foot){
    const f=(g.ticks-g.foot.tick)/20
    if(f>=0 && f<1)for(let i=0;i<4;i++){
      orb(g.foot.x-i*6*f,g.foot.y-(7+i*2)*Math.sin(f*Math.PI),2*(1-f),'#ffdf95ca')
    }
  }
  if(g.doubleAt){
    const f=(g.ticks-g.doubleAt.tick)/38
    if(f>=0 && f<1){
      c.save()
      c.globalAlpha=1-f
      c.lineWidth=3
      c.strokeStyle='#bdffff'
      c.beginPath();c.ellipse(g.doubleAt.x,g.doubleAt.y,8+f*62,4+12*f,0,0,7);c.stroke()
      c.restore()
    }
  }
  if(!ending){
    // Rim lighting on the side facing the source.
    glow(g.x+12,g.y-(g.slide?18:51),26,g.level===3?'#a1ebff45':'#fff7c43d')
  }
  // Fast foreground parallax, below the playable plane.
  const shift=(g.x*1.35)%680
  if(g.level!==2)for(let x=-shift;x<width;x+=680)c.drawImage(plants,cam+x,frame.top+frame.height-33,682,90)
  foreground(c,layers,g,cam,width,time,frame)
  c.setTransform(1,0,0,1,0,0)

}
