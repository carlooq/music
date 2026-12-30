// Fixed 120 Hz simulation. All world distances are independent of screen size.
export const CLEARANCE = 49
export const HZ = 120
export const SLIDE_TICKS = 78
// Each tile has a surface and optionally a vertical travel amplitude.
const terrain=[
  [[0],[1,17],[0],[2,22],[1],[0]],
  [[2],[0],[1,26],[0],[2],[1]],
  [[1],[2,22],[0],[1],[2,32],[0],[1,24],[2]],
  [[3],[1],[3],[2],[3],[1]]
]
export const routes = [
  { title: 'Pierwszy szept', speed: 265,
    story: 'Las zamilkł. Lumi znalazła pierwsze nuty między korzeniami. Zbierz je i dotrzyj do świetlnej bramy.',
    help: 'Dotknij, by skoczyć. Przytrzymaj, by przeskoczyć wyższy próg.',
    // width, surface height, gap after platform, obstacles in local coordinates
    path: [[940,400,85],[530,358,105],[690,410,80,330],[410,334,120],[540,395,110],[790,370,0,290]] },
  { title: 'Cierniowy tunel', speed: 295,
    story: 'Ciernie zagłuszają melodię. Prześlizgnij się pod wiszącymi pnączami i przeskocz te na ziemi.',
    help: 'Dotknij lewej strony przed pnączem. Po prawej skaczesz.',
    path: [[980,400,110,-590],[820,360,120,265,-560],[540,415,135,-240],[720,350,140,-205,480],[520,390,110,220],[900,360,0,-240,-510]] },
  { title: 'Ponad koronami', speed: 320,
    story: 'Nad przepaścią słychać trzepot skrzydeł. Przeleć nad nietoperzem lub przemknij pod nim. Drugi skok w powietrzu pozwoli dotrzeć do ostatniej bramy lasu.',
    help: 'Na szczycie skoku dotknij prawej strony ponownie.',
    path: [[820,400,310],[540,345,145,-245],[600,400,345,230],[480,365,160,-180],[420,310,320],[790,390,155,-230,520],[470,350,360],[910,385,0,245,-560]] },
  { title: 'Głos kryształu', speed: 300,
    story: 'Fioletowe kryształy więżą głos lasu. Rozbij je impulsem światła, zanim zagrodzą Ci drogę.',
    help: 'Strzelaj przyciskiem z błyskawicą lub klawiszem F.',
    crystals: [720, 2040, 3440, 4680],
    path: [[1080,400,110],[510,329,125,-270],[565,377,115],[560,405,115,215],[585,332,120],[1180,380,0,-295]] }
]
export function create(level) {
  const tiles=[], notes=[], traps=[]
  let x=0, floorCount=0, overheadCount=0
  for(const [w,y,gap,...obstacles] of routes[level].path){
    const tile=tiles.length
    const [surface,lift=0]=terrain[level][tile]
    tiles.push({x,w,y,base:y,surface,lift})
    for(const offset of obstacles){
      const hanging=offset<0, center=x+Math.abs(offset)
      const kind=hanging
        ? (++overheadCount%2===0 || level===3 ? 'bat':'vine')
        : (++floorCount%2 ? 'bramble':'cap')
      const skin=hanging ? (kind==='bat' && level===2?'hornet':kind==='vine' && overheadCount>1?'lantern':kind)
        : kind==='bramble' && level>0?'hedgehog':kind==='cap' && level!==1?'plant':kind
      traps.push({x:center,origin:center,y,hanging,kind,skin,tile})
      if(!hanging)notes.push({x:center,y:y-132,tile,above:132})
    }
    if(!obstacles.length || x===0)notes.push({x:x+w*.42,y:y-39,tile,above:39})
    x+=w
    if(gap){
      const high=gap>250
      notes.push({x:x+gap/2,y:y-(high?190:136)})
    }
    x+=gap
  }
  const crystals=(routes[level].crystals||[]).map(x=>({x,y:tiles.find(t=>x>=t.x && x<t.x+t.w).y}))
  return {motion:{stride:0,air:0,slide:0,pitch:0,recoil:0},jumpTick:null,
    support:0,crystals,shots:[],cooldown:0,slideTimer:0,events:[],level,tiles,notes,traps,finish:x-115,x:100,y:400,vy:0,ticks:0,ground:true,
    grace:0,buffer:0,extra:level>=2,slide:false,collected:0,end:null}
}
export function step(g,keys){
  if(g.end)return
  g.ticks++
  g.events.length=0
  for(const [index,t] of g.tiles.entries()){
    if(!t.lift)continue
    const oldY=t.y
    t.previous=oldY
    t.y=t.base+t.lift*Math.sin(g.ticks/HZ*1.9+index)*Math.min(1,g.ticks/HZ)
    if(g.ground && g.support===index)g.y+=t.y-oldY
    for(const n of g.notes)if(n.tile===index)n.y=t.y-n.above
  }
  if(g.cooldown)g.cooldown--
  if(keys.fire && g.crystals.length && !g.cooldown){
    g.shots.push({x:g.x+15,y:g.y-(g.slide?15:31)})
    g.cooldown=36
    g.events.push('fire')
  }
  for(const shot of g.shots){
    shot.x+=950/HZ
    const hit=g.crystals.find(c=>!c.broken && Math.abs(shot.x-c.x)<31 && shot.y>=c.y-175 && shot.y<=c.y)
    if(hit){
      hit.broken=g.ticks
      shot.spent=true
      g.events.push('break')
    }
  }
  if(g.shots.length)g.shots=g.shots.filter(s=>!s.spent && s.x-g.x<660)
  const grounded=g.ground, sliding=g.slide
  const tapped=(keys.duck||keys.down)&&!g.downHeld
  g.downHeld=!!(keys.down||keys.duck)
  if(g.slideCooldown)g.slideCooldown--
  if(tapped && g.level && !sliding && !g.slideCooldown)g.pendingSlide=16
  if(keys.press)g.buffer=14
  if(g.ground)g.grace=11
  // Just before touching down, reserve the press for the surface instead
  // of consuming the second impulse a few pixels above the ground.
  const imminent=g.extra && g.vy>0 && g.tiles.some(t=>
    g.x>=t.x-9 && g.x<=t.x+t.w-10 && t.y>=g.y && t.y-g.y<g.vy*.055)
  if(g.buffer && (g.grace || (g.extra && !imminent))){
    g.events.push(g.grace?'jump':'double')
    g.jumpTick=g.ticks
    g.released=false
    if(!g.grace)g.doubleAt={x:g.x,y:g.y,tick:g.ticks}
    g.slideTimer=g.pendingSlide=0
    if(!g.grace)g.extra=false
    g.grace=g.buffer=0
    g.ground=false
    g.vy=-720
  }
  if(g.buffer)g.buffer--
  if(g.grace)g.grace--
  // A tap cuts ascent. Releasing over the next quarter second gradually
  // reduces the braking impulse. Gravity stays identical on the way down.
  if(!keys.hold && !g.released && g.jumpTick!==null && g.vy<0){
    const held=Math.min(1,(g.ticks-g.jumpTick)/30)
    g.vy+=185*(1-held)
    g.released=true
  }

  const dx=(routes[g.level].speed+28*g.motion.slide)/HZ
  g.x+=dx
  const old=g.y
  g.vy+=1750/HZ
  g.y+=g.vy/HZ
  g.ground=false
  for(const [index,t] of g.tiles.entries()){
    if(g.x+9>=t.x && g.x-9<=t.x+t.w && old<=(grounded && g.support===index?t.y:(t.previous??t.y)) && g.y>=t.y){
      g.support=index
      g.y=t.y
      g.vy=0
      g.ground=true
      g.extra=g.level>=2
      break
    }
  }
  if(g.pendingSlide && g.ground){
    g.slideTimer=SLIDE_TICKS
    g.pendingSlide=0
  }
  if(g.pendingSlide)g.pendingSlide--
  if(!g.ground)g.slideTimer=0
  g.slide=g.slideTimer>0
  if(g.slideTimer)g.slideTimer--
  if(sliding && !g.slide)g.slideCooldown=12
  if(g.ground && !grounded){g.landed=g.ticks;g.events.push('land')}
  if(g.slide && !sliding)g.events.push('slide')
  const m=g.motion
  const previousStep=Math.floor(m.stride*2)
  if(g.ground && !grounded)m.stride=previousStep/2
  else if(g.ground && !g.slide)m.stride+=dx/112
  if(g.ground && !g.slide && grounded && Math.floor(m.stride*2)>previousStep){
    g.foot={tick:g.ticks,x:g.x+6,y:g.y}
    g.events.push('foot')
  }
  m.air=Math.max(0,Math.min(1,m.air+(g.ground?-1/10:1/11)))
  m.slide=Math.max(0,Math.min(1,m.slide+(g.slide?1/9:-1/13)))
  m.pitch+=(Math.max(-1,Math.min(1,g.vy/620))-m.pitch)*.19
  m.recoil+=((g.cooldown>23?1:0)-m.recoil)*.32
  const height=g.slide?24:56
  if(g.crystals.some(c=>!c.broken && Math.abs(c.x-g.x)<32 && g.y>c.y-170))g.end='Rozbij kryształ'
  if(g.y>565)g.end='Przepaść'
  for(const t of g.traps){
    t.y=g.tiles[t.tile].y
    const phase=g.ticks/HZ*3+t.origin
    if(t.kind==='bramble')t.x=t.origin+(t.skin==='hedgehog'?34:20)*Math.sin(phase)
    if(t.kind==='bat')t.x=t.origin+18*Math.sin(phase)
    if(t.skin==='hornet')t.y-=8+7*Math.sin(phase*2)
    t.size=t.kind==='cap'?49+12*Math.sin(phase):44
    const dx=Math.abs(g.x-t.x)
    if(t.kind==='vine' && dx<54 && g.y-height<t.y-CLEARANCE)g.end='Wykonaj wślizg'
    if(t.kind==='bat' && dx<40 && g.y-height<t.y-43 && g.y>t.y-95)g.end=t.skin==='hornet'?'Omiń szerszenia':'Omiń nietoperza'
    if(!t.hanging && dx<33 && g.y>t.y-t.size && g.y-height<t.y)
      g.end=({cap:'Przeskocz grzyba',plant:'Przeskocz roślinę',hedgehog:'Przeskocz jeża'})[t.skin]||'Przeskocz ciernie'
  }
  for(const n of g.notes){
    if(!n.taken && Math.abs(n.x-g.x)<29 && n.y>=g.y-height-24 && n.y<=g.y+24){
      n.taken=g.ticks
      g.collected++
      g.events.push('note')
    }
  }
  if(!g.end && g.x>=g.finish)g.end='win'
  if(g.end)g.events.push(g.end==='win'?'win':'miss')
}
