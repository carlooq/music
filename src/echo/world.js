// Keep the playfield stable across frames. Never upscale a sub-CSS-pixel
// canvas, even when a slow device misses its frame budget.
export function renderScale(canvas,dpr=window.devicePixelRatio || 1){
  const area=canvas.clientWidth*canvas.clientHeight
  if(canvas.dataset?.quality==='smooth')return 1
  return Math.max(1,Math.min(dpr,2,Math.sqrt(780000/area)))
}
function buffer(w,h){
  const layer=document.createElement('canvas')
  layer.width=w;layer.height=h
  return layer
}

// Bake contact edges and deep shadows once, never blur the entire tile per frame.
export function prepareTerrain(img){
  return [[16,23,530,118,24],[20,150,510,122,17],[9,281,532,99,21],[14,389,519,125,24]].map(([x,y,w,h,top])=>{
    const layer=buffer((w+44)*2,(h+52)*2)
    const p=layer.getContext('2d')
    const ratio=img.width/550
    p.imageSmoothingQuality='high'
    p.shadowColor='#00061dde';p.shadowBlur=24;p.shadowOffsetY=24
    p.drawImage(img,x*ratio,y*ratio,w*ratio,h*ratio,44,24,w*2,h*2)
    // Occlusion under the lip, with the original transparent contour.
    const edge=p.createLinearGradient(0,24+2*top,0,24+2*h)
    edge.addColorStop(0,'#00042000')
    edge.addColorStop(.3,'#050a2442')
    edge.addColorStop(1,'#020720be')
    p.globalCompositeOperation='source-atop'
    p.fillStyle=edge
    p.fillRect(0,0,layer.width,layer.height)
    return {layer,w,h,top}
  })
}
export function drawTile(c,tiles,t,time){
  const {layer,w,h,top}=tiles[t.surface]
  const sx=(t.w+10)/w,sy=Math.min(1.7,Math.max(1,sx))
  c.drawImage(layer,t.x-5-22*sx,t.y-(top+12)*sy,(w+44)*sx,(h+52)*sy)
  if(t.lift){
    for(let i=0;i<8;i++){
      const f=(time*.54+i*.38)%1
      c.fillStyle='rgba(155,255,255,'+Math.sin(f*Math.PI)+')'
      c.fillRect(t.x+t.w*(i+.5)/8,t.y+105-85*f,2,5)
    }
  }
}
// Back to front. Anchored scenery stays rooted, only floating islands bob.
const scenes=[
  [[1,670,232,248],[0,-110,620,559],[0,1130,400,518]],
  [[0,570,410,535],[2,-115,500,532],[2,1240,590,543]],
  [[1,10,330,318],[1,720,205,252],[0,1180,492,530]],
  [[3,620,245,268],[3,-125,470,411],[3,1160,510,490]]
]
const parallax=[.31,.53,.66]
const mist=['#579dc2','#b884a3','#f1ac80','#817bca']
const shade=['#062d47','#321738','#572039','#161340']

// Bake the aerial perspective into each silhouette, preserving opaque trunks.
// A reduced intermediate resolution softens only out-of-focus scenery.
function matte(img,x,y,w,h,size,tint,alpha){
  const layer=buffer(size,Math.round(h*size/w))
  const p=layer.getContext('2d')
  p.imageSmoothingQuality='high'
  p.drawImage(img,x,y,w,h,0,0,size,layer.height)
  p.globalCompositeOperation='source-atop'
  p.fillStyle=tint
  p.globalAlpha=alpha
  p.fillRect(0,0,size,layer.height)
  return layer
}

export function prepareDepth(atlas,plants){
  const sprites=scenes.map((route,level)=>route.map(([id],i)=>
    matte(atlas,id%2*550+4,id>1?554:3,542,542,i?370:164,
      i?shade[level]:mist[level],i ? .37 : .43)))
  const leaves=matte(plants,0,0,plants.width,plants.height,340,'#02091c',.66)
  const crown=matte(atlas,4,3,542,288,238,'#01091c',.77)
  const geode=matte(atlas,556,560,530,360,240,'#0c0729',.73)
  return {sprites,leaves,crown,geode}
}

