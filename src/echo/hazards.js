import {palettes} from './artDirection.js'
import {CLEARANCE} from './engine.js'

// Keep all joints in atlas coordinates so the visual animation never moves
// a collision plane. Cut the parts once, before the first frame.
function surface(w,h){
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  return canvas.getContext('2d')
}

function rig(img,x,y,h,cuts=[],w=300){
  const p=surface(w,h)
  p.drawImage(img,x,y,w,h,0,0,w,h)
  const parts=cuts.map(path=>{
    const clip=new Path2D(path)
    const q=surface(w,h)
    q.clip(clip)
    q.drawImage(p.canvas,0,0)
    p.save();p.clip(clip);p.clearRect(0,0,w,h);p.restore()
    return q.canvas
  })
  return [p.canvas,...parts]
}

export function prepareHazards(foes,props,vine){
  return {
    bat:rig(props,0,300,293,[
      'M0 0H98L100 82L117 118L106 150L67 170L62 225H0Z',
      'M300 0H210L211 94L193 128L209 161H300V0Z M208 153H300V238H208Z'
    ]),
    hornet:rig(foes,600,0,264,[
      'M94 111L122 119L300 2H94Z','M113 120L138 125L300 110V0L280 0Z'
    ]),
    plant:rig(foes,300,0,270,['M41 94L115 91L180 99L199 77L200 0H41Z']),
    hedgehog:rig(foes,0,0,266,['M0 213L60 212L93 247L90 266H0Z','M225 214L238 178L300 190V260H245Z']),
    cap:rig(props,600,0,278,['M0 0H300V173L193 162L158 155L80 171L0 178Z']),
    bramble:rig(props,300,0,278),
    lantern:rig(foes,600,270,330),
    vine:rig(vine,0,0,vine.height,[],vine.width),
    golem:rig(foes,0,270,330,[
      'M0 108L78 132L111 220L60 268H0Z','M300 90L227 116L201 217L260 285H300Z'
    ]),
    stone:rig(foes,300,270,330),
    gem:rig(props,0,0,278)
  }
}

function joint(p,img,x,y,angle,sx=1,sy=1){
  p.save()
  p.translate(x,y)
  p.rotate(angle)
  p.scale(sx,sy)
  p.drawImage(img,-x,-y)
  p.restore()
}

function pose(p,[body,a,b],skin,time,phase,alert){
  if(skin==='bat'){
    const beat=Math.sin(time*15+phase+alert*5)*(1-.42*Math.sin(Math.PI*alert))
    joint(p,a,112,123,.89*beat,1-.16*beat*beat,.8+.17*beat)
    joint(p,b,198,123,-.89*beat,1-.16*beat*beat,.8+.17*beat)
  }
  if(skin==='hornet'){
    joint(p,a,104,113,-.26+.54*Math.sin(time*40),.94)
    joint(p,b,122,118,.08+.64*Math.sin(time*40-.7))
  }
  if(skin==='hedgehog'){
    const run=Math.sin(time*19+phase+alert*8)
    joint(p,a,67,216,run*.96)
    joint(p,b,237,192,-run*1.1)
  }
  if(skin==='golem'){
    const punch=Math.sin(time*3)
    joint(p,a,71,143,.22*punch,1+.17*punch,1+.19*punch)
    joint(p,b,225,139,.22*punch,1-.17*punch,1-.19*punch)
  }
  p.drawImage(body,0,0)
  if(skin==='plant'){
    const bite=Math.pow(Math.sin(Math.PI*alert),4)
    joint(p,a,179,98,-.56+.83*bite+.09*Math.sin(time*5+phase))
  }
  if(skin==='cap'){
    const brace=Math.sin(alert*Math.PI)
    joint(p,a,154,151,.09*Math.sin(time*4+phase)-.13*brace,1+.12*brace,1-.28*brace)
  }
}

