import vine from './vine.webp'
import {CLEARANCE} from './engine'
import forest from './forest.webp'
import spirit from './echo.webp'
import moss from './moss.webp'

export async function assets(){
  return Promise.all([forest,spirit,moss,vine].map(async src=>{
    const img=new Image()
    img.src=src
    await img.decode()
    return img
  }))
}

export function paint(canvas,[bg,hero,ground,thorn],g){
  const c=canvas.getContext('2d')
  const scale=Math.min(2,devicePixelRatio)
  const w=Math.round(canvas.clientWidth*scale), h=Math.round(canvas.clientHeight*scale)
  if(!w||!h)return
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  const time=g.ticks/120
  const zoom=1-.065*g.level/2-.025*Math.sin(Math.min(1,time/3)*Math.PI/2)
  const unit=h*zoom/540, width=w/unit, cam=g.x-width*.25
  const bw=Math.max(w,h*2.2)
  const offset=(g.x*.14*h/540)%(bw*2)
  c.setTransform(1,0,0,1,0,0)
  c.drawImage(bg,-offset,0,bw,h)
  c.save()
  c.translate(2*bw-offset,0)
  c.scale(-1,1)
  c.drawImage(bg,-1,0,bw+2,h)
  c.restore()
  if(offset>bw)c.drawImage(bg,bw*2-offset-1,0,bw+1,h)
  c.fillStyle='rgba(2,15,44,.16)'
  c.fillRect(0,0,w,h)
  c.setTransform(unit,0,0,unit,-cam*unit,h*.6*(1-zoom))
  function orb(x,y,r,color){
    c.fillStyle=color
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()
  }
  for(let i=0;i<60;i++){
    const x=cam+((i*1799+50000-g.x*.4)%width)
    orb(x,45+(i*113)%480+Math.sin(time+i)*13,1+i%3*.45,i%2?'#ffde8dba':'#83fffdb8')
  }
  // Three depths of floating leaves, drifting independently of the camera.
  for(let i=0;i<34;i++){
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
  for(let i=0;i<6;i++){
    const x=cam+(i*45+time*55)%(width+260)-90
    const y=114+Math.sin(i+time)*17+i*8
    const wing=8*Math.sin(time*10+i)
    c.strokeStyle='#03223eaa';c.lineWidth=2
    c.beginPath();c.moveTo(x-11,y+wing);c.quadraticCurveTo(x-4,y-4,x,y)
    c.quadraticCurveTo(x+4,y-4,x+11,y+wing);c.stroke()
  }
  for(const t of g.tiles){
    if(t.x>cam+width || t.x+t.w<cam)continue
    c.drawImage(ground,t.x-6,t.y-96,t.w+12,230)
  }
  for(const t of g.traps){
    if(Math.abs(t.x-cam-width/2)>width/2+80)continue
    c.save()
    c.translate(t.x,t.y)
    if(t.hanging){
      // Fix the lowest tip exactly at the collision plane.
      c.drawImage(thorn,-51+Math.sin(time*2+t.x)*2,-CLEARANCE-420,102,420)
      c.restore()
      continue
    }
    const size=28
    const grad=c.createLinearGradient(0,-39,0,0)
    grad.addColorStop(0,'#ffecbb');grad.addColorStop(.28,'#ff4267');grad.addColorStop(1,'#530931')
    c.fillStyle=grad;c.strokeStyle='#ff8296';c.lineWidth=2
    c.beginPath();c.moveTo(-size,0)
    for(let i=-size;i<size;i+=size/2){
      c.lineTo(i+size/4,-38);c.lineTo(i+size/2,-10)
    }
    c.lineTo(size,0);c.fill();c.stroke()
    c.restore()
  }
  c.save()
  for(const gem of g.crystals){
    if(gem.x<cam-80||gem.x>cam+width+80)continue
    c.save()
    c.translate(gem.x,gem.y-86)
    if(gem.broken){
      const f=(g.ticks-gem.broken)/65
      if(f<1)for(let i=0;i<26;i++){
        orb(Math.cos(i*2.4)*f*105,Math.sin(i*2.4)*f*155+f*f*84,6*(1-f),i%2?'#f68cff':'#dadfff')
      }
    }else{
      c.shadowColor='#d146ff';c.shadowBlur=15
      for(const side of [-1,1]){
        c.fillStyle=side===1?'#6328ae':'#c364fa'
        c.strokeStyle='#f6caff';c.lineWidth=2
        c.beginPath();c.moveTo(0,-86);c.lineTo(side*29,-20);c.lineTo(side*22,55)
        c.lineTo(0,86);c.closePath();c.fill();c.stroke()
      }
      orb(0,0,13+Math.sin(time*6)*4,'#ffbafa')
      orb(0,0,8,'white')
    }
    c.restore()
  }
  for(const shot of g.shots){
    for(let i=0;i<13;i++)orb(shot.x-i*5,shot.y,11-i*.8,'#58fff9a8')
    orb(shot.x,shot.y,8,'white')
  }
  c.textAlign='center';c.font='bold 43px Georgia, serif'
  c.shadowColor='#ffad25';c.shadowBlur=9
  for(const n of g.notes){
    if(n.x<cam-15 || n.x>cam+width+15)continue
    if(n.taken){
      const f=(g.ticks-n.taken)/45
      if(f<1)for(let i=0;i<7;i++)orb(n.x+Math.cos(i*4)*36*f,n.y+Math.sin(i*4)*36*f,3*(1-f),'#fff8bf')
    }else{
      const y=n.y+Math.sin(time*4+n.x)*3
      orb(n.x,y,24+Math.sin(time*5+n.x)*2,'#ffb72355')
      orb(n.x,y,20,'#452111')
      c.strokeStyle='#ffdc63';c.lineWidth=2.5
      c.beginPath();c.arc(n.x,y,20,0,Math.PI*2);c.stroke()
      c.shadowBlur=0
      c.fillStyle='#fff692';c.fillText('♪',n.x,y+12);c.shadowBlur=9
    }
  }
  const exit=g.tiles.at(-1)
  c.strokeStyle='#fff1a2';c.lineWidth=5
  c.beginPath();c.ellipse(g.finish,exit.y-77,39,80,0,0,7);c.stroke()
  c.fillStyle='#ffe67d65';c.fill()
  for(let i=0;i<17;i++){
    const angle=time*2+i*2.4
    orb(g.finish+Math.cos(angle)*44,exit.y-77+Math.sin(angle)*83,2+i%3,'#fffbcf')
  }
  const lx=g.x+76,ly=Math.min(268,g.y-75)+Math.sin(time*5)*9
  for(const k of [-1,1]){
    c.fillStyle='#fffacfdf'
    c.beginPath();c.ellipse(lx+6*k,ly-6,4,9,k*(.8+.4*Math.sin(time*30)),0,7);c.fill()
  }
  orb(lx,ly,5,'#ffce32');orb(lx,ly,3,'#fffddd')
  c.restore()
  // Wisps, moss kicked up on landing, and the sliding wake.
  for(let i=0;i<13;i++){
    const f=(i/13+time*2)%1
    const py=g.y-(g.slide?6:30)+Math.sin(i+time*7)*6-g.vy*.08*f
    orb(g.x-32-f*66,py,(1-f)*4,'#96fffcc4')
  }
  if(g.landed && g.ticks-g.landed<35){
    const t=(g.ticks-g.landed)/35
    for(let i=0;i<12;i++){
      orb(g.x-84*t+Math.cos(i*7)*55*t,g.y-(10+i*2)*4*t*(1-t),4*(1-t),i%2?'#fff59c':'#88fda2')
    }
  }
  if(g.slide)for(let i=0;i<14;i++){
    const f=(time*4+i/14)%1
    orb(g.x-20-85*f,g.y-Math.sin(f*Math.PI)*(i+1),3*(1-f),'#ffdf89')
  }
  const frame=g.slide?5:!g.ground?(g.vy<0?3:4):[0,1,2,1][Math.floor(time*14)%4]
  const bounce=g.ground?Math.sin(time*28)*2:0
  const squash=g.landed?Math.max(0,1-(g.ticks-g.landed)/15):0
  const height=g.slide?46:83+bounce-12*squash
  const bottom=[.84,.84,.84,.75,.84,.81][frame]
  if(g.ground){
    c.fillStyle='#03162c77'
    c.beginPath();c.ellipse(g.x,g.y,24,4,0,0,7);c.fill()
  }
  c.drawImage(hero,frame%3*256,frame>=3?256:0,256,256,g.x-56,g.y-height*bottom+2,83,height)

  // Fast foreground layer, kept below the playable surface.
  for(let i=0;i<7;i++){
    const x=cam+((60000+i*521-g.x*1.35)%(width+220))-110
    c.save()
    c.translate(x,563)
    for(let j=-1;j<=1;j++){
      c.save()
      c.rotate(j*.69+.13*Math.sin(time+i))
      c.fillStyle=j?'#01253beb':'#053b48da'
      for(let k=0;k<8;k++){
        const d=1-k/10
        for(const side of [-1,1]){
          c.beginPath()
          c.ellipse(side*14*d,-9*k-11,19*d,5*d,side*-.6,0,Math.PI*2)
          c.fill()
        }
      }
      c.restore()
    }
    c.restore()
  }
}