const colors=['255,225,147','255,157,92','255,212,139','152,171,255']
const beams=[]
// Rasterize a fan of partially occluded shafts in mist. Each route has
// a different light source. Opacity falls off with distance and angle.
function beam(level){
  if(beams[level])return beams[level]
  const layer=buffer(768,432),p=layer.getContext('2d')
  const pixels=p.createImageData(768,432)
  const rgb=colors[level].split(',').map(Number)
  for(let y=0;y<432;y++){
    const falloff=(1-y/432)**1.6
    for(let x=0;x<768;x++){
      const angle=(x-536)/(y+118)
      const spread=angle+.67
      const mask=Math.max(0,1-spread*spread*.86)
      const rays=.5+.22*Math.sin(angle*29)+.15*Math.sin(angle*67)+.13*Math.cos(angle*132)
      const i=(y*768+x)*4
      pixels.data[i]=rgb[0];pixels.data[i+1]=rgb[1];pixels.data[i+2]=rgb[2]
      pixels.data[i+3]=falloff*mask*mask*(26+185*rays*rays)
    }
  }
  p.putImageData(pixels,0,0)
  beams[level]=layer
  return layer
}

export function lightSource(width,time,level){
  return width*[.78,.52,.85,.67][level]+Math.sin(time*.49)*31
}

export function landscape(c,depth,g,cam,width,time,rise){
  const level=g.level
  c.save()
  const wrap=1960
  scenes[level].forEach(([sprite,base,size,bottom],i)=>{
    const speed=parallax[i]
    const scroll=g.x*speed
    const start=base-Math.floor((base+size-scroll)/wrap)*wrap-scroll
    const drift=sprite===1||sprite===3?Math.sin(time*.95+base)*6:0
    for(let x=start;x<width;x+=wrap){
      c.drawImage(depth.sprites[level][i],cam+x,bottom-size+drift-rise*(1-speed),size,size)
    }
  })
  // Distant banks dissolve into a cooler layer just behind the playable plane.
  const fog=c.createLinearGradient(0,182,0,466)
  fog.addColorStop(0,shade[level]+'00')
  fog.addColorStop(.64,shade[level]+'94')
  fog.addColorStop(1,mist[level]+'ab')
  c.fillStyle=fog
  c.fillRect(cam-8,182,width+16,284)
  const x=cam+lightSource(width,time,level)
  c.globalAlpha=.8+.16*Math.sin(time*1.35)
  c.drawImage(beam(level),x-804,-48,1152,570)
  const haze=c.createRadialGradient(x,0,0,x,0,260)
  haze.addColorStop(0,'rgba('+colors[level]+',.58)')
  haze.addColorStop(1,'rgba('+colors[level]+',0)')
  c.fillStyle=haze;c.fillRect(x-260,-70,520,330)
  c.restore()
}

export function darken(image,level){
  const layer=buffer(image.width,image.height)
  const c=layer.getContext('2d',{alpha:false})
  c.drawImage(image,0,0)
  c.fillStyle=['#051a303d','#16072353','#30152a40','#0d0a2844'][level]
  c.fillRect(0,0,image.width,image.height)
  return layer
}

// Scale the panorama once per viewport. Both the lake and the sky sample
// this same texture, without reading the active framebuffer back each frame.
const panoramas=new WeakMap()
export function panorama(c,bg,x,level){
  const {width:w,height:h}=c.canvas
  const bw=Math.ceil(Math.max(w,h*bg.width/bg.height))
  let layer=panoramas.get(c)
  if(!layer || layer.bg!==bg || layer.image.width!==bw || layer.image.height!==h){
    const image=buffer(bw,h)
    const p=image.getContext('2d',{alpha:false})
    p.imageSmoothingQuality='high'
    const distant=matte(bg,0,0,bg.width,bg.height,Math.min(bw,840),mist[level],.21)
    p.drawImage(distant,0,0,bw,h)
    layer={bg,image}
    panoramas.set(c,layer)
  }
  const offset=Math.round(x*.15*h/540)%(bw*2)
  c.setTransform(1,0,0,1,0,0)
  c.drawImage(layer.image,-offset,0)
  c.setTransform(-1,0,0,1,2*bw-offset,0)
  c.drawImage(layer.image,0,0)
  c.setTransform(1,0,0,1,0,0)
  if(offset>bw)c.drawImage(layer.image,bw*2-offset,0)
  return {image:layer.image,offset}
}