// Composite the articulated silhouette in a small shared scratch buffer.
// Project its silhouette onto the ground only.
let scratch,edge
function model(c,parts,skin,time,phase,dir,w,h,y,angle,grounded,floorOffset=0,alert=0,level=0,flash=0){
  scratch??=surface(224,224)
  edge??=surface(224,224)
  const p=scratch,q=edge
  const [img]=parts
  p.clearRect(0,0,224,224)
  p.save()
  p.translate(112,112)
  p.rotate(angle)
  p.scale(148/img.width,148*h/w/img.height)
  p.translate(-img.width/2,-img.height/2)
  pose(p,parts,skin,time,phase,alert)
  p.restore()
  p.globalCompositeOperation='source-atop'
  const light=p.createLinearGradient(112+dir*56,48,112-dir*58,180)
  light.addColorStop(0,palettes[level].rim+'64')
  light.addColorStop(.42,'#fff2b400')
  light.addColorStop(.82,'#34184646')
  light.addColorStop(1,palettes[level].shade+'87')
  p.fillStyle=light;p.fillRect(0,0,224,224)
  if(flash>0){
    const reflected=p.createLinearGradient(36,0,158,0)
    reflected.addColorStop(0,'#c7ffff')
    reflected.addColorStop(1,'#1ad9ff00')
    p.globalAlpha=flash
    p.fillStyle=reflected;p.fillRect(0,0,224,224)
    p.globalAlpha=1
  }
  p.globalCompositeOperation='source-over'
  if(!grounded && skin!=='hornet' && skin!=='bat'){
    const size=224*w/148
    c.drawImage(p.canvas,-size/2,y-size/2,size,size)
    return
  }
  q.globalCompositeOperation='copy'
  q.drawImage(p.canvas,0,0)
  q.globalCompositeOperation='source-in'
  q.fillStyle='#352846'
  q.fillRect(0,0,224,224)
  const size=224*w/148
  c.save()
  if(grounded){
    c.transform(1,0,dir*.68,-.24,0,0)
    c.globalAlpha=.36
    c.drawImage(q.canvas,-size/2,y-size/2,size,size)
  }else if(skin==='hornet'||skin==='bat'){
    c.translate(-dir*34,floorOffset+1)
    c.scale(.83,-.15)
    c.globalAlpha=.26
    c.drawImage(q.canvas,-size/2,-size/2,size,size)
  }
  c.restore()
  c.drawImage(p.canvas,-size/2,y-size/2,size,size)
}

function pool(c,glow,y,w,h,color){
  c.save()
  c.translate(0,y);c.scale(1,h/w)
  glow(0,0,w,color)
  c.restore()
}

// The near row of spikes rotates across the core. Foreshortening and
// two differently lit faces make each point project out of the ball.
function thorns(c,y,turn){
  c.save()
  c.translate(0,y);c.rotate(turn)
  for(let j=0;j<7;j++){
    const a=j*2*Math.PI/7
    const z=.5+.5*Math.cos(a+turn)
    c.save()
    c.rotate(a)
    c.translate(0,-16-z*4)
    c.scale(.66+.38*z,.52+.48*z)
    c.fillStyle='#4b082b'
    c.beginPath();c.moveTo(-6,4);c.quadraticCurveTo(-3,-8,6,-14);c.lineTo(4,4);c.fill()
    c.fillStyle='#fa4b32'
    c.beginPath();c.moveTo(-1,4);c.lineTo(6,-14);c.quadraticCurveTo(2,-4,6,2);c.fill()
    c.restore()
  }
  c.restore()
}

function roots(c,skin,time,phase){
  const plant=skin==='plant'
  for(const side of [-1,1]){
    c.save()
    c.scale(side,1)
    c.rotate(.08*Math.sin(time*5+phase+side))
    c.fillStyle=plant?'#08352b':'#481235'
    c.beginPath();c.moveTo(1,2);c.quadraticCurveTo(9,-20,32,-11)
    c.quadraticCurveTo(22,-12,16,0);c.fill()
    c.fillStyle=plant?'#73b439':'#de5232'
    c.beginPath();c.moveTo(4,-2);c.quadraticCurveTo(15,-13,32,-11)
    c.quadraticCurveTo(12,-18,4,-2);c.fill()
    c.restore()
  }
}

