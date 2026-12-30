const mix=(a,b,t)=>a+(b-a)*t
const ease=t=>t*t*(3-2*t)
const tau=2*Math.PI

// Display between two physics samples. Collisions and input always use the live state.
export function snapshot(g){
  return {x:g.x,y:g.y,ticks:g.ticks,motion:{...g.motion}}
}
export function interpolate(a,b,t){
  const view={...b,motion:{}}
  for(const key of ['x','y','ticks'])view[key]=mix(a[key],b[key],t)
  for(const key in a.motion)view.motion[key]=mix(a.motion[key],b.motion[key],t)
  return view
}

// Foot travels backward at the speed of the terrain during stance.
// Lift the heel on recovery and reach forward before touchdown.
export function footPath(phase){
  const p=phase%1
  if(p<=.2)return [11.2-112*p,-4,0]
  const u=(p-.2)/.8
  const lift=Math.sin(u*Math.PI)
  return [-11.2*Math.cos(u*Math.PI)-14*Math.sin(u*tau),
    -4-lift*lift*(10+7*Math.sin(tau*u)), lift*(.48+.85*Math.sin(tau*u))]
}

// Soft two-link limb: the joint bends toward the chosen side of the
// segment, with extension clamped at full reach.
function limb(c,x,y,tx,ty,length,bend,width,fur){
  const dx=tx-x,dy=ty-y,dist=Math.hypot(dx,dy)
  // Keep the knee forward even as the heel passes above the hip.
  const dir=Math.atan2(dx,Math.max(7,dy))
  const arc=Math.sqrt(Math.max(0,length*length-dist*dist*.25))*bend
  const jointX=(x+tx)/2+Math.cos(dir)*arc
  const jointY=(y+ty)/2-Math.sin(dir)*arc
  c.lineCap=c.lineJoin='round'
  c.lineWidth=width
  c.strokeStyle=fur
  c.beginPath()
  c.moveTo(x,y)
  c.lineTo(mix(x,jointX,.7),mix(y,jointY,.7))
  c.quadraticCurveTo(jointX,jointY,mix(jointX,tx,.34),mix(jointY,ty,.34))
  c.lineTo(tx,ty)
  c.stroke()
  c.lineWidth=width*.52
  c.strokeStyle='rgba(92,43,73,.14)'
  c.beginPath()
  c.moveTo(jointX,jointY+width*.24)
  c.lineTo(tx,ty+width*.24)
  c.stroke()
}

// The face uses the head atlas coordinates, so the eyelids, brow and
// muzzle stay attached as the neck turns, even during a slide.
function expression(c,g,time){
  const focus=g.slide || g.cooldown>15 ||
    g.traps.some(t=>!t.hit && t.x>g.x && t.x-g.x<170 && Math.abs(t.y-g.y)<105)
  const blink=(time+.9)%2.63<.12 || (g.landed && g.ticks-g.landed<10)
  const surprise=!g.ground && g.vy>80
  const happy=g.notes.some(n=>n.taken && g.ticks-n.taken<44)
  const fur=c.createLinearGradient(94,71,128,134)
  fur.addColorStop(0,'#e1c4b8');fur.addColorStop(1,'#fff0dd')
  c.lineCap='round'
  if(blink||focus||surprise||happy){
    c.fillStyle=fur
    c.beginPath();c.ellipse(108,101,28,34,-.6,0,tau);c.fill()
    c.strokeStyle='#422237'
    c.lineWidth=5
    if(blink||happy&&!focus){
      c.beginPath();c.moveTo(94,110);c.quadraticCurveTo(112,blink?122:84,131,108);c.stroke()
    }else{
      c.save()
      c.beginPath();c.ellipse(114,110,22,surprise?22:17,-.1,0,tau)
      c.fillStyle='#fffbf6';c.fill();c.clip()
      const iris=c.createLinearGradient(118,98,118,127)
      iris.addColorStop(0,'#09162e');iris.addColorStop(1,'#08d1db')
      c.fillStyle=iris
      c.beginPath();c.ellipse(121,surprise?116:109,14,18,0,0,tau);c.fill()
      c.fillStyle='#fff'
      c.beginPath();c.arc(117,106,4,0,tau);c.fill()
      if(focus){
        c.fillStyle=fur
        c.beginPath();c.moveTo(85,89);c.lineTo(141,112);c.lineTo(141,78);c.lineTo(85,78);c.fill()
      }
      c.restore()
      c.beginPath();c.moveTo(89,surprise?86:85)
      c.quadraticCurveTo(106,surprise?63:96,134,surprise?83:105);c.stroke()
    }
  }
  if(!happy || focus){
    c.fillStyle='#ffe7d4'
    c.beginPath();c.moveTo(130,123);c.lineTo(165,126);c.quadraticCurveTo(165,145,151,154);c.lineTo(132,144);c.fill()
    c.strokeStyle='#542530';c.lineWidth=4
    c.beginPath()
    if(surprise||g.cooldown>23){
      c.ellipse(150,136,7,9,0,0,tau)
      c.fillStyle='#651f2b';c.fill()
    }else{
      c.moveTo(133,focus?141:130)
      c.quadraticCurveTo(147,focus?131:146,162,130)
    }
    c.stroke()
  }
}