export function water(c,cam,width,time,level,{image,offset}){
  const line=453
  const transform=c.getTransform()
  const surface=transform.f+line*transform.d
  const bw=image.width/transform.d
  const start=-offset/transform.d
  c.save()
  c.translate(cam,line)
  c.scale(1,-1)
  c.fillStyle=['#062539','#241733','#372341','#121038'][level]
  c.fillRect(-6,-150,width+12,150)
  for(let i=0;i<24;i++){
    const dx=Math.sin(i*1.6+time*3)*(.5+i*.21)
    c.globalAlpha=.72-i*.026
    const y=surface-(i+1)*6*transform.d
    const draw=x=>c.drawImage(image,0,y,image.width,6*transform.d,x,-(i+1)*5,bw+.5,5.6)
    if(start+bw+dx>0)draw(start+dx)
    if(start+2*bw+dx<width)draw(start+2*bw+dx)
    c.save()
    c.scale(-1,1)
    draw(-start-2*bw-dx)
    c.restore()
  }
  c.fillStyle='rgb('+colors[level]+')'
  const sx=lightSource(width,time,level)-232
  for(let i=0;i<45;i++){
    const dy=(i*31.4+time*7)%105
    const x=sx+Math.sin(i*91+time*.4)*(27+dy)
    c.globalAlpha=(1-dy/105)*(.22+.17*Math.sin(i+time*3))
    c.fillRect(x,-dy,8+14*(1+Math.cos(i+time)),.85)
  }
  // Blend the horizon with a low, illuminated bank of mist.
  c.globalAlpha=1
  const mistOffset=(cam*.43+time*11)%1400
  for(let x=-mistOffset-1400;x<width+10;x+=1400){
    if(x+1400>-10)c.drawImage(riverMist(level),x,-56,1400,130)
  }
  c.restore()
}

const banks=[]
function riverMist(level){
  if(banks[level])return banks[level]
  const bank=buffer(560,65)
  const p=bank.getContext('2d')
  for(let x=0;x<560;x++){
    const angle=x*Math.PI/280
    const height=21+5*Math.sin(angle*5)+3*Math.sin(angle*13)+2*Math.cos(angle*21)
    const grad=p.createLinearGradient(0,7+4*Math.sin(angle*4),0,28+height)
    grad.addColorStop(0,mist[level]+'00')
    grad.addColorStop(.42,mist[level]+'92')
    grad.addColorStop(.62,mist[level]+'81')
    grad.addColorStop(1,mist[level]+'00')
    p.fillStyle=grad
    p.fillRect(x,0,1,65)
  }
  banks[level]=bank
  return bank
}

let shadow
export function waterShadow(c,t,lightX){
  const gap=Math.max(0,453-t.y)
  const center=t.x+t.w*.5
  if(!shadow){
    shadow=buffer(96,96)
    const p=shadow.getContext('2d')
    const umbra=p.createRadialGradient(48,48,12,48,48,48)
    umbra.addColorStop(0,'#02081df5')
    umbra.addColorStop(1,'#02081d00')
    p.fillStyle=umbra
    p.fillRect(0,0,96,96)
  }
  c.save()
  c.globalAlpha=Math.max(.2,1-gap/205)
  c.drawImage(shadow,center+(center-lightX)*gap*.0006-t.w*.63,434,t.w*1.26,106)
  c.restore()
}

// Large, soft shapes travel faster than the player. Keep them outside
// the jump corridor, including on the zoomed-out crystal route.
export function foreground(c,depth,g,cam,width,time,rise){
  const top=g.level===3?depth.geode:depth.crown
  const scroll=g.x*1.19
  const start=-(scroll%1570)
  for(let x=start-1570;x<width;x+=1570){
    if(x+630<0)continue
    c.save()
    c.translate(cam+x,85+Math.sin(time*.72)*5+rise*.19)
    c.scale(1,-1)
    c.drawImage(top,0,0,630,top.height*630/top.width)
    c.restore()
  }
  const bottom=540+g.level*9
  const shift=g.x*1.43%1360
  for(let x=-shift-1360;x<width;x+=1360){
    if(x+1380<0)continue
    c.drawImage(depth.leaves,cam+x,bottom-114+rise*.43,1380,204)
  }
}