export function hazard(c,art,t,time,lightX,floor,glow,orb,ticks,level,shots){
  const {skin}=t
  const alert=t.alert||0
  const windup=Math.sin(alert*Math.PI)
  const phase=t.origin
  const dir=Math.tanh((lightX-t.x)/240)
  const pulse=Math.sin(time*4+phase)
  c.save()
  c.translate(t.x,t.y)
  if(t.hit){
    const f=Math.max(0,(ticks-t.hit)/48)
    if(f<1){
      c.translate(0,t.kind==='bat'?-69:-22)
      c.globalAlpha=1-f
      glow(0,0,83*(1-f),'#d0ffff')
      c.lineWidth=3*(1-f)
      c.strokeStyle='#cfffff'
      c.beginPath();c.arc(0,0,52*Math.sqrt(f),0,Math.PI*2);c.stroke()
      for(let j=0;j<14;j++){
        const angle=j*2.4,r=(46+j*3)*f
        orb(21*f+r*Math.cos(angle),r*Math.sin(angle)+f*f*48,4*(1-f),j%2?'#fff5b4':'#81ffff')
      }
      // Scatter fragments in the colour of the defeated creature.
      const accent=skin==='bat'?'#ad8dfc':skin==='plant'?'#97d949':'#ffb537'
      for(let i=0;i<11;i++){
        const a=i*2.4+phase
        c.save()
        c.translate(f*(42+Math.cos(a)*83),Math.sin(a)*f*72-4*f*(1-f)*32)
        c.rotate(a+6*f)
        c.fillStyle=i%3?accent:'#fff9cf'
        c.beginPath();c.moveTo(-8,0);c.lineTo(0,-3);c.lineTo(7,0);c.lineTo(0,3);c.fill()
        c.restore()
      }
      c.translate(48*f,-56*Math.sin(f*Math.PI))
      c.rotate(5*f);c.scale(1-f,1-f)
      model(c,art[skin],skin,time,phase,dir,76,59,0,0,false,0,0,level,1-f)
    }
    c.restore()
    return
  }
  const ground=floor-t.y
  let flash=0
  for(const shot of shots){
    const d=Math.hypot(t.x-shot.x,t.y-(t.kind==='bat'?69:22)-shot.y)
    flash=Math.max(flash,1-d/145)
  }
  pool(c,glow,ground+1,t.hanging?46:50,t.hanging?8:11,t.hanging?'#29264555':'#362242aa')
  if(skin==='vine'||skin==='lantern'){
    const swing=Math.sin(phase+time*2)*(skin==='lantern'?10:4)
    if(skin==='vine'){
      const vine=art.vine[0]
      c.drawImage(vine,-53+swing,-CLEARANCE-420,106,420)
      glow(swing,-CLEARANCE-38,59,'#ff154047')
      for(let j=-1;j<=1;j++){
        const x=swing+j*24
        const y=-CLEARANCE-23-Math.abs(j)*13
        glow(x,y,15+3*pulse,'#ff314da1')
      }
    }else{
      c.strokeStyle='#352135';c.lineWidth=6
      c.beginPath();c.moveTo(0,-510);c.lineTo(swing,-172);c.stroke()
      c.strokeStyle='#dca450';c.lineWidth=1.6
      c.beginPath();c.moveTo(2,-510);c.lineTo(swing+2,-172);c.stroke()
      c.translate(swing,-172);c.rotate(-swing/338);c.translate(0,172)
      glow(0,-104,119,'#ff8b1ccc')
      model(c,art.lantern,skin,time,phase,dir,117,132,-CLEARANCE-66,0,false,0,0,level,flash)
      glow(-7,-108,38+pulse*5,'#ffffb9d1')
    }
    pool(c,glow,ground,73,9,skin==='vine'?'#ff193ec2':'#ffb62fe8')
  }else if(t.kind==='bat'){
    const y=-69+Math.sin(time*7+phase)*3
    model(c,art[skin],skin,time,phase,dir,skin==='bat'?110:94,74,y,.08*pulse-(skin==='bat'?.44:.26)*windup,false,ground,alert,level,flash)
    // A wing beat disturbs the air just before the dive.
    if(windup>.05){
      c.save()
      c.globalAlpha=windup*.6;c.strokeStyle=palettes[level].rim;c.lineWidth=1.6
      for(let j=0;j<3;j++){
        const f=(time*3+j/3)%1
        c.beginPath();c.moveTo(24+35*f,y-14+j*11)
        c.quadraticCurveTo(55+20*f,y-19+j*11,83+16*f,y-31+j*11);c.stroke()
      }
      c.restore()
    }
    const bat=skin==='bat'
    for(const x of bat?[0,11]:[-25]){
      glow(x,y-5,13,'#ff7200db')
      orb(x,y-5,1.5,'#fffd96')
    }
  }else{
    const h=t.size||44
    const roll=skin==='bramble'?(t.x-t.origin)/22:-Math.PI*2*(t.charge||0)**2
    const lift=skin==='hedgehog'?Math.abs(Math.sin(time*19+phase))*3:0
    const color=skin==='plant'?'#ff334c9f':'#ff8a159e'
    pool(c,glow,1,55,7,color)
    const crouch=skin==='hedgehog'?windup*13:0
    const snap=skin==='plant'?windup**4:0
    const height=h+16-crouch+snap*8
    const center=-h*.5-lift-3+crouch*.5-snap*4
    if(skin==='hedgehog'){
      // Hot quills shed sparks into the wake, away from the face.
      for(let j=0;j<7;j++){
        const f=(time*1.72+j*.43)%1
        const x=22+f*33
        const y=center-7-j*2-17*f*f
        orb(x,y,1.65*(1-f),'#ffbd5c')
      }
    }
    model(c,art[skin],skin,time,phase,dir,skin==='bramble'?65:skin==='plant'?76:81-20*Math.sin((t.charge||0)*Math.PI),height,center,roll,true,0,alert,level,flash)
    if(snap>.05){
      c.save();c.globalAlpha=snap
      for(let i=0;i<6;i++){
        const f=(time*2+i*.34)%1
        orb(-20-f*(19+i*4),center-8-12*Math.sin(f*Math.PI)+f*f*i*6,2.4*(1-f),'#e7ff8f')
      }
      c.restore()
    }
    if(skin==='cap' && alert>0){
      for(let i=0;i<10;i++){
        const f=(time*1.35+i*.21)%1
        orb((i-5)*(4+3*f),-h-37*f,2.4*(1-f),'#ffc454')
      }
    }
    if(skin==='bramble')thorns(c,center,roll)
    if(skin==='cap'||skin==='plant')roots(c,skin,time,phase)

    if(skin==='hedgehog')glow(-23*Math.cos(roll),center+4-23*Math.sin(roll),10,'#ffe542dc')
    else glow(0,-h*.48,19+3*pulse,color)
  }
  c.restore()
}

