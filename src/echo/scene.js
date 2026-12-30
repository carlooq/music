import vine from './vine.webp'
import {CLEARANCE} from './engine'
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
import {waterShadow,prepareDepth,foreground,panorama,landscape,drawTile,prepareTerrain,darken,renderScale,lightSource,water} from './world'

export async function assets(){
  const art=await Promise.all([forest,spirit,terrain,vine,rig,props,canopy,cave,fringe,scenery,valley,creatures].map(async src=>{
    const img=new Image()
    img.src=src
    await img.decode()
    const level=[forest,valley,canopy,cave].indexOf(src)
    if(level>=0)return darken(img,level)
    return src===terrain?prepareTerrain(img):img
  }))
  art[9]=prepareDepth(art[9],art[8])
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
  p.fillStyle='#06102b'
  p.fillRect(-72,-88,120,96)
  p.restore()
  return silhouette
}

export function paint(canvas,[woods,hero,ground,thorn,body,atlas,autumn,cavern,plants,layers,night,foes],g,ending=0){
  const c=canvas.getContext('2d',{alpha:false})
  const scale=renderScale(canvas)
  const w=Math.round(canvas.clientWidth*scale), h=Math.round(canvas.clientHeight*scale)
  if(!w||!h)return
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  c.imageSmoothingEnabled=true
  const bg=[woods,night,autumn,cavern][g.level]
  const time=g.ticks/120+ending*.45
  const death=g.end==='win'?0:ending
  const shake=death?Math.sin(death*93)*Math.max(0,1-death*5)*7:0
  const zoom=1-.065*g.level/2-.025*Math.sin(Math.min(1,time/3)*Math.PI/2)
  const unit=h*zoom/540, width=w/unit, cam=g.x-width*.25
  // Ease upward on high jumps, without following the running bob.
  const lift=Math.max(0,Math.min(1,(310-g.y)/210))
  const rise=lift*lift*(3-2*lift)*24
  const sky=panorama(c,bg,g.x,g.level)
  c.setTransform(unit,0,0,unit,(-cam+shake)*unit,h*.6*(1-zoom)+rise*unit)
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
    glow(0,0,r,'#010317')
    c.restore()
  }
  function prop(index,x,y,w,h){
    const row=index<3?0:1
    c.drawImage(atlas,index%3*300+2,row?288:0,296,row?293:280,x-w/2,y-h/2,w,h)
  }
  landscape(c,layers,g,cam,width,time,rise)
  for(let i=0;i<38;i++){
    const x=cam+((i*1799+50000-g.x*.4)%width)
    orb(x,45+(i*113)%480+Math.sin(time+i)*13,1+i%3*.45,i%2?'#ffde8dba':'#83fffdb8')
  }
  // Three depths of floating leaves, drifting independently of the camera.
  for(let i=0;i<22;i++){
    const depth=(i%3+1)*.32
    const x=cam+(50000+i*317-g.x*depth+Math.sin(time+i)*36)%(width+60)-30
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
  water(c,cam,width,time,g.level,sky)
  const lightX=cam+lightSource(width,time,g.level)
  for(const t of g.tiles){
    if(t.x<cam+width+200 && t.x+t.w>cam-200)waterShadow(c,t,lightX)
  }
  for(const t of g.tiles){
    if(t.x>cam+width || t.x+t.w<cam)continue
    drawTile(c,ground,t,time)
    // The light pool follows the direction of the shafts above.
    c.save()
    c.beginPath();c.rect(t.x,t.y-7,t.w,15);c.clip()
    c.translate(lightX-t.y*.53,t.y)
    c.scale(1,.052)
    glow(0,0,195,g.level===3?'#a0e9ff91':'#fff2a87a')
    c.restore()
  }
  function creature(i,x,y,w,h){
    c.drawImage(foes,i%3*300+3,i<3?1:270,294,i<3?258:324,x-w/2,y-h/2,w,h)
  }
  for(const t of g.traps){
    if(Math.abs(t.x-cam-width/2)>width/2+80)continue
    c.save()
    c.translate(t.x,t.y)
    if(t.skin==='lantern'){
      c.strokeStyle='#4b3220';c.lineWidth=5
      c.beginPath();c.moveTo(0,-490);c.lineTo(0,-156);c.stroke()
      glow(0,-105,95,'#ffb23993')
      creature(5,0,-115,112,137)
      c.restore()
      continue
    }
    if(t.kind==='vine'){
      // Fix the lowest tip exactly at the collision plane.
      c.drawImage(thorn,-51+Math.sin(time*2+t.x)*2,-CLEARANCE-420,102,420)
      c.restore()
      continue
    }
    shade((t.x-lightX)*.03,1,t.hanging?29:51,t.hanging?.48:.89)
    if(t.kind==='bat'){
      const flap=Math.sin(time*16)
      if(t.skin==='hornet')creature(2,0,-70,77,57+9*Math.sin(time*38))
      else prop(3,0,-66+flap*4,88,68+flap*11)
      glow(0,-65,30,'#ff912443')
    }else if(t.skin==='hedgehog'){
      creature(0,0,-22-Math.abs(Math.sin(time*11))*4,66,50)
    }else if(t.skin==='plant'){
      creature(1,0,-t.size/2,63,t.size+8)
    }else if(t.kind==='bramble'){
      c.translate(0,-20)
      c.rotate((t.x-t.origin)/22)
      prop(1,0,0,56,52)
    }else{
      const size=t.size||49
      glow(0,-size*.5,55,'#ff67005c')
      prop(2,0,-size*.5,69,size+8)
    }
    c.restore()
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
      shade((gem.x-lightX)*.034,86,100,.9)
      c.save();c.scale(1,.15)
      glow(0,563,117,'#f77affaf')
      c.restore()
      glow(0,0,137+10*Math.sin(time*5),'#d712f7ad')
      const variant=g.crystals.indexOf(gem)
      if(variant%2===0)prop(0,0,1,118,181)
      else creature(variant===1?4:3,0,Math.sin(time*4)*6,136,172)
      c.globalCompositeOperation='screen'
      glow(0,0,30+16*Math.sin(time*5),'#ffedff')
      for(let j=0;j<9;j++)orb(Math.cos(j+time)*49,78-(time*46+j*35)%172,2,'#fdccff')
    }
    c.restore()
  }
  for(const shot of g.shots){
    for(let i=0;i<13;i++)orb(shot.x-i*5,shot.y,11-i*.8,'#58fff9a8')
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
  glow(g.finish,exit.y-85,125,'#3ffaff99')
  prop(5,g.finish,exit.y-83,152,192)
  for(let i=0;i<17;i++){
    const angle=time*2+i*2.4
    orb(g.finish+Math.cos(angle)*44,exit.y-77+Math.sin(angle)*83,2+i%3,'#fffbcf')
  }
  }
  const lx=g.x+76,ly=Math.min(268,g.y-75)+Math.sin(time*5)*9
  glow(lx,ly,31+5*Math.sin(time*9),'#ffd44ccf')
  for(const k of [-1,1]){
    c.fillStyle='#fffacfdf'
    c.beginPath();c.ellipse(lx+6*k,ly-6,4,9,k*(.8+.4*Math.sin(time*30)),0,7);c.fill()
  }
  orb(lx,ly,5,'#ffce32');orb(lx,ly,3,'#fffddd')
  c.restore()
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
    glow(g.x-3,y,64,'#041336b5')
    glow(g.x-13,y,44,'#4de9ff4f')
  }
  const floor=g.tiles.find(t=>t.x<=g.x && t.x+t.w>=g.x)
  if(floor && g.y<=floor.y){
    const lift=floor.y-g.y
    const cast=(g.x-lightX)/900
    shade(g.x+cast*lift,floor.y+2,44+lift*.08,.92-Math.min(.7,lift/270))
    if(!ending && lift<125){
      const shadow=shadowMask(body,g,time)
      c.save()
      c.beginPath();c.rect(floor.x,floor.y-2,floor.w,20);c.clip()
      c.translate(g.x+cast*lift,floor.y)
      c.transform(1,0,-cast,-.25,0,0)
      c.globalAlpha=.58*(1-lift/125)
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
  glow(0,0,58,'#77f9fe6d')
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
  for(let x=-shift;x<width;x+=680)c.drawImage(plants,cam+x,497,682,103)
  foreground(c,layers,g,cam,width,time,rise)
  c.setTransform(1,0,0,1,0,0)

}
