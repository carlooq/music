import {palettes,rgb,curves,pierLine,shoreline,compression} from './artDirection.js'
// Keep the playfield stable across frames. Never upscale a sub-CSS-pixel
// canvas, even when a slow device misses its frame budget.
export function renderScale(canvas,dpr=window.devicePixelRatio || 1){
  const area=canvas.clientWidth*canvas.clientHeight
  if(canvas.dataset?.quality==='smooth')return 1
  return Math.max(1,Math.min(dpr,2,Math.sqrt(780000/area)))
}
// Keep the river in frame during a run. Only follow Echo when a high
// jump approaches the top of the view, leaving room for the HUD.
export function cameraFrame(level,y,time){
  const zoom=.935-.022*level-.02*Math.sin(Math.min(1,time/3)*Math.PI/2)
  const height=540/zoom
  const top=453-height*.71
  const lift=Math.max(0,top+180-y)
  const rise=lift<100?lift*lift/200:lift-50
  return {height,top:top-rise,rise}
}

function buffer(w,h){
  const layer=document.createElement('canvas')
  layer.width=w;layer.height=h
  return layer
}

// Shade only painted pixels. A floating platform cannot cast onto empty air.
export function prepareTerrain(img,bridges){
  const tiles=[[105,18,441,109,34],null,null,[4,419,542,125,23],[2,4,544,121,48]].map((entry,index)=>{
    if(!entry)return null // bridge atlas below
    const [x,y,w,h,top]=entry
    const layer=buffer((w+44)*2,(h+52)*2)
    const p=layer.getContext('2d')
    const ratio=img.width/550
    p.imageSmoothingQuality='high'
    p.drawImage(img,x*ratio,y*ratio,w*ratio,h*ratio,44,24,w*2,h*2)
    if(index===0){
      // A tapered branch tip at the entry side avoids a sawn-off edge.
      p.save()
      p.beginPath()
      p.moveTo(0,0);p.lineTo(198,0);p.lineTo(198,119)
      p.quadraticCurveTo(221,156,261,206)
      p.lineTo(261,layer.height);p.lineTo(0,layer.height);p.closePath()
      p.clip();p.clearRect(0,0,layer.width,layer.height);p.restore()
      p.save()
      p.translate(44,0);p.scale(-1,1)
      p.drawImage(img,458*ratio,y*ratio,88*ratio,h*ratio,-176,24,176,h*2)
      p.restore()
    }
    // Occlusion under the lip, with the original transparent contour.
    const edge=p.createLinearGradient(0,24+2*top,0,24+2*h)
    edge.addColorStop(0,'#00042000')
    edge.addColorStop(.3,'#30214826')
    edge.addColorStop(1,'#1d1b4b73')
    p.globalCompositeOperation='source-atop'
    p.fillStyle=edge
    p.fillRect(0,0,layer.width,layer.height)
    if(index===4){
      // Continue the trunk above the first ledge, curving out of the viewport.
      const trunk=buffer(layer.width,layer.height+540)
      const q=trunk.getContext('2d')
      q.drawImage(layer,0,540)
      for(let j=0;j<540;j+=2){
        const x=44+Math.sin(j*.027)*8-j*.55
        q.drawImage(layer,44,33+(52-Math.abs((j%104)-52))*.37,204,3,x,573-j,204,3)
      }
      return {layer:trunk,w,h:h+270,top:top+270}
    }
    return {layer,w,h,top}
  })
  // Reserve a little stone and timber below the water for a feathered edge.
  for(const [index,y,deck,base] of [[1,40,52,264],[2,384,398,593]]){
    const w=660,h=base-y,top=deck-y
    const layer=buffer(1320,2*h)
    const p=layer.getContext('2d')
    const ratio=bridges.width/w
    p.drawImage(bridges,0,y*ratio,bridges.width,h*ratio,0,0,1320,h*2)
    const edge=p.createLinearGradient(0,0,0,2*h)
    edge.addColorStop(.23,'#24133f00')
    edge.addColorStop(.97,'#2b1c48a8')
    p.globalCompositeOperation='source-atop'
    p.fillStyle=edge;p.fillRect(0,0,1320,2*h)
    p.globalCompositeOperation='destination-in'
    const fade=p.createLinearGradient(0,2*h-24,0,2*h)
    fade.addColorStop(0,'white');fade.addColorStop(1,'#ffffff00')
    p.fillStyle=fade;p.fillRect(0,0,1320,2*h)
    tiles[index]={layer,w,h,top,pier:true}
  }
  return tiles
}
export function surfaceBounds(tiles,t){
  const rooted=t.surface===0 && t.x===0
  const {layer,w,h,top,pier}=tiles[rooted?4:t.surface]
  if(pier){
    const scale=(pierLine-t.y)/(h-top)
    return {layer,x:t.x-4,y:t.y-scale*top,w:t.w+8,h:scale*h}
  }
  const sx=(t.w+10)/(rooted?441:w),sy=Math.min(1.7,Math.max(1,sx))
  return {layer,x:t.x-5-(rooted?125:22)*sx,y:t.y-(top+12)*sy,w:(w+44)*sx,h:(h+52)*sy}
}
function drawSurface(c,tiles,t){
  const {layer,x,y,w,h}=surfaceBounds(tiles,t)
  c.drawImage(layer,x,y,w,h)
}
export function drawTile(c,tiles,t){
  drawSurface(c,tiles,t)
}
export function liftGlow(c,t,time){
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
  [],
  [[3,620,245,268],[3,-125,470,411],[3,1160,510,490]]
]
const parallax=[.31,.53,.66]
const mist=palettes.map(p=>p.mist)
const shade=palettes.map(p=>p.shade)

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
  return {sprites,leaves,crown,geode,oak:matte(atlas,4,3,542,542,542,'#0e4044',.16)}
}