export function animateEcho(c,rig,g,time){
  const m=g.motion
  const air=ease(m.air),slide=ease(m.slide)*(1-air),run=(1-air)*(1-slide)
  const extend=ease(Math.max(0,(m.slide-.22)/.78))*(1-air)
  const skid=Math.sin(time*17)*slide
  const angle=m.stride*tau
  const bounce=-Math.cos(2*(angle-.63))
  const since=(g.ticks-g.landed)/20
  const squash=g.landed && since>0 && since<1?Math.sin(since*Math.PI)*(1-since)*8:0
  const shake=g.retry&&g.ticks<43?Math.sin(time*52)*(1-g.ticks/43):0
  const flight=m.pitch
  const hipX=-4+slide*2
  const hipY=mix(-18-3*bounce*run+squash,-8+skid*.58,slide)
  const lean=mix(.34+.045*Math.sin(angle*2)*run-.2*flight*air,-.86+.055*skid,slide)
  const neckX=hipX+16*Math.sin(lean)
  const neckY=hipY-16*Math.cos(lean)+slide*3
  const headX=neckX+5-2*m.recoil,headY=neckY-12+slide*6+.9*Math.sin(angle*2-.5)*run
  const piece=(cell,x,y,w,h,rotation=0,anchor=.5)=>{
    c.save()
    c.translate(x,y)
    c.rotate(rotation)
    c.drawImage(rig,cell%3*200,cell>=3?200:0,200,200,-w*anchor,-h/2,w,h)
    c.restore()
  }
  const front=c.createLinearGradient(0,neckY,0,hipY+16)
  front.addColorStop(0,'#e1cfcf');front.addColorStop(.55,'#fff6dc');front.addColorStop(1,'#c7b9cd')
  const rear='#ab9eb6'
  function leg(near){
    const [px,py,rot]=footPath(m.stride+(near?0:.5))
    const tuck=1-Math.abs(flight)
    const x=mix(mix(px,near?16-7*tuck:-18+9*flight,air),near?23+skid:16,extend)
    const y=mix(mix(py,near?-8-9*tuck:-13+8*flight,air),near?-5:-9-skid,extend)
    limb(c,hipX,hipY,x-2,y,12,.91,8.5,near?front:rear)
    piece(5,x,y,15,14,mix(mix(rot,near?-.28:.7,air),-.52+.08*skid,extend))
  }
  function arm(near){
    const side=near?1:-1
    const swing=-Math.cos(angle+1.2)*side
    const x=mix(mix(neckX+14*swing+3,near?-17:25,air),near?-25:7,slide)
    const y=mix(mix(neckY+11-8*swing*swing,near?-23:-31+flight*7,air),near?-6:-12,slide)
    const reach=near?m.recoil:0
    const px=mix(x,neckX+22,reach),py=mix(y,neckY+2,reach)
    limb(c,neckX-2,neckY+4,px,py,10,-.84,7,near?front:rear)
    const paw=c.createRadialGradient(px+1,py-2,0,px,py,5)
    paw.addColorStop(0,near?'#fffbea':'#e0d2cf')
    paw.addColorStop(1,near?'#d9bfb7':rear)
    c.fillStyle=paw
    c.beginPath();c.arc(px,py,4.7,0,tau);c.fill()
  }
  // Trailing parts pivot at their own attachment points, with offset phases.
  const flick=.18*Math.sin(time*14)+.085*Math.sin(angle*2-.9)*run
  piece(2,hipX,hipY-2,45+5*slide,38-4*slide,.21+flick+.46*flight+.12*slide+.31*shake,.94)
  leg(false)
  arm(false)
  piece(3,hipX+8*Math.sin(lean),hipY-8*Math.cos(lean),26,30,lean)
  leg(true)
  piece(4,neckX,neckY,51,30,.09+.11*Math.sin(time*18+.7)+flight*.34,.97)
  arm(true)
  const earTilt=.22+.45*flight+.115*Math.sin(time*17)+.058*bounce*run-.24*slide+.36*shake-.11*m.recoil
  piece(1,headX-5,headY-4,38,28,earTilt+.25,.94)
  c.save()
  c.translate(headX,headY)
  c.rotate(.05*run*Math.sin(angle*2-.8)+.12*flight-.17*slide+.18*shake)
  c.scale(.21,.21)
  c.translate(-100,-100)
  c.drawImage(rig,0,0,200,200,0,0,200,200)
  expression(c,g,time)
  c.restore()
  piece(1,headX-7,headY-1,39,30,earTilt-.08+.09*Math.sin(time*13),.94)
}
