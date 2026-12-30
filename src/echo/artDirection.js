// One set of lighting and water coordinates for both renderers.
export const shoreline=453
export const pierLine=526
export const compression=.65
export const palettes=[
  {sun:.78,mist:'#579dc2',shade:'#062d47',key:'#ffe193',ambient:'#194466',rim:'#ffeda7'},
  {sun:.52,mist:'#b884a3',shade:'#321738',key:'#ff9d5c',ambient:'#542452',rim:'#ffa64a'},
  {sun:.85,mist:'#d39482',shade:'#472243',key:'#ffd48b',ambient:'#682346',rim:'#ffb13e'},
  {sun:.67,mist:'#817bca',shade:'#161340',key:'#98abff',ambient:'#302175',rim:'#75ebff'}
]
export const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16))

// Re-use the exact same painted objects on newer levels. Grade sprites once
// on load, before compositing, so transparent edges never receive a halo.
export function grade(source,level){
  const canvas=document.createElement('canvas')
  canvas.width=source.width;canvas.height=source.height
  const p=canvas.getContext('2d')
  p.drawImage(source,0,0)
  p.globalCompositeOperation='source-atop'
  const {ambient,rim}=palettes[level]
  const light=p.createLinearGradient(0,canvas.height,canvas.width,0)
  light.addColorStop(0,ambient+'59')
  light.addColorStop(.55,ambient+'1a')
  light.addColorStop(1,rim+'46')
  p.fillStyle=light;p.fillRect(0,0,canvas.width,canvas.height)
  return canvas
}

export function pierRipples(c,t,time,level){
  const {key,mist}=palettes[level]
  c.save()
  const wooden=t.surface===2
  for(const u of wooden?[.06,.354,.646,.94]:[.082,.36,.64,.918]){
    const x=t.x+t.w*u
    const radius=t.w*(wooden?.046:.083)
    for(let i=0;i<3;i++){
      const phase=(time*.48+i/3+u)%1
      const dx=Math.cos(time*1.6+i+u*21)*3
      c.globalAlpha=(1-phase)*.73
      c.strokeStyle=i===1?mist:key
      c.lineWidth=1.5-phase*.7
      c.beginPath()
      c.ellipse(x+dx,pierLine-2+phase*6,radius+phase*25,2+phase*7,0,i*.7-.5,Math.PI+i*.58)
      c.stroke()
    }
  }
  c.restore()
}

// Fade alpha only. Canvas interpolates colour channels toward black when a
// stop is named 'transparent', particularly visible against a bright sky.
const fades=new Map()
export function falloff(color){
  if(!fades.has(color)){
    const hue=color.slice(0,7)
    const alpha=color.length===9?parseInt(color.slice(7),16):255
    const at=f=>hue+Math.round(alpha*f).toString(16).padStart(2,'0')
    fades.set(color,[at(.58),at(.12),at(0)])
  }
  return fades.get(color)
}

// RGB anchors at 0, 64, 128, 192, 255. Cool shadows and a separate
// highlight roll-off per location. Baked once into the distant paintings.
const looks=[
  [[4,15,32],[32,61,75],[88,128,127],[163,187,172],[249,239,210]],
  [[13,10,35],[46,39,73],[107,92,128],[178,155,175],[253,219,191]],
  [[26,12,36],[66,40,67],[125,90,103],[184,145,132],[233,210,177]],
  [[8,7,32],[37,34,81],[93,95,141],[154,166,196],[214,232,248]]
]
export function curves(level){
  const stops=looks[level]
  return [0,1,2].map(channel=>Uint8ClampedArray.from({length:256},(_,i)=>{
    const k=i>>6
    const f=(i-64*k)/(k===3?63:64)
    return stops[k][channel]*(1-f)+stops[k+1][channel]*f
  }))
}