const colors=palettes.map(p=>rgb(p.key).join(','))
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
  return width*palettes[level].sun+Math.sin(time*.49)*31
}

export function eachScenery(depth,g,width,time,rise,place){
  const level=g.level
  const wrap=1960
  scenes[level].forEach(([sprite,base,size,bottom],i)=>{
    const speed=parallax[i]
    const scroll=g.x*speed
    const start=base-Math.floor((base+size-scroll)/wrap)*wrap-scroll
    const drift=sprite===1||sprite===3?Math.sin(time*.95+base)*6:0
    for(let x=start;x<width;x+=wrap){
      place(depth.sprites[level][i],x,bottom-size+drift-rise*(1-speed),size,sprite)
    }
  })
  if(g.marker){
    const x=g.marker-g.x+width*.25-308
    if(x<width&&x+616>0)place(depth.oak,x,-145,616,0)
  }
}
export function landscape(c,depth,g,cam,width,time,rise){
  const level=g.level
  c.save()
  eachScenery(depth,g,width,time,rise,(img,x,y,size)=>c.drawImage(img,cam+x,y,size,size))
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

export function gradePanorama(image,level){
  const layer=buffer(image.width,image.height)
  const c=layer.getContext('2d',{alpha:false})
  c.drawImage(image,0,0)
  const pixels=c.getImageData(0,0,image.width,image.height)
  const data=pixels.data
  const [red,green,blue]=curves(level)
  for(let i=0;i<data.length;i+=4){
    data[i]=red[data[i]]
    data[i+1]=green[data[i+1]]
    data[i+2]=blue[data[i+2]]
  }
  c.putImageData(pixels,0,0)
  return layer
}

// Scale the panorama once per viewport.
const panoramas=new WeakMap()
export function panorama(c,bg,x,level,restored=1){
  const {width:w,height:h}=c.canvas
  const bw=Math.ceil(Math.max(w,h*bg.width/bg.height))
  let layer=panoramas.get(c)
  if(!layer || layer.bg!==bg || layer.image.width!==bw || layer.image.height!==h){
    const image=buffer(bw,h)
    const p=image.getContext('2d',{alpha:false})
    p.imageSmoothingQuality='high'
    const distant=matte(bg,0,0,bg.width,bg.height,Math.min(bw,1152),mist[level],.11)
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
  if(restored<1){
    c.save()
    c.globalCompositeOperation='saturation'
    c.globalAlpha=1-restored
    c.fillStyle='#808080';c.fillRect(0,0,w,h)
    c.restore()
  }
}

// Clip to a narrow strip of the composed landscape. Reflect the near bank
// around a lower waterline to account for the distance from the far shore.
const reflections=new WeakMap()
export function water(c,cam,width,time,level,tiles,ground){
  const transform=c.getTransform()
  const scale=transform.d
  const shore=Math.round(transform.f+453*scale)
  const w=c.canvas.width,h=c.canvas.height-shore
  if(h<=0)return
  let lake=reflections.get(c)
  const rw=Math.ceil(w*.62),rh=Math.ceil(c.canvas.height*.24)
  if(!lake || lake.width!==rw || lake.height!==rh){
    lake=buffer(rw,rh)
    reflections.set(c,lake)
  }
  const p=lake.getContext('2d',{alpha:false})
  p.save()
  p.setTransform(1,0,0,-1,0,rh)
  const band=Math.min(shore,h*1.35)
  p.drawImage(c.canvas,0,shore-band,w,band,0,0,rw,rh)

  // Reflect the lower faces, leaving space between raised bridges and water.
  const sy=rh*scale/h
  const sx=rw/width
  const near=pierLine
  p.setTransform(sx,0,0,-sy*compression,-cam*sx,sy*(near-shoreline+near*compression))
  p.globalAlpha=.50
  for(const t of tiles){
    if(t.x>cam+width || t.x+t.w<cam)continue
    drawSurface(p,ground,t)
  }
  p.restore()

  // Write integer device rows exactly once. Continuous displacement keeps
  // detail near the bank still and gives foreground ripples a wider reach.
  c.save()
  c.setTransform(1,0,0,1,0,0)
  c.beginPath();c.rect(0,shore,w,h);c.clip()
  const stride=Math.max(1,Math.round(scale*1.7))
  for(let y=0;y<h;y+=stride){
    const rows=Math.min(stride,h-y)
    const d=y/h
    const v=y/scale
    const drift=Math.sin(v*.41-time*2.1)+.46*Math.sin(v*.94+time*2.7)
    const dx=d*scale*3.1*drift
    const dy=d*(1-d)*scale*6*Math.sin(v*.57+time*2)
    const pad=Math.ceil(Math.abs(dx))
    c.drawImage(lake,0,(y+dy)*rh/h,rw,rows*rh/h,dx-pad,shore+y,w+2*pad,rows)
  }
  const tint=c.createLinearGradient(0,shore,0,shore+h)
  tint.addColorStop(0,mist[level]+'12')
  tint.addColorStop(.42,shade[level]+'57')
  tint.addColorStop(1,shade[level]+'bf')
  c.fillStyle=tint;c.fillRect(0,shore,w,h)
  c.restore()

  c.save()
  c.translate(cam,453)
  c.scale(1,-1)
  c.globalAlpha=.43
  const mistOffset=(cam*.43+time*11)%1400
  for(let x=-mistOffset-1400;x<width+10;x+=1400){
    if(x+1400>-10)c.drawImage(riverMist(level),x,-32,1400,74)
  }
  // The beam and its broken highlights meet at the same point on the lake.
  const source=lightSource(width,time,level)-453*.53
  c.fillStyle='rgb('+colors[level]+')'
  for(let i=0;i<64;i++){
    const depth=5+(i*29.31)%88
    const phase=i*2.39+time*1.6
    const x=source+Math.sin(i*18.31)*(42+depth*1.45)+5*Math.sin(phase)
    const glint=(.5+.5*Math.cos(phase*1.43))**3
    c.globalAlpha=glint*.65
    c.beginPath()
    c.ellipse(x,-depth+Math.sin(phase),2+glint*9,.8,0,0,Math.PI*2)
    c.fill()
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

// Large, soft shapes travel faster than the player. Keep them outside
// the jump corridor, including on the zoomed-out crystal route.
export function foreground(c,depth,g,cam,width,time,frame){
  const top=g.level===3?depth.geode:depth.crown
  const scroll=g.x*1.19
  const start=-(scroll%1570)
  if(g.level!==2)for(let x=start-1570;x<width;x+=1570){
    if(x+630<0)continue
    c.save()
    c.translate(cam+x,frame.top+70+Math.sin(time*.72)*5)
    c.scale(1,-1)
    c.drawImage(top,0,0,630,top.height*630/top.width)
    c.restore()
  }
  const bottom=frame.top+frame.height
  const shift=g.x*1.43%1360
  for(let x=-shift-1360;x<width;x+=1360){
    if(x+1380<0)continue
    c.drawImage(depth.leaves,cam+x,bottom-47,1380,165)
  }
}
