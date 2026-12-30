// Adapt backing resolution, keeping layout, inputs and physics in world units.
const viewports=new WeakMap()
export function renderScale(canvas,ticks){
  const now=performance.now()
  let state=viewports.get(canvas)
  if(!state){
    state={last:now,ticks,frames:0,slow:0,stable:0,scale:.9}
    viewports.set(canvas,state)
  }
  const dt=now-state.last
  if(ticks>state.ticks && dt<100){
    state.frames++
    if(dt>21)state.slow++
    if(state.frames===18){
      if(state.slow>1){state.scale=Math.max(.66,state.scale*.82);state.stable=0}
      else if(!state.slow && ++state.stable>=12){state.scale=Math.min(1,state.scale+.05);state.stable=0}
      state.frames=state.slow=0
    }
  }
  state.last=now;state.ticks=ticks
  const area=canvas.clientWidth*canvas.clientHeight
  const limit=Math.min(800000/area,1.3)
  return Math.min(devicePixelRatio,Math.sqrt(limit))*state.scale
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
    p.shadowColor='#00061dde';p.shadowBlur=24;p.shadowOffsetY=24
    p.drawImage(img,x*ratio,y*ratio,w*ratio,h*ratio,44,24,w*2,h*2)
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
const scenes=[
  [[0,0,580,545],[1,640,222,225],[0,1040,480,555]],
  [[2,-70,480,522],[0,570,435,537],[2,1140,570,536]],
  [[1,35,360,346],[1,690,225,230],[0,1080,470,545]],
  [[3,-90,470,411],[3,620,245,268],[3,1000,530,490]]
]
const beams=[]
function beam(level){
  if(beams[level])return beams[level]
  const layer=buffer(620,320),p=layer.getContext('2d')
  p.rotate(.45)
  for(let i=0;i<5;i++){
    const x=145+i*111
    const light=p.createLinearGradient(x-48,0,x+48,0)
    light.addColorStop(0,'transparent')
    light.addColorStop(.5,['#ffe8a338','#fc9d7933','#fff4ba47','#a1bfff39'][level])
    light.addColorStop(1,'transparent')
    p.fillStyle=light;p.fillRect(x-48,-350,96,760)
  }
  beams[level]=layer
  return layer
}
export function landscape(c,atlas,g,cam,width,time){
  const level=g.level
  c.save()
  const wrap=1700
  for(const [sprite,base,size,bottom] of scenes[level]){
    const speed=size>400?.58:.34
    const start=base-Math.floor((base+size-g.x*speed)/wrap)*wrap-g.x*speed
    for(let x=start;x<width;x+=wrap){
      const sway=Math.sin(time*.95+base)*9
      c.globalAlpha=size>400?.60:.49
      c.drawImage(atlas,sprite%2*550+4,sprite>1?554:3,542,542,cam+x,bottom-size+sway,size,size)
    }
  }
  c.globalAlpha=.72+.21*Math.sin(time*1.35)
  c.drawImage(beam(level),cam-135+Math.sin(time*.81)*69,-70,width+240,640)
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
