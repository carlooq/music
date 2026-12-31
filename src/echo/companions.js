import {animateEcho} from './motion.js'
import {tip} from './story.js'

// Swap the turquoise tufts and red scarf once, leaving the pale fur intact.
const sisters=new WeakMap()
function sisterRig(rig){
  if(sisters.has(rig))return sisters.get(rig)
  const sprite=document.createElement('canvas')
  sprite.width=rig.width;sprite.height=rig.height
  const p=sprite.getContext('2d')
  p.drawImage(rig,0,0)
  const pixels=p.getImageData(0,0,rig.width,rig.height)
  const d=pixels.data
  for(let i=0;i<d.length;i+=4){
    const r=d[i],g=d[i+1],b=d[i+2]
    if(g>r+16&&b>r+16){
      d[i]=g+39;d[i+1]=r*.55+g*.34;d[i+2]=b*.83+17
    }else if(r>g+55&&r>b+55)d[i+2]=r*.64
  }
  p.putImageData(pixels,0,0)
  sisters.set(rig,sprite)
  return sprite
}
export function sister(c,rig,g,time,glow){
  c.save()
  c.translate(g.x,g.y)
  if(g.ground){
    c.save();c.scale(1,.17);glow(0,0,37,'#29132aab');c.restore()
  }
  c.scale(g.waiting?-.83:.83,.83)
  glow(-14,-29,48,'#ffb0e479')
  animateEcho(c,sisterRig(rig),g,time)
  c.fillStyle='#ff539c'
  c.beginPath();c.ellipse(-4,-56,6,3,.65,0,7);c.ellipse(5,-57,6,3,-.77,0,7);c.fill()
  c.fillStyle='#ffe898';c.beginPath();c.arc(0,-55,2.4,0,7);c.fill()
  c.restore()
}

export function lumi(c,g,time,glow,orb){
  const talking=!!tip(g)
  const bob=Math.sin(time*5)
  const x=g.x-81+9*Math.sin(time*3)
  const y=g.y-94+g.motion.slide*48+11*bob-g.vy*.046
  c.save()
  c.translate(x,y)
  c.rotate(.1*Math.sin(time*4)+.1*g.motion.pitch)
  glow(0,0,talking?58:44,'#ffd85d84')
  for(let i=0;i<5;i++){
    const f=(time*1.6+i*.21)%1
    orb(-7-40*f,5+7*Math.sin(i+time*5),2.3*(1-f),'#ffed94')
  }
  for(const sign of [-1,1]){
    c.save();c.scale(sign,1)
    c.translate(5,-8);c.rotate(.4+.22*Math.sin(time*11))
    c.fillStyle='#ffcc54'
    c.beginPath();c.moveTo(-2,3);c.quadraticCurveTo(-8,-9,4,-18)
    c.quadraticCurveTo(8,-7,1,3);c.fill()
    c.strokeStyle='#fffcc3';c.lineWidth=1.6
    c.beginPath();c.moveTo(0,0);c.lineTo(3,-13);c.stroke()
    c.restore()
  }
  const warm=c.createRadialGradient(3,-6,2,0,0,17)
  warm.addColorStop(0,'#ffffe4');warm.addColorStop(.64,'#ffe58f');warm.addColorStop(1,'#ed8622')
  c.fillStyle=warm
  c.beginPath();c.moveTo(-13,-3);c.bezierCurveTo(-12,-19,14,-20,14,-3)
  c.bezierCurveTo(15,9,3,14,-12,16);c.quadraticCurveTo(-7,10,-13,-3);c.fill()
  for(const side of [-1,1]){
    orb(side*13,5+side*(talking?bob*6:2),3.7,'#fff1a7')
    c.fillStyle='#48253c'
    c.beginPath();c.ellipse(4+side*5,-3,1.9,time%3<.11?.6:3.3,0,0,7);c.fill()
  }
  if(talking)orb(4,3,1.5+.9*Math.sin(time*20),'#763442')
  c.restore()
}

// Festival garlands are suspended behind the playable plane. The bows and
// pendants share the same anchors but catch the wind at different times.
export function garlands(c,cam,width,time,glow,orb){
  c.save()
  c.translate(cam*.42,0)
  c.globalAlpha=.78
  for(let x=Math.floor(cam*.58/470)*470;x<cam*.58+width;x+=470){
    const sag=52+5*Math.sin(time*1.6+x)
    c.beginPath()
    c.moveTo(x,24)
    c.quadraticCurveTo(x+235,24+sag*2,x+470,24)
    c.strokeStyle='#583325'
    c.lineWidth=2
    c.stroke()
    for(let i=1;i<=13;i++){
      const u=i/14
      c.save()
      c.translate(x+470*u,24+4*sag*u*(1-u))
      c.rotate(.23*Math.sin(time*2.7+x+i*.55))
      if(i%4===3){
        glow(0,16,42,'#ffb44dcb')
        orb(0,16,8,'#ffda72')
        orb(-1,15,4,'#fff5cd')
        c.fillStyle='#774428'
        c.fillRect(-4,0,8,9)
      }else{
        c.fillStyle=['#a63951','#f7b755','#186f77'][i%3]
        c.beginPath();c.moveTo(-11,0);c.lineTo(11,0);c.lineTo(3,24);c.fill()
        orb(0,7,2,'#ffe9a8')
      }
      c.restore()
    }
  }
  c.restore()
}
