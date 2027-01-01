import {rings,sectors} from './game.js'

const pi=Math.PI
function disc(c,r,fill){
  c.beginPath();c.arc(0,0,r,0,2*pi)
  c.fillStyle=fill;c.fill()
}
export function gradient(c,x,y,u,v,colors){
  const g=c.createLinearGradient(x,y,u,v)
  colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s))
  return g
}
export function board(c){
  const size=c.canvas.width
  c.save()
  c.translate(size/2,size/2)
  c.scale(size/480,size/480)
  const metal=gradient(c,-190,-200,150,180,['#6d7172','#f9ffff','#686d70','#fff','#acacaa','#737779','#e0e4e6'])
  disc(c,238,'#0a0e14')
  disc(c,236,gradient(c,0,-238,0,238,['#8d929c','#1d212c','#040507','#2d303a']))
  disc(c,232,'#090a0d')
  disc(c,226,'#16161a')
  for(let i=0;i<20;i++){
    const a=pi*(i-5.5)/10
    for(const [r,color] of [[170,i%2?'#00774d':'#ce202c'],[162,i%2?'#eadaae':'#19191a'],[107,i%2?'#00774d':'#ce202c'],[99,i%2?'#eadaae':'#19191a']]){
      c.beginPath();c.moveTo(0,0);c.arc(0,0,r,a,a+pi/10+.001)
      c.fillStyle=color;c.fill()
    }
  }
  disc(c,15.9,'#00774d');disc(c,6.35,'#bc1624')
  // Fine cut sisal strands and speckle, seeded to keep the surface still.
  let seed=873
  function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  const pixels=c.getImageData(0,0,size,size),p=pixels.data
  for(let i=0;i<p.length;i+=4){
    if(!p[i+3])continue
    const noise=(rand()+rand()-1)*(17+p[i]*.32)
    for(let j=0;j<3;j++)p[i+j]+=noise
  }
  c.putImageData(pixels,0,0)
  for(const color of ['#31241242','#ffefc637','#120f1273']){
    c.fillStyle=color
    for(let i=0;i<39000;i++){
      const x=rand()*342-171,y=rand()*342-171
      if(x*x+y*y<28900)c.fillRect(x,y,.19+rand()*.45,.28+rand()*.99)
    }
  }
  const lamp=c.createRadialGradient(-30,-130,10,0,-50,290)
  lamp.addColorStop(0,'#fff5dc17');lamp.addColorStop(.6,'#11111b04');lamp.addColorStop(1,'#02051480')
  disc(c,226,lamp)
  // Recesses under wire, then the polished edge lit from above.
  for(const [offset,w,color] of [[.85,1.9,'#0b070697'],[0,1.42,'#424347'],[-.15,.88,metal],[-.35,.27,'#fffdf4']]){
    c.save();c.translate(0,offset);c.beginPath()
    for(const r of [...rings,201,224]){
      c.moveTo(r,0);c.arc(0,0,r,0,pi*2)
    }
    for(let i=0;i<20;i++){
      const a=(i-.5)*pi/10
      c.moveTo(15.9*Math.sin(a),-15.9*Math.cos(a))
      c.lineTo(174*Math.sin(a),-174*Math.cos(a))
    }
    c.lineWidth=w;c.strokeStyle=color;c.stroke();c.restore()
  }
  c.textAlign='center';c.textBaseline='middle'
  for(let i=0;i<20;i++){
    c.save();c.rotate(i*pi/10);c.translate(0,-186)
    if(i>5&&i<15)c.rotate(pi)
    c.font='bold 22px Arial, sans-serif'
    c.fillStyle='#020305';c.fillText(sectors[i],1,2)
    c.fillStyle='#f8f6e8';c.fillText(sectors[i],0,0)
    c.restore()
    c.save();c.rotate((i-.5)*pi/10)
    c.fillStyle='#cbcdcc';c.fillRect(-.65,-202,1.3,5)
    c.restore()
  }
  for(const [word,sign] of [['HITSTERIADA',1],['PRECISION   •   01',-1]]){
    c.font=sign===1?'italic bold 14px Arial, sans-serif':'bold 10px Arial, sans-serif'
    c.fillStyle=sign===1?'#e4e9ef':'#8eb5cc'
    Array.from(word).forEach((ch,i)=>{
      c.save();c.rotate((i-(word.length-1)/2)*.054*sign)
      c.fillText(ch,0,-212*sign);c.restore()
    })
  }
  for(const side of [-1,1]){
    c.save();c.rotate(side*pi/2)
    for(let i=-3;i<4;i++){
      c.rotate(.032);c.fillStyle=i<0?'#ab1e2c':'#cbd7dc';c.fillRect(-2,-218,4,10)
    }
    c.restore()
  }
  c.restore()
}