// Project a spinning octahedron. Depth determines both occlusion and size.
function shard(c,x,y,r,turn){
  const ring=Array.from({length:4},(_,j)=>{
    const a=turn+j*Math.PI/2
    return [x+r*.48*Math.cos(a),y+r*.21*Math.sin(a),Math.sin(a)]
  })
  for(let i=0;i<4;i++){
    const [ax,ay,z]=ring[i], [bx,by,v]=ring[(i+1)%4]
    if(z+v<0)continue
    for(const side of [-1,1]){
      const gleam=(z+v)*.46+(ax-x)/r
      c.fillStyle=side>0?'#7524c5':gleam>.72?'#fff5ff':'#e980ff'
      c.beginPath();c.moveTo(ax,ay);c.lineTo(x,y+side*r);c.lineTo(bx,by);c.closePath();c.fill()
    }
  }
}

export function crystal(c,art,index,time,dir,glow){
  const skin=['gem','stone','golem'][index%3]
  const turn=time*1.9+index
  function orbit(front){
    for(let i=0;i<5;i++){
      const a=turn+i*2*Math.PI/5
      const z=Math.sin(a)
      if((z>=0)!==front)continue
      const x=Math.cos(a)*72
      const y=z*25-x*.42+8*Math.sin(time*3+i)
      glow(x,y,18,'#dc64ff9c')
      shard(c,x,y,10+z*5,a*2)
    }
  }
  orbit(false)
  model(c,art[skin],skin,time,0,dir,skin==='gem'?133:146,174,skin==='gem'?0:Math.sin(time*3)*5,.04*Math.sin(turn),false)
  glow(0,-7,34+9*Math.sin(time*5),'#ffbaffaf')
  orbit(true)
}
