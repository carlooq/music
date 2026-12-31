import {lumi,sister,garlands} from './companions'
import {routes} from './engine'
import {nearLeaves,splitNote,flyingNote,collectDust,weather,wildlife,reflectedShot,bridgePose,wake,soundWave,colourReturn} from './effects.js'
import bridges from './bridges.webp'
import {grade,pierRipples,falloff} from './artDirection'
import {contactEffects,lightBolt,meadow,atmosphere} from './living'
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
import {liftGlow,cameraFrame,prepareDepth,foreground,panorama,landscape,drawTile,prepareTerrain,gradePanorama,renderScale,lightSource,water} from './world'

export async function assets(){
  const art=await Promise.all([forest,spirit,terrain,vine,rig,props,canopy,cave,fringe,scenery,valley,creatures,bridges].map(async src=>{
    const img=new Image()
    img.src=src
    await img.decode()
    const level=[forest,valley,canopy,cave].indexOf(src)
    if(level>=0)return gradePanorama(img,level)
    return img
  }))
  art[2]=prepareTerrain(art[2],art.pop())
  art[4]=[0,1,2,3].map(i=>grade(art[4],i))
  art[9]=prepareDepth(art[9],art[8])
  art[11]=prepareHazards(art[11],art[5],art[3])
  art.push(splitNote(art[5]))
  return art
}

