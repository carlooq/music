import {palettes,rgb,compression,pierLine} from './artDirection'
import {Renderer,Container,Sprite,Texture,RenderTexture,Geometry,Mesh,Shader} from 'pixi.js'
import {eachScenery,surfaceBounds,lightSource} from './world'
import fragment from './river.frag?raw'

const vertex=`
attribute vec2 aVertexPosition;
varying vec2 uv;
void main(){
  uv=aVertexPosition;
  gl_Position=vec4(uv.x*2.-1.,1.-uv.y*2.,0.,1.);
}`
const unitColor=hex=>rgb(hex).map(v=>v/255)
const colors=palettes.map(p=>unitColor(p.mist))
const lights=palettes.map(p=>unitColor(p.key))

// Two cached sprite batches feed one full-screen lighting and reflection pass.
// React owns the canvas and the game owns the clock, so no Pixi ticker is needed.
export function createWorld(view){
  const renderer=new Renderer({view,width:1,height:1,backgroundAlpha:0,antialias:false,autoDensity:false})
  const textures=new Map()
  const sky=new Container(),land=new Container()
  const forest=RenderTexture.create({width:1,height:1})
  const terrain=RenderTexture.create({width:1,height:1})
  const shader=Shader.from(vertex,fragment,{
    forest,terrain,compression,pierLine,restored:1,falls:[-999,0],pixel:[1,1],hero:[0,0],extent:[1,1],sun:0,time:0,
    topY:0,key:lights[0],tint:colors[0],cave:0
  })
  const geometry=new Geometry().addAttribute('aVertexPosition',new Float32Array([0,0,1,0,1,1,0,1]),2)
    .addIndex([0,1,2,0,2,3])
  const screen=new Mesh(geometry,shader)
  screen.cullable=false
  // Skip the default textured quad batcher for our two-sampler material.
  screen.shader.batchable=false
  function place(group,img,x,y,w,h){
    if(!textures.has(img))textures.set(img,Texture.from(img))
    const texture=textures.get(img)
    let sprite=group.children[group.used++]
    if(!sprite)sprite=group.addChild(new Sprite(texture))
    sprite.texture=texture
    sprite.visible=true
    sprite.position.set(x,y)
    sprite.scale.set(w/texture.width,h/texture.height)
  }
  function draw(group,target){
    for(let i=group.used;i<group.children.length;i++)group.children[i].visible=false
    renderer.render(group,{renderTexture:target,clear:true})
  }
  function render(bg,layers,ground,g,cam,width,time,frame,w,h){
    if(renderer.gl.isContextLost())return false
    if(view.width!==w||view.height!==h){
      renderer.resize(w,h)
      forest.resize(w,h)
      terrain.resize(w,h)
    }
    const scale=h/frame.height
    const bw=Math.max(w,h*bg.width/bg.height)
    const offset=g.x*.15*h/540%(2*bw)
    sky.used=land.used=0
    place(sky,bg,-offset,0,bw+1,h)
    place(sky,bg,2*bw-offset,0,-bw-1,h)
    if(offset>bw)place(sky,bg,2*bw-offset-1,0,bw+1,h)
    const u=shader.uniforms
    u.falls[0]=-999
    eachScenery(layers,g,width,time,frame.rise,(img,x,y,size,id)=>{
      if(id===1 && g.level===0){
        u.falls[0]=x+size*.54
        u.falls[1]=y+size*.68
      }
      place(sky,img,x*scale,(y-frame.top)*scale,size*scale,size*scale)
    })
    for(const t of g.tiles){
      if(t.x>cam+width+50||t.x+t.w<cam-50)continue
      const {layer,x,y,w:tw,h:th}=surfaceBounds(ground,t)
      place(land,layer,(x-cam)*scale,(y-frame.top)*scale,tw*scale,th*scale)
    }
    draw(sky,forest)
    draw(land,terrain)
    u.restored=g.restored;u.time=time;u.sun=lightSource(width,time,g.level);u.topY=frame.top
    u.extent[0]=width;u.extent[1]=frame.height
    u.pixel[0]=1/w;u.pixel[1]=1/h
    u.hero[0]=g.x-cam;u.hero[1]=g.y-(g.slide?12:38)
    u.key=lights[g.level];u.tint=colors[g.level];u.cave=Number(g.level===3)
    renderer.render(screen)
    return true
  }
  function destroy(){
    sky.destroy({children:true});land.destroy({children:true})
    screen.destroy();shader.destroy()
    for(const texture of textures.values())texture.destroy(true)
    forest.destroy(true);terrain.destroy(true)
    renderer.destroy(false)
  }
  return {render,destroy}
}
