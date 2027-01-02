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
  // The illuminated frame sits outside the scoring surface.
  disc(c,238,gradient(c,-90,-238,90,238,['#a0dfff','#304774','#091330','#7285bc','#090f2a']))
  disc(c,234,'#07112a')
  disc(c,222,gradient(c,0,-220,0,220,['#23355b','#0b142d','#162445']))
  disc(c,215,'#060e22')
  for(let i=0;i<20;i++){
    const a=pi*(i-5.5)/10
    const light=i%2?'#45ecff':'#ff39ba'
    c.save()
    c.strokeStyle=light
    c.shadowColor=light;c.shadowBlur=size/55
    c.lineWidth=4
    c.beginPath();c.arc(0,0,228,a+.017,a+pi/10-.017);c.stroke()
    c.restore()
    for(let j=0;j<7;j++){
      c.save();c.rotate(a+(j+.5)*pi/70)
      c.fillStyle=j===3?light:'#7b9bcc99'
      c.fillRect(216,-1,j===3?6:3,2)
      c.restore()
    }
  }
  function radial(from,to,colors){
    const g=c.createRadialGradient(0,0,from,0,0,to)
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v))
    return g
  }
  const inlays=['#ff2484','#09c0f7'].map((h,i)=>{
    const rim=i?'#99fcff':'#ff9cdd',low=i?'#0871b2':'#ae0864'
    const tile=i?['#ffdda0','#fff3cf','#ffe6ab']:['#162447','#293d68','#111c36']
    return [radial(162,170,[low,h,rim,h,low]),radial(107,162,tile),
      radial(99,107,[low,h,rim,h,low]),radial(16,99,tile)]
  })
  for(let i=0;i<20;i++){
    const a=pi*(i-5.5)/10
    for(const [j,r] of rings.slice(2).reverse().entries()){
      const color=inlays[i%2][j]
      c.beginPath();c.moveTo(0,0);c.arc(0,0,r,a,a+pi/10+.001)
      c.fillStyle=color;c.fill()
    }
  }
  disc(c,rings[1],radial(6,16,['#0751b5','#12edff','#0772ae']))
  disc(c,rings[0],gradient(c,0,-6,0,6,['#ffac80','#ff218a','#b50976']))
  // Fine cut sisal strands and speckle, seeded to keep the surface still.
  let seed=873
  function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  for(const color of ['#0b133522','#fff9de24']){
    c.fillStyle=color
    for(let i=0;i<26000;i++){
      const x=rand()*342-171,y=rand()*342-171
      if(x*x+y*y<28900)c.fillRect(x,y,.23+rand()*.45,.45+rand()*.8)
    }
  }
  const lamp=c.createRadialGradient(-30,-130,10,0,-50,290)
  lamp.addColorStop(0,'#fff5dc17');lamp.addColorStop(.6,'#11111b04');lamp.addColorStop(1,'#02051435')
  disc(c,215,lamp)
  // Recesses under wire, then the polished edge lit from above.
  for(const [offset,w,color] of [[.85,1.9,'#0b070697'],[0,1.42,'#424347'],[-.15,.88,metal],[-.35,.27,'#fffdf4']]){
    c.save();c.translate(0,offset);c.beginPath()
    for(const r of [...rings,214,234]){
      c.moveTo(r,0);c.arc(0,0,r,0,pi*2)
    }
    for(let i=0;i<20;i++){
      const a=(i-.5)*pi/10
      c.moveTo(15.9*Math.sin(a),-15.9*Math.cos(a))
      c.lineTo(174*Math.sin(a),-174*Math.cos(a))
    }
    c.lineWidth=w;c.strokeStyle=color;c.stroke();c.restore()
  }
  // Upright, high contrast numerals even on the sides of a small screen.
  c.textAlign='center';c.textBaseline='middle'
  c.font='900 27px Arial, sans-serif'
  sectors.forEach((n,i)=>{
    const a=i*pi/10,x=192*Math.sin(a),y=-192*Math.cos(a)
    c.fillStyle='#010517';c.fillText(n,x,y+3,37)
    c.fillStyle='#f6fbff';c.fillText(n,x,y+1,37)
    c.save();c.rotate(a-pi/20)
    c.fillStyle='#5e779c';c.fillRect(-.7,-202,1.4,18)
    c.restore()
  })
  c.restore()
}
