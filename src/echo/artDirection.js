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