// Draw the pose once at double resolution. Tint only the painted fur,
// then reuse the same pixels for the moving shadow and short motion trail.
let pose,mask
function litPose(body,g,time,lightX){
  if(!pose){
    pose=document.createElement('canvas')
    pose.width=288;pose.height=208
    mask=document.createElement('canvas')
    mask.width=144;mask.height=104
  }
  const p=pose.getContext('2d')
  p.save()
  p.clearRect(0,0,288,208)
  p.setTransform(2,0,0,2,176,184)
  animateEcho(p,body,g,time)
  const shaft=Math.max(0,1-Math.abs(lightX-g.y*.52-g.x)/270)
  const cover=.5+.5*Math.sin(g.x*.011+time*.63+g.y*.007)
  const exposure=Math.min(1,shaft+.78*cover)
  p.globalCompositeOperation='source-atop'
  const tint=p.createLinearGradient(14,-68,-6,-2)
  tint.addColorStop(0,g.level===3?'#8fe7ff':'#fff1c0')
  tint.addColorStop(1,'#9686ae')
  p.fillStyle=exposure>.6?tint:'#312955'
  p.globalAlpha=exposure>.6?(exposure-.6)*.57:(.6-exposure)*.54
  p.fillRect(-88,-92,144,104)
  p.restore()
  return pose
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

export function paint(canvas,[woods,hero,ground,,bodies,atlas,autumn,cavern,plants,layers,night,foes,wings],g,ending=0,view=null){
  const body=bodies[g.level]
  const rhythm=g.beat||0
  const restored=g.festival?(g.nutka?1.12:Math.min(.85,.12+g.collected*.28)):colourReturn(g)
  const stage={...g,tiles:g.tiles.map(t=>bridgePose(t,g)),restored}
  const c=canvas.getContext('2d')
  const scale=renderScale(canvas)
  const w=Math.round(canvas.clientWidth*scale), h=Math.round(canvas.clientHeight*scale)
  if(!w||!h)return
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  c.imageSmoothingEnabled=true
  const bg=[woods,night,autumn,cavern][g.level]
  const time=g.ticks/120+ending*.45
  const death=g.end==='win'?0:ending
  const impact=g.crystals.find(t=>t.broken && g.ticks-t.broken<26)
  const elapsed=impact?Math.max(0,g.ticks-impact.broken):26
  const shake=death?Math.sin(death*93)*Math.max(0,1-death*5)*7:Math.sin(elapsed*.88)*(1-elapsed/26)**2*4
  const frame=cameraFrame(g.level,g.y,time)
  const unit=h/frame.height, width=w/unit, cam=g.x-width*.25
  const gpu=drawWorld(view,bg,layers,ground,stage,cam-shake,width,time,frame,w,h)
  if(view){
    const backend=gpu?'webgl':'canvas'
    if(view.dataset.backend!==backend)view.dataset.backend=backend
  }
  if(gpu)c.clearRect(0,0,w,h)
  else panorama(c,bg,g.x,g.level,restored)
  c.setTransform(unit,0,0,unit,(-cam+shake)*unit,-frame.top*unit)
  function orb(x,y,r,color){
    c.fillStyle=color
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()
  }
  function glow(x,y,r,color){
    const light=c.createRadialGradient(x,y,0,x,y,r)
    light.addColorStop(0,color)
    const [inner,outer,edge]=falloff(color)
    light.addColorStop(.31,inner)
    light.addColorStop(.7,outer)
    light.addColorStop(1,edge)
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
  weather(c,g,cam,width,time,glow)
  for(let i=0;i<(g.sparse?14:38);i++){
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
  if(g.nutka)garlands(c,cam,width,time,glow,orb)
  if(!gpu)water(c,cam,width,time,g.level,stage.tiles,ground)
  for(const shot of g.shots)reflectedShot(c,shot,time,glow)
  const lightX=cam+lightSource(width,time,g.level)
  for(const t of stage.tiles){
    if(t.x>cam+width || t.x+t.w<cam)continue
    if(!gpu)drawTile(c,ground,t)
    liftGlow(c,t,time)
    wildlife(c,t,g,time,glow)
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
  if(g.marker && Math.abs(g.marker-cam-width/2)<width/2+90){
    const base=stage.tiles[routes[g.level].checkpoint].y
    glow(g.marker,base-68,100,g.checkpoint?'#a0ffddbc':'#ffe98796')
    prop(5,g.marker,base-57,96,124)
  }
  atmosphere(c,g,cam,width,time)
  for(const t of g.traps){
    if(Math.abs(t.x-cam-width/2)>width/2+96)continue
    hazard(c,foes,t,time,lightX,g.tiles[t.tile].y,glow,orb,g.ticks,g.level,g.shots)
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
  for(const shot of g.shots)lightBolt(c,shot,g.tiles,glow)

  for(const n of g.notes){
    if(n.taken||n.x<cam-42||n.x>cam+width+42)continue
    flyingNote(c,wings,n,time,rhythm,glow)
  }
  const exit=g.tiles.at(-1)
  if(!g.festival&&g.finish<cam+width+150){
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
  if(g.nutka)sister(c,body,g.nutka,time,glow)
  else if(g.lesson==='rescue'){
    const gem=g.crystals[0]
    const f=gem.broken?Math.min(1,(g.ticks-gem.broken)/104):0
    const t=f*f*(3-2*f)
    lumi(c,{...g,x:(gem.x+81)*(1-t)+g.x*t,y:(gem.y+10)*(1-t)+g.y*t-135*Math.sin(f*Math.PI),vy:0},time,glow,orb)
  }
  else if(!ending)lumi(c,g,time,glow,orb)
  contactEffects(c,g)
  if(!ending)wake(c,g,glow)
  // Wisps, moss kicked up on landing, and the sliding wake.
  if(!ending)for(let i=0;i<13;i++){
    const f=(i/13+time*2)%1
    const py=g.y-20+12*g.motion.slide+Math.sin(i+time*7)*6-g.vy*.08*f
    orb(g.x-32-f*66,py,(1-f)*(g.trail?5:4),g.trail||'#96fffcc4')
  }
  if(!ending){
    const y=g.y-(g.slide?16:33)
    glow(g.x-13,y,44,'#4de9ff4f')
  }
  const sprite=!ending&&litPose(body,g,time,lightX)
  const floor=stage.tiles.find(t=>t.x<=g.x && t.x+t.w>=g.x)
  if(floor && g.y<=floor.y){
    const lift=g.ground?0:floor.y-g.y
    const cast=(g.x-lightX)/900
    shade(g.x+cast*lift,floor.y+2,33+lift*.08,.65-Math.min(.59,lift/240))
    if(!ending && lift<125){

      c.save()
      c.beginPath();c.rect(floor.x,floor.y-2,floor.w,20);c.clip()
      c.translate(g.x+cast*lift,floor.y)
      c.transform(1,0,-cast,-.25,0,0)
      const m=mask.getContext('2d')
      m.globalCompositeOperation='copy'
      m.drawImage(sprite,0,0,144,104)
      m.globalCompositeOperation='source-in'
      m.fillStyle='#302042';m.fillRect(0,0,144,104)
      c.globalAlpha=.36*(1-lift/125)
      c.drawImage(mask,-88,-92)
      c.restore()
    }
  }
  const fall=g.end==='Przepaść'
  const baseY=fall?g.y-75*Math.min(1,death*4):g.y
  const hitX=g.x-58*death
  const hitY=baseY+(g.ground?stage.tiles[g.support].y-g.y:0)-33-83*Math.sin(death*Math.PI)+26*death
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
    if(g.retry&&g.ticks<43)c.translate(Math.sin(time*52)*3*(1-g.ticks/43),0)
    if(!g.sparse && (g.slide || Math.abs(g.vy)>480)){
      c.globalAlpha=.115
      c.drawImage(sprite,-95,-92-g.vy*.015,144,104)
      c.globalAlpha=1
    }
    c.drawImage(sprite,-88,-92,144,104)
  }
  c.restore()
  if(g.doubleAt)soundWave(c,g)
  if(!ending){
    // Rim lighting on the side facing the source.
    glow(g.x+12,g.y-(g.slide?18:51),26,g.level===3?'#a1ebff45':'#fff7c43d')
  }
  // Fast foreground parallax, below the playable plane.
  const shift=(g.x*1.35)%680
  if(g.level!==2)for(let x=-shift;x<width;x+=680)c.drawImage(plants,cam+x,frame.top+frame.height-33,682,90)
  foreground(c,layers,g,cam,width,time,frame)
  nearLeaves(c,g,cam,width,time,frame)
  if(!g.festival)collectDust(c,g,cam,width,frame,glow,orb)
  c.setTransform(1,0,0,1,0,0)

}
