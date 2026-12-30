import forest from './forest.webp'
import spirit from './echo.webp'
import moss from './moss.webp'

export async function assets(){
  return Promise.all([forest,spirit,moss].map(async src=>{
    const img=new Image()
    img.src=src
    await img.decode()
    return img
  }))
}

export function paint(canvas,[bg,hero,ground],g){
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
  for(const t of g.tiles){
    if(t.x>cam+width || t.x+t.w<cam)continue
    c.drawImage(ground,t.x-6,t.y-96,t.w+12,230)
  }
  for(const t of g.traps){
    if(Math.abs(t.x-cam-width/2)>width/2+80)continue
    c.save()
    c.translate(t.x,t.y-(t.hanging?33:0))
    if(t.hanging){
      c.scale(1,-1)
      for(let i=-1;i<=1;i++){
        c.strokeStyle='#251033';c.lineWidth=10
        c.beginPath();c.moveTo(i*25,-26)
        c.bezierCurveTo(i*80,-160,-i*90,-240,i*30,-500);c.stroke()
      }
    }
    const size=t.hanging?45:28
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
  c.textAlign='center';c.font='bold 27px Georgia, serif'
  c.shadowColor='#ffad25';c.shadowBlur=9
  for(const n of g.notes){
    if(n.x<cam-15 || n.x>cam+width+15)continue
    if(n.taken){
      const f=(g.ticks-n.taken)/45
      if(f<1)for(let i=0;i<7;i++)orb(n.x+Math.cos(i*4)*36*f,n.y+Math.sin(i*4)*36*f,3*(1-f),'#fff8bf')
    }else{
      const y=n.y+Math.sin(time*4+n.x)*3
      c.lineWidth=3;c.strokeStyle='#a54b04';c.strokeText('♪',n.x,y+8)
      c.fillStyle='#fff692';c.fillText('♪',n.x,y+8)
    }
  }
  const exit=g.tiles.at(-1)
  c.strokeStyle='#fff1a2';c.lineWidth=5
  c.beginPath();c.ellipse(g.finish,exit.y-77,39,80,0,0,7);c.stroke()
  c.fillStyle='#ffe67d65';c.fill()
  const lx=g.x+76,ly=Math.min(268,g.y-75)+Math.sin(time*5)*9
  for(const k of [-1,1]){
    c.fillStyle='#fffacfdf'
    c.beginPath();c.ellipse(lx+6*k,ly-6,4,9,k*(.8+.4*Math.sin(time*30)),0,7);c.fill()
  }
  orb(lx,ly,5,'#ffce32');orb(lx,ly,3,'#fffddd')
  c.restore()
  const frame=g.slide?5:!g.ground?(g.vy<0?3:4):[0,1,2,1][Math.floor(time*14)%4]
  const height=g.slide?46:83
  const bottom=[.84,.84,.84,.75,.84,.81][frame]
  c.drawImage(hero,frame%3*256,frame>=3?256:0,256,256,g.x-56,g.y-height*bottom+2,83,height)
}
